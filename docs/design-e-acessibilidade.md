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

Escopo desta execução: revisão do código em `e3b363d`, Windows, em 27/12/2026. **Passou** refere-se somente ao escopo descrito. **Pendente** não significa que foi encontrado um defeito. Registre versão do app/commit, dispositivo, sistema, navegador ou leitor de tela, data, resultado e link do artefato em cada execução posterior.

**Retorno do usuário em 27/12/2026:** as preferências, o NVDA, o TalkBack, o zoom e a navegação só pelo teclado funcionaram nos testes que realizou. Também verificou fonte no máximo e alvos de toque, na web e no app. As versões, os aparelhos e a cobertura individual de cada tela não foram detalhados. Capturas e vídeo serão feitos depois.

| O quê | Como | Resultado e evidência | Data |
| --- | --- | --- | --- |
| Contraste dos tokens | `pnpm --filter @taskbot/design-tokens test` | **Passou:** 55 testes, incluindo 12 pares em quatro combinações de tema e contraste. Não verifica todos os componentes renderizados. | 27/12/2026 |
| Regras de som e demais testes mobile | `pnpm --filter @taskbot/mobile test` | **Passou:** 16 testes em 5 arquivos; inclui som desligado, baixo estímulo e volume zero. Não testa áudio do aparelho. | 27/12/2026 |
| Storybook | `pnpm --filter @taskbot/storybook build` e `pnpm --filter @taskbot/web test:a11y:storybook` | **712 verificações** em 178 histórias e quatro configurações; a [primeira execução](evidencias/axe-storybook.json) sinalizou 23 combinações com `color-contrast` sério em carimbos. No [reteste das 10 histórias sinalizadas](evidencias/axe-storybook-reteste.json), com espera de 800 ms após a renderização, as 40 combinações passaram. Isso sugere influência da animação de entrada; o contraste durante a animação deve ser investigado. O build passou com avisos de resolução de tsconfig em `.turbo/install-repair-partial`. | 27/12/2026 |
| axe nas jornadas web | `pnpm --filter @taskbot/web exec playwright test e2e/responsavel.e2e.ts e2e/jornada.e2e.ts e2e/crianca.e2e.ts` com Supabase local | **Passou:** 3 testes, com axe em entrada, painel, tarefas, fila vazia e preenchida, preferências e telas da criança. O filtro falha apenas para violações sérias/críticas e não cobre todos os estados. | 27/12/2026 |
| Lighthouse, telas principais web | Lighthouse 13.9.1, Chrome 159 headless, categoria Acessibilidade, viewport móvel 412 × 823; relatórios JSON por tela | **Entrada 100, painel 100, fila 100, formulário de tarefas 97, preferências 100**; todos ≥ 95. Entrada com Supabase local; demais em modo demonstração. A fila estava vazia. O formulário aponta alvo parcialmente encoberto; ver lista para S4-06. [Relatórios](evidencias/). Uma pontuação não garante conformidade. | 27/12/2026 |
| Semântica, rótulos e erros web | axe e inspeção manual da árvore de acessibilidade, incluindo erros e estados | **Pendente:** verificar nomes, papéis, estados, associação de erros e que a informação não dependa só da cor. | — |
| Jornada do responsável por teclado | Apenas Tab, Shift+Tab, Enter, Espaço, setas e Esc | **Relato do usuário:** o teste usando apenas teclado funcionou. As telas e os estados verificados não foram detalhados. O E2E da criança usa teclado em parte da jornada. | 27/12/2026 |
| NVDA na web | NVDA e navegador: painel, fila vazia e preenchida, formulário e erros | **Relato do usuário:** funcionou no que foi testado. Telas, versões e evidências não especificadas; cobertura de todos os cenários ainda não confirmada. | 27/12/2026 |
| Zoom e texto ampliado | Navegador a 200%, A+++ e combinação dos dois; usar 320 CSS px quando aplicável | **Relato do usuário:** teste de zoom funcionou. Telas, ajustes e evidências não especificados; cobertura de todas as combinações ainda não confirmada. | 27/12/2026 |
| TalkBack na jornada da criança | Android: perfil/PIN → Meu dia → tarefa guiada → ajuda → loja | **Relato do usuário:** teste com TalkBack funcionou. Telas, aparelho e vídeo não especificados; cobertura completa e gravação para S4-08 ainda não confirmadas. | 27/12/2026 |
| Alvos de toque e texto do sistema | Android com fonte no máximo e A+++; medir alvos interativos e testar toque | **Relato do usuário:** verificou fonte no máximo e alvos de toque na web e no app. Não foram detalhados os aparelhos, as medidas ou a cobertura por tela. | 27/12/2026 |
| Personalizações | Capturar antes/depois para cada linha da tabela de preferências, com perfil e valores identificados | **Relato do usuário:** preferências funcionaram no que foi testado. Permanecem pendentes os detalhes dos cenários e arquivos ou links de evidência; áudio e movimento precisam de gravação ou relato, além das capturas. | 27/12/2026 |

O briefing original (inclusive a tabela “Acessibilidade · Como comprovar”, p. 28) não está no repositório. As linhas acima seguem o resumo da task; a correspondência literal com cada linha do briefing precisa ser conferida com o documento original antes de marcar o aceite.

Para repetir o axe no Storybook, instale as dependências e o Chromium do Playwright, rode `pnpm --filter @taskbot/storybook build` e depois `pnpm --filter @taskbot/web test:a11y:storybook`. O script verifica cada história em quatro configurações de globals; histórias que fixam globals próprios continuam usando os valores definidos nelas. Ele espera 800 ms após a renderização para medir o estado assentado; a primeira execução documentada acima foi feita antes de acrescentar essa espera. Violações sérias/críticas e erros de execução fazem o comando falhar. Para salvar o JSON, defina `AUDITORIA_ARQUIVO` como o caminho desejado; `AUDITORIA_CHROMIUM` permite apontar para outro executável Chromium compatível. Para repetir as histórias de um relatório, defina `AUDITORIA_REPETIR` com o caminho do JSON anterior.

Para repetir o Lighthouse, inicie a web em produção com os dados e a sessão desejados e rode, por exemplo, `pnpm dlx lighthouse@13.9.1 http://localhost:3000/entrar --only-categories=accessibility --output=json --output-path=./lighthouse-entrar.json --chrome-flags="--headless"`. Para páginas autenticadas, use uma sessão válida ou o modo demonstração e confira no relatório que `finalDisplayedUrl` é a tela pretendida, e não um redirecionamento para a entrada. Repita com fila preenchida e outros estados relevantes.

## Roteiro para as evidências manuais

1. Use dados de demonstração e anote o commit, versão, configurações e ambiente. No navegador, percorra a jornada do responsável somente com teclado; abra e feche diálogos e force um erro no formulário. Repita com NVDA e depois com zoom de 200% e A+++.
2. No Android, ligue TalkBack e percorra perfil/PIN, Meu dia, tarefa com etapas, pedido de ajuda e loja. Grave tela e áudio de modo que os anúncios sejam audíveis. Confira nome, papel, estado e ordem de leitura; evite incluir credenciais ou dados pessoais no vídeo.
3. Na mesma jornada, ajuste a fonte do sistema ao máximo e A+++ no perfil; verifique acesso, leitura e alvos de 48 dp. Para cada preferência da tabela, registre a mesma tela antes e depois. Grave também som e movimento quando necessário.
4. Anexe as evidências à entrega ou ao repositório em local acordado, com links nesta tabela. Para cada falha, registre tela, passos, esperado, observado, ambiente e gravidade; repita após a correção. Não marque a S4-02 como concluída até obter as evidências exigidas.

## Lista priorizada para S4-06

| Prioridade | Problema ou investigação | Evidência e próximo passo |
| --- | --- | --- |
| Alta, investigar | No formulário de tarefas aberto em viewport móvel, a navegação inferior encobre parte do campo “Título”; Lighthouse aponta `target-size` sério, apesar da caixa medir 346 × 50 px. | [Relatório Lighthouse](evidencias/lighthouse-tarefas.json), auditoria `target-size`. Reproduzir ao rolar e focar por teclado/toque; avaliar se a barra impede acesso ou foco e corrigir o espaço/rolagem se confirmado. |
| Alta, investigar | O axe sinalizou contraste sério em carimbos no início de 23 combinações; depois de 800 ms, as dez histórias afetadas passaram nas quatro configurações. | [Primeira execução](evidencias/axe-storybook.json) e [reteste](evidencias/axe-storybook-reteste.json). Investigar opacidade e legibilidade durante a animação na web e no react-native-web; verificar a experiência nativa e repetir o axe após eventual correção. Não tratar a sinalização inicial como falha persistente do estado final. |
| Alta, a confirmar em aparelho | Rótulos acessíveis da fila mobile permanecem “Aprovar”, “Revisar juntos” e “Desfazer” enquanto o texto visível muda para “Aprovando…”, “Devolvendo…” e “Desfazendo…”. | Inspeção de `apps/mobile/src/modules/fila/aprovacao.tsx`; confirmar anúncio e estado ocupado no TalkBack, ajustar o rótulo e criar teste de regressão. O relato S3-11 já havia apontado o padrão. |
| Média, investigar | Campo de texto nativo mostra mensagem de erro em texto, sem o ícone que a versão web apresenta. | `packages/ui-native/src/campo-texto.tsx` e relato S3-11. O texto já evita depender somente de cor; conferir identificação e anúncio do erro no TalkBack antes de classificar como falha. |
| A classificar | Falhas encontradas nos testes pendentes. | Priorizar bloqueios de jornada, depois violações AA, depois incômodos. Registrar reprodução e teste de regressão na S4-06; não presumir aprovação das jornadas ainda não testadas. |

## Limitações conhecidas

- O usuário relatou sucesso nos testes manuais de teclado, NVDA, TalkBack, zoom, fonte máxima e alvos de toque; a cobertura por tela, os aparelhos e as medidas não foram detalhados. A fila preenchida não foi medida pelo Lighthouse; um resultado automático não cobre todos os estados ou garante ausência de problemas.
- Vídeo TalkBack e capturas antes/depois serão feitos depois e ainda não estão disponíveis. A reprodução de áudio real no Android não teve resultado específico registrado.
- Os testes de contraste cobrem os pares explicitamente listados em `packages/design-tokens/src/contrast.ts`, não todas as combinações de textos, ícones, bordas, estados, imagens ou sobreposições.
- Durante os E2E, o Supabase local registrou `PGRST202` para `public.example_children`, embora os três testes selecionados tenham passado. A ação de carregar a família de exemplo não foi validada nessa execução; conferir o estado das migrações locais sem presumir que a função exista nesse banco.
- Não há base para afirmar conformidade WCAG 2.2 AA completa. A validação da tabela original do briefing continua pendente.
