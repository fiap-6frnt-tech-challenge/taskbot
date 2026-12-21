import type { ChildId, FamilyId, GuardianId } from "./ids";
import type { InterfaceMode } from "./interface-mode";
import type { AccessibilityPreferences, GuardianPreferences } from "./preferences";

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
  /** Ausente: as padrão (`DEFAULT_GUARDIAN_PREFERENCES`). */
  preferences?: GuardianPreferences;
}

export const ROBOT_COLORS = ["lavanda", "aqua", "rosa", "pessego"] as const;
export type RobotColor = (typeof ROBOT_COLORS)[number];

export const CHILD_LIMITS = { nameMax: 60, robotNameMax: 20, schoolYearMax: 40, ageMax: 18 } as const;

/** Criança: perfil com PIN criado pelo responsável, sem conta própria. */
export interface Child {
  id: ChildId;
  familyId: FamilyId;
  name: string;
  birthDate: Date;
  /** Quando definido, o responsável fixou a interface e ela não segue a idade. */
  interfaceOverride?: InterfaceMode;
  preferences: AccessibilityPreferences;
  robotName: string;
  robotColor: RobotColor;
  schoolYear?: string;
  // O saldo vem do extrato (getBalance) e os pontos, das ocorrências (getSkillXp)
}
