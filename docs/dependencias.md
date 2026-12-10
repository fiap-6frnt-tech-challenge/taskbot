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
D["navegacao"]
E["painel"]
F["preferencias"]
G["recompensas"]
H["tarefa"]
I["tarefas"]
J["trocas"]
end
K["proxy.ts"]
end
end
end
subgraph L["packages"]
M["design-tokens"]
N["domain"]
O["supabase-adapter"]
P["ui"]
end
3-->4
3-->6
3-->C
3-->N
3-->A
3-->D
3-->P
3-->E
3-->I
3-->M
4-->N
4-->O
6-->4
6-->P
A-->N
C-->N
C-->P
D-->P
D-->4
D-->N
E-->N
E-->P
E-->4
I-->N
I-->P
I-->4
K-->4
O-->N
P-->M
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
K-->H
L-->K
L-->H
```
