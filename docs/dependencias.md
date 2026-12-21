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
3-->F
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
F-->O
F-->Q
F-->4
F-->L
F-->N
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
5["melodia-nivel.wav"]
6["sino.wav"]
end
end
subgraph 7["src"]
8["app"]
9["infra"]
subgraph A["modules"]
B["acesso"]
C["alertas"]
D["escolhas"]
E["fila"]
F["loja"]
G["meu-dia"]
H["oficina"]
I["painel"]
J["tarefa"]
end
K["shared"]
end
end
end
subgraph L["packages"]
M["design-tokens"]
N["domain"]
O["supabase-adapter"]
P["ui"]
Q["ui-native"]
end
8-->Q
8-->B
8-->9
8-->G
8-->K
8-->F
8-->H
8-->C
8-->E
8-->I
8-->D
8-->J
9-->N
9-->O
9-->Q
B-->9
B-->K
B-->M
B-->Q
C-->9
C-->K
C-->M
C-->N
C-->Q
D-->9
D-->K
D-->M
D-->N
D-->Q
E-->9
E-->N
E-->K
E-->M
E-->Q
F-->9
F-->K
F-->M
F-->N
F-->Q
G-->N
G-->9
G-->D
G-->H
G-->K
G-->M
G-->Q
H-->5
H-->9
H-->M
H-->N
H-->Q
H-->K
I-->9
I-->E
I-->K
I-->M
I-->N
I-->Q
J-->4
J-->6
J-->9
J-->K
J-->M
J-->N
J-->Q
K-->9
K-->N
K-->Q
K-->M
O-->N
P-->M
Q-->P
Q-->M
```
