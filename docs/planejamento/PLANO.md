# TaskBot — Plano Geral (40 dias)

**Produto:** TaskBot, rotina, autonomia e agenda escolar para famílias. Cada tarefa feita com autonomia vira uma peça do robô da criança.
**Janela:** 30/11/2026 (D1) → 08/01/2027 (D40), 40 dias corridos · **Time:** 3 devs (ver [alocacao-do-time.md](./alocacao-do-time.md))
**Repo:** este monorepo. A `main` é protegida e recebe PRs das branches de cada dev.

> Resumo executivo. Os detalhes ficam nas pastas de sprint:
>
> - [sprint-0-fundacao/](./sprint-0-fundacao/README.md): Supabase, ADRs, spikes, módulos e componentes web (D1–D5)
> - [sprint-1-nucleo/](./sprint-1-nucleo/README.md): banco v2, RLS por papel, domínio, sessão web e componentes base (D6–D14)
> - [sprint-2-rotina-e-confirmacao/](./sprint-2-rotina-e-confirmacao/README.md): fluxos principais na web e no mobile (D15–D23)
> - [sprint-3-gamificacao-e-preferencias/](./sprint-3-gamificacao-e-preferencias/README.md): oficina, loja, alertas, preferências e CD (D24–D32)
> - [sprint-4-qualidade-e-entrega/](./sprint-4-qualidade-e-entrega/README.md): E2E, acessibilidade, docs, vídeo e release (D33–D40)

---

## Objetivo

> "Construir uma solução funcional que permita organizar, executar, acompanhar e gamificar a rotina familiar." · "As duas aplicações trabalham sobre o mesmo estado persistido." · "Liberdade de solução não significa ausência de regras. As decisões precisam estar implementadas, testadas e demonstradas."
> — Briefing consolidado, p. 4, 5 e 22

O monorepo já tem a arquitetura (domínio, portas, adaptador Supabase, apps web e mobile em modo demonstração), os tokens alinhados ao Figma e o Storybook inicial. O Figma está completo, com 23 telas em 4 formatos ([inventário](../telas.md)). A fase agora é **construir o produto inteiro sobre essa base**: completar o domínio, endurecer o banco (permissões e consistência), montar as telas com o Design System e produzir as evidências que a avaliação pede.

## Cobertura mínima por plataforma (briefing p. 6)

| Plataforma | Obrigatório | Nosso escopo |
| --- | --- | --- |
| **Web** | Área completa dos responsáveis, autenticação, painel semanal e histórico, responsiva e acessível | Tudo isso + área da criança mínima (P0), usada no E2E |
| **Mobile** | Área completa da criança, acesso inicial pelo responsável, acesso da criança, alertas e pedidos de ajuda, confirmação de tarefas | Tudo isso, com Android como plataforma suportada (APK) |

## Requisitos do briefing → onde atendemos

| Requisito | Como atendemos | Tasks |
| --- | --- | --- |
| Meu dia (manhã, tarde, noite; uma atividade em destaque; ícones grandes) | Linha do tempo com cartão em destaque, agenda da escola e ícones Duotone; modo simples mostra uma tarefa por vez | S2-10 |
| Tarefa guiada (etapas e temporizador visual) | Barra de etapas, um passo por vez e anel que esvazia sem piscar | S1-05, S2-11 |
| Eu escolho (ordem ou 1 de 3) | As duas modalidades: grupo de 3 opções e ordem livre no período | S1-05, S2-12 |
| Modo foco (sem distrações, relógio, sem avisos do app) | Tela limpa e fila de avisos retida até sair do foco | S2-11 |
| Meu progresso (pontos, conquistas, habilidades) | Oficina: peças do robô por habilidade, patentes ou manuais técnicos, peças raras e vitrine | S1-06, S3-09 |
| Loja de trocas | Experiências da família, saldo disponível, "Meus pedidos" com status | S1-06, S3-04, S3-05 |
| Preciso de ajuda (sem punição) | Botão em toda tarefa; alerta em tempo real para os pais; a tarefa segue valendo | S2-02, S2-11 |
| Painel semanal por filho | Feito, pendente, aguardando e não realizado, com a agenda da escola na semana | S2-05 |
| Fila de confirmação (1 toque e lote, histórico) | Aprovação com autonomia, lote, "Revisar juntos" e quem aprovou | S1-02, S2-06, S2-04 |
| CRUD de tarefas (todos os campos) | Título, ícone, categoria, etapas, recorrência, horário, confirmação, peças, criança, escolhas | S1-04, S2-07 |
| Agenda escolar | Provas, entregas e eventos na linha do tempo da criança e no painel | S2-08 |
| Alertas úteis | Central de alertas persistida, resumo diário (18h por padrão), "O que avisar" e pedidos de ajuda | S2-02, S3-06 |
| Gestão de crianças e vários responsáveis | Cadastro de filhos com PIN e interface por idade; convite por link com código, ligado ao e-mail do convidado, com aceite e validade | S2-08 |
| Recompensas e acompanhamento | Cadastro de experiências; trocas com aprovação; extrato e evolução por filho | S3-05 |
| Personalização (5 preferências, por criança) | Fonte em 4 níveis, contraste, tema, leitura facilitada e dislexia, modo simples, baixo estímulo e sons | S3-07, S3-10 |
| Autenticação e permissões no backend | E-mail e senha para responsáveis; sessão própria da criança; RLS por família e por papel | S0-05, S1-02, S2-03 |
| Isolamento entre famílias e histórico por responsável | RLS testada com duas famílias; log de atividades | S1-02, S2-01, S3-06 |
| Dados persistidos e compartilhados | Supabase como fonte única; web e mobile no mesmo projeto | S1-01, S1-03 |
| Clean Architecture | Domínio puro, casos de uso independentes de tela, portas e adaptadores; módulos por funcionalidade, com a regra de dependência conferida na CI | S0-07, S1-03 → S1-06 |
| Design System | Tokens do Figma, componentes web e nativos com estados, Storybook | S1-08, S1-10, S2-09 |
| Acessibilidade (WCAG 2.2 AA) | Contraste testado, teclado, leitor de tela, alvos de toque, sem depender só de cor | S4-02 |
| Testes (unitários, integração, E2E) | Vitest no domínio e nos tokens; integração com Supabase local; Playwright na jornada principal | S1-04..06, S2-01, S2-13, S4-01 |
| CI/CD | CI em todo PR; deploy da web; APK Android na release | ✅ CI, S3-02, S4-03 |
| Documentação e vídeo | README com os 6 tópicos do briefing; vídeo de até 15 min | S4-04, S4-05, S4-08 |

---

## Ponto de partida (auditoria do código, 28/11)

| Área | O que já temos | Lacuna encontrada | Tasks |
| --- | --- | --- | --- |
| Domínio | Entidades, 7 casos de uso (concluir, pedir ajuda, aprovar, aprovar em lote, pedir e decidir troca, Meu dia, painel) e 12 testes | Sem CRUD (tarefas, família, convites, agenda, recompensas, preferências). Status só `aguardando` e `aprovada`. "Eu escolho" existe só como campo (`choiceGroup`, `freeOrder`). Robô com 3 estágios por XP total, mas o Figma tem 4 (Rascunho → Montado → Funcionando → Turbo) e uma peça por habilidade (Hélice, Braços, Antena, Coração do peito) | S1-04, S1-05, S1-06 |
| Datas | `toIsoDate(new Date())` em todos os casos de uso | 🔴 Usa o fuso do servidor. A Vercel roda em UTC: depois das 21h em Brasília, "hoje" vira amanhã no Meu dia e no painel | S1-04 |
| Consistência | `unique (task_id, date)` nas conclusões | 🔴 Aprovar e trocar fazem ler-modificar-gravar no saldo (`pieces`, `skill_xp`). Dois responsáveis aprovando juntos duplicam peças ou perdem atualização (Cenário C). `approveInBatch` não é atômico. Pedido de troca repetido vira pedidos duplicados (Cenário E) | S0-05, S1-02 |
| Permissões | RLS por família em todas as tabelas; PIN com hash em `child_pins` | 🔴 A criança usa a sessão do responsável: no backend ela pode tudo o que ele pode, inclusive aprovar a própria tarefa e alterar o saldo. O briefing exige separação no backend (p. 26). PIN sem limite de tentativas | S0-05, S1-02 |
| Banco | Uma migração com enums, RLS e RPCs de cadastro e convite | `on delete cascade` da tarefa apaga o histórico de conclusões. Sem extrato de peças, alertas persistidos, log de atividades, conquistas, exceções de ocorrência (adiar e cancelar) e versão para edição simultânea. Convite sem código nem validade | S1-01 |
| Tempo real | `GuardianNotifier` por broadcast | Canal público `familia:<id>` sem autorização e sem persistência; o briefing pede alertas consultáveis depois (p. 13) | S2-02 |
| Web | 3 páginas em modo demonstração (Meu dia, Painel, Fila sem ações) | Sem autenticação, CRUDs, alertas, preferências e Server Actions; telas separadas só por área (`crianca`, `pais`), sem módulos por funcionalidade | S0-07, S1-07, S1-09, S2-05..08, S3-05..08 |
| Mobile | 2 telas em modo demonstração (Meu dia, Painel) | Sem acesso do responsável, perfis e PIN, tarefa guiada, foco, escolhas, oficina e loja; sobras do template do Expo (logos, tutorial); telas separadas só por área | S0-07, S1-10, S2-03, S2-04, S2-10..12, S3-04, S3-09, S3-10 |
| Design System | ✅ Tokens alinhados ao Figma e testados (47 testes de contraste, níveis e CSS) · ✅ Storybook com fundamentos e barra de preferências · ✅ Figma completo: 23 telas em 4 formatos, mapa de navegação e estados ([inventário](../telas.md)) | Faltam no código os componentes (36 variantes de botão, cartão de tarefa em 10 estados, conquistas, navegação, formulários e feedback), o mascote e os ícones em SVG. Algumas telas novas trazem regras fora do plano ([ver abaixo](#o-que-o-figma-completo-acrescenta)) | S1-08, S1-10, S2-09 |
| Testes | 12 unitários no domínio e 47 nos tokens | Sem integração, E2E nem acessibilidade automatizada | S2-01, S4-01, S4-02 |
| CI/CD | ✅ CI com lint, typecheck, testes e build da web, do mobile e do Storybook · ✅ workflow do Storybook (publica quando o Pages estiver ativo) | Sem deploy da web, APK, testes com banco, E2E e release | S2-01, S2-13, S3-02, S4-03 |
| Documentação | README com estrutura e comandos | Faltam os 6 tópicos do briefing (p. 45): produto, arquitetura, regras, gamificação, design e acessibilidade, qualidade e operação | S0-03, S0-04, S4-04, S4-05 |

---

## Decisões (ADR resumido)

As decisões marcadas com ✅ foram aceitas pelo time em 28/11/2026. Os ADRs do Sprint 0 as registram com status **aceito**.

| Decisão | Escolha | Justificativa |
| --- | --- | --- |
| Cobertura por plataforma | Web: área dos pais completa + área da criança mínima (P0, usada no E2E). Mobile: área da criança completa + acesso, alertas e fila do responsável | É a cobertura mínima do briefing (p. 6), com o menor retrabalho |
| Backend | Supabase gratuito (Postgres, Auth, Realtime), região São Paulo | Já é o adaptador do domínio; a RLS atende "permissões no backend"; dados no Brasil (LGPD) |
| Acesso da criança ✅ | Login anônimo do Supabase + vínculo com o perfil por PIN (RPC com limite de tentativas). Plano B, se o Spike A mostrar limitação: usuário por criança criado por Edge Function | A criança passa a ter sessão própria, sem o token do responsável no aparelho, e a RLS distingue os papéis |
| Consistência | Regras críticas em RPCs `security definer` atômicas (`update ... where status = ...`), chaves únicas para idempotência, saldo = soma do extrato, versão na tarefa | Ações repetidas e simultâneas não duplicam efeito (Cenários C e E, p. 34) |
| Ocorrências | Calculadas pela recorrência e gravadas na primeira ação; exceções (adiar, cancelar) em tabela própria; "não realizada" é derivada no fim do dia | Não gera linhas para dias futuros e preserva o histórico quando a tarefa muda |
| Edição de tarefa | Vale de hoje em diante; a ocorrência guarda uma cópia (título, habilidade, peças); tarefa é arquivada, não apagada | Cenário A (p. 15) e preservação do histórico (p. 18) |
| Gamificação ✅ | Peças (moeda da loja) iguais para qualquer autonomia; evolução da habilidade por autonomia, com mais pontos para "sozinho" (números no ADR-002). O robô tem uma peça por habilidade (Hélice, Braços, Antena, Coração do peito), cada uma com 4 estágios: Rascunho → Montado → Funcionando → Turbo | Separa quantidade de domínio (Cenário D) e segue o Figma ("as peças da loja são as mesmas em qualquer caso") |
| Trocas | Saldo disponível = saldo − pedidos pendentes; pedido idempotente; débito só na aprovação | Cenário E sem saldo negativo nem pedido duplicado |
| Correção de aprovação ✅ | "Desfazer" por 10 min (estorno no extrato, se as peças não estiverem reservadas); depois, só corrigir a autonomia, e a evolução nunca diminui | Mantém "peças nunca são retiradas" para a criança e permite corrigir engano (Cenário C) |
| Estado no front | Web: Server Components + Server Actions + `router.refresh()` nos eventos de Realtime. Mobile: TanStack Query com invalidação pelo Realtime | Os dados do servidor têm uma fonte só; nada de duplicar estado |
| Design System | `@taskbot/ui` (web, React + CSS com tokens) e `@taskbot/ui-native` (React Native), com os mesmos nomes e props; Storybook documenta os dois | Coerência visual entre plataformas (briefing p. 5 e 27) |
| Testes | Vitest (domínio, tokens, adaptador contra Supabase local), Playwright + axe (web), addon de acessibilidade do Storybook | Pirâmide de testes do briefing (p. 29), tudo gratuito |
| Entrega contínua | Web na Vercel (Hobby) por GitHub Actions; APK Android gerado no Actions e anexado à release; iOS fora (exige conta paga da Apple) | O briefing aceita Android ou iOS (p. 31); sem conta paga |
| Notificações | Central de alertas no app + Realtime; push e e-mail fora do escopo | Push e e-mail são opcionais (p. 13); a central é obrigatória |

### Alternativas avaliadas

| Alternativa | Por que não |
| --- | --- |
| Criança com a sessão do responsável (como hoje) | A separação de permissões ficaria só na interface; o briefing exige no backend |
| Robô com 3 estágios pelo XP total (como hoje) | Mistura todas as habilidades; o Figma mostra uma peça por habilidade, o que torna visível o domínio de cada uma |
| Correção sem prazo, retirando peças | Contraria "as peças nunca são retiradas"; a janela de 10 min cobre o engano logo depois de aprovar |
| Saldo como campo atualizado pelo app | Ler-modificar-gravar perde atualização com dois responsáveis; o extrato também é o histórico de ganhos e gastos |
| Gerar ocorrências futuras em tabela | Edição de horário e recorrência viraria migração de dados; ocorrência virtual resolve |
| Redux ou Zustand | Dados do servidor já ficam no TanStack Query e nos Server Components; não há estado global que justifique |
| Firebase | Trocaria um adaptador pronto e as regras em SQL testáveis |
| EAS Build | Fila gratuita limitada; fica como plano B do APK |
| Chromatic | Cota gratuita limitada; o GitHub Pages basta para publicar o Storybook |
| Push notifications | Exige serviço e conta e não é obrigatório; a notificação local às 18h fica como P2 |
| Fotos das crianças nas tarefas | Dado pessoal de menor sem necessidade; usamos ícones e ilustrações grandes |

### O que o Figma completo acrescenta

O Figma ficou completo em 28/11 ([inventário](../telas.md)), e algumas telas novas trazem regras que o plano não tinha. As propostas abaixo ainda precisam ser confirmadas nos ADRs do Sprint 0.

| No Figma | O que diz o briefing | Proposta | Tasks |
| --- | --- | --- | --- |
| Nível de confirmação "Enviar foto" | Os níveis de confirmação são decisão do grupo (p. 16) | **P2.** O ADR-001 registra como nível futuro. Se entrar: a foto mostra o resultado e nunca pessoas, fica num bucket privado da família e é apagada depois da aprovação. Até lá, o formulário oferece só "Automática" e "Responsável confirma" | S0-03, S2-07 |
| Edição com "Só hoje" ou "Daqui para frente" | O grupo decide como lidar com alterações (Cenário A, p. 15) | "Daqui para frente" é o padrão (P0). "Só hoje" vira uma exceção da ocorrência (P1, +0,5 dia) | S0-03, S1-01, S2-07 |
| "Estamos sem internet. Pode continuar a tarefa" | Offline não é obrigatório (p. 25) | **P1, +0,5 dia.** A tarefa continua no aparelho, e o envio fica na fila do TanStack Query até a conexão voltar. Como as RPCs são idempotentes, o reenvio não credita em dobro. Se for cortado, o texto muda para "Quando a internet voltar, você continua de onde parou" | S2-11 |
| Convite "por e-mail" e status "Convite enviado" | Vale link, código ou equivalente; e-mail real não é obrigatório (p. 11) | O convite guarda o e-mail do convidado e gera um link com código para copiar ou compartilhar. O aceite confere o e-mail da conta. Enviar e-mail de verdade fica P2 | S1-01, S2-08 |
| Agenda "FIAP School": "os itens chegam pela integração" | Cadastro manual é obrigatório; integração é opcional e não usa sistemas reais (p. 13) | Só o cadastro manual ("Adicionar compromisso"). A integração fica fora | S2-08 |
| Evolução de +25, +12 e +6 por tarefa; 100 pontos por nível; 4 níveis com nome em cada habilidade; 12 patentes; 16 páginas de manual | A estratégia de gamificação é do grupo (p. 21) | O ADR-002 adota esses números no lugar de 3, 2 e 1 e registra os nomes dos níveis. A ordem é a mesma, e as telas já mostram esses valores | S0-04, S1-06, S3-09 |
| "Bônus de constância · 5 dias" no extrato | As conquistas não devem virar cobrança (Cenário D, p. 19) | O ADR-002 decide. Sugestão: 5 dias com tarefa feita na semana, sem exigir dias seguidos e sem perder o que já ganhou | S0-04, S1-06 |
| Trocas: Aguardando → Combinada → Realizada | Os estados da troca são decisão do grupo (Cenário E, p. 20) | Estados: aguardando, combinada (aprovada, com o dia a combinar), realizada, recusada e cancelada. O débito continua acontecendo na aprovação | S0-04, S1-01, S1-06, S3-04, S3-05 |
| Criança com nome do robô e ano escolar | Minimização de dados (p. 26) | O nome do robô entra; o ano escolar é opcional; o nome da escola não entra | S1-01, S2-08, S3-03 |
| Histórico com ações das crianças e "o antes e o depois" das edições | Histórico de ações por responsável (p. 26) | O `activity_log` registra os dois papéis e guarda o antes e o depois em `data` | S1-01, S3-06 |
| "O que avisar" por tipo de alerta e resumo no horário escolhido | Central de alertas com resumo (p. 13) | A família define o que avisar e o horário do resumo (18h por padrão). O pedido de ajuda não pode ser desligado | S1-01, S3-06 |
| Experiências que "viram selo de família" (ex.: "Cozinhar juntos") | Recompensas com nome e custo (p. 11) | O ADR-002 define quais experiências dão selo de família quando a troca é realizada, e o cadastro de recompensas ganha essa opção | S0-04, S1-01, S1-06, S3-04, S3-05 |
| "Esqueci minha senha" na tela Entrar | O briefing não pede; e-mail é opcional (p. 13) | **P2.** Precisa de SMTP próprio, porque o padrão do Supabase gratuito tem limite baixo. Até lá, o link não aparece | S1-09 |

Os nomes de pessoas e robôs nas telas são só exemplos. As fixtures e os dados de demonstração continuam com a Família Souza do código.

O Figma desenha as 23 telas nos 4 formatos, mas o briefing exige menos em cada plataforma. O [inventário](../telas.md) dá a prioridade de cada tela por plataforma: o que passa da cobertura mínima (p. 6) fica P1 ou P2.

---

## Arquitetura alvo

```
taskbot/
├── apps/
│   ├── web/                 ← Next.js 16: (pais) área completa · (crianca) área mínima · Server Actions · proxy de sessão
│   ├── mobile/              ← Expo SDK 58: (crianca) rotina, tarefa, oficina, loja · (pais) acesso, alertas, fila
│   └── storybook/           ← documentação do Design System (web e nativo)
├── packages/
│   ├── domain/              ← entidades, regras puras, portas e casos de uso (TS puro)
│   ├── supabase-adapter/    ← repositórios, chamadas às RPCs atômicas e Realtime
│   ├── design-tokens/       ← tokens do Figma (cores, tipografia, espaço, raio, movimento, som)
│   ├── ui/                  ← NOVO · componentes web
│   └── ui-native/           ← NOVO · componentes React Native
├── supabase/                ← migrações (RLS por família e papel), RPCs e testes de banco
└── docs/                    ← produto, arquitetura, regras, gamificação, design e acessibilidade, qualidade, ADRs
```

```mermaid
flowchart TB
  subgraph Apresentação
    WEB["apps/web · Server Components e Actions"]
    APP["apps/mobile · telas Expo"]
    UI["@taskbot/ui e ui-native"]
  end
  subgraph Domínio
    UC["Casos de uso"]
    RE["Entidades e regras puras"]
    PO["Portas (interfaces)"]
  end
  subgraph Infraestrutura
    SA["supabase-adapter"]
    MEM["adaptador em memória (testes e demonstração)"]
    SB[("Supabase · Postgres com RLS, Auth, Realtime")]
  end
  WEB --> UC
  APP --> UC
  WEB --> UI
  APP --> UI
  UC --> RE
  UC --> PO
  SA -. implementa .-> PO
  MEM -. implementa .-> PO
  SA --> SB
```

**Regra de dependência:** o domínio não importa framework nem IO. Os apps chamam casos de uso com `container.deps`. O adaptador Supabase implementa as portas, e as regras que exigem atomicidade viram RPCs chamadas por uma porta. O adaptador em memória imita o mesmo comportamento nos testes.

---

## Regras propostas (a confirmar nos ADRs do Sprint 0)

Os itens com ✅ já foram aceitos em 28/11. O restante é confirmado no ADR-001 (estados) e no ADR-002 (números da gamificação).

### Estados da ocorrência de uma tarefa

```mermaid
stateDiagram-v2
  [*] --> a_fazer
  a_fazer --> em_andamento: criança inicia
  em_andamento --> pausada: criança pausa ou sai do app
  pausada --> em_andamento: criança retoma
  em_andamento --> aguardando: criança envia (confirmação do responsável)
  em_andamento --> feita: criança conclui (confirmação automática)
  aguardando --> feita: responsável aprova com a autonomia
  aguardando --> em_revisao: responsável escolhe "Revisar juntos"
  em_revisao --> em_andamento: criança refaz
  a_fazer --> adiada: responsável adia para outra data
  a_fazer --> cancelada: responsável cancela o dia
  a_fazer --> nao_realizada: fim do dia (sistema)
  pausada --> nao_realizada: fim do dia (sistema)
  feita --> [*]
```

- **Pediu ajuda** é uma marca, não um estado: a tarefa continua, entra como "com ajuda" e nunca como falha.
- **Temporizador** que termina não encerra nada: toca o sino suave (se o som estiver ligado) e mostra "o tempo acabou, termine no seu ritmo".
- **Não realizada** aparece para os pais em cor neutra e some do Meu dia da criança no dia seguinte, sem punição e sem dívida.
- **Quem faz o quê:** a criança inicia, pausa, pede ajuda e envia; o responsável aprova, revisa, adia, cancela e corrige; o sistema marca "não realizada".

### Gamificação

| Trilha | Como ganha | Como aparece |
| --- | --- | --- |
| Peças (moeda) | `task.pieces` na aprovação, iguais para qualquer autonomia | Contador de peças, loja e extrato |
| Evolução da habilidade ✅ | Pontos por tarefa aprovada, conforme a autonomia: sozinho > com lembrete > com ajuda (o Figma usa +25, +12 e +6) | Peça do robô da habilidade (Hélice, Braços, Antena, Coração do peito): Rascunho → Montado → Funcionando → Turbo |
| Conquistas | Marcos de autonomia e domínio, nunca velocidade ou sequência que se perde | Patentes (Ateliê), manuais técnicos (Laboratório), peças raras, selo da família |

Nada regride, não há ranking e não há comparação entre irmãos. O responsável pode desfazer uma aprovação por até 10 minutos ✅; depois disso, só corrige a autonomia, e a evolução nunca diminui.

O ADR-002 ainda fecha três pontos: os números (o Figma sugere +25, +12 e +6 por tarefa e 100 pontos por nível), como o estágio geral do mascote deriva das 4 peças e os critérios das conquistas.

---

## Metas

| Métrica | Hoje | Meta |
| --- | --- | --- |
| Requisitos P0 do briefing | parcial | **100%** implementados e demonstráveis |
| Cenários de aceite (p. 33–34) | 0 de 11 | **11 de 11** |
| Contraste AA nos pares principais | ✅ 100% testado | manter 100% |
| Cobertura de linhas do `@taskbot/domain` | — | **≥ 90%** |
| Testes de integração | 0 | isolamento, permissões, ações repetidas e concorrência |
| E2E da jornada principal | — | verde na CI |
| axe (web e Storybook) | — | 0 violações sérias ou críticas |
| Lighthouse Acessibilidade (telas principais da web) | — | **≥ 95** |
| Alvos de toque | 48 px nos tokens | 100% dos controles ≥ 48 px |
| Leitor de tela no mobile | — | jornada da criança completa no TalkBack |
| Vídeo | — | ≤ 15 min |
| Custo | R$ 0 | **R$ 0** |

---

## Matriz de avaliação → onde pontuamos

| Critério (pontos) | Evidência | Tasks |
| --- | --- | --- |
| Experiência da criança (8) | Meu dia, tarefa guiada, foco, escolhas, ajuda, oficina e loja no app | S2-10..12, S3-04, S3-09 |
| Experiência dos responsáveis (9) | Família, convites, tarefas, painel, fila, agenda e alertas na web | S2-05..08, S3-05, S3-06 |
| Regras de tarefas e gamificação (7) | ADRs, documentos e testes das regras | S0-03, S0-04, S1-04..06, S4-05 |
| Persistência e integração (6) | Mesmo Supabase nas duas plataformas, Realtime e jornada web → mobile → web | S1-01..03, S2-02 |
| Preferências e personalização (8) | 5 preferências por criança, persistidas e aplicadas | S3-07, S3-10 |
| Interação e semântica (6) | Teclado, foco, leitor de tela, rótulos e alvos de toque | S1-08, S1-10, S4-02 |
| Clareza e feedback (3) + evidências (3) | Estados de interface, carimbo e mensagens; relatório de acessibilidade | S2-09, S2-11, S4-02 |
| Clean Architecture (6) | Domínio isolado, portas e adaptadores, módulos por funcionalidade e regra de dependência na CI | S0-07, S1-03..06, S4-04 |
| Design System (4) | Tokens, componentes com estados e Storybook | S1-08, S1-10, S2-09 |
| Segurança e privacidade (5) | RLS por família e papel, convites, LGPD | S0-05, S1-02, S3-03 |
| Web (10) e mobile (10) | Cobertura mínima, responsividade e toque | Sprints 1 a 3 |
| Testes e CI/CD (10) | Unitários, integração, E2E, pipeline e entrega | S2-01, S2-13, S3-02, S4-01, S4-03 |
| Documentação e vídeo (5) | README com os 6 tópicos e vídeo de até 15 min | S4-04, S4-05, S4-08 |

---

## Custos e planos gratuitos

Nenhum serviço pago. Tudo é open source ou cabe no plano gratuito.

| Ferramenta | Plano | Cuidado |
| --- | --- | --- |
| Supabase | Free: 2 projetos, 500 MB, 50 mil usuários ativos por mês, Realtime | Projeto parado por 7 dias é pausado: workflow agendado faz uma consulta leve a cada 3 dias (S3-02). O SMTP padrão tem limite baixo de e-mails: confirmação de e-mail desligada no projeto de demonstração e convite por código |
| Vercel | Hobby | Uso não comercial (projeto acadêmico); deploy pela CLI no GitHub Actions |
| GitHub | Repositório público: Actions, Pages, Projects e Releases | — |
| Expo | SDK e CLI open source; APK gerado com Gradle no Actions | EAS Free como plano B; iOS fora (conta paga da Apple) |
| Storybook, Vitest, Playwright, axe-core, Lighthouse, TanStack Query | Open source | — |
| Fontes | Google Fonts e Fontsource (OFL); OpenDyslexic (OFL) | — |
| Figma | Plano gratuito (arquivo já existe) | — |
| NVDA e TalkBack | Gratuitos | Teste de leitor de tela na web e no Android |
| OBS Studio e YouTube (não listado) | Gratuitos | Gravação e hospedagem do vídeo |
| Sons | Arquivos CC0 ou gerados | Menos de 1 s cada (regra do Figma) |

---

## Roadmap

```
Nov  Dez                                                        Jan
30   05          14          23    (24–25 e 31 feriados)   01        08
[S0] Fundação (5d)
     [── S1 Núcleo (9d) ──]
                 [── S2 Rotina e confirmação (9d) ──]
                             [── S3 Gamificação e preferências (9d) ──]
                                                             [S4 Qualidade e entrega (8d)]
```

| Sprint | Foco | Dias | Datas |
| --- | --- | --- | --- |
| **0** | Fundação: Supabase, ADRs, spikes, módulos e componentes web (adiantados) | 5 | 30/11 → 04/12 |
| **1** | Núcleo: banco v2, RLS por papel, RPCs atômicas, domínio, sessão web, componentes base | 9 | 05/12 → 13/12 |
| **2** | Rotina e confirmação nas duas plataformas, integração com o banco | 9 | 14/12 → 22/12 |
| **3** | Gamificação, trocas, alertas, preferências, CD e segurança · congelamento de funcionalidades em 31/12 | 9 | 23/12 → 31/12 |
| **4** | E2E, acessibilidade, documentação, vídeo, release e entrega | 8 | 01/01 → 08/01 |

**Capacidade:** 3 devs × 40 dias = 120 dev-days nominais; sem os feriados (24/12 e 31/12 à tarde, 25/12 e 01/01), cerca de 108. Planejado: ~76 dev-days (~70%), dos quais 2 são P1 e cortáveis: "Só hoje", envio sem internet, nativos no Storybook e Storybook final. A folga fica concentrada no Sprint 4 e absorve revisão, pareamento e imprevistos. Se o time não trabalhar nos fins de semana, a capacidade cai para 81 dev-days (27 dias úteis por dev) e a folga fica em ~6%; nesse caso, as P1 são as primeiras a sair.

---

## Convenções (todas as sprints)

1. **Regra de dependência:** domínio sem framework nem IO; apps chamam casos de uso; só o adaptador fala com o Supabase. Cada tela fica no módulo da sua funcionalidade, e um módulo só importa o `index.ts` de outro. A CI confere essas regras (S0-07).
2. **Mudou uma porta?** Atualize `ports/index.ts`, `testing/in-memory.ts` e `supabase-adapter/src/repositories.ts` no mesmo PR.
3. **Regra crítica é atômica:** aprovação, troca e conclusão passam por RPC com guarda de status e chave única. Nunca ler-modificar-gravar saldo no app.
4. **Datas** só pelo `Clock` no fuso da família; `"AAAA-MM-DD"` nas datas de calendário.
5. **Permissão no backend:** toda tabela nova nasce com RLS por família e por papel, com teste de isolamento.
6. **Componente novo nasce no Design System**, com história no Storybook, estados (normal, foco, desabilitado, carregando, erro, sucesso) e as variantes de modo.
7. **Acessibilidade não regride:** teclado, rótulos, contraste, alvo de 48 px e nunca só cor. Sem animação fora da tabela de "Movimento e som".
8. **Sem punição na linguagem:** nada de "falhou", "atrasado" ou vermelho de erro para a criança.
9. **Segredos só em variáveis de ambiente.** Variável nova entra no `.env.example`.
10. **Dados fictícios** (Família Souza) em testes, demonstração e vídeo.
11. **Decisão nova de arquitetura → ADR** em [`docs/adr/`](../adr/0000-modelo.md).
12. **Testes acompanham a feature:** regras com teste unitário; RPC e RLS com teste de integração; jornadas no E2E.

## Fluxo de Git

A `main` é protegida (PR + 1 revisão + CI verde). Cada task sai da `main` numa branch do dev e volta por PR. Commits no padrão Conventional Commits. A versão avaliada é a tag `v1.0.0`.

```bash
git checkout main && git pull
git checkout -b dev1-dados/migracao-v2
# ... trabalho ...
git push -u origin dev1-dados/migracao-v2
gh pr create --base main --title "feat(supabase): migração v2 com ocorrências, extrato e alertas"
```

**Branches:** `dev1-dados/<task>` · `dev2-web/<task>` · `dev3-app/<task>` · `spike/<nome>` (descartáveis, não entram na `main`).

---

## Riscos e mitigações

| Risco | Mitigação |
| --- | --- |
| Escopo grande para 40 dias | Prioridades P0, P1 e P2; gate em cada sprint; cortes já definidos (P1: "Só hoje", envio sem internet, nativos no Storybook e Storybook final) |
| Feriados no fim do ano | Sprint 3 com menos carga; congelamento de funcionalidades em 31/12; Sprint 4 só para qualidade e entrega |
| Supabase gratuito pausa projeto parado | Workflow agendado de keep-alive; conferir o projeto antes de enviar a entrega |
| Limite de e-mails do Supabase Auth | Confirmação de e-mail desligada na demonstração; convites por código, sem e-mail |
| Login anônimo não atender o acesso da criança | Spike A no D2–D3 com plano B pronto (Edge Function) |
| Virada de dia errada (servidor em UTC) | `Clock` com o fuso da família e testes nas viradas (23h59 e 00h00) |
| Duplicidade com dois responsáveis | RPCs atômicas e testes de integração com chamadas em paralelo |
| Telas do Figma com regras fora do plano | Inventário em [docs/telas.md](../telas.md) e propostas decididas nos ADRs do Sprint 0. Mudança no Figma depois do D5 entra no board como task |
| react-native-web no Storybook com Expo SDK 58 | Spike C; plano B: documentar os nativos com capturas no MDX |
| APK no Actions lento ou instável | Cache do Gradle; plano B: EAS Build gratuito ou build local documentado |
| Acessibilidade descoberta tarde | Componentes com axe no Storybook desde o S1; smoke de acessibilidade em cada gate; auditoria completa no S4 |
| Dados de menores | Só dados fictícios, minimização, nada de fotos, exclusão de dados e região Brasil (S3-03) |
| Vídeo de 15 min não cobre tudo | Roteiro pela matriz de avaliação e gravação por partes (S4-08) |

## Verificação final (cenários de aceite do briefing)

1. Clone limpo → seguir só o README → `pnpm install`, `supabase start`, migrações e `.env` → web e app sobem.
2. **Família:** cadastrar responsável, criar Lia (8, Ateliê) e Theo (13, Laboratório), convidar o 2º responsável por link com código e aceitar.
3. **Rotina:** criar tarefa recorrente e evento escolar na web; aparecem no Meu dia do app e no painel.
4. **Execução:** no app, Lia faz uma tarefa guiada em modo foco (avisos retidos), escolhe 1 de 3 e pede ajuda; o alerta chega na web na hora.
5. **Confirmação:** Caio aprova uma tarefa ("fez sozinha") e Ana aprova em lote; o histórico mostra quem aprovou; o app atualiza.
6. **Gamificação:** peças creditadas, habilidade evolui, conquista nova com celebração; troca pedida no app e aprovada na web; extrato coerente.
7. **Ações repetidas:** dois responsáveis aprovam juntos → 1 crédito; pedido de troca em dobro → 1 pedido.
8. **Exceções:** tarefa não realizada no fim do dia (sem punição), "Revisar juntos" e adiamento.
9. **Saldo insuficiente:** mensagem clara e nenhum débito.
10. **Permissões:** a criança não aprova (RLS nega); a família B não lê a família A.
11. **Persistência:** fechar e abrir web e app → dados e preferências preservados.
12. **Acessibilidade:** fluxo da web só no teclado; jornada no TalkBack; dislexia, alto contraste, baixo estímulo e A+++ mudam a experiência.
13. **CI/CD:** CI verde (lint, typecheck, unitários, integração, E2E, builds), web publicada, APK na release `v1.0.0`.
14. **Vídeo** de até 15 minutos.

## Próximos passos imediatos (D1, 30/11)

- [ ] Criar o board e as labels a partir deste plano ([S0-01](./sprint-0-fundacao/01-board-e-fluxo-de-git.md))
- [ ] Ativar o GitHub Pages (Settings → Pages → GitHub Actions) e rodar o workflow do Storybook
- [ ] Dev 1 cria o projeto gratuito no Supabase e o ambiente local ([S0-02](./sprint-0-fundacao/02-supabase-gratuito.md))
- [ ] Dev 2 abre o ADR-001 para revisão até o D3 ([S0-03](./sprint-0-fundacao/03-adr-regras-de-tarefas.md))
- [ ] Registrar nos ADRs 002 a 004 as decisões aceitas em 28/11, com status **aceito** ([S0-04](./sprint-0-fundacao/04-adr-gamificacao.md), [S0-05](./sprint-0-fundacao/05-adr-acesso-e-consistencia.md))
- [ ] Time revisa o [inventário de telas](../telas.md) e leva aos ADRs as [propostas do Figma completo](#o-que-o-figma-completo-acrescenta)
- [ ] Dev 3 organiza os módulos dos apps ([S0-07](./sprint-0-fundacao/07-modulos-e-regra-de-dependencia.md)) e começa os componentes web ([S1-08](./sprint-1-nucleo/08-componentes-web-base.md))
- [ ] Quem cuida do Figma faz os [ajustes pendentes](./sprint-0-fundacao/README.md#ajustes-no-figma)
- [ ] Cada dev roda o seu spike até o D4 ([S0-06](./sprint-0-fundacao/06-spikes.md))
