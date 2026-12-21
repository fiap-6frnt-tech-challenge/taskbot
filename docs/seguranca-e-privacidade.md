# Segurança e privacidade

> Rascunho da S3-03. A versão final entra na S4-04.

O TaskBot guarda dados de crianças. As escolhas abaixo seguem a LGPD (Lei 13.709/2018), em especial o art. 14, que pede o tratamento no melhor interesse da criança e o consentimento de um responsável.

## Papéis e permissões

| Papel | Como entra | O que pode |
| --- | --- | --- |
| Responsável | E-mail e senha | Lê e muda os dados da própria família: crianças, tarefas, agenda, recompensas, trocas, alertas e histórico |
| Criança | Sessão anônima ligada ao perfil por um PIN de 4 números, por 12 horas | Lê os próprios dados e faz as próprias ações (concluir, pedir ajuda, pedir uma troca). Não aprova, não edita e não lê nada do irmão |
| Sem sessão | — | Não lê nem grava nada |

Os responsáveis de uma família têm as mesmas permissões, inclusive para excluir a família.

A regra é do banco, não da tela:

- toda tabela tem RLS, por família e por papel;
- as mudanças de estado passam por funções (RPCs) que conferem o papel na primeira linha, com `search_path` fixo;
- a chave pública sem sessão não lê tabela nem chama função;
- o PIN fica só como hash (bcrypt), em uma tabela que a API não lê;
- o extrato de peças e o histórico só crescem: ninguém edita nem apaga uma linha.

Decisões completas: [ADR-003](./adr/0003-acesso-da-crianca.md) e [ADR-004](./adr/0004-consistencia.md).

## Dados guardados e por quê

| Dado | De quem | Para quê |
| --- | --- | --- |
| Nome e e-mail | Responsável | Entrar, receber convite e aparecer em "Quem fez o quê" |
| Texto do consentimento e data | Responsável | Provar o aceite |
| Nome ou apelido | Criança | Identificar o perfil |
| Data de nascimento | Criança | Escolher a interface pela idade |
| Ano escolar (opcional) | Criança | Contexto da rotina de estudos |
| Nome e cor do robô, preferências | Criança | Personalizar e adaptar a leitura, o contraste e os sons |
| Tarefas, agenda, peças, trocas e pedidos de ajuda | Criança | O funcionamento do produto |
| Histórico de ações | Família | Mostrar quem fez o quê |

**Não pedimos** foto, nome da escola, documento, endereço, telefone nem localização. A criança não tem e-mail nem senha. Os campos de texto livre (título de tarefa e de compromisso) aceitam o que o responsável escrever.

Não há anúncio, ferramenta de análise nem rastreamento de terceiros.

## Onde ficam

No Supabase (Postgres e Auth), na região de São Paulo. A região do projeto hospedado precisa ser conferida na S3-00.

## Consentimento

Quem cria a conta marca que é responsável legal pelas crianças e aceita a política de privacidade. O texto marcado e a data ficam nos metadados da conta.

## Exclusão de dados

Em **Família**, qualquer responsável pode excluir. As duas exclusões pedem o nome escrito e não têm volta.

| Ação | O que some | O que fica |
| --- | --- | --- |
| **Excluir perfil** | Tudo da criança: perfil, PIN, sessões, tarefas, agenda, peças, conquistas, trocas, alertas e as linhas dela no histórico | Uma linha no histórico: "excluiu um perfil de criança", com quem e quando, sem o nome |
| **Excluir família** | Todas as crianças, a rotina, os convites, o histórico e as contas de todos os responsáveis | Nada nas tabelas do TaskBot |

As sessões anônimas das crianças sem vínculo válido são apagadas todo dia, depois de 7 dias.

## Limites contra abuso

- **PIN:** 5 erros seguidos bloqueiam por 15 minutos, contados por criança no banco. Perfil que não existe responde como PIN errado.
- **Convite:** código de 8 caracteres, válido por 48 horas, de uso único e só para o e-mail convidado.
- **Entrada e cadastro:** a mensagem de erro não diz se o e-mail existe.
- **Senha:** 8 caracteres ou mais.
- **Login anônimo:** o limite por IP é do Supabase Auth. No ambiente local ele é alto por causa dos testes; no hospedado, é conferido na S3-00.

## Revisão de 21/12/2026

| Verificação | Resultado |
| --- | --- |
| Tabelas com RLS, políticas com papel, views com `security_invoker`, funções com `search_path` e sem acesso anônimo | Sem falha. As regras ficaram em testes (`supabase/tests`), e uma migração que as quebre falha na CI |
| Views de saldo e de pontos | Tinham permissão de escrita sobrando para a sessão. Sem efeito, porque não são graváveis; retirada |
| Segredos no repositório e no histórico (`gitleaks`, todos os branches) | 5 avisos, todos falsos: senhas de contas de teste nos spikes, que só rodam no Supabase local |
| `pnpm audit --prod` | 0 críticas e 1 alta, justificada abaixo |

**`plist` (alta, recursão na leitura de arquivo binário):** vem do Expo CLI e só roda na máquina de quem gera o app, lendo arquivos do próprio projeto. Não entra no app nem na web. A correção é outra versão principal, que o `xcode` do Expo ainda não aceita. Rever ao atualizar o Expo. A outra alta, do `cross-spawn`, foi corrigida com um `override` no `pnpm-workspace.yaml`.

## Limitações conhecidas

- Um responsável não consegue sair da família nem excluir só a própria conta: a exclusão é da família inteira.
- Não há exportação dos dados.
- Os registros internos do Supabase (auditoria do Auth e logs de acesso) podem guardar o e-mail por um tempo depois da exclusão. O prazo é do Supabase.
- O token de quem teve a conta excluída vale até vencer (até 1 hora), mas não lê nada.
- O e-mail convidado aparece no histórico da família até ela ser excluída.
- O convite recusado diz o motivo (vencido, usado ou de outro e-mail) para quem tem o código.
