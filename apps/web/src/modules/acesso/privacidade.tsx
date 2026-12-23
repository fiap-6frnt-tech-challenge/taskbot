import Link from "next/link";
import s from "./privacidade.module.css";

/** Mudou o texto? Mude a data: o cadastro guarda quando a pessoa aceitou, e a data diz qual versão valia. */
const VERSAO = { iso: "2026-12-21", texto: "21 de dezembro de 2026" };

/** O detalhe técnico fica em docs/seguranca-e-privacidade.md. As duas páginas precisam dizer a mesma coisa. */
export function PoliticaDePrivacidade() {
  return (
    <main className={s.pagina}>
      <header>
        <h1>Política de privacidade</h1>
        <p className={s.suave}>
          Versão de <time dateTime={VERSAO.iso}>{VERSAO.texto}</time>
        </p>
      </header>

      <p>
        O TaskBot ajuda a família a organizar a rotina das crianças. Ele é um projeto acadêmico da Pós Tech da FIAP. Guardamos só o que o app
        precisa para funcionar, pensando no melhor interesse da criança, como pede a Lei Geral de Proteção de Dados (LGPD).
      </p>

      <section>
        <h2>Quem cria a conta</h2>
        <p>
          Só um responsável legal cria a conta e cadastra as crianças. Ao marcar o aceite no cadastro, você autoriza o uso dos dados delas como
          está descrito aqui. Guardamos o texto que você marcou e a data.
        </p>
      </section>

      <section>
        <h2>O que guardamos e por quê</h2>
        <ul>
          <li>
            <strong>Do responsável:</strong> nome, e-mail e senha, para entrar, convidar outra pessoa e mostrar quem fez cada ação.
          </li>
          <li>
            <strong>Da criança:</strong> nome ou apelido, para identificar o perfil; data de nascimento, para escolher a interface pela idade; e
            ano escolar, se você quiser informar.
          </li>
          <li>
            <strong>Do acesso da criança:</strong> um PIN de 4 números. Ela não tem e-mail nem senha.
          </li>
          <li>
            <strong>Do uso:</strong> tarefas, agenda escolar, pedidos de ajuda, peças, conquistas, trocas, preferências de leitura e som, e o
            histórico das ações.
          </li>
        </ul>
        <p>A senha e o PIN são guardados de um jeito que ninguém consegue ler, nem nós.</p>
      </section>

      <section>
        <h2>O que não pedimos</h2>
        <p>
          Foto, documento, nome da escola, endereço, telefone e localização. Evite escrever esses dados no título de tarefas e compromissos.
        </p>
      </section>

      <section>
        <h2>Quem vê os dados</h2>
        <ul>
          <li>Os responsáveis da família veem todos os dados da família e têm as mesmas permissões.</li>
          <li>Cada criança vê só o que é dela e as recompensas da família. Uma família não vê a outra.</li>
          <li>Não vendemos dados, não mostramos anúncios e não usamos ferramentas de rastreamento.</li>
          <li>Os dados ficam no Supabase, o serviço de banco de dados e de login do TaskBot, em servidores no Brasil.</li>
          <li>Usamos cookies só para manter você na sua conta.</li>
        </ul>
      </section>

      <section>
        <h2>Como mudar ou apagar</h2>
        <p>Em Família, qualquer responsável pode, a qualquer momento:</p>
        <ul>
          <li>ver e corrigir os dados das crianças;</li>
          <li>
            <strong>excluir o perfil de uma criança</strong>, com tudo o que é dela;
          </li>
          <li>
            <strong>excluir a família</strong>, com todos os dados e as contas de todos os responsáveis.
          </li>
        </ul>
        <p>
          A exclusão vale na hora e não tem volta. Registros técnicos do Supabase podem guardar o e-mail por mais algum tempo. Enquanto a conta
          existir, os dados ficam guardados.
        </p>
      </section>

      <section>
        <h2>Dúvidas</h2>
        <p>
          Fale com a equipe pelo{" "}
          <a href="https://github.com/fiap-6frnt-tech-challenge/taskbot/issues">repositório do projeto no GitHub</a>. A página é pública: não
          escreva dados pessoais nela.
        </p>
      </section>

      <p>
        <Link href="/entrar">Ir para Entrar</Link>
      </p>
    </main>
  );
}
