# 06 · Classificação anatômica e funcional

> Gerado em 2026-12-21. Contagens = exercícios em que o músculo é **principal**.

## Músculos principais

| Músculo | Região | Exercícios |
| --- | --- | --- |
| Quadríceps | Quadril e pernas | 43 |
| Latíssimo do dorso | Costas | 36 |
| Peitoral maior | Peito | 33 |
| Glúteo máximo | Quadril e pernas | 24 |
| Reto abdominal | Core | 19 |
| Deltoide anterior | Ombros | 18 |
| Tríceps braquial | Braços | 18 |
| Bíceps braquial | Braços | 14 |
| Isquiotibiais | Quadril e pernas | 13 |
| Gastrocnêmio | Panturrilhas | 10 |
| Oblíquos | Core | 9 |
| Deltoide lateral | Ombros | 8 |
| Glúteo médio | Quadril e pernas | 8 |
| Eretores da espinha | Costas | 6 |
| Deltoide posterior | Ombros | 6 |
| Flexores do antebraço | Braços | 6 |
| Transverso do abdômen | Core | 6 |
| Trapézio | Costas | 4 |
| Braquiorradial | Braços | 4 |
| Adutores | Quadril e pernas | 4 |
| Braquial | Braços | 3 |
| Extensores do antebraço | Braços | 2 |
| Sóleo | Panturrilhas | 2 |
| Tibial anterior | Panturrilhas | 2 |
| Manguito rotador | Ombros | 2 |
| Quadrado lombar | Costas | 1 |
| Iliopsoas | Quadril e pernas | 1 |

Músculos secundários e estabilizadores ficam em campos separados no JSON. A distinção segue a biomecânica do movimento: principal é quem produz o torque dominante; secundário é quem contribui de forma relevante; estabilizador é quem resiste a movimento indesejado ou mantém a articulação.

## Padrões de movimento

| Padrão | Exercícios |
| --- | --- |
| Estabilização | 48 |
| Agachar | 37 |
| Empurrar horizontal | 34 |
| Empurrar vertical | 30 |
| Puxar horizontal | 25 |
| Flexão de cotovelo | 24 |
| Puxar vertical | 19 |
| Extensão de cotovelo | 18 |
| Rotação | 17 |
| Extensão de quadril | 16 |
| Dobradiça de quadril | 15 |
| Flexão plantar | 10 |
| Flexão de quadril | 9 |
| Extensão de joelho | 8 |
| Anti-rotação | 7 |
| Retração escapular | 6 |
| Flexão de joelho | 6 |
| Abdução de quadril | 6 |
| Elevação escapular | 5 |
| Transporte de carga | 5 |
| Salto | 4 |
| Arremesso | 3 |
| Adução de quadril | 2 |
| Dorsiflexão | 2 |
| Corrida | 2 |

## Classificação funcional

Cada registro pode acumular mais de um rótulo:

- **Composto × isolado:** número de articulações principais envolvidas.
- **Unilateral × bilateral:** um lado por vez ou os dois juntos.
- **Guiado × livre:** trajetória fixada por máquina/trilho ou controlada pelo praticante.
- **Funcional:** transporte, equilíbrio, suspensão e movimentos que combinam padrões.
- **Estabilizador:** exercícios cujo objetivo dominante é resistir a movimento (prancha, Pallof, dead bug).

## Contração

- **Concêntrica:** encurtamento sob carga.
- **Excêntrica:** alongamento sob carga, fase de descida.
- **Isométrica:** sustentação sem mudança de comprimento articular (pranchas, wall sit, carries).

## Segurança

O campo `movementCategory` mapeia cada exercício para a taxonomia de segurança do app (`strength_upper`, `core`, `strength_lower`, `cardio_low_impact`…). Categorias de maior risco (carga no joelho, impacto, saltos) não são recomendadas sem liberação profissional registrada.
