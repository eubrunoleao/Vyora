import { db } from './db';
import type { Exercise } from './types';
import { nowISO } from '../lib/date';

const STOP_NOTE = 'Interrompa em caso de dor no joelho, inchaço, instabilidade ou travamento.';

function ex(
  name: string,
  category: Exercise['category'],
  capacity: string,
  description: string,
  technique: string,
  equipment: string[],
  restrictions = STOP_NOTE,
): Exercise {
  return {
    name,
    category,
    capacity,
    description,
    technique,
    equipment,
    restrictions,
    source: 'library',
    authorized: true,
    createdAt: nowISO(),
  };
}

/**
 * Library seed: only movements that do not load the injured knee by
 * prescription. Lower-body work is never seeded here - it can only enter the
 * app through the Recovery Center, from a physiotherapist's prescription.
 */
const LIBRARY: Exercise[] = [
  // Força de membros superiores
  ex(
    'Flexão na parede',
    'strength_upper',
    'Força de empurrar',
    'Empurrar vertical com carga mínima, apoiado na parede. Ponto de entrada para força de peito e ombro.',
    'Mãos na parede na altura dos ombros. Corpo alinhado, abdômen firme. Desça devagar até o peito se aproximar da parede e empurre sem travar os cotovelos.',
    ['Nenhum'],
  ),
  ex(
    'Flexão com apoio elevado',
    'strength_upper',
    'Força de empurrar',
    'Variação mais exigente da flexão, com as mãos em uma superfície elevada.',
    'Apoie as mãos em uma bancada ou mesa firme. Mantenha o tronco alinhado e o quadril estável, sem deixar a lombar cair. Desça em 3 segundos e suba controlado.',
    ['Bancada ou mesa firme'],
  ),
  ex(
    'Remada com elástico',
    'strength_upper',
    'Força de puxar',
    'Trabalha costas e capacidade de manter os ombros estáveis.',
    'Prenda o elástico em um ponto fixo na altura do peito. Puxe os cotovelos para trás mantendo os ombros longe das orelhas. Segure 1 segundo e retorne devagar.',
    ['Elástico'],
  ),
  ex(
    'Remada com halteres (tronco apoiado)',
    'strength_upper',
    'Força de puxar',
    'Remada unilateral com o tronco apoiado, reduzindo a exigência de estabilidade do tronco.',
    'Apoie uma mão em uma bancada. Coluna neutra, puxe o halter em direção ao quadril sem girar o tronco.',
    ['Halter', 'Bancada'],
  ),
  ex(
    'Desenvolvimento de ombros sentado',
    'strength_upper',
    'Força de empurrar acima da cabeça',
    'Empurrar vertical sentado, com atenção à postura.',
    'Sentado com as costas apoiadas, empurre os halteres para cima sem arquear a lombar. Desça controlado até a altura dos ombros.',
    ['Halteres', 'Cadeira com encosto'],
  ),
  ex(
    'Puxada alta com elástico',
    'strength_upper',
    'Força de puxar',
    'Simula o movimento de puxada vertical com elástico.',
    'Fixe o elástico acima da cabeça. Puxe em direção ao peito mantendo o tronco ereto e os ombros para baixo.',
    ['Elástico', 'Ponto fixo alto'],
  ),
  ex(
    'Rosca de bíceps',
    'strength_upper',
    'Força de puxar (braço)',
    'Exercício simples de força para os braços, sentado.',
    'Sentado, cotovelos junto ao tronco. Suba o peso sem balançar o corpo e desça devagar.',
    ['Halteres ou elástico'],
  ),
  ex(
    'Tríceps com elástico',
    'strength_upper',
    'Força de empurrar (braço)',
    'Extensão de cotovelo com elástico.',
    'Cotovelos fixos ao lado do corpo. Estenda os braços contra a resistência e retorne de forma controlada.',
    ['Elástico'],
  ),
  ex(
    'Elevação lateral leve',
    'strength_upper',
    'Força de ombros',
    'Trabalha a musculatura lateral do ombro com carga leve.',
    'Sentado, cotovelos levemente flexionados. Suba os braços até a altura dos ombros e desça devagar, sem usar impulso.',
    ['Halteres leves ou elástico'],
  ),

  // Core
  ex(
    'Dead bug',
    'core',
    'Estabilidade do core',
    'Exercício de controle do tronco deitado, sem carga no joelho.',
    'Deitado, lombar levemente apoiada. Estenda braço e perna opostos devagar, mantendo o abdômen firme, e volte. Se sentir a lombar sair, reduza a amplitude.',
    ['Nenhum'],
  ),
  ex(
    'Bird dog',
    'core',
    'Estabilidade do core',
    'Contralateral de braço e perna em quatro apoios, com controle do tronco.',
    'Em quatro apoios, estenda braço e perna opostos lentamente sem girar o quadril. Segure 2 segundos e troque.',
    ['Nenhum'],
  ),
  ex(
    'Prancha frontal',
    'core',
    'Resistência do core',
    'Isometria de tronco com apoio nos antebraços e pés (ou joelhos).',
    'Antebraços e cotovelos alinhados aos ombros. Corpo em linha reta, sem levantar o quadril. Comece com 20-30 segundos.',
    ['Nenhum'],
    'Se sentir dor no joelho de apoio, interrompa. Apoie os joelhos sobre uma superfície confortável apenas se autorizado pelo seu profissional.',
  ),
  ex(
    'Prancha lateral com joelho apoiado',
    'core',
    'Estabilidade lateral',
    'Isometria lateral com apoio do joelho, reduzindo a carga.',
    'Deitado de lado, antebraço apoiado. Eleve o quadril mantendo o corpo alinhado. 15-30 segundos por lado. Alterne o joelho de apoio conforme seu profissional orientar.',
    ['Nenhum'],
    STOP_NOTE,
  ),
  ex(
    'Pallof press com elástico',
    'core',
    'Resistência à rotação',
    'Empurrar horizontal resistindo à rotação do tronco.',
    'Elástico fixo de lado na altura do peito. Empurre as mãos à frente do peito sem deixar o tronco girar. Segure 2 segundos.',
    ['Elástico', 'Ponto fixo'],
  ),

  // Mobilidade de membros superiores
  ex(
    'Rotação torácica deitado',
    'mobility_upper',
    'Mobilidade torácica',
    'Abre a coluna torácica e os ombros deitado de lado.',
    'Deitado de lado, joelhos flexionados. Abra o braço de cima em direção ao chão oposto, acompanhando com o olhar, e volte devagar.',
    ['Nenhum'],
  ),
  ex(
    'Alongamento de peitoral na parede',
    'mobility_upper',
    'Mobilidade de ombro',
    'Alongamento suave para peito e frente do ombro.',
    'Antebraço na parede com cotovelo na altura do ombro. Gire o tronco levemente para o lado oposto até sentir um alongamento confortável. 20-30 segundos.',
    ['Parede'],
  ),
  ex(
    'Mobilidade de ombro com bastão',
    'mobility_upper',
    'Mobilidade de ombro',
    'Movimento de elevação e passagem do bastão com os braços estendidos.',
    'Segure o bastão na largura confortável. Eleve os braços lentamente acima da cabeça e leve o bastão para trás, dentro da amplitude confortável. Sentado é mais seguro.',
    ['Bastão ou cabo de vassoura'],
  ),
  ex(
    'Gato-camelo',
    'mobility_upper',
    'Mobilidade da coluna',
    'Flexão e extensão suave da coluna em quatro apoios.',
    'Em quatro apoios, alterne entre arredondar e arquear a coluna lentamente, respirando. Evite forçar o joelho contra o chão.',
    ['Nenhum'],
  ),

  // Cardio de baixo impacto
  ex(
    'Caminhada leve 20-30 min',
    'cardio_low_impact',
    'Base aeróbica',
    'Atividade aeróbica leve, conversacional, em superfície plana.',
    'Ritmo em que você consegue conversar confortavelmente. Superfície plana, tênis adequado. Pare se o joelho doer, inchar ou dar sensação de instabilidade.',
    ['Tênis confortável'],
  ),
  ex(
    'Caminhada em ritmo confortável 40 min',
    'cardio_low_impact',
    'Resistência aeróbica',
    'Sessão mais longa de caminhada, mantendo intensidade leve a moderada.',
    'Mantenha um ritmo constante e confortável. Hidrate-se. Evite terrenos irregulares ou ladeiras enquanto não houver liberação.',
    ['Tênis confortável'],
  ),
];

export async function ensureSeed(): Promise<void> {
  const count = await db.exercises.count();
  if (count === 0) {
    await db.exercises.bulkAdd(LIBRARY);
  }
}
