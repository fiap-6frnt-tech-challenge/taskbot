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
3-->D
3-->N
3-->Q
3-->C
3-->H
3-->7
3-->9
3-->L
3-->A
3-->E
3-->G
3-->I
3-->J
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
C-->H
C-->L
C-->O
C-->Q
D-->Q
D-->4
D-->J
D-->O
E-->O
E-->Q
E-->4
E-->L
G-->L
G-->O
G-->Q
G-->4
H-->4
H-->O
H-->Q
H-->L
I-->L
I-->O
I-->Q
I-->4
J-->4
J-->O
J-->L
J-->Q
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
subgraph 2["assets"]
subgraph 3["audio"]
4["concluida.wav"]
5["sino.wav"]
end
end
subgraph 6["src"]
7["app"]
8["infra"]
subgraph 9["modules"]
A["acesso"]
B["alertas"]
C["escolhas"]
D["fila"]
E["loja"]
F["meu-dia"]
G["oficina"]
H["painel"]
I["tarefa"]
end
J["shared"]
end
end
end
subgraph K["packages"]
L["design-tokens"]
M["domain"]
N["supabase-adapter"]
O["ui"]
P["ui-native"]
end
7-->P
7-->A
7-->8
7-->F
7-->J
7-->E
7-->B
7-->D
7-->H
7-->C
7-->I
8-->M
8-->N
8-->P
A-->8
A-->J
A-->L
A-->P
B-->8
B-->J
B-->L
B-->M
B-->P
C-->8
C-->J
C-->L
C-->M
C-->P
D-->8
D-->M
D-->J
D-->L
D-->P
E-->8
E-->J
E-->L
E-->M
E-->P
F-->M
F-->8
F-->C
F-->J
F-->L
F-->P
H-->8
H-->D
H-->J
H-->L
H-->M
H-->P
I-->4
I-->5
I-->8
I-->J
I-->L
I-->M
I-->P
J-->8
J-->M
J-->P
J-->L
N-->M
O-->L
P-->O
P-->L
```
