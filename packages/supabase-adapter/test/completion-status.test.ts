import { describe, expect, it } from "vitest";
import { completionFromRow, completionToRow } from "../src/mappers";

describe("status de conclusão após a migração v2", () => {
  it("mantém feita na leitura e na gravação", () => {
    const completion = completionFromRow({
      id: "ocorrencia", task_id: "tarefa", child_id: "crianca", date: "2026-12-03",
      status: "feita", help_requested: false,
    });
    expect(completion.status).toBe("feita");
    expect(completionToRow(completion, "familia").status).toBe("feita");
  });

  it("interpreta registros antigos como feita", () => {
    const completion = completionFromRow({
      id: "ocorrencia", task_id: "tarefa", child_id: "crianca", date: "2026-12-03",
      status: "aprovada", help_requested: false,
    });
    expect(completion.status).toBe("feita");
  });

  it("mantém o status aguardando", () => {
    const completion = completionFromRow({
      id: "ocorrencia", task_id: "tarefa", child_id: "crianca", date: "2026-12-03",
      status: "aguardando", help_requested: false,
    });
    expect(completion.status).toBe("aguardando");
    expect(completionToRow(completion, "familia").status).toBe("aguardando");
  });
});
