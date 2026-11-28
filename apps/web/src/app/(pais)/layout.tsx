import Link from "next/link";

export default function PaisLayout({ children }: LayoutProps<"/">) {
  return (
    <div data-modo="pais">
      <nav aria-label="Área dos pais" className="pagina" style={{ display: "flex", gap: 16 }}>
        <Link href="/painel">Painel</Link>
        <Link href="/fila">Fila</Link>
      </nav>
      {children}
    </div>
  );
}
