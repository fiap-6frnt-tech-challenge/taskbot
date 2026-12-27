# Produto

O TaskBot organiza a rotina da família e mostra à criança o que ela já faz por conta própria. Cada tarefa feita dá peças, e cada tarefa feita com autonomia faz crescer uma parte do robô dela.

Este documento diz para quem é o produto, o que ele faz e onde. As regras estão em [regras de tarefas](./regras-de-tarefas.md) e [gamificação](./gamificacao.md).

## O problema

- **A rotina depende de cobrança.** Alguém lembra, repete e confere. A criança faz porque mandaram, e não porque o combinado é dela.
- **O combinado se perde.** Tarefa, prova e recado da escola ficam em lugares diferentes, e cada responsável sabe uma parte.
- **O prêmio vira pressão.** Pontos perdidos, sequência que se quebra e ranking entre irmãos ensinam a evitar o erro, e não a pedir ajuda.

## Para quem

| Quem | O que precisa | Onde usa |
| --- | --- | --- |
| Criança de 6 a 10 anos | Uma coisa por vez, com ícone grande e pouco texto | Interface **Ateliê** |
| Criança ou adolescente de 11 a 18 anos | Autonomia, sem visual infantil | Interface **Laboratório** |
| Responsáveis, um ou mais por família | Combinar, confirmar com um toque e acompanhar, sem repetir o que o outro já fez | Web, no computador e no celular. No app, painel, fila e alertas |

A interface vem da idade, e o responsável pode fixar a outra. As regras são as mesmas nas duas.

## A proposta

1. **O responsável combina.** Cria a tarefa com etapas, dias, horário, peças e se precisa confirmar.
2. **A criança faz.** Vê o dia dela, segue um passo por vez e pede ajuda quando precisa.
3. **O responsável confirma.** Diz se foi por conta própria, com lembrete ou com ajuda. Tarefas simples podem ser automáticas.
4. **A criança vê o que ganhou.** As peças pagam experiências em família. A autonomia faz o robô evoluir.

Nada pune: não existe tarefa "atrasada", o relógio não encerra nada, e pedir ajuda vale as mesmas peças.

## O que o produto faz, e onde

| Funcionalidade | Web | App |
| --- | --- | --- |
| Entrar como responsável | Sim | Sim |
| Criar conta, criar família e aceitar convite | Sim | Não |
| Entrar como criança, com PIN | Sim | Sim |
| **Criança** | | |
| Meu dia, com a próxima tarefa em destaque e a agenda da escola | Sim | Sim |
| Tarefa guiada, um passo por vez | Sim | Sim |
| Eu escolho: 1 de 3 opções | Sim, sem trocar a escolha | Sim |
| Eu escolho: trocar a ordem do dia | Não | Sim |
| Relógio visual e modo foco | Não | Sim |
| Pedir ajuda | Sim | Sim |
| Oficina ou Habilidades: robô, patentes, manual e selos | Não | Sim |
| Loja de trocas e Meus pedidos | Não | Sim |
| **Responsável** | | |
| Painel | Semana inteira, com adiar e "Hoje não" | Compacto |
| Fila de confirmação, com lote, "Revisar juntos" e Desfazer | Sim | Sim |
| Alertas em tempo real | Sim | Sim |
| Resumo do dia | Sim | Sim |
| Escolher o que avisar e quando | Sim | Não |
| Tarefas: criar, editar e arquivar | Sim | Não |
| Recompensas, trocas e extrato | Sim | Não |
| Agenda escolar: provas, entregas e eventos | Sim | Não |
| Família: crianças, robô, PIN, convites e exclusão de dados | Sim | Não |
| Histórico "Quem fez o quê" | Sim | Não |
| Preferências, com prévia ao vivo | Sim | Não (o app aplica o que foi escolhido) |

As duas aplicações usam o mesmo banco: o que a criança envia no app aparece na fila da web.

**Por que essa divisão.** O app é o lugar da criança: é onde estão o relógio, o foco, a oficina e a loja. A web é o lugar de planejar, porque cadastro e acompanhamento pedem tela maior. A área da criança na web existe para quem não tem o app, com o essencial do dia. No celular, o responsável usa a web responsiva para o que o app não tem.

## Escolhas de produto

| Escolha | Motivo |
| --- | --- |
| **Ícones e ilustrações grandes, no lugar de fotos** | Quem ainda lê pouco reconhece a tarefa pelo desenho. O traço é o mesmo em toda tela, funciona no alto contraste e evita guardar imagem de criança |
| **Peças e evolução separadas** | Fazer muito não é o mesmo que fazer sozinho. As peças contam quantas tarefas; os pontos contam quanta autonomia ([gamificação](./gamificacao.md#2-como-a-evolução-acontece)) |
| **Experiências, e não objetos** | A loja sugere tempo junto, como escolher o filme ou cozinhar, e o selo é da família inteira |
| **Sem ranking e sem comparação entre irmãos** | Cada criança acompanha o próprio progresso |
| **PIN para a criança, senha para o responsável** | A criança não precisa de e-mail, e a sessão dela não alcança a área dos pais ([ADR-003](./adr/0003-acesso-da-crianca.md)) |
| **Alertas dentro do produto** | O pedido de ajuda chega na hora a quem está com a web ou o app aberto. Não há push nem e-mail |
| **Poucos dados** | Do cadastro da criança, só nome ou apelido, data de nascimento e o robô. Não pedimos foto, escola, documento nem localização. A família pode apagar tudo ([segurança e privacidade](./seguranca-e-privacidade.md)) |

## Preferências por criança

O responsável ajusta na web, com prévia ao vivo, e a área da criança aplica, no app e na web: tamanho do texto, contraste, tema claro ou escuro, fonte de leitura, modo simples, baixo estímulo e sons. O **baixo estímulo** desliga animações e sons. O **modo simples** mostra uma coisa por tela. O responsável tem as próprias preferências, separadas das da criança.

## O que fica de fora

- Push e e-mail de aviso, e foto como prova da tarefa.
- Fila de envio sem internet: sem conexão, a ação precisa ser repetida.
- "Esqueci minha senha".
- iPhone como plataforma entregue: o app é publicado como APK de Android.

As limitações de cada regra estão em [regras de tarefas, seção 20](./regras-de-tarefas.md#20-limitações-conhecidas) e [gamificação, seção 19](./gamificacao.md#19-limitações-conhecidas).
