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
3-->8
3-->B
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
8-->O
8-->Q
8-->4
8-->L
9-->B
9-->L
9-->O
9-->Q
9-->4
A-->O
A-->Q
A-->4
A-->L
B-->4
B-->L
B-->O
B-->Q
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
4["bipe-aprovado.wav"]
5["clique.wav"]
6["encaixe.wav"]
7["melodia-nivel.wav"]
8["sinal-ajuda.wav"]
9["sino.wav"]
end
end
subgraph A["src"]
B["app"]
C["infra"]
subgraph D["modules"]
E["acesso"]
F["alertas"]
G["escolhas"]
H["fila"]
I["loja"]
J["meu-dia"]
K["oficina"]
L["painel"]
M["tarefa"]
end
N["shared"]
end
end
end
subgraph O["packages"]
P["design-tokens"]
Q["domain"]
R["supabase-adapter"]
S["ui"]
T["ui-native"]
end
B-->T
B-->E
B-->C
B-->J
B-->N
B-->I
B-->K
B-->F
B-->H
B-->L
B-->G
B-->M
C-->Q
C-->R
C-->T
C-->P
C-->4
C-->5
C-->6
C-->7
C-->8
C-->9
E-->C
E-->N
E-->P
E-->T
F-->C
F-->N
F-->P
F-->Q
F-->T
G-->C
G-->N
G-->P
G-->Q
G-->T
H-->C
H-->Q
H-->N
H-->P
H-->T
I-->C
I-->N
I-->P
I-->Q
I-->T
J-->Q
J-->C
J-->G
J-->K
J-->N
J-->P
J-->T
K-->C
K-->P
K-->Q
K-->T
K-->N
L-->C
L-->H
L-->N
L-->P
L-->Q
L-->T
M-->C
M-->N
M-->P
M-->Q
M-->T
N-->C
N-->Q
N-->T
N-->P
R-->Q
S-->P
T-->S
T-->P
```
