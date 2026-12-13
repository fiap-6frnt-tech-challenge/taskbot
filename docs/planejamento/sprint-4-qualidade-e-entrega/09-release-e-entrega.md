# S4-09 — Release v1.0.0 e entrega na FIAP

| | |
| --- | --- |
| **Sprint** | [Sprint 4 — Qualidade e entrega](./README.md) |
| **Owner** | Todos |
| **Duração** | 0.5 dia cada |
| **Prioridade** | P0 |
| **Depende de** | tudo |

## Contexto

A entrega na plataforma da FIAP é um arquivo `.txt` ou `.docx` com os links (briefing p. 46). Nada de `.env` com segredos, nem dentro do `.zip`.

## Implementação

1. **D39:** smoke final em clone limpo com a [verificação final](../PLANO.md#verificação-final-cenários-de-aceite-do-briefing); keep-alive conferido; projeto do Supabase ativo e com todas as migrações da versão (`supabase migration list`).
2. **D39:** tag `v1.0.0` → CI verde, release com o APK, web e Storybook publicados.
3. **D40:** arquivo de entrega com:
   - nome do projeto e integrantes;
   - repositório e versão (tag e SHA);
   - link do vídeo;
   - links da web, do APK e do Storybook;
   - caminho do README;
   - conta do avaliador (ou procedimento de cadastro) e os PINs das crianças de exemplo.
4. Conferir que o repositório está público e que todos os links abrem em janela anônima.

## Validação

- [ ] Checklist do briefing (p. 50) marcado por dois integrantes
- [ ] Entrega enviada antes do prazo oficial
