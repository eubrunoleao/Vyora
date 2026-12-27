import { useMemo, useState } from 'react';
import { useLiveQuery } from "dexie-react-hooks";
import {
  Apple,
  BookOpen,
  ChefHat,
  Check,
  Coffee,
  Cookie,
  Moon,
  Plus,
  Sparkles,
  Star,
  Sun,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { db } from "../../db/db";
import type { MealPeriod } from "../../db/types";
import { addDays, formatShort, nowISO, todayISO, weekdayShort } from "../../lib/date";
import { cn } from "../../lib/cn";
import { PageHeader } from "../shared/PageHeader";
import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  Field,
  Input,
  ProgressRing,
  SectionHeader,
  Select,
  Textarea,
} from "../../components/ui/primitives";
import { Modal } from "../../components/ui/Modal";
import { useToast } from "../../components/ui/Toast";
import { MEAL_LABELS } from "../../domain/labels";

const PERIODS: MealPeriod[] = ['cafe', 'almoco', 'lanche', 'jantar'];
const PERIOD_ICONS = { cafe: Coffee, almoco: Sun, lanche: Cookie, jantar: Moon } as const;
const WATER_REFERENCE = 2000;
const RECIPE_TAGS = ['Rápida', 'Proteica', 'Vegetariana', 'Prática'];

export function Nutrition() {
  const toast = useToast();
  const today = todayISO();

  const mealsToday = useLiveQuery(() => db.meals.where('date').equals(today).sortBy('createdAt'), [today], []);
  const history = useLiveQuery(() => db.meals.orderBy('date').reverse().limit(24).toArray(), [], []);
  const hydration = useLiveQuery(() => db.hydration.where('date').equals(today).toArray(), [today], []);
  const favorites = useLiveQuery(() => db.favoriteFoods.orderBy('name').toArray(), [], []);
  const recipes = useLiveQuery(() => db.recipes.orderBy('name').toArray(), [], []);
  const shopping = useLiveQuery(() => db.shoppingItems.toArray(), [], []);
  const last7 = useLiveQuery(
    () => db.hydration.where('date').between(addDays(today, -6), today, true, true).toArray(),
    [today],
    [],
  );

  const [mealDraft, setMealDraft] = useState<{ period: MealPeriod; description: string; notes: string } | null>(null);
  const [recipeOpen, setRecipeOpen] = useState(false);
  const [waterCustom, setWaterCustom] = useState('');
  const [favoriteName, setFavoriteName] = useState('');
  const [shoppingLabel, setShoppingLabel] = useState('');

  const waterMl = hydration.reduce((sum, log) => sum + log.ml, 0);
  const waterRatio = Math.min(1, waterMl / WATER_REFERENCE);
  const periodsDone = PERIODS.filter((period) => mealsToday.some((meal) => meal.period === period)).length;

  const weekWater = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const date = addDays(today, index - 6);
        return {
          date,
          ml: last7.filter((entry) => entry.date === date).reduce((sum, entry) => sum + entry.ml, 0),
        };
      }),
    [last7, today],
  );
  const maxWater = Math.max(...weekWater.map((day) => day.ml), WATER_REFERENCE);

  const addWater = async (ml: number) => {
    if (!Number.isFinite(ml) || ml <= 0) return;
    await db.hydration.add({ date: today, ml: Math.round(ml), createdAt: nowISO() });
    toast(`+${Math.round(ml)} ml registrados`);
  };

  const addFavorite = async () => {
    const name = favoriteName.trim();
    if (name.length < 2) {
      toast('Dê um nome ao alimento favorito.', 'error');
      return;
    }
    if (favorites.some((favorite) => favorite.name.toLowerCase() === name.toLowerCase())) {
      toast('Esse favorito já existe.', 'error');
      return;
    }
    await db.favoriteFoods.add({ name, createdAt: nowISO() });
    setFavoriteName('');
    toast('Favorito adicionado.');
  };

  const addShopping = async () => {
    const label = shoppingLabel.trim();
    if (label.length < 2) return;
    await db.shoppingItems.add({ label, done: false, createdAt: nowISO() });
    setShoppingLabel('');
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <PageHeader
        eyebrow="Módulo"
        title="Nutrition"
        subtitle="Alimentação flexível: registrar sem pesar tudo, sem culpa e sem compensações."
        action={
          <Button onClick={() => setMealDraft({ period: 'almoco', description: '', notes: '' })}>
            <Plus size={15} />
            <span className="hidden sm:inline">Registrar refeição</span>
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="p-3.5">
          <p className="text-[10px] uppercase tracking-wider text-muted">Refeições hoje</p>
          <p className="mt-1.5 text-lg font-semibold text-ink tnum">{periodsDone}/4</p>
          <p className="text-[10.5px] text-muted">períodos registrados</p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[10px] uppercase tracking-wider text-muted">Água hoje</p>
          <p className="mt-1.5 text-lg font-semibold text-ink tnum">{(waterMl / 1000).toFixed(1)} L</p>
          <p className="text-[10.5px] text-muted">referência 2 L</p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[10px] uppercase tracking-wider text-muted">Favoritos</p>
          <p className="mt-1.5 text-lg font-semibold text-ink tnum">{favorites.length}</p>
          <p className="text-[10.5px] text-muted">alimentos salvos</p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[10px] uppercase tracking-wider text-muted">Receitas</p>
          <p className="mt-1.5 text-lg font-semibold text-ink tnum">{recipes.length}</p>
          <p className="text-[10.5px] text-muted">ideias simples</p>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Meals */}
        <Card className="p-5 lg:col-span-7">
          <SectionHeader
            title="Refeições de hoje"
            subtitle={formatShort(today)}
            action={<Badge tone="purple"><UtensilsCrossed size={10} /> {mealsToday.length} registros</Badge>}
          />
          <div className="space-y-2.5">
            {PERIODS.map((period) => {
              const Icon = PERIOD_ICONS[period];
              const entries = mealsToday.filter((meal) => meal.period === period);
              return (
                <div key={period} className="rounded-xl border border-line/70 bg-white/[0.02]">
                  <div className="flex items-center gap-2.5 px-3.5 py-2.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary-soft">
                      <Icon size={14} />
                    </span>
                    <p className="flex-1 text-[12.5px] font-medium text-ink">{MEAL_LABELS[period]}</p>
                    <button
                      type="button"
                      onClick={() => setMealDraft({ period, description: '', notes: '' })}
                      className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-primary-soft transition hover:bg-primary/10"
                    >
                      <Plus size={12} /> Adicionar
                    </button>
                  </div>
                  {entries.length > 0 && (
                    <ul className="space-y-1 border-t border-line/50 px-3.5 py-2">
                      {entries.map((entry) => (
                        <li key={entry.id} className="group flex items-start gap-2 text-[11.5px] leading-relaxed text-muted">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary-soft/70" />
                          <span className="min-w-0 flex-1">
                            {entry.description}
                            {entry.notes && <span className="block text-[10.5px] text-muted/70">{entry.notes}</span>}
                          </span>
                          <button
                            type="button"
                            aria-label="Remover refeição"
                            onClick={async () => {
                              if (entry.id != null) await db.meals.delete(entry.id);
                              toast('Refeição removida.', 'info');
                            }}
                            className="rounded p-0.5 text-muted/40 opacity-0 transition hover:text-red-300 group-hover:opacity-100"
                          >
                            <Trash2 size={11} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl border border-line/70 bg-white/[0.015] px-3 py-2.5 text-[10.5px] leading-relaxed text-muted">
            <Apple size={12} className="mt-0.5 shrink-0" />
            Sem metas restritivas de calorias, sem alimentos proibidos e sem compensação após refeições maiores.
          </div>
        </Card>

        {/* Water + shopping */}
        <div className="space-y-4 lg:col-span-5">
          <Card className="p-5">
            <SectionHeader title="Hidratação" subtitle="Registre o que você realmente bebeu." />
            <div className="flex items-center gap-4">
              <ProgressRing value={waterRatio} size={82} stroke={6} from="#647FEA" to="#A58BEE">
                <div className="text-center">
                  <p className="text-sm font-semibold text-ink tnum">{(waterMl / 1000).toFixed(1)}</p>
                  <p className="text-[8px] uppercase tracking-wider text-muted">litros</p>
                </div>
              </ProgressRing>
              <div className="flex-1">
                <div className="flex flex-wrap gap-1.5">
                  {[200, 250, 500].map((ml) => (
                    <Button key={ml} size="sm" variant="secondary" onClick={() => void addWater(ml)}>
                      +{ml} ml
                    </Button>
                  ))}
                </div>
                <div className="mt-2 flex gap-1.5">
                  <Input
                    inputMode="numeric"
                    value={waterCustom}
                    onChange={(e) => setWaterCustom(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="Outro valor (ml)"
                    aria-label="Quantidade de água em ml"
                    className="h-8 py-1 text-xs"
                  />
                  <Button
                    size="sm"
                    onClick={() => {
                      void addWater(Number(waterCustom));
                      setWaterCustom('');
                    }}
                  >
                    <Plus size={13} />
                  </Button>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-end justify-between gap-1.5">
              {weekWater.map((day) => (
                <div key={day.date} className="flex flex-1 flex-col items-center gap-1">
                  <div className="flex h-16 w-full items-end justify-center rounded-md bg-white/[0.02]">
                    {day.ml > 0 && (
                      <div
                        className="w-full max-w-[18px] rounded-t-sm bg-gradient-to-t from-accent/30 to-accent/70"
                        style={{ height: `${Math.max(3, (day.ml / maxWater) * 64)}px` }}
                        title={`${day.ml} ml`}
                      />
                    )}
                  </div>
                  <span className="text-[8.5px] text-muted">{weekdayShort(day.date)}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <SectionHeader title="Lista de compras" subtitle={`${shopping.filter((item) => !item.done).length} pendentes`} />
            <div className="flex gap-1.5">
              <Input
                value={shoppingLabel}
                onChange={(e) => setShoppingLabel(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void addShopping();
                }}
                placeholder="Ex.: ovos, aveia, banana"
                aria-label="Novo item da lista"
                className="h-9 py-1.5 text-xs"
              />
              <Button size="sm" variant="secondary" onClick={() => void addShopping()}>
                <Plus size={13} />
              </Button>
            </div>
            {shopping.length === 0 ? (
              <p className="mt-3 text-[11px] text-muted">Nenhum item. Adicione o que falta comprar.</p>
            ) : (
              <ul className="mt-2 space-y-1">
                {shopping.map((item) => (
                  <li key={item.id} className="group flex items-center gap-2 rounded-lg px-1 py-1 text-[11.5px]">
                    <button
                      type="button"
                      aria-label={item.done ? 'Desmarcar' : 'Marcar como comprado'}
                      onClick={async () => {
                        if (item.id != null) await db.shoppingItems.update(item.id, { done: !item.done });
                      }}
                      className={cn(
                        'flex h-4 w-4 shrink-0 items-center justify-center rounded border transition',
                        item.done ? 'border-emerald-400/50 bg-emerald-400/20 text-emerald-300' : 'border-line text-transparent',
                      )}
                    >
                      <Check size={10} />
                    </button>
                    <span className={cn('flex-1', item.done ? 'text-muted/50 line-through' : 'text-muted')}>{item.label}</span>
                    <button
                      type="button"
                      aria-label="Remover item"
                      onClick={async () => {
                        if (item.id != null) await db.shoppingItems.delete(item.id);
                      }}
                      className="rounded p-0.5 text-muted/40 opacity-0 transition hover:text-red-300 group-hover:opacity-100"
                    >
                      <Trash2 size={11} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {shopping.some((item) => item.done) && (
              <Button
                size="sm"
                variant="ghost"
                className="mt-2"
                onClick={async () => {
                  const ids = shopping.filter((item) => item.done && item.id != null).map((item) => item.id as number);
                  await db.shoppingItems.bulkDelete(ids);
                  toast('Itens comprados removidos.', 'info');
                }}
              >
                Limpar comprados
              </Button>
            )}
          </Card>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Favorites */}
        <Card className="p-5">
          <SectionHeader title="Favoritos" subtitle="Alimentos que você come com frequência." action={<Star size={14} className="text-muted" />} />
          <div className="flex gap-1.5">
            <Input
              value={favoriteName}
              onChange={(e) => setFavoriteName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void addFavorite();
              }}
              placeholder="Ex.: iogurte natural"
              aria-label="Novo favorito"
              className="h-9 py-1.5 text-xs"
            />
            <Button size="sm" variant="secondary" onClick={() => void addFavorite()}>
              <Plus size={13} />
            </Button>
          </div>
          {favorites.length === 0 ? (
            <p className="mt-3 text-[11px] text-muted">Nenhum favorito ainda.</p>
          ) : (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {favorites.map((favorite) => (
                <span
                  key={favorite.id}
                  className="group inline-flex items-center gap-1.5 rounded-full border border-line bg-white/[0.03] py-1 pl-2.5 pr-1.5 text-[11px] text-muted"
                >
                  <button
                    type="button"
                    onClick={() => setMealDraft({ period: 'lanche', description: favorite.name, notes: '' })}
                    className="hover:text-ink"
                    title="Registrar como lanche"
                  >
                    {favorite.name}
                  </button>
                  <button
                    type="button"
                    aria-label={`Remover ${favorite.name}`}
                    onClick={async () => {
                      if (favorite.id != null) await db.favoriteFoods.delete(favorite.id);
                    }}
                    className="rounded-full p-0.5 text-muted/40 hover:text-red-300"
                  >
                    <Trash2 size={10} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </Card>

        {/* Recipes */}
        <Card className="p-5">
          <SectionHeader
            title="Receitas simples"
            subtitle="Ideias práticas, sem regras rígidas."
            action={
              <Button size="sm" variant="secondary" onClick={() => setRecipeOpen(true)}>
                <Plus size={13} /> Nova
              </Button>
            }
          />
          {recipes.length === 0 ? (
            <EmptyState compact icon={ChefHat} title="Nenhuma receita salva" description="Guarde combinações que funcionam para você." />
          ) : (
            <ul className="space-y-2">
              {recipes.map((recipe) => (
                <details key={recipe.id} className="group rounded-xl border border-line/70 bg-white/[0.02] px-3.5 py-2.5">
                  <summary className="flex cursor-pointer list-none items-center gap-2 text-[12px] font-medium text-ink">
                    <BookOpen size={13} className="text-primary-soft" />
                    <span className="flex-1">{recipe.name}</span>
                    <span className="text-[10px] font-normal text-muted group-open:hidden">ver</span>
                    <button
                      type="button"
                      aria-label={`Remover ${recipe.name}`}
                      onClick={async (event) => {
                        event.preventDefault();
                        if (recipe.id != null) await db.recipes.delete(recipe.id);
                      }}
                      className="rounded p-0.5 text-muted/40 hover:text-red-300"
                    >
                      <Trash2 size={11} />
                    </button>
                  </summary>
                  <div className="mt-2 space-y-1.5 border-t border-line/50 pt-2 text-[11px] leading-relaxed text-muted">
                    <p><span className="text-muted/70">Ingredientes:</span> {recipe.ingredients}</p>
                    <p><span className="text-muted/70">Modo de fazer:</span> {recipe.steps}</p>
                    {recipe.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {recipe.tags.map((tag) => (
                          <Badge key={tag} tone="purple">{tag}</Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </details>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* History */}
      <Card className="p-5">
        <SectionHeader title="Histórico alimentar" subtitle="Seus últimos registros, sem julgamento." />
        {history.length === 0 ? (
          <EmptyState compact icon={UtensilsCrossed} title="Sem histórico" description="Registre sua primeira refeição para começar." />
        ) : (
          <ul className="divide-y divide-line/50">
            {history.map((meal) => (
              <li key={meal.id} className="flex items-center gap-3 py-2 text-[11.5px]">
                <span className="w-14 shrink-0 text-[10px] text-muted">{formatShort(meal.date)}</span>
                <Badge tone="neutral">{MEAL_LABELS[meal.period]}</Badge>
                <span className="min-w-0 flex-1 truncate text-muted">{meal.description}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="flex items-start gap-2.5 rounded-2xl border border-line/70 bg-white/[0.015] px-4 py-3.5 text-[11px] leading-relaxed text-muted">
        <Sparkles size={15} className="mt-0.5 shrink-0 text-primary-soft" />
        <span>
          O assistente nutricional do VYORA explica combinações e conceitos, mas não prescreve dietas, não recomenda
          suplementos e não substitui um nutricionista.
        </span>
      </div>

      {mealDraft && (
        <MealModal
          draft={mealDraft}
          onChange={setMealDraft}
          favorites={favorites.map((favorite) => favorite.name)}
          onClose={() => setMealDraft(null)}
        />
      )}
      {recipeOpen && <RecipeModal onClose={() => setRecipeOpen(false)} />}
    </div>
  );
}

function MealModal({
  draft,
  onChange,
  favorites,
  onClose,
}: {
  draft: { period: MealPeriod; description: string; notes: string };
  onChange: (draft: { period: MealPeriod; description: string; notes: string }) => void;
  favorites: string[];
  onClose: () => void;
}) {
  const toast = useToast();
  const save = async () => {
    if (draft.description.trim().length < 2) {
      toast('Descreva a refeição.', 'error');
      return;
    }
    await db.meals.add({
      date: todayISO(),
      period: draft.period,
      description: draft.description.trim(),
      notes: draft.notes.trim() || undefined,
      createdAt: nowISO(),
    });
    toast('Refeição registrada.');
    onClose();
  };

  return (
    <Modal open onClose={onClose} title="Registrar refeição" description="Uma descrição livre basta. Não é preciso pesar nada.">
      <div className="space-y-3">
        <Field label="Período" htmlFor="meal-period">
          <Select id="meal-period" value={draft.period} onChange={(e) => onChange({ ...draft, period: e.target.value as MealPeriod })}>
            {PERIODS.map((period) => (
              <option key={period} value={period}>
                {MEAL_LABELS[period]}
              </option>
            ))}
          </Select>
        </Field>
        {favorites.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {favorites.slice(0, 8).map((favorite) => (
              <Chip
                key={favorite}
                selected={draft.description === favorite}
                onClick={() => onChange({ ...draft, description: favorite })}
              >
                {favorite}
              </Chip>
            ))}
          </div>
        )}
        <Field label="O que você comeu" htmlFor="meal-description">
          <Textarea
            id="meal-description"
            value={draft.description}
            onChange={(e) => onChange({ ...draft, description: e.target.value })}
            placeholder="Ex.: arroz, feijão, frango e salada"
            autoFocus
          />
        </Field>
        <Field label="Observações (opcional)" htmlFor="meal-notes">
          <Input
            id="meal-notes"
            value={draft.notes}
            onChange={(e) => onChange({ ...draft, notes: e.target.value })}
            placeholder="Como se sentiu, quantidade aproximada…"
          />
        </Field>
        <Button className="w-full" onClick={() => void save()}>
          Salvar refeição
        </Button>
      </div>
    </Modal>
  );
}

function RecipeModal({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [steps, setSteps] = useState('');
  const [tags, setTags] = useState<string[]>([]);

  const save = async () => {
    if (name.trim().length < 2 || ingredients.trim().length < 3) {
      toast('Informe nome e ingredientes.', 'error');
      return;
    }
    await db.recipes.add({
      name: name.trim(),
      ingredients: ingredients.trim(),
      steps: steps.trim(),
      tags,
      createdAt: nowISO(),
    });
    toast('Receita salva.');
    onClose();
  };

  return (
    <Modal open onClose={onClose} title="Nova receita" description="Simples é melhor que perfeito.">
      <div className="space-y-3">
        <Field label="Nome" htmlFor="recipe-name">
          <Input id="recipe-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: bowl rápido de iogurte" autoFocus />
        </Field>
        <Field label="Ingredientes" htmlFor="recipe-ingredients">
          <Textarea id="recipe-ingredients" value={ingredients} onChange={(e) => setIngredients(e.target.value)} placeholder="iogurte, banana, aveia, mel…" />
        </Field>
        <Field label="Modo de fazer" htmlFor="recipe-steps">
          <Textarea id="recipe-steps" value={steps} onChange={(e) => setSteps(e.target.value)} placeholder="Misture, deixe descansar 5 min…" />
        </Field>
        <Field label="Marcadores">
          <div className="flex flex-wrap gap-1.5">
            {RECIPE_TAGS.map((tag) => (
              <Chip
                key={tag}
                selected={tags.includes(tag)}
                onClick={() => setTags((current) => (current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag]))}
              >
                {tag}
              </Chip>
            ))}
          </div>
        </Field>
        <Button className="w-full" onClick={() => void save()}>
          Salvar receita
        </Button>
      </div>
    </Modal>
  );
}
