import type { ChildId, FamilyId, GuardianId } from "./ids";
import type { InterfaceMode } from "./interface-mode";
import type { AccessibilityPreferences } from "./preferences";
import type { Skill } from "./skill";

export interface Family {
  id: FamilyId;
  name: string;
  timezone: string;
}

/** Responsável. Todos os responsáveis da família têm as mesmas permissões. */
export interface Guardian {
  id: GuardianId;
  familyId: FamilyId;
  name: string;
  email: string;
}

/** Criança: perfil com PIN criado pelo responsável, sem conta própria. */
export interface Child {
  id: ChildId;
  familyId: FamilyId;
  name: string;
  birthDate: Date;
  /** Quando definido, o responsável fixou a interface e ela não segue a idade. */
  interfaceOverride?: InterfaceMode;
  preferences: AccessibilityPreferences;
  /** Saldo de peças para a loja de trocas. */
  pieces: number;
  /** Evolução por habilidade. Só cresce, nunca regride. */
  skillXp: Record<Skill, number>;
}
