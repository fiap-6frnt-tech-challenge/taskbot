import type { Metadata } from "next";
import { Atkinson_Hyperlegible, Baloo_2, Inter, Nunito, Outfit, Space_Grotesk } from "next/font/google";
import { toCss } from "@taskbot/design-tokens";
import "./globals.css";

// Fontes por área: Ateliê (Baloo 2 + Nunito), Laboratório (Space Grotesk + Outfit), Pais (Inter)
const baloo = Baloo_2({ subsets: ["latin"], variable: "--f-baloo-2" });
const nunito = Nunito({ subsets: ["latin"], variable: "--f-nunito" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--f-space-grotesk" });
const outfit = Outfit({ subsets: ["latin"], variable: "--f-outfit" });
const inter = Inter({ subsets: ["latin"], variable: "--f-inter" });
const atkinson = Atkinson_Hyperlegible({ subsets: ["latin"], weight: ["400", "700"], variable: "--f-atkinson-hyperlegible" });

const fontClasses = [baloo, nunito, spaceGrotesk, outfit, inter, atkinson].map((f) => f.variable).join(" ");

// "Baloo 2" → var(--f-baloo-2), usando as fontes otimizadas pelo next/font
const tokensCss = toCss((family) => `var(--f-${family.toLowerCase().replace(/\s+/g, "-")})`);

export const metadata: Metadata = {
  title: "TaskBot",
  description: "Rotina, autonomia e agenda escolar para a família.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={fontClasses} data-modo="pais">
      <head>
        <style>{tokensCss}</style>
      </head>
      <body>{children}</body>
    </html>
  );
}
