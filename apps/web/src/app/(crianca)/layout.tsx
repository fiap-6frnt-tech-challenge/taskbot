export default function CriancaLayout({ children }: LayoutProps<"/">) {
  // O modo (Ateliê/Laboratório) é aplicado em cada tela, conforme a idade ou a escolha do responsável
  return <>{children}</>;
}
