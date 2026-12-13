import { childFieldErrors, fromIsoDate, isIsoDate, isValidPin, type Child, type ChildFields, type InterfaceMode, type RobotColor } from "@taskbot/domain";

export type CampoDaCrianca = "nome" | "nascimento" | "robo" | "cor" | "ano" | "pin";
export type ErrosDaCrianca = Partial<Record<CampoDaCrianca, string>>;

export const CORES: Record<RobotColor, string> = { lavanda: "Lavanda", rosa: "Rosa", aqua: "Aqua", pessego: "Pêssego" };

export const ANOS_ESCOLARES = [
  ...Array.from({ length: 5 }, (_, i) => `${i + 1}º ano · Fund. I`),
  ...Array.from({ length: 4 }, (_, i) => `${i + 6}º ano · Fund. II`),
  ...Array.from({ length: 3 }, (_, i) => `${i + 1}ª série · Ensino Médio`),
];

const MENSAGENS: Record<string, [CampoDaCrianca, string]> = {
  name: ["nome", "Escreva o nome ou apelido, com até 60 caracteres."],
  birthDate: ["nascimento", "Confira a data: o TaskBot vai até os 18 anos."],
  robotName: ["robo", "Dê um nome ao robô, com até 20 caracteres."],
  robotColor: ["cor", "Escolha a cor do robô."],
  schoolYear: ["ano", "Escolha o ano escolar na lista."],
  pin: ["pin", "Use 4 números."],
};

const traduzir = (campos: Record<string, unknown>): ErrosDaCrianca =>
  Object.fromEntries(Object.keys(campos).flatMap((campo) => (MENSAGENS[campo] ? [MENSAGENS[campo]] : [])));

export const errosDoDominio = (detalhes: Record<string, unknown> | undefined) => traduzir((detalhes?.fields ?? {}) as Record<string, unknown>);

export function errosDaCrianca(campos: ChildFields, hoje: string, opcoes: { anterior?: Child; pin?: string } = {}): ErrosDaCrianca {
  return {
    ...traduzir(childFieldErrors(campos, hoje, opcoes.anterior)),
    ...(opcoes.pin !== undefined && !isValidPin(opcoes.pin) ? traduzir({ pin: true }) : {}),
  };
}

export function lerCrianca(form: FormData, prefixo = ""): { campos: ChildFields; pin: string } {
  const texto = (campo: string) => {
    const valor = form.get(`${prefixo}${campo}`);
    return typeof valor === "string" ? valor.trim() : "";
  };
  const nascimento = texto("nascimento");
  const fixada = texto("interface");
  return {
    campos: {
      name: texto("nome"),
      birthDate: isIsoDate(nascimento) ? fromIsoDate(nascimento) : new Date(Number.NaN),
      interfaceOverride: lerInterface(fixada),
      robotName: texto("robo"),
      robotColor: texto("cor") as RobotColor,
      schoolYear: texto("ano") || undefined,
    },
    pin: texto("pin"),
  };
}

export const lerInterface = (valor: string): InterfaceMode | undefined => (valor === "atelie" || valor === "laboratorio" ? valor : undefined);
