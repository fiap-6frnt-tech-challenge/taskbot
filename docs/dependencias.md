# Dependências entre pacotes e módulos

Gerado por `pnpm deps:grafo` a partir dos imports. Não edite à mão: rode o script de novo depois de mudar a estrutura.

Cada seta vai de quem importa para quem é importado. As regras que a CI confere ficam em [`.dependency-cruiser.cjs`](../.dependency-cruiser.cjs).

## Web

```mermaid
flowchart LR

subgraph 0["apps"]
subgraph 1["web"]
subgraph 2["src"]
3["app"]
4["infra"]
subgraph 5["modules"]
6["acesso"]
7["agenda"]
8["alertas"]
9["familia"]
A["fila"]
B["historico"]
C["meu-dia"]
D["painel"]
E["preferencias"]
F["recompensas"]
G["tarefa"]
H["tarefas"]
I["trocas"]
end
J["proxy.ts"]
end
end
end
subgraph K["packages"]
L["design-tokens"]
M["domain"]
N["supabase-adapter"]
O["ui"]
end
3-->4
3-->6
3-->C
3-->M
3-->A
3-->O
3-->D
3-->L
4-->M
4-->N
6-->4
6-->O
A-->M
C-->M
C-->O
D-->M
J-->4
N-->M
O-->L
```

## Mobile

```mermaid
flowchart LR

subgraph 0["apps"]
subgraph 1["mobile"]
subgraph 2["src"]
3["app"]
4["infra"]
subgraph 5["modules"]
6["acesso"]
7["alertas"]
8["escolhas"]
9["fila"]
A["loja"]
B["meu-dia"]
C["oficina"]
D["painel"]
E["tarefa"]
end
F["shared"]
end
end
end
subgraph G["packages"]
H["design-tokens"]
I["domain"]
J["supabase-adapter"]
K["ui"]
L["ui-native"]
end
3-->4
3-->F
3-->L
3-->B
3-->D
4-->I
4-->J
4-->L
B-->4
B-->F
B-->H
B-->I
B-->L
D-->4
D-->F
D-->H
D-->I
D-->L
F-->L
F-->H
J-->I
L-->H
L-->K
```
