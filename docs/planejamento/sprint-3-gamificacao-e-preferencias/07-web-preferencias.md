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
2. Tela com os alternadores segmentados do Figma, o controle de volume com "Testar som" e as ações Salvar e Restaurar padrão.
3. Prévia ao vivo: aplica os atributos dos tokens (`data-modo`, `data-tema`, `data-contraste`, `data-fonte`, `data-baixo-estimulo`) num iframe com o "Meu dia" de exemplo, para o nível de fonte em rem funcionar.
4. Seletor de perfil (Lia, Theo e "Responsáveis", para as preferências da área dos pais).

## Validação

- [ ] Mudar uma opção muda a prévia na hora, sem salvar
- [ ] Depois de salvar, o app abre a Lia com as preferências novas
- [ ] Controles usáveis com teclado e leitor de tela (grupos de rádio com rótulo)
