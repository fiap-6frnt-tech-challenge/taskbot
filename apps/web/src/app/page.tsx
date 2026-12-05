import Link from "next/link";
import { getSessao } from "@/infra/container";

export default async function Home() {
  const { demo } = await getSessao();
  return (
    <main className="pagina">
      <h1>TaskBot</h1>
      <p>Cada tarefa feita com autonomia vira uma peça do robô.</p>
      {demo && <p className="selo-demo">Modo demonstração (dados em memória)</p>}
      <div className="grade">
        <Link className="cartao" href="/meu-dia">
          <h2>Área da criança</h2>
          <p>Meu dia, tarefa guiada, oficina e loja.</p>
        </Link>
        <Link className="cartao" href="/painel">
          <h2>Área dos pais</h2>
          <p>Painel da semana, fila de confirmação, tarefas e família.</p>
        </Link>
      </div>
    </main>
  );
}
