"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import { onlyTodayChanges, type EditScope, type Task, type TaskFields } from "@taskbot/domain";
import { AreaDeTexto, Botao, CaixaDeSelecao, CampoTexto, classesDoBotao, Dialogo, Opcao, Selecao } from "@taskbot/ui";
import { HABILIDADES } from "@/shared/textos";
import { arquivarTarefa, salvarTarefa } from "./acoes";
import { DIAS, ICONES_DE_TAREFA, lerTarefa, PERIODOS, type EstadoDoEditor } from "./formulario";
import s from "./tarefas.module.css";

export interface EditorDeTarefaProps {
  /** A versão vigente, ou nada para "Nova tarefa". */
  tarefa?: Task;
  criancas: { id: string; nome: string }[];
  /** Criança já escolhida no filtro, para a tarefa nova. */
  criancaInicial?: string;
  /** A partir de quando a mudança vale (`taskEditCutoff`). */
  corte: "hoje" | "comecou" | "excecao";
  /** A de hoje ainda pode mudar sozinha (`canEditOnlyToday`). */
  soHoje: boolean;
  /** Para onde "Cancelar" volta, com os filtros. */
  voltar: string;
}

function MensagemDoGrupo({ id, erro }: { id: string; erro?: string }) {
  if (!erro) return null;
  return (
    <p id={id} className={s.erroDoGrupo}>
      <span aria-hidden="true" className={s.iconeErro} />
      {erro}
    </p>
  );
}

/** Painel "Editar tarefa" do Figma. Quem valida é o domínio; o erro volta para perto do campo. */
export function EditorDeTarefa({ tarefa, criancas, criancaInicial, corte, soHoje, voltar }: EditorDeTarefaProps) {
  const [estado, acao, enviando] = useActionState<EstadoDoEditor, FormData>(salvarTarefa, {});
  const [estadoArquivo, acaoArquivar, arquivando] = useActionState<EstadoDoEditor, FormData>(arquivarTarefa, {});
  const v: Partial<TaskFields> = tarefa ?? {};
  const [repeticao, setRepeticao] = useState(v.recurrence?.kind === "uma_vez" ? "uma_vez" : "semanal");
  const [euEscolho, setEuEscolho] = useState(Boolean(v.choices));
  const [confirmarArquivo, setConfirmarArquivo] = useState(false);
  const [escopo, setEscopo] = useState<EditScope>("daqui_para_frente");
  // A mudança mexe em criança, categoria, recorrência, confirmação, ordem ou opções: o "Só hoje" não grava esses campos
  const [mudaFixos, setMudaFixos] = useState(false);
  const aplicaSoHoje = soHoje && !mudaFixos && escopo === "so_hoje";
  const painel = useRef<HTMLElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const formulario = useRef<HTMLFormElement>(null);
  const id = useId();
  const erros = estado.erros ?? {};
  const nomeDaCrianca = criancas.find((c) => c.id === tarefa?.childId)?.nome ?? "A criança";

  useEffect(() => {
    if (!matchMedia("(min-width: 1200px)").matches) painel.current?.scrollIntoView({ block: "start" });
    titulo.current?.focus({ preventScroll: true });
  }, [tarefa?.id]);
  // Depois do erro, o foco vai para o primeiro campo marcado
  useEffect(() => {
    formulario.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalido] input')?.focus();
  }, [estado]);

  const dias = v.recurrence?.kind === "semanal" ? v.recurrence.weekdays : v.recurrence?.kind === "diaria" ? DIAS.map((d) => d.valor) : [];
  // A versão que a pessoa abriu (para o conflito) e a lista com os filtros (para voltar depois de salvar)
  const ocultos = (
    <>
      <input type="hidden" name="voltar" value={voltar} />
      {tarefa && (
        <>
          <input type="hidden" name="tarefa" value={tarefa.id} />
          <input type="hidden" name="serie" value={tarefa.seriesId} />
          <input type="hidden" name="versao" value={tarefa.version} />
        </>
      )}
    </>
  );
  const { erro: falha, conflito } = estado;
  // Ícone gravado fora da lista (dado antigo): continua como opção, para salvar não trocar sem ninguém pedir
  const iconeFora = v.icon && !ICONES_DE_TAREFA.some((i) => i.nome === v.icon) ? v.icon : null;

  return (
    <section ref={painel} className={`cartao ${s.editor}`} aria-labelledby={`${id}-titulo`}>
      <h2 id={`${id}-titulo`} ref={titulo} tabIndex={-1} className={s.tituloDoEditor}>
        {tarefa ? "Editar tarefa" : "Nova tarefa"}
      </h2>
      {/* Envio pelo onSubmit, não por `action`: assim o React não reseta o formulário depois do erro
          (o reset volta as <select> ao valor da montagem) e o que a pessoa preencheu fica na tela */}
      <form
        ref={formulario}
        onSubmit={(e) => {
          e.preventDefault();
          const dados = new FormData(e.currentTarget);
          startTransition(() => acao(dados));
        }}
        onChange={
          tarefa && soHoje
            ? (e) => setMudaFixos(onlyTodayChanges(tarefa, lerTarefa(new FormData(e.currentTarget), tarefa.familyId, tarefa)) === null)
            : undefined
        }
        className={s.formulario}
        aria-busy={enviando || undefined}
        noValidate
      >
        {ocultos}
        <CampoTexto rotulo="Título" name="titulo" required maxLength={60} defaultValue={v.title} erro={erros.titulo} />
        <div className={s.linha3}>
          <Selecao rotulo="Ícone" name="icone" required defaultValue={v.icon ?? ""} erro={erros.icone}>
            <option value="" disabled>
              Escolha
            </option>
            {iconeFora && <option value={iconeFora}>{iconeFora}</option>}
            {ICONES_DE_TAREFA.map((i) => (
              <option key={i.nome} value={i.nome}>
                {i.rotulo}
              </option>
            ))}
          </Selecao>
          <Selecao rotulo="Criança" name="crianca" required defaultValue={v.childId ?? criancaInicial ?? criancas[0]?.id} erro={erros.crianca}>
            {criancas.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </Selecao>
          <Selecao rotulo="Categoria" name="habilidade" required defaultValue={v.skill ?? ""} erro={erros.habilidade}>
            <option value="" disabled>
              Escolha
            </option>
            {Object.entries(HABILIDADES).map(([valor, nome]) => (
              <option key={valor} value={valor}>
                {nome}
              </option>
            ))}
          </Selecao>
        </div>
        <div className={s.linha4}>
          <Selecao rotulo="Período" name="periodo" required defaultValue={v.period ?? "manha"} erro={erros.periodo}>
            {Object.entries(PERIODOS).map(([valor, nome]) => (
              <option key={valor} value={valor}>
                {nome}
              </option>
            ))}
          </Selecao>
          <CampoTexto rotulo="Horário" name="horario" type="time" defaultValue={v.time ?? ""} erro={erros.horario} dica="Opcional" />
          <CampoTexto
            rotulo="Minutos"
            name="minutos"
            type="number"
            inputMode="numeric"
            min={1}
            max={120}
            defaultValue={v.durationMinutes ?? ""}
            erro={erros.minutos}
            dica="Opcional"
          />
          <CampoTexto
            rotulo="Peças"
            name="pecas"
            type="number"
            inputMode="numeric"
            required
            min={1}
            max={10}
            defaultValue={v.pieces || ""}
            erro={erros.pecas}
            dica="De 1 a 10"
          />
        </div>

        <fieldset className={s.grupo} aria-describedby={erros.recorrencia ? `${id}-recorrencia` : undefined} data-invalido={erros.recorrencia ? "" : undefined}>
          <legend className={s.legenda}>Recorrência</legend>
          <div className={s.opcoesEmLinha}>
            <Opcao name="repeticao" value="semanal" rotulo="Dias da semana" defaultChecked={repeticao === "semanal"} onChange={() => setRepeticao("semanal")} />
            <Opcao name="repeticao" value="uma_vez" rotulo="Uma vez" defaultChecked={repeticao === "uma_vez"} onChange={() => setRepeticao("uma_vez")} />
          </div>
          {repeticao === "semanal" ? (
            <div className={s.dias}>
              {DIAS.map((d) => (
                <CaixaDeSelecao key={d.valor} name="dias" value={d.valor} rotulo={d.rotulo} defaultChecked={dias.includes(d.valor)} />
              ))}
            </div>
          ) : (
            <CampoTexto rotulo="Data" name="data" type="date" defaultValue={v.recurrence?.kind === "uma_vez" ? v.recurrence.date : ""} />
          )}
          <MensagemDoGrupo id={`${id}-recorrencia`} erro={erros.recorrencia} />
        </fieldset>

        <fieldset className={s.grupo} aria-describedby={erros.confirmacao ? `${id}-confirmacao` : undefined} data-invalido={erros.confirmacao ? "" : undefined}>
          <legend className={s.legenda}>Nível de confirmação</legend>
          <div className={s.opcoesEmLinha}>
            <Opcao name="confirmacao" value="automatica" rotulo="Automática" defaultChecked={v.confirmation === "automatica"} />
            <Opcao name="confirmacao" value="responsavel" rotulo="Responsável confirma" defaultChecked={v.confirmation !== "automatica"} />
          </div>
          <MensagemDoGrupo id={`${id}-confirmacao`} erro={erros.confirmacao} />
        </fieldset>

        <CaixaDeSelecao
          name="euEscolho"
          value="sim"
          rotulo="Eu escolho"
          descricao="A criança escolhe 1 de 3 opções. Tarefa com opções não tem etapas."
          defaultChecked={euEscolho}
          onChange={(e) => setEuEscolho(e.currentTarget.checked)}
        />
        {euEscolho ? (
          <fieldset className={s.grupo} aria-describedby={erros.opcoes ? `${id}-opcoes` : undefined} data-invalido={erros.opcoes ? "" : undefined}>
            <legend className={s.legenda}>Opções</legend>
            {[0, 1, 2].map((i) => (
              <div key={i} className={s.linha3}>
                <CampoTexto rotulo={`Opção ${i + 1}`} name={`opcao${i}Titulo`} maxLength={40} defaultValue={v.choices?.[i]?.title} />
                <Selecao rotulo={`Ícone da opção ${i + 1}`} name={`opcao${i}Icone`} defaultValue={v.choices?.[i]?.icon ?? ""}>
                  <option value="" disabled>
                    Escolha
                  </option>
                  {ICONES_DE_TAREFA.map((icone) => (
                    <option key={icone.nome} value={icone.nome}>
                      {icone.rotulo}
                    </option>
                  ))}
                </Selecao>
                <CampoTexto rotulo={`Dica da opção ${i + 1}`} name={`opcao${i}Dica`} maxLength={40} defaultValue={v.choices?.[i]?.hint} dica="Ex.: 15 min · na mesa da sala" />
              </div>
            ))}
            <MensagemDoGrupo id={`${id}-opcoes`} erro={erros.opcoes} />
          </fieldset>
        ) : (
          <AreaDeTexto
            rotulo="Etapas (uma por linha)"
            name="etapas"
            rows={5}
            defaultValue={v.steps?.map((e) => e.title).join("\n")}
            erro={erros.etapas}
            dica="Opcional, até 10"
          />
        )}
        <CaixaDeSelecao name="ordemLivre" value="sim" rotulo="A criança escolhe a ordem" defaultChecked={v.freeOrder} />

        {tarefa && tarefa.recurrence.kind !== "uma_vez" && soHoje && (
          <div className={s.escopo}>
            <fieldset className={s.grupo} aria-describedby={`${id}-escopo`}>
              <legend className={s.legenda}>Essa tarefa se repete. Aplicar a mudança em:</legend>
              <div className={s.opcoesEmColuna}>
                <Opcao name="escopo" value="so_hoje" rotulo="Só hoje" checked={aplicaSoHoje} disabled={mudaFixos} onChange={() => setEscopo("so_hoje")} />
                <Opcao
                  name="escopo"
                  value="daqui_para_frente"
                  rotulo="Daqui para frente"
                  checked={!aplicaSoHoje}
                  onChange={() => setEscopo("daqui_para_frente")}
                />
              </div>
            </fieldset>
            <p id={`${id}-escopo`} className={s.escopoNota} aria-live="polite">
              {mudaFixos && "Criança, categoria, recorrência, confirmação, ordem e opções só mudam daqui para frente. "}
              Os dias anteriores ficam como estão.
            </p>
          </div>
        )}
        {tarefa && tarefa.recurrence.kind !== "uma_vez" && !soHoje && (
          <div className={s.escopo}>
            <p className={s.escopoTitulo}>Essa tarefa se repete. A mudança vale daqui para frente.</p>
            {corte === "comecou" && <p>{nomeDaCrianca} já começou a de hoje, então a mudança vale a partir de amanhã.</p>}
            {corte === "excecao" && <p>A de hoje foi adiada, cancelada ou alterada, então a mudança vale a partir de amanhã.</p>}
            <p className={s.escopoNota}>Os dias anteriores ficam como estão.</p>
          </div>
        )}

        {falha && (
          <p role="alert" className={s.falha}>
            {falha}
          </p>
        )}
        {conflito && (
          <p role="alert" className={s.falha}>
            {conflito.mensagem} <Link href={conflito.recarregar}>Recarregar</Link>
          </p>
        )}
        <div className={s.acoes}>
          <Botao type="submit" carregando={enviando}>
            {enviando ? "Salvando…" : "Salvar"}
          </Botao>
          <Link href={voltar} className={classesDoBotao("fantasma")}>
            Cancelar
          </Link>
          {tarefa && (
            <Botao estilo="fantasma" className={s.arquivar} onClick={() => setConfirmarArquivo(true)}>
              Arquivar
            </Botao>
          )}
        </div>
      </form>

      {tarefa && (
        <Dialogo
          aberto={confirmarArquivo}
          onFechar={() => setConfirmarArquivo(false)}
          titulo={`Arquivar “${tarefa.title}”?`}
          acoes={
            <>
              <Botao estilo="neutro" onClick={() => setConfirmarArquivo(false)}>
                Cancelar
              </Botao>
              <form action={acaoArquivar} className={s.formDoDialogo}>
                {ocultos}
                <Botao type="submit" carregando={arquivando}>
                  {arquivando ? "Arquivando…" : "Arquivar"}
                </Botao>
              </form>
            </>
          }
        >
          <p>
            Ela sai da rotina a partir de {corte === "hoje" ? "hoje" : "amanhã"}. Nada é apagado: o que já foi feito continua no histórico, e o que
            está na fila ainda pode ser confirmado.
          </p>
          {(estadoArquivo.erro || estadoArquivo.conflito) && (
            <p role="alert" className={s.falha}>
              {estadoArquivo.erro ?? estadoArquivo.conflito?.mensagem}{" "}
              {estadoArquivo.conflito && <Link href={estadoArquivo.conflito.recarregar}>Recarregar</Link>}
            </p>
          )}
        </Dialogo>
      )}
    </section>
  );
}
