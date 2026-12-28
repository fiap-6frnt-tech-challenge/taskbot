# Design e acessibilidade

O TaskBot usa a WCAG 2.2 AA como referência. Este documento reúne a estratégia, os resultados disponíveis e as pendências da auditoria [S4-02](planejamento/sprint-4-qualidade-e-entrega/02-auditoria-de-acessibilidade.md). Não é uma declaração de conformidade: testes automáticos não verificam toda a experiência, e os testes manuais abaixo ainda precisam ser executados.

## Estratégia

O [DESIGN.md](../DESIGN.md) descreve as decisões, a anatomia e os estados dos componentes. `packages/design-tokens` concentra cores semânticas, tipografia, espaçamento, movimento e tamanho de alvo. A web usa as variáveis CSS geradas por `toCss()` e os componentes de `packages/ui`; o app usa os mesmos valores resolvidos pelo provedor de `packages/ui-native`. O Storybook documenta componentes web e nativos via react-native-web.

Os pares de cores previstos são testados em claro e escuro, com contraste padrão e alto: 4,5:1 para os pares de texto especificados e 3:1 para o foco sobre o fundo. Isso não mede todos os pares realmente renderizados ou todos os estados. O alvo mínimo do projeto é 48 px na web e 48 dp no Android; botões Mini nativos usam `hitSlop` vertical. Rótulos visíveis, elementos nativos, foco visível, texto e símbolos junto das cores e mensagens de erro fazem parte da estratégia. Eles precisam ser conferidos em cada jornada, não apenas no componente isolado.

## Preferências

As preferências são salvas por perfil; a área dos responsáveis tem escolhas próprias de fonte, tema, contraste e baixo estímulo. A prévia web mostra um exemplo, não substitui a conferência da experiência completa no app. Para crianças:

| Preferência | Efeito previsto | Evidência que falta |
| --- | --- | --- |
| A a A+++ | Escala de 100%, 112,5%, 125% e 140%; no app também respeita a escala do sistema. | Capturas e teste de uso sem cortes com A+++ e fonte do Android no máximo. |
| Leitura facilitada / dislexia | Atkinson Hyperlegible / OpenDyslexic, com maior espaçamento. | Antes/depois e legibilidade dos acentos no Android. |
| Alto contraste | Cores e bordas mais fortes; remove detalhes decorativos como aurora. | Antes/depois em claro e escuro e inspeção dos controles. |
| Tema | Claro, escuro ou sistema. | Antes/depois e legibilidade de estados, inclusive erros. |
| Modo simples | Reduz escolhas e conteúdo secundário; mostra uma tarefa por vez no Meu dia. | Antes/depois do Meu dia e da Oficina. |
| Baixo estímulo | Reduz movimento e desliga sons; remove decoração. | Antes/depois e gravação que permita conferir movimento e som. |
| Sons e volume | Sons opcionais com volume próprio e retorno visual; baixo estímulo ou volume zero impedem a reprodução. | Registrar estado ligado/desligado e testar áudio real no Android; uma captura isolada não comprova o som. |

O relato da [S3-10](planejamento/sprint-3-gamificacao-e-preferencias/10-app-preferencias-aplicadas.md) descreve comparações no Expo web, mas as nove capturas citadas não estão disponíveis neste repositório. Não as contamos como evidência anexada à entrega. O teste `apps/mobile/test/regras-de-som.test.ts` cobre as regras de volume, não a reprodução no dispositivo.

## Verificações e evidências

Escopo desta execução: revisão do código em `e3b363d`, Windows, em 27/12/2026. Storybook, axe nas jornadas e Lighthouse foram repetidos depois das [correções da S4-06](#correções-da-s4-06), sobre `896113f`, no mesmo dia. **Passou** refere-se somente ao escopo descrito. **Pendente** não significa que foi encontrado um defeito. Registre versão do app/commit, dispositivo, sistema, navegador ou leitor de tela, data, resultado e link do artefato em cada execução posterior.

**Retorno do usuário em 27/12/2026:** as preferências, o NVDA, o TalkBack, o zoom e a navegação só pelo teclado funcionaram nos testes que realizou. Também verificou fonte no máximo e alvos de toque, na web e no app. As versões, os aparelhos e a cobertura individual de cada tela não foram detalhados. Capturas e vídeo serão feitos depois.

| O quê | Como | Resultado e evidência | Data |
| --- | --- | --- | --- |
| Contraste dos tokens | `pnpm --filter @taskbot/design-tokens test` | **Passou:** 55 testes, incluindo 12 pares em quatro combinações de tema e contraste. Não verifica todos os componentes renderizados. | 27/12/2026 |
| Regras de som e demais testes mobile | `pnpm --filter @taskbot/mobile test` | **Passou:** 16 testes em 5 arquivos; inclui som desligado, baixo estímulo e volume zero. Não testa áudio do aparelho. | 27/12/2026 |
| Storybook | `pnpm --filter @taskbot/storybook build` e `pnpm --filter @taskbot/web test:a11y:storybook` | **Passou depois da S4-06:** [712 verificações](evidencias/axe-storybook-s4-06.json) em 178 histórias e quatro configurações, sem violação séria ou crítica, medindo logo após a renderização. Na auditoria, a [primeira execução](evidencias/axe-storybook.json) sinalizou 23 combinações com `color-contrast` sério em carimbos, que só passaram no [reteste](evidencias/axe-storybook-reteste.json) com espera de 800 ms: a animação de entrada esmaecia o texto. | 27/12/2026 |
| axe nas jornadas web | `pnpm --filter @taskbot/web test:e2e` com Supabase local | **Passou:** 8 testes, com axe em entrada, painel, tarefas, fila vazia e preenchida, preferências e telas da criança, e o formulário de tarefas no celular. O filtro falha apenas para violações sérias/críticas e não cobre todos os estados. | 27/12/2026 |
| Lighthouse, telas principais web | Lighthouse 13.9.1, Chrome 159 headless, categoria Acessibilidade, viewport móvel 412 × 823; relatórios JSON por tela | **Depois da S4-06: entrada 100, painel 100, fila 100, formulário de tarefas 100, preferências 100** (relatórios com sufixo `-s4-06` em [evidências](evidencias/)). Na auditoria, o formulário tinha 97, por alvo parcialmente encoberto. Entrada com Supabase local; demais em modo demonstração. A fila estava vazia. Uma pontuação não garante conformidade. | 27/12/2026 |
| Semântica, rótulos e erros web | axe e inspeção manual da árvore de acessibilidade, incluindo erros e estados | **Pendente:** verificar nomes, papéis, estados, associação de erros e que a informação não dependa só da cor. | — |
| Jornada do responsável por teclado | Apenas Tab, Shift+Tab, Enter, Espaço, setas e Esc | **Relato do usuário:** o teste usando apenas teclado funcionou. As telas e os estados verificados não foram detalhados. O E2E da criança usa teclado em parte da jornada. | 27/12/2026 |
| NVDA na web | NVDA e navegador: painel, fila vazia e preenchida, formulário e erros | **Relato do usuário:** funcionou no que foi testado. Telas, versões e evidências não especificadas; cobertura de todos os cenários ainda não confirmada. | 27/12/2026 |
| Zoom e texto ampliado | Navegador a 200%, A+++ e combinação dos dois; usar 320 CSS px quando aplicável | **Relato do usuário:** teste de zoom funcionou. Telas, ajustes e evidências não especificados; cobertura de todas as combinações ainda não confirmada. | 27/12/2026 |
| TalkBack na jornada da criança | Android: perfil/PIN → Meu dia → tarefa guiada → ajuda → loja | **Relato do usuário:** teste com TalkBack funcionou. Telas, aparelho e vídeo não especificados; cobertura completa e gravação para S4-08 ainda não confirmadas. | 27/12/2026 |
| Alvos de toque e texto do sistema | Android com fonte no máximo e A+++; medir alvos interativos e testar toque | **Relato do usuário:** verificou fonte no máximo e alvos de toque na web e no app. Não foram detalhados os aparelhos, as medidas ou a cobertura por tela. | 27/12/2026 |
| Personalizações | Capturar antes/depois para cada linha da tabela de preferências, com perfil e valores identificados | **Relato do usuário:** preferências funcionaram no que foi testado. Permanecem pendentes os detalhes dos cenários e arquivos ou links de evidência; áudio e movimento precisam de gravação ou relato, além das capturas. | 27/12/2026 |

O briefing original (inclusive a tabela “Acessibilidade · Como comprovar”, p. 28) não está no repositório. As linhas acima seguem o resumo da task; a correspondência literal com cada linha do briefing precisa ser conferida com o documento original antes de marcar o aceite.

Para repetir o axe no Storybook, instale as dependências e o Chromium do Playwright, rode `pnpm --filter @taskbot/storybook build` e depois `pnpm --filter @taskbot/web test:a11y:storybook`. O script verifica cada história em quatro configurações de globals; histórias que fixam globals próprios continuam usando os valores definidos nelas. Ele mede logo após a renderização, sem esperar animações: uma animação de entrada que esmaeça texto aparece como falha de contraste. Violações sérias/críticas e erros de execução fazem o comando falhar. Para salvar o JSON, defina `AUDITORIA_ARQUIVO` como o caminho desejado; `AUDITORIA_CHROMIUM` permite apontar para outro executável Chromium compatível. Para repetir as histórias de um relatório, defina `AUDITORIA_REPETIR` com o caminho do JSON anterior.

Para repetir o Lighthouse, inicie a web em produção com os dados e a sessão desejados e rode, por exemplo, `pnpm dlx lighthouse@13.9.1 http://localhost:3000/entrar --only-categories=accessibility --output=json --output-path=./lighthouse-entrar.json --chrome-flags="--headless"`. Para páginas autenticadas, use uma sessão válida ou o modo demonstração e confira no relatório que `finalDisplayedUrl` é a tela pretendida, e não um redirecionamento para a entrada. Repita com fila preenchida e outros estados relevantes.

## Roteiro para as evidências manuais

1. Use dados de demonstração e anote o commit, versão, configurações e ambiente. No navegador, percorra a jornada do responsável somente com teclado; abra e feche diálogos e force um erro no formulário. Repita com NVDA e depois com zoom de 200% e A+++.
2. No Android, ligue TalkBack e percorra perfil/PIN, Meu dia, tarefa com etapas, pedido de ajuda e loja. Grave tela e áudio de modo que os anúncios sejam audíveis. Confira nome, papel, estado e ordem de leitura; evite incluir credenciais ou dados pessoais no vídeo.
3. Na mesma jornada, ajuste a fonte do sistema ao máximo e A+++ no perfil; verifique acesso, leitura e alvos de 48 dp. Para cada preferência da tabela, registre a mesma tela antes e depois. Grave também som e movimento quando necessário.
4. Anexe as evidências à entrega ou ao repositório em local acordado, com links nesta tabela. Para cada falha, registre tela, passos, esperado, observado, ambiente e gravidade; repita após a correção. Não marque a S4-02 como concluída até obter as evidências exigidas.

## Correções da S4-06

A lista priorizada pela auditoria, com o que mudou na [S4-06](planejamento/sprint-4-qualidade-e-entrega/06-correcoes-da-auditoria.md) e o que evita a volta do problema.

| Problema | O que mudou | Contra a regressão |
| --- | --- | --- |
| No celular, “Nova tarefa” abria o formulário no fim da página, com o campo “Título” encostado na barra de abas e o resto fora da tela (Lighthouse `target-size`, [relatório](evidencias/lighthouse-tarefas.json)). | Abaixo de 1200 px, abrir uma tarefa nova ou existente rola a página até o painel, que começa logo abaixo do cabeçalho. O foco continua no título do painel. | Teste “no celular, Nova tarefa rola até o formulário…” em `apps/web/e2e/responsavel.e2e.ts`. Lighthouse do formulário: 97 → 100. |
| O axe via texto de carimbo com contraste baixo durante a animação de entrada. | A animação só muda a escala (1,6 → 1); o texto fica opaco o tempo todo, na web e no nativo. | O axe do Storybook não espera mais as animações: 712 verificações sem falha. |
| Na fila do app, o rótulo lido continuava “Aprovar…”, “Revisar juntos…” e “Desfazer…” enquanto a tela mostrava “Aprovando…”, “Devolvendo…” e “Desfazendo…”. O mesmo acontecia no “Desfazer” da fila e em “Confirmar”, “Desfazer” e “Hoje não” do painel, na web. | O rótulo começa pelo texto visível também no estado ocupado, por exemplo “Aprovando…: Arrumar a mochila · Lia”. | `apps/mobile/test/fila-rotulos.test.ts`. Na web, o rótulo é montado a partir do mesmo texto que aparece no botão. |
| O campo de texto nativo mostrava o erro sem o ícone da web. | O ponto na cor de erro aparece antes da mensagem, como na web. A mensagem continua numa região viva. | Histórias com erro em “Web × Nativo › Formulários” e “Nativos › Formulários”. |
| `PGRST202` para `public.example_children` durante o E2E da auditoria. | Nada no código: a função vem da migração `20261225000000_familia_de_exemplo.sql`, que faltava no banco local naquele momento. | `exemplo.test.ts` (integração) passou, e o E2E completo rodou sem `PGRST202`. |

Os testes manuais relatados até 27/12/2026 não apontaram outras falhas.

## Limitações conhecidas

- O usuário relatou sucesso nos testes manuais de teclado, NVDA, TalkBack, zoom, fonte máxima e alvos de toque; a cobertura por tela, os aparelhos e as medidas não foram detalhados. A fila preenchida não foi medida pelo Lighthouse; um resultado automático não cobre todos os estados ou garante ausência de problemas.
- Vídeo TalkBack e capturas antes/depois serão feitos depois e ainda não estão disponíveis. A reprodução de áudio real no Android não teve resultado específico registrado.
- Os testes de contraste cobrem os pares explicitamente listados em `packages/design-tokens/src/contrast.ts`, não todas as combinações de textos, ícones, bordas, estados, imagens ou sobreposições.
- No TalkBack (emulador Android 17, app pelo Expo Go com o código da S4-06, voz em inglês), foram ouvidos “Aprovar como Fez sozinho: Montar quebra-cabeça · Lia”, “Desfazer aprovação: …” e “Desfazendo…: …, busy”, e os campos de e-mail e senha leem a mensagem de erro junto com o nome. Ficaram sem conferência no aparelho: “Aprovando…”, que dura menos que a leitura; “Revisar juntos” e “Devolvendo…”, que não aparecem nas tarefas da família de exemplo; e o anúncio da região viva no instante em que o erro surge.
- Não há base para afirmar conformidade WCAG 2.2 AA completa. A validação da tabela original do briefing continua pendente.
