import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import c from "./comum.module.css";
import { cx } from "./cx";
import s from "./campos.module.css";

interface CampoBase {
  /** Sempre visível; o placeholder não substitui o rótulo. */
  rotulo: string;
  /** Ajuda ou, no campo desabilitado, o motivo. */
  dica?: string;
  /** Aparece com ícone e texto, não só com cor. */
  erro?: string;
}

/** Liga rótulo, dica e erro ao controle. */
function useCampo({ id, dica, erro }: { id?: string; dica?: string; erro?: string }) {
  const gerado = useId();
  const controle = id ?? gerado;
  const descricao = [dica && `${controle}-dica`, erro && `${controle}-erro`].filter(Boolean).join(" ");
  return { id: controle, "aria-describedby": descricao || undefined, "aria-invalid": erro ? true : undefined };
}

function Moldura({ id, rotulo, dica, erro, desabilitado, children }: CampoBase & { id: string; desabilitado?: boolean; children: ReactNode }) {
  return (
    <div className={cx(s.campo, desabilitado && s.desabilitado)}>
      <label htmlFor={id} className={s.rotulo}>
        {rotulo}
      </label>
      {children}
      {dica && (
        <p id={`${id}-dica`} className={s.dica}>
          {dica}
        </p>
      )}
      {erro && (
        <p id={`${id}-erro`} className={s.erro}>
          <span aria-hidden="true">⚠</span> {erro}
        </p>
      )}
    </div>
  );
}

export type CampoTextoProps = CampoBase & InputHTMLAttributes<HTMLInputElement>;

export function CampoTexto({ rotulo, dica, erro, id, className, ...props }: CampoTextoProps) {
  const ligacao = useCampo({ id, dica, erro });
  return (
    <Moldura id={ligacao.id} rotulo={rotulo} dica={dica} erro={erro} desabilitado={props.disabled}>
      <input {...props} {...ligacao} className={cx(s.controle, c.foco, className)} />
    </Moldura>
  );
}

export type AreaDeTextoProps = CampoBase & TextareaHTMLAttributes<HTMLTextAreaElement>;

export function AreaDeTexto({ rotulo, dica, erro, id, className, rows = 4, ...props }: AreaDeTextoProps) {
  const ligacao = useCampo({ id, dica, erro });
  return (
    <Moldura id={ligacao.id} rotulo={rotulo} dica={dica} erro={erro} desabilitado={props.disabled}>
      <textarea {...props} {...ligacao} rows={rows} className={cx(s.controle, s.area, c.foco, className)} />
    </Moldura>
  );
}

export type SelecaoProps = CampoBase & SelectHTMLAttributes<HTMLSelectElement>;

/** Seleção nativa: teclado, leitor de tela e celular já funcionam. */
export function Selecao({ rotulo, dica, erro, id, className, children, ...props }: SelecaoProps) {
  const ligacao = useCampo({ id, dica, erro });
  return (
    <Moldura id={ligacao.id} rotulo={rotulo} dica={dica} erro={erro} desabilitado={props.disabled}>
      <select {...props} {...ligacao} className={cx(s.controle, s.selecao, c.foco, className)}>
        {children}
      </select>
    </Moldura>
  );
}

export type MarcavelProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { rotulo: string; descricao?: string };

function Marcavel({ tipo, rotulo, descricao, className, ...props }: MarcavelProps & { tipo: "checkbox" | "radio" }) {
  return (
    <label className={cx(s.marcavel, props.disabled && s.desabilitado, className)}>
      <input {...props} type={tipo} className={cx(s.marca, c.foco)} />
      <span>
        <span className={s.rotuloMarcavel}>{rotulo}</span>
        {descricao && <span className={s.dica}>{descricao}</span>}
      </span>
    </label>
  );
}

export function CaixaDeSelecao(props: MarcavelProps) {
  return <Marcavel {...props} tipo="checkbox" />;
}

/** Use várias com o mesmo `name`, dentro de um `<fieldset>` com `<legend>`. */
export function Opcao(props: MarcavelProps) {
  return <Marcavel {...props} tipo="radio" />;
}

export interface AlternadorSegmentadoProps<T extends string> {
  legenda: string;
  /** 2 a 4 opções. */
  opcoes: readonly { valor: T; rotulo: string }[];
  valor: T;
  onMudar: (valor: T) => void;
  /** Esconde a legenda na tela; o leitor de tela continua lendo. */
  ocultarLegenda?: boolean;
}

/** Grupo de rádio com cara de segmentos: Tab entra no grupo e as setas trocam a opção. */
export function AlternadorSegmentado<T extends string>({ legenda, opcoes, valor, onMudar, ocultarLegenda }: AlternadorSegmentadoProps<T>) {
  const nome = useId();
  return (
    <fieldset className={s.grupo}>
      <legend className={cx(s.rotulo, ocultarLegenda && c.oculto)}>{legenda}</legend>
      <div className={s.segmentos}>
        {opcoes.map((opcao) => (
          <label key={opcao.valor} className={s.segmento}>
            <input
              type="radio"
              name={nome}
              value={opcao.valor}
              checked={opcao.valor === valor}
              onChange={() => onMudar(opcao.valor)}
              className={c.oculto}
            />
            <span className={s.segmentoRotulo}>{opcao.rotulo}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export type ControleDeslizanteProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value"> & {
  rotulo: string;
  valor: number;
  /** Texto do valor na tela e no leitor (ex.: "15 min"). */
  formatar?: (valor: number) => string;
};

export function ControleDeslizante({ rotulo, valor, formatar = String, id, className, ...props }: ControleDeslizanteProps) {
  const gerado = useId();
  const controle = id ?? gerado;
  const texto = formatar(valor);
  return (
    <div className={s.campo}>
      <div className={s.cabecalho}>
        <label htmlFor={controle} className={s.rotulo}>
          {rotulo}
        </label>
        <output htmlFor={controle} className={s.valor}>
          {texto}
        </output>
      </div>
      <input {...props} id={controle} type="range" value={valor} aria-valuetext={texto} className={cx(s.deslizante, c.foco, className)} />
    </div>
  );
}
