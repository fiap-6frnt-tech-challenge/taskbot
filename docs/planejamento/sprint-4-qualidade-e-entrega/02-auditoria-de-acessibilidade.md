# S4-02 — Auditoria de acessibilidade e evidências

| | |
| --- | --- |
| **Sprint** | [Sprint 4 — Qualidade e entrega](./README.md) |
| **Owner** | Dev 3 (Design System, app e acessibilidade) |
| **Duração** | 2 dias |
| **Prioridade** | P0 |
| **Branch** | `dev3-app/auditoria-de-acessibilidade` |
| **Depende de** | S3-07, S3-10 |
| **Desbloqueia** | S4-06, S4-08 |

## Contexto

O briefing usa a WCAG 2.2 AA como referência e pede evidência mínima: contraste e texto ampliado sem perda, fluxo web com teclado, leitor de tela no mobile, verificação semântica na web, alvos de toque, rótulos, erros sem depender de cor e as personalizações (p. 28). Ferramentas automáticas não substituem a verificação manual.

## Implementação

1. **Automático:** axe (E2E e Storybook), Lighthouse nas telas principais da web, teste de contraste dos tokens.
2. **Manual na web:** jornada do responsável só com teclado (ordem, foco visível, sem armadilha); NVDA no painel, na fila e no formulário de tarefas; zoom de 200% e nível A+++.
3. **Manual no app:** jornada da criança no TalkBack (perfil, Meu dia, tarefa guiada, ajuda, loja); alvos de 48 px; fonte do sistema no máximo.
4. **Personalização:** capturas antes e depois de cada preferência (dislexia, alto contraste, tema escuro, modo simples, baixo estímulo, sons).
5. `docs/design-e-acessibilidade.md`:
   - estratégia de tokens e componentes;
   - preferências e como cada uma muda a experiência;
   - tabela de verificações (o quê, como, resultado, data);
   - limitações conhecidas.
6. Lista de problemas priorizada para o S4-06.

## Validação

- [ ] Cada linha da tabela "Acessibilidade · Como comprovar" do briefing tem evidência registrada
- [ ] Vídeo curto (para o S4-08) com o TalkBack na jornada da criança

## Andamento em 27/12/2026

Resultados automáticos, lista priorizada e roteiro para as verificações manuais estão em [design e acessibilidade](../../design-e-acessibilidade.md). O usuário relatou sucesso nos testes de preferências, NVDA, TalkBack, zoom e teclado, além de verificar fonte máxima e alvos de toque na web e no app. As capturas e o vídeo serão feitos depois. Os dois itens acima seguem abertos: faltam o briefing original para conferir a tabela literalmente e a gravação com TalkBack.
