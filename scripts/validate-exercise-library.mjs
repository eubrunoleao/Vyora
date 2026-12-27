/**
 * Valida a biblioteca de exercícios: IDs únicos, referências existentes,
 * taxonomia conhecida e campos obrigatórios por nível de detalhe.
 *
 *   node scripts/validate-exercise-library.mjs
 */
import { EXERCISES, SOURCES } from '../src/features/library/exercises.data.ts';
import {
  EQUIPMENT_LABELS,
  MUSCLE_LABELS,
  PATTERN_LABELS,
} from '../src/features/library/library.types.ts';

const problems = [];
const ids = new Set();
const slugs = new Set();

const ID_RE = /^EX-[A-Z]+-\d{3}$/;

for (const exercise of EXERCISES) {
  const where = exercise.id || '(sem id)';

  if (!ID_RE.test(exercise.id)) problems.push(`${where}: formato de ID inválido`);
  if (ids.has(exercise.id)) problems.push(`${where}: ID duplicado`);
  ids.add(exercise.id);

  if (slugs.has(exercise.slug)) problems.push(`${where}: slug duplicado (${exercise.slug})`);
  slugs.add(exercise.slug);

  if (!exercise.namePt || !exercise.nameEn) problems.push(`${where}: nome PT/EN ausente`);
  if (exercise.primaryMuscles.length === 0) problems.push(`${where}: sem músculo principal`);
  if (exercise.patterns.length === 0) problems.push(`${where}: sem padrão de movimento`);
  if (exercise.sourceIds.length === 0) problems.push(`${where}: sem fonte`);

  for (const muscle of [...exercise.primaryMuscles, ...exercise.secondaryMuscles, ...exercise.stabilizers]) {
    if (!(muscle in MUSCLE_LABELS)) problems.push(`${where}: músculo desconhecido (${muscle})`);
  }
  for (const pattern of exercise.patterns) {
    if (!(pattern in PATTERN_LABELS)) problems.push(`${where}: padrão desconhecido (${pattern})`);
  }
  if (!(exercise.equipmentCategory in EQUIPMENT_LABELS)) {
    problems.push(`${where}: categoria de equipamento desconhecida`);
  }
  for (const sourceId of exercise.sourceIds) {
    if (!(sourceId in SOURCES)) problems.push(`${where}: fonte inexistente (${sourceId})`);
  }

  if (exercise.detailLevel === 'documentado') {
    for (const field of ['startPosition', 'execution', 'concentric', 'eccentric']) {
      if (!exercise[field]) problems.push(`${where}: documentado sem ${field}`);
    }
  }
}

for (const exercise of EXERCISES) {
  for (const variation of exercise.variations) {
    if (!ids.has(variation)) problems.push(`${exercise.id}: variação inexistente (${variation})`);
    if (variation === exercise.id) problems.push(`${exercise.id}: variação aponta para si mesmo`);
  }
}

const byEquipment = new Map();
for (const exercise of EXERCISES) {
  byEquipment.set(exercise.equipmentCategory, (byEquipment.get(exercise.equipmentCategory) ?? 0) + 1);
}

console.log(`Exercícios: ${EXERCISES.length}`);
console.log(`Fontes: ${Object.keys(SOURCES).length}`);
console.log(`Documentados: ${EXERCISES.filter((e) => e.detailLevel === 'documentado').length}`);
console.log('Por equipamento:');
for (const [key, total] of [...byEquipment.entries()].sort((a, b) => b[1] - a[1])) {
  console.log(`  ${key}: ${total}`);
}

if (problems.length > 0) {
  console.error(`\n${problems.length} problema(s):`);
  for (const problem of problems) console.error(`- ${problem}`);
  process.exit(1);
}

console.log('\nOK: biblioteca válida.');
