import type { Metadata } from "next";
import { PoliticaDePrivacidade } from "@/modules/acesso";

export const metadata: Metadata = { title: "Política de privacidade · TaskBot" };

export default function PrivacidadePage() {
  return <PoliticaDePrivacidade />;
}
