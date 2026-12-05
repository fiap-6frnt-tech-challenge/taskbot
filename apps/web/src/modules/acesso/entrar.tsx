"use client";

import { useActionState } from "react";
import { cadastrar, entrar, type EstadoDoFormulario } from "./acoes";

/** SPIKE B — formulários sem estilo: o que importa é o caminho da sessão. */
export function TelaEntrar({ voltar }: { voltar?: string }) {
  const [estadoEntrar, acaoEntrar, entrando] = useActionState<EstadoDoFormulario, FormData>(entrar, {});
  const [estadoCadastro, acaoCadastro, cadastrando] = useActionState<EstadoDoFormulario, FormData>(cadastrar, {});
  return (
    <main className="pagina">
      <h1>Entrar</h1>
      <form action={acaoEntrar} aria-busy={entrando || undefined}>
        <input type="hidden" name="voltar" value={voltar ?? "/painel"} />
        <label>
          E-mail <input name="email" type="email" required autoComplete="email" />
        </label>
        <label>
          Senha <input name="senha" type="password" required minLength={8} autoComplete="current-password" />
        </label>
        <button type="submit">Entrar</button>
        {estadoEntrar.erro && <p role="alert">{estadoEntrar.erro}</p>}
      </form>

      <h2>Criar conta e família</h2>
      <form action={acaoCadastro} aria-busy={cadastrando || undefined}>
        <label>
          Seu nome <input name="nome" required />
        </label>
        <label>
          Nome da família <input name="familia" required />
        </label>
        <label>
          E-mail <input name="email" type="email" required autoComplete="email" />
        </label>
        <label>
          Senha <input name="senha" type="password" required minLength={8} autoComplete="new-password" />
        </label>
        <button type="submit">Criar conta</button>
        {estadoCadastro.erro && <p role="alert">{estadoCadastro.erro}</p>}
      </form>
    </main>
  );
}
