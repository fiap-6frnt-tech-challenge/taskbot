"use client";

import { useId, useState } from "react";
import { ageOn, fromIsoDate, interfaceModeForAge, isIsoDate, isValidPin, ROBOT_COLORS, toIsoDate, type ChildFields, type RobotColor } from "@taskbot/domain";
import { AlternadorSegmentado, CampoDePin, CampoTexto, Mascote, Selecao } from "@taskbot/ui";
import { INTERFACES } from "@/shared/textos";
import { ANOS_ESCOLARES, CORES, type ErrosDaCrianca } from "./formulario";
import s from "./crianca.module.css";

type Interface = "automatica" | "atelie" | "laboratorio";

const OPCOES_DE_INTERFACE = [
  { valor: "automatica", rotulo: "Automática" },
  { valor: "atelie", rotulo: "Ateliê" },
  { valor: "laboratorio", rotulo: "Laboratório" },
] as const;

export interface CamposDaCriancaProps {
  /** No fuso da família: limita a data de nascimento e calcula a interface. */
  hoje: string;
  prefixo?: string;
  crianca?: ChildFields;
  erros?: ErrosDaCrianca;
  comInterface?: boolean;
  comPin?: boolean;
  onRobo?: (cor: RobotColor) => void;
}

export function CamposDaCrianca({ hoje, prefixo = "", crianca, erros = {}, comInterface, comPin, onRobo }: CamposDaCriancaProps) {
  const [nome, setNome] = useState(crianca?.name ?? "");
  const [nascimento, setNascimento] = useState(crianca ? toIsoDate(crianca.birthDate) : "");
  const [interfaceEscolhida, setInterface] = useState<Interface>(crianca?.interfaceOverride ?? "automatica");
  const [pin, setPin] = useState("");
  const valida = isIsoDate(nascimento) && nascimento <= hoje;
  const pelaIdade = valida ? interfaceModeForAge(ageOn(fromIsoDate(nascimento), fromIsoDate(hoje))) : undefined;
  const anoFora = crianca?.schoolYear && !ANOS_ESCOLARES.includes(crianca.schoolYear) ? crianca.schoolYear : undefined;

  return (
    <div className={s.campos}>
      <div className={s.linha}>
        <CampoTexto
          rotulo="Nome ou apelido"
          name={`${prefixo}nome`}
          autoComplete="off"
          required
          maxLength={60}
          value={nome}
          onChange={(e) => setNome(e.currentTarget.value)}
          erro={erros.nome}
        />
        <CampoTexto
          rotulo="Data de nascimento"
          name={`${prefixo}nascimento`}
          type="date"
          required
          max={hoje}
          value={nascimento}
          onChange={(e) => setNascimento(e.currentTarget.value)}
          erro={erros.nascimento}
        />
        <CampoTexto
          rotulo="Nome do robô"
          name={`${prefixo}robo`}
          autoComplete="off"
          required
          maxLength={20}
          placeholder="Ex.: Pipoca"
          defaultValue={crianca?.robotName}
          erro={erros.robo}
        />
      </div>
      <div className={s.linha}>
        <CorDoRobo nome={`${prefixo}cor`} inicial={crianca?.robotColor ?? "lavanda"} erro={erros.cor} onMudar={onRobo} />
        <Selecao rotulo="Ano escolar (opcional)" name={`${prefixo}ano`} defaultValue={crianca?.schoolYear ?? ""} erro={erros.ano}>
          <option value="">Não informar</option>
          {anoFora && <option value={anoFora}>{anoFora}</option>}
          {ANOS_ESCOLARES.map((ano) => (
            <option key={ano} value={ano}>
              {ano}
            </option>
          ))}
        </Selecao>
      </div>
      {comInterface && (
        <div className={s.interface}>
          <input type="hidden" name={`${prefixo}interface`} value={interfaceEscolhida} />
          <AlternadorSegmentado legenda="Interface" opcoes={OPCOES_DE_INTERFACE} valor={interfaceEscolhida} onMudar={setInterface} />
          <p className={s.nota} aria-live="polite">
            {interfaceEscolhida !== "automatica" && "Fixada por você. Dá para mudar depois em Família."}
            {interfaceEscolhida === "automatica" && (pelaIdade ? `Pela idade: ${INTERFACES[pelaIdade]}` : "Segue a idade: Ateliê até 10 anos, Laboratório a partir de 11.")}
          </p>
        </div>
      )}
      {comPin && (
        <CampoDePin
          rotulo={nome.trim() ? `PIN de ${nome.trim()}` : "PIN da criança"}
          dica="4 números que ela vai digitar para entrar. Sem e-mail e sem senha para a criança."
          name={`${prefixo}pin`}
          valor={pin}
          onMudar={setPin}
          erro={isValidPin(pin) ? undefined : erros.pin}
        />
      )}
    </div>
  );
}

function CorDoRobo({ nome, inicial, erro, onMudar }: { nome: string; inicial: RobotColor; erro?: string; onMudar?: (cor: RobotColor) => void }) {
  const id = useId();
  return (
    <fieldset className={s.cores} aria-describedby={erro ? `${id}-erro` : undefined}>
      <legend className={s.legenda}>Cor do robô</legend>
      <div className={s.opcoesDeCor}>
        {ROBOT_COLORS.map((cor) => (
          <label key={cor} className={s.cor}>
            <input type="radio" name={nome} value={cor} defaultChecked={cor === inicial} onChange={() => onMudar?.(cor)} className={s.oculto} />
            <span className={s.amostra}>
              <span aria-hidden="true">
                <Mascote expressao="feliz" tamanho={40} cor={cor} />
              </span>
              {CORES[cor]}
            </span>
          </label>
        ))}
      </div>
      {erro && (
        <p id={`${id}-erro`} className={s.erro}>
          {erro}
        </p>
      )}
    </fieldset>
  );
}
