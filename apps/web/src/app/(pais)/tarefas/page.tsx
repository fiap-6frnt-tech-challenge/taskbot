import type { Metadata } from "next";
import { canEditOnlyToday, DomainError, latestTaskVersion, listTasks, taskEditCutoff, type DayPeriod, type Task } from "@taskbot/domain";
import { EstadoDaTela } from "@taskbot/ui";
import { exigirResponsavel } from "@/infra/container";
import { EditorDeTarefa, enderecoDasTarefas, RotinaCombinada, SEM_TAREFAS_V2 } from "@/modules/tarefas";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Tarefas · TaskBot" };

const ORDEM_DOS_PERIODOS: Record<DayPeriod, number> = { manha: 0, tarde: 1, noite: 2 };

const parametro = (valor: string | string[] | undefined) => (typeof valor === "string" && valor ? valor : undefined);

export default async function TarefasPage({ searchParams }: PageProps<"/tarefas">) {
  const { deps, responsavel } = await exigirResponsavel("/tarefas");
  if (!("tasksV2" in deps)) {
    return (
      <main className="pagina">
        <EstadoDaTela tipo="erro" titulo="Rotina combinada indisponível" texto={SEM_TAREFAS_V2} />
      </main>
    );
  }
  const busca = await searchParams;
  const filtros = { crianca: parametro(busca.crianca), periodo: parametro(busca.periodo) };
  const guardianId = responsavel.id;

  const criancas = (await deps.children.listByFamily(responsavel.familyId)).map((c) => ({ id: c.id, nome: c.name }));
  const posicao = new Map(criancas.map((c, i) => [c.id, i]));
  const todas = (await Promise.all(criancas.map((c) => listTasks(deps, { guardianId, childId: c.id })))).flat();
  const tarefas = todas
    .filter((t) => (!filtros.crianca || t.childId === filtros.crianca) && (!filtros.periodo || t.period === filtros.periodo))
    .sort(
      (a, b) =>
        posicao.get(a.childId)! - posicao.get(b.childId)! ||
        ORDEM_DOS_PERIODOS[a.period] - ORDEM_DOS_PERIODOS[b.period] ||
        (a.time ?? "99").localeCompare(b.time ?? "99") ||
        a.title.localeCompare(b.title, "pt-BR"),
    );

  // A versão vigente da série pedida; arquivada, apagada ou de outra família, o editor não abre
  const serie = parametro(busca.editar);
  let emEdicao: Task | undefined;
  if (serie) {
    const versao = await latestTaskVersion(deps, { guardianId, seriesId: serie }).catch((e: unknown) => {
      if (e instanceof DomainError) return undefined;
      throw e;
    });
    emEdicao = versao && !versao.archivedAt ? versao : undefined;
  }
  const corte = emEdicao ? await taskEditCutoff(deps, { guardianId, taskId: emEdicao.id }) : "hoje";
  const soHoje = emEdicao && corte === "hoje" ? await canEditOnlyToday(deps, { guardianId, taskId: emEdicao.id }) : false;
  const aberto = emEdicao || busca.nova === "1";

  return (
    <RotinaCombinada
      tarefas={tarefas}
      total={todas.length}
      criancas={criancas}
      filtros={filtros}
      selecionada={emEdicao?.seriesId}
      aviso={busca.salva === "hoje" ? "hoje" : busca.salva === "1" ? "salva" : busca.arquivada === "1" ? "arquivada" : undefined}
      editor={
        aberto && (
          <EditorDeTarefa
            key={emEdicao ? `${emEdicao.id}:${emEdicao.version}` : "nova"}
            tarefa={emEdicao}
            criancas={criancas}
            criancaInicial={filtros.crianca}
            corte={corte}
            soHoje={soHoje}
            voltar={enderecoDasTarefas(filtros)}
          />
        )
      }
    />
  );
}
