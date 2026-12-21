# S3-07 — Web: Preferências com prévia ao vivo

| | |
| --- | --- |
| **Sprint** | [Sprint 3 — Gamificação e preferências](./README.md) |
| **Owner** | Dev 2 (Domínio e área dos pais) |
| **Duração** | 1 dia |
| **Prioridade** | P0 |
| **Branch** | `dev2-web/preferencias` |
| **Depende de** | S1-08 |
| **Desbloqueia** | S3-10, S4-02 |

## Contexto

O Figma tem a tela "Preferências de Lia" com interface, tamanho da fonte, tema, contraste, fonte de leitura, complexidade, baixo estímulo, sons e volume, e a prévia "Como fica". O briefing exige preferências persistidas por criança que alterem de fato a experiência (p. 12).

## Implementação

1. Caso de uso `updatePreferences(childId, prefs)` e `setInterfaceOverride`; persistência em `children.preferences`.
2. Tela com os alternadores segmentados do Figma, o controle de volume com "Ouvir exemplo" e a ação Restaurar padrão. Cada mudança grava sozinha, como no Figma, que não tem botão Salvar.
3. Prévia ao vivo: aplica os atributos dos tokens (`data-modo`, `data-tema`, `data-contraste`, `data-fonte`, `data-baixo-estimulo`) num iframe com o "Meu dia" de exemplo, para o nível de fonte em rem funcionar.
4. Seletor de perfil (Lia, Theo e "Responsáveis", para as preferências da área dos pais).

## Validação

- [x] Mudar uma opção muda a prévia na hora, sem salvar
- [x] Depois de salvar, o app abre a Lia com as preferências novas (área da criança na web e `getMyDay`, que o app usa; o simulador do iPhone não foi aberto)
- [x] Controles usáveis com teclado e leitor de tela (grupos de rádio com rótulo)

## Cuidados

- **Grava a cada mudança.** Não há botão Salvar. A tela avisa "Salvo." numa região `role="status"`, e o leitor de tela ouve. Se a gravação falha, a opção volta ao valor anterior e o erro aparece no mesmo lugar. O volume espera 400 ms parado antes de gravar, para não gravar a cada passo do controle.
- **Preferências de cada responsável.** A migração `20261221000000_preferencias_do_responsavel.sql` cria `guardians.preferences` (jsonb, padrão `{}`) e libera a escrita só nessa coluna, e só no próprio perfil (a política que já existia). Cada adulto escolhe tamanho da fonte, tema, contraste, fonte de leitura e baixo estímulo para a própria área dos pais. Interface, complexidade, sons e volume só existem para a criança.
- **`setInterfaceOverride`** é o `updateChild` que já existia, com `interfaceOverride`. Não foi criado outro caso de uso.
- **Baixo estímulo e sons.** Vale o ADR-002: com baixo estímulo não há som. O Figma dizia "Desliga os sons, que podem ser religados"; a descrição virou "Sem animações e sem sons". Enquanto ele está ligado, Sons fica travado em Desligados e o volume também trava. A escolha de sons fica guardada e volta quando o baixo estímulo desliga. `AlternadorSegmentado` ganhou `desabilitado`, com story.
- **A prévia** é um iframe (`/preferencias/previa`) com os tokens do modo da criança (Ateliê ou Laboratório). O Figma mostra o cartão com o estilo dos pais. Os dados vão por `postMessage`, sem recarregar a página.
- **Cor e fonte herdadas.** Os atributos de preferência ficam num elemento abaixo do `body`, e a cor, o fundo e a fonte do `body` já chegavam calculados. Com o tema escuro, o texto ficava escuro sobre fundo escuro. `globals.css` agora recalcula cor, fonte e fundo onde os atributos aparecem. Isso também vale para a área da criança.
- **Rotas protegidas.** `/preferencias`, `/trocas` e `/recompensas` entraram em `ROTAS_DO_RESPONSAVEL` no proxy.
- **Histórico.** Uma mudança só de preferências aparece como "mudou as preferências de Lia".
- **Não testado:** o app no simulador do iPhone; a área dos pais no app, que ainda não aplica as preferências do responsável (S3-10 ou depois); o som de "Ouvir exemplo", que foi só clicado, sem ouvir.
