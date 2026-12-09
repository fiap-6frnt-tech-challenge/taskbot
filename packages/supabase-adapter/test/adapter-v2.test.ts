import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ExecutionDeps, TaskV2Deps, RedemptionDeps, ApproveCompletionDeps, BalanceDeps, AchievementDeps } from "@taskbot/domain";
import { createSupabaseDeps, exceptionFromRow, mapSupabaseError, occurrenceFromRow, taskV2FromRow } from "../src";

const occurrence = { id: "occ", task_id: "task", child_id: "child", date: "2026-12-07", status: "aguardando",
  help_requested: false, step_index: 0, elapsed_seconds: 0, xp: 0, approval_seq: 0,
  title: "Cópia", skill: "casa", pieces: 3 };
const task = { id: "old", series_id: "old", starts_on: "2026-12-01", ends_on: null, version: 1,
  family_id: "family", child_id: "child", title: "Tarefa", icon: "x", skill: "casa", steps: [],
  recurrence: { kind: "diaria" }, period: "manha", time: null, confirmation: "responsavel",
  pieces: 3, free_order: false, duration_minutes: null, choices: null, archived_at: null };

describe("adaptador Supabase v2", () => {
  it("expõe as dependências necessárias aos casos de uso", () => {
    const deps = createSupabaseDeps({} as SupabaseClient);
    const contracts: [ExecutionDeps, TaskV2Deps, RedemptionDeps, ApproveCompletionDeps, BalanceDeps, AchievementDeps] = [deps, deps, deps, deps, deps, deps];
    expect(contracts.every(Boolean)).toBe(true);
  });

  it("mapeia erros estruturados e códigos de papel", () => {
    expect(mapSupabaseError({ message: "status_invalido", details: '{"estado":"feita"}' })).toMatchObject({ code: "status_invalido", details: { estado: "feita" } });
    expect(mapSupabaseError({ message: "so_crianca" })).toMatchObject({ code: "sem_permissao" });
    expect(mapSupabaseError({ message: "convite_invalido" })).toMatchObject({ code: "convite_invalido" });
    expect(mapSupabaseError({ message: "falha desconhecida" })).toMatchObject({ message: "falha desconhecida" });
  });

  it("mapeia a cópia da ocorrência e opção zero", () => {
    expect(occurrenceFromRow({ ...occurrence, choice: 0, xp: 25, approval_seq: 1 }))
      .toMatchObject({ title: "Cópia", choice: 0, xp: 25, approvalSeq: 1 });
  });

  it("mapeia o responsável e o horário da última alteração", () => {
    expect(taskV2FromRow({ ...task, updated_by: "guardian", updated_at: "2026-12-07T12:00:00Z" }))
      .toMatchObject({ updatedBy: "guardian", updatedAt: new Date("2026-12-07T12:00:00Z") });
  });

  it("envia alterações só de hoje com trava de versão e mantém campos removidos", async () => {
    const rpc = vi.fn().mockResolvedValueOnce({ data: true, error: null });
    const deps = createSupabaseDeps({ rpc } as unknown as SupabaseClient);
    const exception = { familyId: "family", childId: "child", createdBy: "guardian", taskId: "old", date: "2026-12-07",
      kind: "alterada" as const, changes: { title: "Hoje", time: undefined, durationMinutes: undefined } };
    expect(await deps.exceptions.saveIfAbsent(exception, ["old"], 2)).toBe(true);
    expect(rpc).toHaveBeenCalledWith("save_today_exception_if_absent", { task: "old", day: "2026-12-07", expected_version: 2,
      changes: { title: "Hoje", time: null, duration_minutes: null } });
    const result = exceptionFromRow({ family_id: "family", child_id: "child", created_by: "guardian", task_id: "old", date: "2026-12-07",
      kind: "alterada", changes: { time: null, duration_minutes: null } });
    expect(result.changes).toEqual({ time: undefined, durationMinutes: undefined });
  });

  it("usa o ID da versão devolvida pela RPC e preserva conflitos", async () => {
    const rpc = vi.fn().mockResolvedValueOnce({ data: { ...task, id: "created", starts_on: "2026-12-07" }, error: null })
      .mockResolvedValueOnce({ data: null, error: { message: "conflito_de_versao", details: '{"por":"Ana"}' } });
    const deps = createSupabaseDeps({ rpc } as unknown as SupabaseClient);
    const original = taskV2FromRow(task);
    expect((await deps.tasksV2.replaceVersion(1, original, { ...original, id: "local", title: "Novo" }))?.id).toBe("created");
    expect(rpc).toHaveBeenCalledWith("update_task", expect.objectContaining({ task: "old", expected_version: 1, changes: expect.objectContaining({ title: "Novo" }) }));
    await expect(deps.tasksV2.replaceVersion(1, original)).rejects.toMatchObject({ code: "conflito_de_versao", details: { por: "Ana" } });
  });

  it("encaminha conclusão e lote a RPCs e preserva os itens já decididos", async () => {
    const rpc = vi.fn().mockResolvedValueOnce({ data: occurrence, error: null }).mockResolvedValueOnce({
      data: { aprovadas: [{ ...occurrence, status: "feita" }], ja_decididas: [{ id: "other", por: "Ana", estado: "feita" }] }, error: null,
    });
    const deps = createSupabaseDeps({ rpc } as unknown as SupabaseClient);
    await deps.execution.submit("task", "2026-12-07");
    const result = await deps.approvals.approveInBatch({ guardianId: "guardian", occurrenceIds: ["occ", "other"], autonomy: "sozinho" });
    expect(result.approved[0]?.status).toBe("feita");
    expect(result.alreadyDecided).toEqual([{ occurrenceId: "other", details: { por: "Ana", estado: "feita" } }]);
    expect(rpc.mock.calls).toEqual([["submit_task", { task: "task", day: "2026-12-07" }],
      ["approve_in_batch", { occurrences: ["occ", "other"], level: "sozinho" }]]);
  });

  it("preserva o resultado de PIN incorreto e sinaliza bloqueio", async () => {
    const rpc = vi.fn().mockResolvedValueOnce({ data: { ok: false, motivo: "pin_incorreto", tentativas_restantes: 2 }, error: null })
      .mockResolvedValueOnce({ data: { ok: false, motivo: "bloqueado", bloqueado_ate: "2026-12-07T12:15:00Z" }, error: null });
    const deps = createSupabaseDeps({ rpc } as unknown as SupabaseClient);
    expect(await deps.childSession.signIn("child", "1234")).toEqual({ ok: false, remainingAttempts: 2 });
    await expect(deps.childSession.signIn("child", "1234")).rejects.toMatchObject({ code: "pin_bloqueado" });
  });
});
