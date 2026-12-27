/**
 * Catálogo de modalidades esportivas do VYORA (Fase 10).
 *
 * Fonte única de verdade usada no onboarding e nos Ajustes. Modalidades são
 * organizadas em 4 grupos: coletivos, individuais, lutas/artes marciais e
 * outras. O catálogo base tem 64 modalidades; criações do usuário ("Criar meu
 * esporte") são acrescidas ao perfil e aparecem automaticamente entre as
 * opções disponíveis.
 */

export type SportCategory = 'coletivo' | 'individual' | 'luta' | 'outra';

export interface SportOption {
  value: string;
  label: string;
  category: SportCategory;
}

export const CATEGORY_LABELS: Record<SportCategory, string> = {
  coletivo: 'Coletivos',
  individual: 'Individuais',
  luta: 'Lutas e Artes Marciais',
  outra: 'Outras',
};

const coletivo: SportOption[] = [
  { value: 'Futebol', label: 'Futebol', category: 'coletivo' },
  { value: 'Futsal', label: 'Futsal', category: 'coletivo' },
  { value: 'Vôlei', label: 'Vôlei', category: 'coletivo' },
  { value: 'Basquete', label: 'Basquete', category: 'coletivo' },
  { value: 'Handebol', label: 'Handebol', category: 'coletivo' },
  { value: 'Rugby', label: 'Rugby', category: 'coletivo' },
  { value: 'Futebol Americano', label: 'Futebol Americano', category: 'coletivo' },
  { value: 'Beisebol', label: 'Beisebol', category: 'coletivo' },
  { value: 'Softbol', label: 'Softbol', category: 'coletivo' },
  { value: 'Hóquei', label: 'Hóquei', category: 'coletivo' },
  { value: 'Polo Aquático', label: 'Polo Aquático', category: 'coletivo' },
  { value: 'Vôlei de Praia', label: 'Vôlei de Praia', category: 'coletivo' },
  { value: 'Futebol Society', label: 'Futebol Society', category: 'coletivo' },
];

const individual: SportOption[] = [
  { value: 'Corrida', label: 'Corrida', category: 'individual' },
  { value: 'Caminhada', label: 'Caminhada', category: 'individual' },
  { value: 'Ciclismo', label: 'Ciclismo', category: 'individual' },
  { value: 'Natação', label: 'Natação', category: 'individual' },
  { value: 'Atletismo', label: 'Atletismo', category: 'individual' },
  { value: 'Ginástica', label: 'Ginástica', category: 'individual' },
  { value: 'Triatlo', label: 'Triatlo', category: 'individual' },
  { value: 'Remo', label: 'Remo', category: 'individual' },
  { value: 'Escalada', label: 'Escalada', category: 'individual' },
  { value: 'Tênis', label: 'Tênis', category: 'individual' },
  { value: 'Badminton', label: 'Badminton', category: 'individual' },
  { value: 'Tênis de Mesa', label: 'Tênis de Mesa', category: 'individual' },
  { value: 'Squash', label: 'Squash', category: 'individual' },
  { value: 'Padel', label: 'Padel', category: 'individual' },
  { value: 'Golfe', label: 'Golfe', category: 'individual' },
  { value: 'Skate', label: 'Skate', category: 'individual' },
  { value: 'Patinação', label: 'Patinação', category: 'individual' },
  { value: 'Surfe', label: 'Surfe', category: 'individual' },
  { value: 'Trail Running', label: 'Trail Running', category: 'individual' },
  { value: 'Ciclismo de Montanha', label: 'Ciclismo de Montanha', category: 'individual' },
  { value: 'Natação em Água Aberta', label: 'Natação em Água Aberta', category: 'individual' },
  { value: 'Patinação Artística', label: 'Patinação Artística', category: 'individual' },
];

const luta: SportOption[] = [
  { value: 'Boxe', label: 'Boxe', category: 'luta' },
  { value: 'Muay Thai', label: 'Muay Thai', category: 'luta' },
  { value: 'Kickboxing', label: 'Kickboxing', category: 'luta' },
  { value: 'Jiu-Jitsu', label: 'Jiu-Jitsu', category: 'luta' },
  { value: 'Judô', label: 'Judô', category: 'luta' },
  { value: 'Karatê', label: 'Karatê', category: 'luta' },
  { value: 'Taekwondo', label: 'Taekwondo', category: 'luta' },
  { value: 'Wrestling', label: 'Wrestling', category: 'luta' },
  { value: 'MMA', label: 'MMA', category: 'luta' },
  { value: 'Capoeira', label: 'Capoeira', category: 'luta' },
  { value: 'Krav Maga', label: 'Krav Maga', category: 'luta' },
  { value: 'Kung Fu', label: 'Kung Fu', category: 'luta' },
  { value: 'Esgrima', label: 'Esgrima', category: 'luta' },
  { value: 'Aikido', label: 'Aikido', category: 'luta' },
  { value: 'Sambo', label: 'Sambo', category: 'luta' },
  { value: 'Vale Tudo', label: 'Vale Tudo', category: 'luta' },
];

const outra: SportOption[] = [
  { value: 'Cross Training', label: 'Cross Training', category: 'outra' },
  { value: 'Calistenia', label: 'Calistenia', category: 'outra' },
  { value: 'Dança', label: 'Dança', category: 'outra' },
  { value: 'Pilates', label: 'Pilates', category: 'outra' },
  { value: 'Yoga', label: 'Yoga', category: 'outra' },
  { value: 'Treinamento Funcional', label: 'Treinamento Funcional', category: 'outra' },
  { value: 'Treinamento de Mobilidade', label: 'Treinamento de Mobilidade', category: 'outra' },
  { value: 'Musculação', label: 'Musculação', category: 'outra' },
  { value: 'Parkour', label: 'Parkour', category: 'outra' },
  { value: 'Slackline', label: 'Slackline', category: 'outra' },
  { value: 'Aeróbica', label: 'Aeróbica', category: 'outra' },
  { value: 'Alongamento', label: 'Alongamento', category: 'outra' },
];

export const SPORTS_BY_CATEGORY: Record<SportCategory, SportOption[]> = {
  coletivo,
  individual,
  luta,
  outra,
};

export const SPORTS = Object.values(SPORTS_BY_CATEGORY).flatMap(
  (options) => options.map((option) => option.value),
);

/** Número de modalidades do catálogo base (exclui criações do usuário). */
export const SPORTS_COUNT = SPORTS.length;

/** Retorna a categoria de uma modalidade do catálogo, ou 'outra' se não encontrada. */
export function sportCategory(value: string): SportCategory {
  for (const options of Object.values(SPORTS_BY_CATEGORY)) {
    const found = options.find((option) => option.value === value);
    if (found) return found.category;
  }
  return 'outra';
}
