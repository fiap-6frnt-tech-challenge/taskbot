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
L["shared"]
end
end
end
subgraph M["packages"]
N["design-tokens"]
O["domain"]
P["supabase-adapter"]
Q["ui"]
end
3-->4
3-->6
3-->O
3-->C
3-->7
3-->9
3-->L
3-->A
3-->D
3-->Q
3-->E
3-->I
3-->N
4-->O
4-->P
6-->4
6-->O
6-->L
6-->Q
7-->L
7-->O
7-->Q
7-->4
9-->4
9-->L
9-->O
9-->Q
A-->O
A-->Q
A-->4
A-->L
C-->L
C-->O
C-->Q
D-->Q
D-->4
D-->O
E-->O
E-->Q
E-->4
E-->L
I-->L
I-->O
I-->Q
I-->4
K-->4
L-->O
L-->Q
P-->O
Q-->N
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
3-->L
3-->6
3-->4
3-->F
3-->B
3-->7
3-->9
3-->D
4-->I
4-->J
4-->L
6-->4
6-->F
6-->H
6-->L
7-->4
7-->F
7-->H
7-->I
7-->L
9-->4
9-->I
9-->F
9-->H
9-->L
B-->4
B-->F
B-->H
B-->I
B-->L
D-->4
D-->9
D-->F
D-->H
D-->I
D-->L
F-->L
F-->I
F-->H
J-->I
K-->H
L-->K
L-->H
```
