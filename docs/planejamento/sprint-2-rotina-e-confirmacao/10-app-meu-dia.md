# S2-10 — App: Meu dia

| | |
| --- | --- |
| **Sprint** | [Sprint 2 — Rotina e confirmação](./README.md) |
| **Owner** | Dev 3 (Design System, app e acessibilidade) |
| **Duração** | 1.5 dia |
| **Prioridade** | P0 |
| **Branch** | `dev3-app/meu-dia` |
| **Depende de** | S2-03, S2-09 |
| **Desbloqueia** | S2-11, S2-12, S3-09 |

## Contexto

`meu-dia-screen.tsx` lista as tarefas em texto. O Figma tem duas versões: "Oi, Lia! O que vamos montar hoje?" (Ateliê) e "Missões de hoje" (Laboratório, com resumo e fundo aurora).

## Implementação

1. Cabeçalho com data, saudação e contador de peças; mensagem do mascote (Ateliê).
2. Próxima tarefa em destaque (cartão grande, com o ícone da tarefa em tamanho grande e "Começar") e linha do tempo manhã, tarde e noite, com "agora" no período atual. O briefing pede "fotos ou imagens grandes" (p. 8): usamos ícones e ilustrações grandes, sem fotos, por causa da LGPD.
3. "Da escola": eventos da agenda com data relativa ("Sex · Entrega: …").
4. Laboratório: resumo em cartões de estatística, linhas de missão e fundo aurora (some em alto contraste e baixo estímulo).
5. **Modo simples:** uma tarefa por vez, cartão grande, um único botão, sem conteúdo secundário.
6. Puxar para atualizar e atualização ao voltar ao app; estado vazio sem culpa ("Dia livre! Que tal escolher algo da oficina?").

## Validação

- [ ] Ordem de leitura no TalkBack: saudação → destaque → manhã → tarde → noite → escola
- [ ] Mudar a tarefa na web reflete no app ao voltar à tela
- [ ] Lia (8) abre no Ateliê e Theo (13) no Laboratório; a interface fixa pelo responsável prevalece
