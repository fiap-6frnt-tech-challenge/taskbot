# S3-10 — App: preferências aplicadas, sons e baixo estímulo

| | |
| --- | --- |
| **Sprint** | [Sprint 3 — Gamificação e preferências](./README.md) |
| **Owner** | Dev 3 (Design System, app e acessibilidade) |
| **Duração** | 1.5 dia |
| **Prioridade** | P0 |
| **Branch** | `dev3-app/preferencias-aplicadas` |
| **Depende de** | S1-10, S3-07 |
| **Desbloqueia** | S4-02 |

## Contexto

As preferências precisam ser reaplicadas em novos acessos e mudar de fato a experiência (briefing p. 12). O provedor de preferências do S1-10 já lê o perfil; falta aplicar tudo em todas as telas da criança.

## Implementação

1. **Leitura:** 4 níveis somados ao `fontScale` do sistema; Atkinson (×1,12) e OpenDyslexic (×1,22) com o espaçamento dos tokens.
2. **Cores:** tema claro, escuro ou do sistema; alto contraste sem aurora nem pontilhado.
3. **Modo simples:** uma tarefa por tela; sem patentes, peças raras, estatísticas e escolhas extras.
4. **Baixo estímulo:** sem animações nem transições; sons desligados por padrão; mascote parado; respeitar também o "reduzir movimento" do sistema (`useReducedMotion`).
5. **Sons:** os 6 sons aprovados (CC0 ou gerados, menos de 1 s), com volume próprio e um aviso visual equivalente para cada um.

## Validação

- [x] Cenário "Persistência": fechar e abrir o app mantém as preferências da Lia
- [x] Cada preferência demonstrável lado a lado (capturas para o S4-02)
- [x] Nenhum som toca com baixo estímulo ou volume zero

## Cuidados

- **Sons:** os 6 sons do Figma (Movimento e som) passam por um provedor só, na raiz do app (`infra/sons.tsx`). A regra fica em `infra/regras-de-som.ts`, com teste: cada som toca só no modo em que o Figma o marca (no Laboratório, só o clique e o bipe), no volume da criança, e nada toca com baixo estímulo, sons desligados ou volume zero. Clique (0,08 s), encaixe (0,24 s), bipe de 2 tons (0,42 s) e sinal de ajuda (0,90 s) foram gerados para o projeto, sem licença de terceiros. O sino e a melodia já existiam. O `concluida.wav` saiu, e o bipe de aprovação toca no lugar dele.
- **Aviso visual de cada som:**

  | Som | Quando | Aviso visual |
  | --- | --- | --- |
  | Clique | toque em `Botao` e no botão de ajuda | o fundo pressionado do botão |
  | Bipe de aprovação | a aprovação chega pelo tempo real, ou a tarefa de confirmação automática é enviada | o aviso "tarefa aprovada!" ou o cartão da tarefa feita |
  | Sinal de ajuda | o pedido de ajuda é enviado | o diálogo "Pedido de ajuda enviado" |
  | Sino | fim do temporizador | "O tempo acabou. Termine no seu ritmo." |
  | Encaixe e melodia | celebração de conquista (a melodia entra 300 ms depois, só com nível novo) | a peça encaixando e o diálogo da conquista |

- **Onde o som é ligado:** o `Botao` e o `BotaoDeAjuda` do ui-native leem o contexto `SomDoToque`, e sem provedor nada toca (Storybook e web ficam mudos). O aviso ganhou o campo `som`: o bipe toca quando o aviso chega, mesmo que ele espere a vez na fila. Os players nascem num efeito (`createAudioPlayer`), porque o Expo web renderiza no servidor, onde não há `Audio`.
- **Baixo estímulo e "reduzir movimento":** a troca de tela fica sem animação. O mascote do Ateliê sobe e desce 7 px em 3,2 s (prop `flutuar` no `Mascote` e no `RoboMontado`, na web e no nativo) e fica parado com baixo estímulo ou com "Remover animações" / `prefers-reduced-motion`. Ele aparece no cartão de destaque, na tela da tarefa e na vitrine da Oficina. A celebração, o carimbo, o diálogo e o carregando já respeitavam as duas coisas. A hélice girando, o brilho do check e as ondas de ajuda do Figma ainda não existem no app e ficaram de fora.
- **Alto contraste e baixo estímulo:** a aurora do Laboratório virou o componente `Aurora` e agora aparece também em Habilidades e na Loja. Ela sai no alto contraste, no baixo estímulo e no modo simples, junto com o degradê da peça rara e a grade do manual técnico (web e nativo).
- **Leitura:** o ×1,12 e o ×1,22 valem para a entrelinha e os espaços. O tamanho da letra só muda nos papéis do `readingTypeScale`. O `useEstilos` do ui-native multiplica padding, margin e gap das folhas, como `--espaco-*` na web. Ele entrou nos componentes do ui-native e nas telas da criança. A área dos pais e as telas de acesso ficam no padrão, e as preferências do responsável no app continuam para depois.
- **Fontes no Expo web (já era assim):** o expo-font registra cada arquivo só com o nome do peso (`Nunito_700Bold`), e o `Texto` da web pede a família e o peso, como no Storybook. Por isso, no navegador, todo texto caía na fonte do sistema. `registrarFontesPorFamilia` (só na web) registra cada arquivo também com a família e o peso. No Android e no iOS nada muda.
- **Modo simples:** a Oficina e Habilidades mostram só o robô e a próxima peça, sem contador, patentes, raras, selos e estatísticas. A próxima peça é a mais perto do próximo nível: no Ateliê sem números, no Laboratório com o XP. O Meu dia já mostrava uma tarefa por tela. A Loja continua igual, só sem o botão de ajuda.
- **Barra de abas na web:** a faixa atrás da barra usava o fundo da raiz, que é claro, e ficava clara no tema escuro. Agora ela usa o fundo da criança. Com as fontes carregando, a OpenDyslexic e o nível 4 cortavam "TaskBot" e "Loja" a 390 px: a barra passou a quebrar linha.
- **Persistência:** as preferências vêm do perfil (`children.preferences`) a cada abertura, e nada fica só na memória do aparelho.
- **Testado** contra o Supabase local, com Playwright no Expo web (390 px). O responsável mudou as preferências pelo banco, como a tela da web (S3-07) faz. Passaram:
  - fechar e abrir a página mantém a OpenDyslexic, o nível 3 e o tema escuro da Lia;
  - os 4 níveis de fonte (30, 33,75, 37,5 e 42 px no título);
  - Atkinson e OpenDyslexic carregadas, com entrelinha e respiro ×1,12 e ×1,22;
  - tema escuro, alto contraste claro (branco puro) e escuro (preto puro);
  - modo simples no Meu dia e na Oficina;
  - mascote flutuando no Ateliê e parado com baixo estímulo e com "reduzir movimento" do navegador;
  - aurora e grade fora no alto contraste e no baixo estímulo;
  - os 5 sons de toque, ajuda, aprovação e conquista no volume da Lia (0,6 e 0,3);
  - nenhum som com volume zero, baixo estímulo ou sons desligados;
  - no Laboratório, só o clique e o bipe.

  O axe só acusa `document-title`, porque o Expo web não põe `<title>`, o que já acontecia antes. As comparações estão em 9 capturas lado a lado.
- **Falta testar:** num aparelho Android, o som e o volume reais, o "Remover animações" do sistema, a escala de fonte do sistema somada ao nível 4 e o TalkBack.
