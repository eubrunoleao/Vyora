# 01 · Catálogo geral

> Gerado a partir de `src/features/library/exercises.data.ts` em 2026-12-21. A fonte de verdade é o arquivo de dados; este documento é um resumo.

## Visão geral

Biblioteca de exercícios de academia do VYORA: musculação, treinamento resistido, força, hipertrofia, condicionamento muscular e treinamento funcional. Cobre máquinas guiadas e articuladas, polias, halteres, barras, kettlebells, elásticos, peso corporal e acessórios.

Este catálogo é **referência técnica**, não prescrição. A inclusão de um exercício não o torna adequado a uma pessoa. No VYORA, a disponibilidade segue o motor de segurança: exercícios que carregam o joelho continuam exigindo liberação profissional registrada.

## Números

| Métrica | Total |
| --- | --- |
| Exercícios únicos | 302 |
| Com documentação técnica completa | 28 |
| Fontes registradas | 11 |
| Categorias de equipamento | 17 |
| Unilaterais | 31 |
| Compostos | 184 |
| Guiados | 51 |

## Categorias por equipamento

| Categoria | Exercícios |
| --- | --- |
| Barras e anilhas | 41 |
| Halteres | 52 |
| Polia e cabos | 35 |
| Máquina guiada | 33 |
| Máquina articulada | 10 |
| Peso corporal | 68 |
| Máquina Smith | 10 |
| Funcional | 9 |
| Elásticos e bandas | 16 |
| Acessórios | 2 |
| Kettlebell | 9 |
| Bancos e suportes | 4 |
| Corda | 2 |
| Caixa e pliômetros | 1 |
| Medicine ball | 3 |
| Trenó | 1 |
| Equipamentos de cardio | 6 |

## Critérios de organização

- **Um exercício por registro.** Equipamento não é exercício: a mesma máquina pode habilitar supino, crucifixo e mergulho, e cada um é um registro distinto.
- **Identificador único** no formato `EX-{GRUPO}-{NNN}` (ex.: `EX-PEITO-001`). O grupo é a região do músculo principal.
- **Sinônimos no mesmo registro.** Nomes alternativos em português e inglês ficam em `aliases`; não se cria um registro novo só porque o nome muda.
- **Diferenças preservadas.** Variações com mudança real de posição, equipamento, amplitude ou músculo (ex.: flexora deitada × sentada) têm registros separados.
- **Nada inventado.** Campo que não pôde ser confirmado fica ausente e o registro é marcado como catalogado, não documentado.
- **Níveis de detalhe:** `catalogado` (identificação, músculos, padrão, equipamento) e `documentado` (inclui posição inicial, execução, fases e cuidados).

## Taxonomia de filtros

- Músculos: 32 chaves anatômicas.
- Padrões de movimento: 25 chaves.
- Equipamento: 17 categorias.
- Dificuldade técnica: Iniciante, Intermediário, Avançado.

## Como o app usa

A tela `/library` lê esta base e oferece busca por nome, sinônimo ou ID, além de filtros por equipamento, região muscular, padrão de movimento e dificuldade. O nível de acesso de cada registro é calculado pelo mesmo motor de segurança usado em Training e Recovery.
