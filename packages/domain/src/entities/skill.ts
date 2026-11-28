/** As quatro habilidades que o robô evolui. */
export const SKILLS = ["estudos", "organizacao", "autocuidado", "casa"] as const;
export type Skill = (typeof SKILLS)[number];
