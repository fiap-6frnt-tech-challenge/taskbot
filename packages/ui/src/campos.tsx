import { useId, type CSSProperties, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cx } from "./cx";
import s from "./campos.module.css";

interface CampoBase {
  /** Sempre visível; o placeholder não substitui o rótulo. */
  rotulo: string;
  /** Mensagem de ajuda ou, no campo desabilitado, o motivo. */
  dica?: string;
  /** Aparece com ícone e texto, não só com cor. Substitui a dica. */
  erro?: string;
}

/** Liga rótulo e mensagem ao controle. */
function useCampo({ id, dica, erro }: { id?: string; dica?: string; erro?: string }) {
  const gerado = useId();
  const controle = id ?? gerado;
  return {
    id: controle,
    "aria-describedby": erro || dica ? `${controle}-mensagem` : undefined,
    "aria-invalid": erro ? true : undefined,
  };
}

function Moldura({ id, rotulo, dica, erro, children }: CampoBase & { id: string; children: ReactNode }) {
  return (
    <div className={s.campo}>
      <label htmlFor={id} className={s.rotulo}>
        {rotulo}
      </label>
      {children}
      {erro ? (
        <p id={`${id}-mensagem`} className={cx(s.mensagem, s.erro)}>
          <span aria-hidden="true" className={s.iconeErro} />
          {erro}
        </p>
      ) : (
        dica && (
          <p id={`${id}-mensagem`} className={s.mensagem}>
            {dica}
          </p>
        )
      )}
    </div>
  );
}

export type CampoTextoProps = CampoBase & InputHTMLAttributes<HTMLInputElement>;

export function CampoTexto({ rotulo, dica, erro, id, className, ...props }: CampoTextoProps) {
  const ligacao = useCampo({ id, dica, erro });
  return (
    <Moldura id={ligacao.id} rotulo={rotulo} dica={dica} erro={erro}>
      <input {...props} {...ligacao} className={cx(s.caixa, className)} />
    </Moldura>
  );
}

export type AreaDeTextoProps = CampoBase & TextareaHTMLAttributes<HTMLTextAreaElement>;

export function AreaDeTexto({ rotulo, dica, erro, id, className, rows = 4, ...props }: AreaDeTextoProps) {
  const ligacao = useCampo({ id, dica, erro });
  return (
    <Moldura id={ligacao.id} rotulo={rotulo} dica={dica} erro={erro}>
      <textarea {...props} {...ligacao} rows={rows} className={cx(s.caixa, s.area, className)} />
    </Moldura>
  );
}

export type SelecaoProps = CampoBase & SelectHTMLAttributes<HTMLSelectElement>;

/** Seleção nativa (lista de opções do sistema), com a seta ▾ do Figma. */
export function Selecao({ rotulo, dica, erro, id, className, children, ...props }: SelecaoProps) {
  const ligacao = useCampo({ id, dica, erro });
  return (
    <Moldura id={ligacao.id} rotulo={rotulo} dica={dica} erro={erro}>
      <span className={s.selecao}>
        <select {...props} {...ligacao} className={cx(s.caixa, className)}>
          {children}
        </select>
      </span>
    </Moldura>
  );
}

export type MarcavelProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { rotulo: string; descricao?: string };

function Marcavel({ tipo, rotulo, descricao, className, ...props }: MarcavelProps & { tipo: "checkbox" | "radio" }) {
  return (
    <label className={cx(s.marcavel, props.disabled && s.marcavelDesabilitado, className)}>
      <input {...props} type={tipo} className={cx(s.marcador, tipo === "radio" && s.opcao)} />
      <span>
        {rotulo}
        {descricao && <span className={s.descricao}>{descricao}</span>}
      </span>
    </label>
  );
}

/** Marcada com ✓, não só com cor. */
export function CaixaDeSelecao(props: MarcavelProps) {
  return <Marcavel {...props} tipo="checkbox" />;
}

/** Marcada com ponto. Use várias com o mesmo `name`, dentro de um `<fieldset>` com `<legend>`. */
export function Opcao(props: MarcavelProps) {
  return <Marcavel {...props} tipo="radio" />;
}

export interface AlternadorSegmentadoProps<T extends string> {
  legenda: string;
  /** 2 a 4 opções. */
  opcoes: readonly { valor: T; rotulo: string }[];
  valor: T;
  onMudar: (valor: T) => void;
  descricao?: string;
  /** Esconde a legenda na tela quando o texto ao lado já explica; o leitor de tela continua lendo. */
  ocultarLegenda?: boolean;
  compacto?: boolean;
  /** Trava o grupo inteiro (o `fieldset` desabilita os rádios); diga ao lado o motivo. */
  desabilitado?: boolean;
}

/** Grupo de rádio com cara de segmentos (Figma: Preferências). Tab entra no grupo e as setas trocam a opção. */
export function AlternadorSegmentado<T extends string>({ legenda, descricao, opcoes, valor, onMudar, ocultarLegenda, compacto, desabilitado }: AlternadorSegmentadoProps<T>) {
  const nome = useId();
  return (
    <fieldset className={s.grupo} disabled={desabilitado}>
      <legend className={cx(s.rotuloPreferencia, ocultarLegenda && s.oculto)}>
        {legenda}
        {descricao && <span className={s.descricao}>{descricao}</span>}
      </legend>
      <div className={cx(s.segmentos, compacto && s.compactos)}>
        {opcoes.map((opcao) => (
          <label key={opcao.valor} className={s.segmento}>
            <input
              type="radio"
              name={nome}
              value={opcao.valor}
              checked={opcao.valor === valor}
              onChange={() => onMudar(opcao.valor)}
              className={s.oculto}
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
  descricao?: string;
  valor: number;
  /** Texto do valor na tela e no leitor (ex.: "70%"). */
  formatar?: (valor: number) => string;
};

/** Trilho de 6 px, parte cheia na marca e pegador branco com contorno (Figma: Preferências › Volume do app). */
export function ControleDeslizante({ rotulo, descricao, valor, formatar = String, id, className, min = 0, max = 100, ...props }: ControleDeslizanteProps) {
  const gerado = useId();
  const controle = id ?? gerado;
  const texto = formatar(valor);
  const cheio = ((valor - Number(min)) / (Number(max) - Number(min))) * 100;
  return (
    <div className={s.campo}>
      <label htmlFor={controle} className={s.rotuloPreferencia}>
        {rotulo}
        {descricao && <span className={s.descricao}>{descricao}</span>}
      </label>
      <div className={s.deslizanteLinha}>
        <input
          {...props}
          id={controle}
          type="range"
          min={min}
          max={max}
          value={valor}
          aria-valuetext={texto}
          className={cx(s.deslizante, className)}
          style={{ "--cheio": `${cheio}%` } as CSSProperties}
        />
        <output htmlFor={controle} className={s.valor}>
          {texto}
        </output>
      </div>
    </div>
  );
}
