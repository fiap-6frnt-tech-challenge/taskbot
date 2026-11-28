/** Ateliê de Inventores (6–10 anos) ou Laboratório (11–18 anos). */
export type InterfaceMode = "atelie" | "laboratorio";

export function interfaceModeForAge(age: number): InterfaceMode {
  return age <= 10 ? "atelie" : "laboratorio";
}

export function ageOn(birthDate: Date, today: Date): number {
  let age = today.getFullYear() - birthDate.getFullYear();
  const beforeBirthday =
    today.getMonth() < birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate());
  if (beforeBirthday) age -= 1;
  return age;
}
