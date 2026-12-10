import type { TodayBoard, TodayItem } from "@taskbot/domain";
import { EstadoDaTela, LinhaDeTarefa } from "@taskbot/ui";
import { confirmarTarefa, desfazerExcecao, hojeNao } from "./acoes";
import { AdiarTarefa, BotaoDeEnvio } from "./envio";
import { detalheDaLinha, diaCurto, iconeDaLinha, opcaoDeData, statusDaLinha } from "./textos";
import s from "./painel.module.css";

function Ocultos({ item, crianca }: { item: TodayItem; crianca: string }) {
  return (
    <>
      <input type="hidden" name="tarefa" value={item.task.id} />
      <input type="hidden" name="data" value={item.date} />
      <input type="hidden" name="crianca" value={crianca} />
    </>
  );
}

function Acoes({ item, crianca }: { item: TodayItem; crianca: string }) {
  const titulo = item.task.title;
  if (item.situation === "aguardando" && item.occurrence) {
    return (
      <form action={confirmarTarefa}>
        <input type="hidden" name="ocorrencia" value={item.occurrence.id} />
        <input type="hidden" name="ajuda" value={item.helpRequested ? "sim" : "nao"} />
        <input type="hidden" name="crianca" value={crianca} />
        <BotaoDeEnvio tamanho="mini" pendente="Confirmando…" aria-label={`Confirmar: ${titulo}`}>
          Confirmar
        </BotaoDeEnvio>
      </form>
    );
  }
  if (item.canRestore) {
    return (
      <form action={desfazerExcecao}>
        <Ocultos item={item} crianca={crianca} />
        <BotaoDeEnvio estilo="fantasma" tamanho="mini" pendente="Desfazendo…" aria-label={`Desfazer: ${titulo}`}>
          Desfazer
        </BotaoDeEnvio>
      </form>
    );
  }
  if (!item.canChange) return null;
  return (
    <>
      <AdiarTarefa
        titulo={titulo}
        tarefa={item.task.id}
        data={item.date}
        crianca={crianca}
        opcoes={item.postponeTargets.map((d) => ({ valor: d, rotulo: opcaoDeData(d) }))}
      />
      <form action={hojeNao}>
        <Ocultos item={item} crianca={crianca} />
        <BotaoDeEnvio estilo="fantasma" tamanho="mini" pendente="Salvando…" aria-label={`Hoje não: ${titulo}`}>
          Hoje não
        </BotaoDeEnvio>
      </form>
    </>
  );
}

export function HojeDaCrianca({ nome, crianca, hoje }: { nome: string; crianca: string; hoje: TodayBoard }) {
  return (
    <section className={`cartao ${s.cartao}`} aria-labelledby="hoje-titulo">
      <h2 id="hoje-titulo" className={s.tituloDoCartao}>
        Hoje, {nome}
      </h2>
      {hoje.items.length === 0 ? (
        <EstadoDaTela tipo="sem_itens" titulo="Nenhuma tarefa hoje" texto="Quando houver tarefas para hoje, elas aparecem aqui." />
      ) : (
        <ul className={s.linhas}>
          {hoje.items.map((item) => (
            <li key={`${item.task.id}:${item.date}`}>
              <LinhaDeTarefa
                titulo={item.task.title}
                icone={iconeDaLinha(item)}
                detalhe={detalheDaLinha(item, hoje.date)}
                status={statusDaLinha(item)}
                textoDoStatus={item.postponedTo ? `Adiada para ${diaCurto(item.postponedTo, hoje.date)}` : undefined}
                acoes={<Acoes item={item} crianca={crianca} />}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
