/**
 * Gera a documentação em docs/exercise-library a partir da fonte de verdade
 * (src/features/library/exercises.data.ts) e exporta o JSON estruturado.
 *
 *   node scripts/export-exercise-docs.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { EXERCISES, SOURCES } from '../src/features/library/exercises.data.ts';
import {
  EQUIPMENT_LABELS,
  MUSCLE_LABELS,
  MUSCLE_REGION,
  PATTERN_LABELS,
  DIFFICULTY_LABELS,
} from '../src/features/library/library.types.ts';

const OUT = join(process.cwd(), 'docs', 'exercise-library');
mkdirSync(join(OUT, 'data'), { recursive: true });

const TODAY = '2026-12-21';

const byEquipment = (keys) => EXERCISES.filter((e) => keys.includes(e.equipmentCategory));
const documented = EXERCISES.filter((e) => e.detailLevel === 'documentado');

function sourceLinks(exercise) {
  return exercise.sourceIds
    .map((id) => SOURCES[id])
    .filter(Boolean)
    .map((source) => `[${source.label}](${source.url})`)
    .join(' · ');
}

function exerciseLine(exercise) {
  const muscles = exercise.primaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ');
  const patterns = exercise.patterns.map((p) => PATTERN_LABELS[p]).join(', ');
  const parts = [
    `**${exercise.id} · ${exercise.namePt}** (${exercise.nameEn})`,
    EQUIPMENT_LABELS[exercise.equipmentCategory],
    muscles,
    patterns,
    DIFFICULTY_LABELS[exercise.difficulty],
  ].filter(Boolean);
  return `- ${parts.join(' · ')}\n  - ${exercise.summary}\n  - Fonte: ${sourceLinks(exercise) || 'não registrada'}`;
}

function groupByRegion(exercises) {
  const groups = new Map();
  for (const exercise of exercises) {
    const first = exercise.primaryMuscles[0];
    const region = first ? MUSCLE_REGION[first] : 'Sem região';
    const list = groups.get(region) ?? [];
    list.push(exercise);
    groups.set(region, list);
  }
  return [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}

function renderList(exercises) {
  return groupByRegion(exercises)
    .map(([region, list]) => `### ${region}\n\n${list.map(exerciseLine).join('\n')}`)
    .join('\n\n');
}

const counts = {
  total: EXERCISES.length,
  documented: documented.length,
  sources: Object.keys(SOURCES).length,
  equipmentCategories: new Set(EXERCISES.map((e) => e.equipmentCategory)).size,
  unilateral: EXERCISES.filter((e) => e.unilateral).length,
  compound: EXERCISES.filter((e) => e.compound).length,
  guided: EXERCISES.filter((e) => e.guided).length,
};

/* ------------------------------------------------------------ JSON */

writeFileSync(
  join(OUT, 'data', 'exercises.json'),
  JSON.stringify({ version: '1.0.0', updatedAt: TODAY, sources: SOURCES, exercises: EXERCISES }, null, 2),
  'utf8',
);

/* ------------------------------------------------------------ 01 */

const equipmentTable = [...new Set(EXERCISES.map((e) => e.equipmentCategory))]
  .map((key) => {
    const total = EXERCISES.filter((e) => e.equipmentCategory === key).length;
    return `| ${EQUIPMENT_LABELS[key]} | ${total} |`;
  })
  .join('\n');

writeFileSync(
  join(OUT, '01_CATALOGO_GERAL.md'),
  `# 01 · Catálogo geral

> Gerado a partir de \`src/features/library/exercises.data.ts\` em ${TODAY}. A fonte de verdade é o arquivo de dados; este documento é um resumo.

## Visão geral

Biblioteca de exercícios de academia do VYORA: musculação, treinamento resistido, força, hipertrofia, condicionamento muscular e treinamento funcional. Cobre máquinas guiadas e articuladas, polias, halteres, barras, kettlebells, elásticos, peso corporal e acessórios.

Este catálogo é **referência técnica**, não prescrição. A inclusão de um exercício não o torna adequado a uma pessoa. No VYORA, a disponibilidade segue o motor de segurança: exercícios que carregam o joelho continuam exigindo liberação profissional registrada.

## Números

| Métrica | Total |
| --- | --- |
| Exercícios únicos | ${counts.total} |
| Com documentação técnica completa | ${counts.documented} |
| Fontes registradas | ${counts.sources} |
| Categorias de equipamento | ${counts.equipmentCategories} |
| Unilaterais | ${counts.unilateral} |
| Compostos | ${counts.compound} |
| Guiados | ${counts.guided} |

## Categorias por equipamento

| Categoria | Exercícios |
| --- | --- |
${equipmentTable}

## Critérios de organização

- **Um exercício por registro.** Equipamento não é exercício: a mesma máquina pode habilitar supino, crucifixo e mergulho, e cada um é um registro distinto.
- **Identificador único** no formato \`EX-{GRUPO}-{NNN}\` (ex.: \`EX-PEITO-001\`). O grupo é a região do músculo principal.
- **Sinônimos no mesmo registro.** Nomes alternativos em português e inglês ficam em \`aliases\`; não se cria um registro novo só porque o nome muda.
- **Diferenças preservadas.** Variações com mudança real de posição, equipamento, amplitude ou músculo (ex.: flexora deitada × sentada) têm registros separados.
- **Nada inventado.** Campo que não pôde ser confirmado fica ausente e o registro é marcado como catalogado, não documentado.
- **Níveis de detalhe:** \`catalogado\` (identificação, músculos, padrão, equipamento) e \`documentado\` (inclui posição inicial, execução, fases e cuidados).

## Taxonomia de filtros

- Músculos: ${Object.keys(MUSCLE_LABELS).length} chaves anatômicas.
- Padrões de movimento: ${Object.keys(PATTERN_LABELS).length} chaves.
- Equipamento: ${Object.keys(EQUIPMENT_LABELS).length} categorias.
- Dificuldade técnica: ${Object.values(DIFFICULTY_LABELS).join(', ')}.

## Como o app usa

A tela \`/library\` lê esta base e oferece busca por nome, sinônimo ou ID, além de filtros por equipamento, região muscular, padrão de movimento e dificuldade. O nível de acesso de cada registro é calculado pelo mesmo motor de segurança usado em Training e Recovery.
`,
  'utf8',
);

/* ------------------------------------------------------------ 02 */

const machineExercises = byEquipment(['maquina_guiada', 'maquina_articulada', 'banco', 'acessorio']);
const equipmentMentions = new Map();
for (const exercise of EXERCISES) {
  for (const item of exercise.equipment) {
    const list = equipmentMentions.get(item) ?? [];
    list.push(exercise.id);
    equipmentMentions.set(item, list);
  }
}
const equipmentList = [...equipmentMentions.entries()]
  .sort((a, b) => a[0].localeCompare(b[0]))
  .map(([item, ids]) => `- **${item}** — usado em ${ids.length} exercício(s): ${ids.join(', ')}`)
  .join('\n');

writeFileSync(
  join(OUT, '02_MAQUINAS_E_EQUIPAMENTOS.md'),
  `# 02 · Máquinas e equipamentos

> Gerado a partir da base de dados em ${TODAY}.

## Finalidade

Descrever as máquinas e acessórios identificados e quais movimentos cada um habilita. A biblioteca trata o equipamento como **meio**, não como exercício: um mesmo aparelho aparece em vários registros.

## Exercícios em máquinas e equipamentos

${renderList(machineExercises)}

## Equipamentos citados

${equipmentList}

## Fabricantes

Os registros descrevem classes de equipamento (ex.: máquina de supino sentado, leg press 45°, pec deck), não modelos comerciais. Documentação de fabricantes específicos (Life Fitness, Hammer Strength, Technogym, Matrix, Nautilus, Cybex, Precor, Body-Solid, Rogue, Eleiko) ainda não foi catalogada modelo a modelo. É uma lacuna declarada: não há nome de máquina inventado nem atribuição de modelo sem confirmação.

## Observações

- Máquinas guiadas por seletor de carga, máquinas articuladas plate-loaded, sled e Smith machine foram tratadas como categorias distintas.
- Bancos, racks e acessórios entram como equipamento de apoio, não como exercício.
- Acessórios de polia (barra reta, W, corda, triângulo, alça única, caneleira) aparecem no campo \`equipment\` de cada registro.
`,
  'utf8',
);

/* ------------------------------------------------------------ 03 */

writeFileSync(
  join(OUT, '03_EXERCICIOS_PESOS_LIVRES.md'),
  `# 03 · Exercícios com pesos livres

> Halteres, barras, anilhas e kettlebells. Gerado em ${TODAY}.

${renderList(byEquipment(['halter', 'barra', 'kettlebell']))}

## Notas de nomenclatura

- \`Stiff\` e \`Romanian Deadlift\` são próximos, mas não idênticos: o stiff mantém os joelhos quase estendidos; o RDL mantém flexão leve.
- \`Supino\` (PT-BR) = \`Bench Press\` (EN). \`Puxada\` = \`Pulldown\`. \`Afundo\` = \`Lunge\`. \`Elevação de quadril\` = \`Hip Thrust\`.
- \`Kettlebell swing\` é dobradiça de quadril balística, não agachamento.
`,
  'utf8',
);

/* ------------------------------------------------------------ 04 */

writeFileSync(
  join(OUT, '04_EXERCICIOS_POLIAS_E_ELASTICOS.md'),
  `# 04 · Exercícios com polias e elásticos

> Cabos, polias, bandas e faixas de resistência. Gerado em ${TODAY}.

${renderList(byEquipment(['polia', 'elastico']))}

## Posições, pegadas e acessórios

- **Altura da polia:** alta, média ou baixa muda o vetor de resistência (ex.: crossover alto × médio × baixo).
- **Pegadas:** pronada, supinada, neutra, unilateral.
- **Acessórios comuns:** barra reta, barra W, corda de tríceps, triângulo, alça única, caneleira, barras longas de puxada.
- **Elásticos:** miniband, loop band, faixa com alças, banda tubular, super band. A resistência aumenta com a deformação, o que muda o perfil de carga em relação ao peso livre.
`,
  'utf8',
);

/* ------------------------------------------------------------ 05 */

writeFileSync(
  join(OUT, '05_EXERCICIOS_PESO_CORPORAL.md'),
  `# 05 · Exercícios com peso corporal

> Calistenia, estabilidade e controle corporal. Gerado em ${TODAY}.

${renderList(byEquipment(['peso_corporal']))}

## Progressão

A ordem abaixo é técnica, não hierarquia de valor:

- **Básicos:** agachamento, flexão inclinada, remada invertida, ponte de glúteo, prancha.
- **Intermediários:** flexão completa, afundo, prancha lateral, dead bug avançado, hip thrust.
- **Avançados:** barra fixa, mergulho, flexora nórdica, pistol squat, L-sit, muscle-up, handstand push-up.

Versões assistidas (máquina de pull-up assistido, elástico) são registros próprios quando mudam o equipamento. Assistência não torna o exercício liberado para o joelho: a categoria de movimento continua valendo.
`,
  'utf8',
);

/* ------------------------------------------------------------ 06 */

const muscleCounts = new Map();
for (const exercise of EXERCISES) {
  for (const muscle of exercise.primaryMuscles) muscleCounts.set(muscle, (muscleCounts.get(muscle) ?? 0) + 1);
}
const muscleTable = [...muscleCounts.entries()]
  .sort((a, b) => b[1] - a[1])
  .map(([muscle, total]) => `| ${MUSCLE_LABELS[muscle]} | ${MUSCLE_REGION[muscle]} | ${total} |`)
  .join('\n');

const patternCounts = new Map();
for (const exercise of EXERCISES) {
  for (const pattern of exercise.patterns) patternCounts.set(pattern, (patternCounts.get(pattern) ?? 0) + 1);
}
const patternTable = [...patternCounts.entries()]
  .sort((a, b) => b[1] - a[1])
  .map(([pattern, total]) => `| ${PATTERN_LABELS[pattern]} | ${total} |`)
  .join('\n');

writeFileSync(
  join(OUT, '06_CLASSIFICACAO_ANATOMICA_E_FUNCIONAL.md'),
  `# 06 · Classificação anatômica e funcional

> Gerado em ${TODAY}. Contagens = exercícios em que o músculo é **principal**.

## Músculos principais

| Músculo | Região | Exercícios |
| --- | --- | --- |
${muscleTable}

Músculos secundários e estabilizadores ficam em campos separados no JSON. A distinção segue a biomecânica do movimento: principal é quem produz o torque dominante; secundário é quem contribui de forma relevante; estabilizador é quem resiste a movimento indesejado ou mantém a articulação.

## Padrões de movimento

| Padrão | Exercícios |
| --- | --- |
${patternTable}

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

O campo \`movementCategory\` mapeia cada exercício para a taxonomia de segurança do app (\`strength_upper\`, \`core\`, \`strength_lower\`, \`cardio_low_impact\`…). Categorias de maior risco (carga no joelho, impacto, saltos) não são recomendadas sem liberação profissional registrada.
`,
  'utf8',
);

/* ------------------------------------------------------------ 07 */

const sourceList = Object.entries(SOURCES)
  .map(([id, source]) => `- **${id}** · [${source.label}](${source.url}) — ${source.kind}`)
  .join('\n');

writeFileSync(
  join(OUT, '07_REFERENCIAS_E_FONTES.md'),
  `# 07 · Referências e fontes

> Gerado em ${TODAY}.

## Fontes registradas na biblioteca

${sourceList}

## Camadas de evidência

1. **Evidência científica** — revisões sistemáticas, metanálises e ensaios. Usada no módulo Research para eficácia, hipertrofia, força e retorno ao esporte.
2. **Orientação técnica** — ExRx (anatomia, categorias de exercício, estratégias de execução), NSCA e ACSM.
3. **Informação do fabricante** — manuais de máquinas e acessórios. Ainda não catalogada modelo a modelo.
4. **Prática comum** — nomes populares e variações de academia. Registrada como sinônimo, nunca como prova.

## Limites

- Eletromiografia (EMG) **não** prova que um exercício produz mais hipertrofia. Ativação aguda não é desfecho de longo prazo.
- Não há estudo específico para cada um dos ${counts.total} registros. A fonte primária de cada ficha é técnica (catálogo ExRx), não um ensaio clínico individual.
- Diferenças de nomenclatura entre países são preservadas em \`aliases\`.
- Links foram consultados em ${TODAY}. ExRx é a espinha dorsal da classificação; NSCA/ACSM aparecem em conteúdo funcional e de bandas.

## Lacunas declaradas

- Fabricantes e modelos específicos de máquinas.
- Estudos específicos de hipertrofia/força por exercício.
- Imagens e vídeos demonstrativos (campos de mídia não fazem parte desta versão).
- Exercícios olímpicos e pliometria avançada, que carregam impacto e joelho, dependem de liberação profissional.
`,
  'utf8',
);

console.log(`Gerados ${7} documentos e o JSON em docs/exercise-library.`);
