# S3-04 — App: Loja de trocas

| | |
| --- | --- |
| **Sprint** | [Sprint 3 — Gamificação e preferências](./README.md) |
| **Owner** | Dev 1 (Dados, segurança e plataforma) |
| **Duração** | 1 dia |
| **Prioridade** | P0 |
| **Branch** | `dev1-dados/app-loja` |
| **Depende de** | S1-06, S2-03 |
| **Desbloqueia** | S4-01 |

## Contexto

A loja ("Troque peças por momentos") é obrigatória na área da criança (briefing p. 9). As regras de reserva e de pedido idempotente estão no S1-06 e nas RPCs do S1-02. Os estados, os textos e os exemplos estão no [ADR-002](../../adr/0002-gamificacao.md) e na [seção 12 da gamificação](../../gamificacao.md#12-trocas).

## Implementação

1. **Lista** das experiências ativas da família, com o custo e a marca "vira selo de família".
   - O contador mostra o saldo disponível: o saldo menos os pedidos aguardando.
   - Com um pedido aguardando, a explicação vem em linguagem simples, como "Você tem 12 peças para usar. 50 estão guardadas no pedido do Passeio no parque."
2. **Pedir troca**, com confirmação.
   - Sem saldo disponível, o botão fica desabilitado com o texto do Figma: "Faltam 4 peças".
   - Se o servidor devolver `saldo_insuficiente` (outro pedido passou antes), a tela mostra o mesmo texto e atualiza o saldo.
   - Tocar de novo devolve o mesmo pedido.
3. **"Meus pedidos"**, com os estados e os textos do ADR-002:

   | Estado | Texto | Ação |
   | --- | --- | --- |
   | Aguardando | "Pedido enviado. As peças ficam guardadas até seu responsável responder." | "Cancelar pedido" |
   | Combinada | "✓ Aprovada · combinar dia" ou "Combinado para sáb, 28" | — |
   | Realizada | "★ Realizada" | — |
   | Recusada | "Agora não. As peças estão livres de novo para outra troca." | — |
   | Cancelada | "Pedido cancelado. As peças estão livres de novo." | — |

4. **Tempo real:** a decisão na web atualiza o pedido e o saldo no app.
5. No Laboratório, a tela é a mesma ("Trocas"), com os tokens do modo.

## Validação

- [x] Cenário "Saldo insuficiente": a troca não é criada e nada é debitado
- [x] Toque duplo em "Pedir" cria um pedido só
- [x] Pedir reduz o saldo disponível na hora; cancelar ou ter o pedido recusado devolve as peças ao disponível, sem linha de estorno
- [x] Com saldo para uma troca só, o segundo pedido mostra "Faltam N peças" (G8 da [gamificação](../../gamificacao.md#g8--cenário-e-duas-trocas-em-sequência))
- [x] Nenhum texto da loja fala em perda: as peças "ficam guardadas" e "estão livres de novo"
- [ ] Toda a loja funciona com TalkBack (no navegador, só os nomes acessíveis, o teclado e o axe; falta um aparelho ou emulador com TalkBack)

## Cuidados

- **Dados:** entrou o caso de uso `getShop` no domínio, com testes em `packages/domain/test/loja.test.ts`. Ele devolve as experiências ativas da mais barata à mais cara, quanto falta no disponível, o pedido aguardando de cada experiência e "Meus pedidos" (aguardando e combinados primeiro, depois os encerrados, do mais recente ao mais antigo). `balanceOf` saiu de `getBalance` para a loja calcular o saldo sem buscar os pedidos duas vezes.
- **Sem saldo:** como no Figma, a barra rosa (`--s-rosa`, a cor forte de Autocuidado), "Faltam 4 peças" e o botão "Ainda não" desabilitado. Com um pedido aguardando, o cartão troca o botão por "Pedido enviado · aguardando".
- **Pedir e cancelar** pedem confirmação num diálogo. Se o servidor devolve `saldo_insuficiente`, o aviso diz "Faltam 14 peças para Escolher o jantar de sábado." e a loja recarrega. Se a experiência foi arquivada, o aviso diz que ela saiu da loja. Se o responsável respondeu antes do cancelamento, o aviso diz isso.
- **Meus pedidos:** a criança não lê os responsáveis nem as experiências arquivadas (RLS). Por isso, a linha mostra o dia do pedido e o custo, sem o "aprovada por Ana" do Figma, e o pedido de uma experiência arquivada aparece como "Experiência que saiu da loja".
- **Explicação do saldo:** "no pedido de Passeio no parque", com "de", porque muitos títulos começam com verbo ("Cozinhar juntos"). Com mais de um pedido aguardando: "60 estão guardadas em 2 pedidos".
- **Tempo real:** `redemptions` entrou nas tabelas de `subscribeToFamilyChanges`. A loja assina `redemptions` e `task_completions` (`useTempoRealDaLoja`), e a RLS entrega à criança só as linhas dela.
- **Aba:** o Figma chama de "Loja" nos dois modos, com presente no Ateliê e ingresso no Laboratório. Os ícones vieram do Duotone do design system. O Laboratório não tem a tela no Figma: é a mesma tela, com os tokens do modo.
- **Design System:** o ui-native ganhou o `Selo` genérico, com as props do `Selo` da web e mais `simbolo`, que o leitor de tela não lê. Os exemplos entraram na história "Nativos/Selos, etiquetas e etapas".
- **Medidas do Figma (390 px):** título 27/110% (no Chrome, Baloo 2 a 27 px mede 380 px e quebra em duas linhas); cartões com 20 px de respiro, 10 px entre os itens e ícone de 72 px; linhas de pedido com ícone de 36 px, título em Corpo forte, detalhe em Legenda e o estado recuado 48 px. Em 640 px ou mais, duas colunas.
- **Avisos no navegador:** o react-native-web sempre diz que há leitor de tela, e o `Aviso` só sai quando alguém fecha. No Android e no iOS, ele sai em 5 s.
- **Testado** contra o Supabase local, com Playwright no Expo web (390 e 1024 px), com Lia no Ateliê e Theo no Laboratório. As decisões do responsável foram feitas pelas RPCs, como na web. Passaram: toque duplo, saldo insuficiente com outro pedido feito antes em outro aparelho, cancelar, "Agora não", "Combinado para sáb, 26", "★ Realizada", o tempo real (de 0,2 a 1,3 s, sem recarregar) e a ausência de estornos. O axe só acusa `document-title`, porque o Expo web não põe `<title>`, o que já acontecia antes.
- **Falta testar:** TalkBack, um aparelho Android e o Supabase hospedado (S3-00).
