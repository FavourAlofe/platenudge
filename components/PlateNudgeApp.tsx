"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  BookOpen,
  Dices,
  Heart,
  Home,
  Moon,
  Plus,
  Search,
  Settings as SettingsIcon,
  Shuffle,
  Sun,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { downloadBackup, parseBackup } from "@/lib/backup";
import { loadAppData, replaceAll, saveFoods, saveSettings } from "@/lib/db";
import { formatMacros, hitToFood, optionalNumber } from "@/lib/macros";
import {
  currentMeal,
  formatHour,
  mealLabel,
  mealWindowLabel,
  settingsAreValid,
} from "@/lib/mealWindow";
import { foodsForCategory, pickWeightedFood } from "@/lib/randomizer";
import {
  applyTheme,
  getServerThemeSnapshot,
  getThemeSnapshot,
  subscribeTheme,
} from "@/lib/theme";
import { applyRating, applySkipNudge, clampWeight } from "@/lib/weights";
import {
  DEFAULT_SETTINGS,
  MEAL_CATEGORIES,
  WEIGHT_DEFAULT,
  type FoodItem,
  type MealCategory,
  type NutritionHit,
  type Rating,
  type Settings,
} from "@/types/food";

type Tab = "home" | "library" | "settings";

const RATINGS: { id: Rating; label: string; hint: string }[] = [
  { id: "love", label: "Love", hint: "+25%" },
  { id: "good", label: "Good", hint: "+10%" },
  { id: "meh", label: "Meh", hint: "-20%" },
  { id: "dislike", label: "Dislike", hint: "-50%" },
];

function emptyDraft(): Omit<FoodItem, "id" | "timesEaten" | "source"> {
  return {
    name: "",
    categories: ["lunch"],
    weight: WEIGHT_DEFAULT,
  };
}

// Keeps the raw text while typing so partial decimals like "12." survive.
function MacroInput({
  value,
  onChange,
}: {
  value: number | undefined;
  onChange: (value: number | undefined) => void;
}) {
  const [text, setText] = useState(value === undefined ? "" : String(value));
  return (
    <input
      inputMode="decimal"
      value={text}
      onChange={(event) => {
        setText(event.target.value);
        onChange(optionalNumber(event.target.value));
      }}
      className="mt-1 min-h-11 w-full rounded-2xl border border-line bg-input px-3 py-2"
    />
  );
}

export function PlateNudgeApp() {
  const [ready, setReady] = useState(false);
  // Stays false if loading failed, so an empty list never overwrites saved meals.
  const [canSave, setCanSave] = useState(false);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [tab, setTab] = useState<Tab>("home");
  const [override, setOverride] = useState<MealCategory | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  const [pick, setPick] = useState<FoodItem | null>(null);
  const [ratingFor, setRatingFor] = useState<FoodItem | null>(null);
  const [libraryQuery, setLibraryQuery] = useState("");
  const [editor, setEditor] = useState<FoodItem | "new" | null>(null);
  const [draft, setDraft] = useState(emptyDraft());
  const [search, setSearch] = useState("");
  const [hits, setHits] = useState<NutritionHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [usdaEnabled, setUsdaEnabled] = useState(false);
  const [importHit, setImportHit] = useState<NutritionHit | null>(null);
  const [importCategories, setImportCategories] = useState<MealCategory[]>([
    "lunch",
  ]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot,
  );

  const autoMeal = now ? currentMeal(settings, now) : "lunch";
  const category = override ?? autoMeal;
  const pool = useMemo(
    () => foodsForCategory(foods, category),
    [foods, category],
  );

  useEffect(() => {
    loadAppData()
      .then((data) => {
        setFoods(data.foods);
        setSettings(data.settings);
        setNow(new Date());
        setCanSave(true);
        setReady(true);
      })
      .catch(() => {
        setError(
          "Could not load your saved meals. Changes will not be saved; reload to try again.",
        );
        setNow(new Date());
        setReady(true);
      });
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  function toggleTheme() {
    applyTheme(theme === "dark" ? "light" : "dark");
  }

  useEffect(() => {
    if (!canSave) return;
    saveFoods(foods).catch(() => setError("Could not save your meals."));
  }, [foods, canSave]);

  useEffect(() => {
    if (!canSave) return;
    saveSettings(settings).catch(() =>
      setError("Could not save your settings."),
    );
  }, [settings, canSave]);

  function flash(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 2400);
  }

  function spin(excludeId?: string) {
    const next = pickWeightedFood(pool, { excludeId });
    setPick(next);
    if (!next) setError(`Add a ${category} meal to get a nudge.`);
    else setError(null);
  }

  function skipPick() {
    if (!pick) return;
    if (pool.length <= 1) {
      flash(`That is your only ${category} meal. Add more in Library.`);
      return;
    }
    setFoods((current) =>
      current.map((food) =>
        food.id === pick.id
          ? { ...food, weight: applySkipNudge(food.weight) }
          : food,
      ),
    );
    const nextPool = foodsForCategory(
      foods.map((food) =>
        food.id === pick.id
          ? { ...food, weight: applySkipNudge(food.weight) }
          : food,
      ),
      category,
    );
    const next = pickWeightedFood(nextPool, { excludeId: pick.id });
    setPick(next);
  }

  function confirmRating(rating: Rating) {
    if (!ratingFor) return;
    const eatenAt = new Date().toISOString();
    setFoods((current) =>
      current.map((food) =>
        food.id === ratingFor.id
          ? {
              ...food,
              weight: applyRating(food.weight, rating),
              timesEaten: food.timesEaten + 1,
              lastEatenAt: eatenAt,
            }
          : food,
      ),
    );
    setRatingFor(null);
    setPick(null);
    flash(`Logged ${ratingFor.name}. Enjoy.`);
  }

  function openEditor(food?: FoodItem) {
    if (food) {
      setEditor(food);
      setDraft({
        name: food.name,
        categories: food.categories,
        weight: food.weight,
        calories: food.calories,
        proteinG: food.proteinG,
        carbsG: food.carbsG,
        fatG: food.fatG,
      });
    } else {
      setEditor("new");
      setDraft({ ...emptyDraft(), categories: [category] });
    }
  }

  function saveEditor() {
    const name = draft.name.trim();
    if (!name || draft.categories.length === 0) {
      setError("Name and at least one meal category are required.");
      return;
    }
    if (editor === "new") {
      const food: FoodItem = {
        id: crypto.randomUUID(),
        name,
        categories: draft.categories,
        weight: clampWeight(draft.weight || WEIGHT_DEFAULT),
        calories: draft.calories,
        proteinG: draft.proteinG,
        carbsG: draft.carbsG,
        fatG: draft.fatG,
        timesEaten: 0,
        source: "manual",
      };
      setFoods((current) => [food, ...current]);
    } else if (editor) {
      setFoods((current) =>
        current.map((food) =>
          food.id === editor.id
            ? {
                ...food,
                name,
                categories: draft.categories,
                calories: draft.calories,
                proteinG: draft.proteinG,
                carbsG: draft.carbsG,
                fatG: draft.fatG,
              }
            : food,
        ),
      );
    }
    setEditor(null);
    setError(null);
    flash("Meal saved.");
  }

  async function runSearch() {
    const query = search.trim();
    if (query.length < 2) return;
    setSearching(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/nutrition/search?q=${encodeURIComponent(query)}`,
      );
      if (!response.ok) throw new Error("Search failed");
      const data = (await response.json()) as {
        results?: NutritionHit[];
        usdaEnabled?: boolean;
      };
      setHits(data.results ?? []);
      setUsdaEnabled(Boolean(data.usdaEnabled));
      if ((data.results ?? []).length === 0) {
        flash("No nutrition matches found.");
      }
    } catch {
      setError("Nutrition search failed. Try again.");
    } finally {
      setSearching(false);
    }
  }

  function confirmImport() {
    if (!importHit || importCategories.length === 0) return;
    setFoods((current) => [hitToFood(importHit, importCategories), ...current]);
    setImportHit(null);
    flash(`Imported ${importHit.name}.`);
  }

  async function onImportFile(file: File) {
    try {
      const parsed = parseBackup(JSON.parse(await file.text()));
      await replaceAll(parsed.foods, parsed.settings);
      setFoods(parsed.foods);
      setSettings(parsed.settings);
      setPick(null);
      flash("Backup imported.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Import failed.");
    }
  }

  const visibleFoods = foods.filter((food) =>
    food.name.toLowerCase().includes(libraryQuery.toLowerCase()),
  );

  if (!ready || !now) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-lg items-center justify-center px-6 pt-[env(safe-area-inset-top)]">
        <p className="text-muted">Warming up the kitchen…</p>
      </main>
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))]">
      <header className="mb-6 flex items-start justify-between gap-3">
        <div>
          <p className="text-xl font-semibold tracking-tight text-accent">PlateNudge</p>
          <h1 className="font-[family-name:var(--font-fraunces)] text-3xl leading-tight">
            {tab === "home"
              ? "What should I eat?"
              : tab === "library"
                ? "Your meals"
                : "Settings"}
          </h1>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className="mt-1 flex h-11 w-11 items-center justify-center rounded-full bg-card text-foreground shadow-sm"
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        >
          {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>
      </header>

      {notice ? (
        <p className="mb-3 rounded-2xl bg-card px-4 py-2 text-sm text-good">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p className="mb-3 rounded-2xl bg-card px-4 py-2 text-sm text-accent-dark">
          {error}
        </p>
      ) : null}

      {tab === "home" ? (
        <section className="flex flex-1 flex-col gap-5">
          <div className="flex gap-2">
            {MEAL_CATEGORIES.map((meal) => (
              <button
                key={meal}
                type="button"
                onClick={() => {
                  setOverride(meal);
                  setPick(null);
                }}
                className={`min-h-11 flex-1 rounded-full px-3 py-2 text-sm font-semibold capitalize ${
                  category === meal
                    ? "bg-accent text-on-accent"
                    : "bg-card text-foreground shadow-sm"
                }`}
              >
                {meal}
              </button>
            ))}
          </div>
          <p className="text-sm text-muted">
            {override
              ? `Showing ${category} · ${mealWindowLabel(category, settings)}`
              : `${mealLabel(category)} window · ${mealWindowLabel(category, settings)}`}
          </p>

          <div className="flex flex-1 items-center justify-center py-4">
          {!pick ? (
            <button
              type="button"
              onClick={() => spin()}
              className="flex min-h-44 w-full flex-col items-center justify-center rounded-[2rem] bg-accent px-6 py-8 text-center text-on-accent shadow-lg shadow-accent/20"
            >
              <Dices className="mb-3 h-10 w-10" />
              <span className="font-[family-name:var(--font-fraunces)] text-3xl leading-tight">
                I don&apos;t know what {mealLabel(category)} to eat
              </span>
              <span className="mt-3 text-sm text-on-accent/80">
                {pool.length === 1
                  ? "1 meal in this window"
                  : `${pool.length} meals in this window`}
              </span>
            </button>
          ) : (
            <article className="w-full rounded-[2rem] bg-card p-6 shadow-sm">
              <p className="text-sm font-semibold uppercase tracking-wide text-accent">
                Your nudge
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-fraunces)] text-4xl leading-tight">
                {pick.name}
              </h2>
              <p className="mt-2 capitalize text-muted">
                {pick.categories.join(" · ")} · weight {pick.weight.toFixed(2)}
              </p>
              {formatMacros(pick) ? (
                <p className="mt-4 rounded-2xl bg-background px-4 py-3 text-sm">
                  {formatMacros(pick)}
                </p>
              ) : null}
              <div className="mt-6 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={skipPick}
                  className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-line bg-input px-4 py-3 font-semibold"
                >
                  <Shuffle className="h-4 w-4" />
                  Spin Again
                </button>
                <button
                  type="button"
                  onClick={() => setRatingFor(pick)}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-accent px-4 py-3 font-semibold text-on-accent"
                >
                  <UtensilsCrossed className="h-4 w-4" />
                  Eat This!
                </button>
              </div>
            </article>
          )}
          </div>
        </section>
      ) : null}

      {tab === "library" ? (
        <section className="flex flex-col gap-4">
          <div className="flex gap-2">
            <label className="flex min-h-11 flex-1 items-center gap-2 rounded-2xl bg-card px-3 py-2 shadow-sm">
              <Search className="h-4 w-4 text-muted" />
              <input
                value={libraryQuery}
                onChange={(event) => setLibraryQuery(event.target.value)}
                placeholder="Filter your meals"
                className="w-full bg-transparent outline-none"
              />
            </label>
            <button
              type="button"
              onClick={() => openEditor()}
              className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent text-on-accent"
              aria-label="Add meal"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>

          <div className="rounded-[1.5rem] bg-card p-4 shadow-sm">
            <p className="mb-2 font-semibold">Nutrition lookup</p>
            <div className="flex gap-2">
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") void runSearch();
                }}
                placeholder="Search foods or a barcode"
                className="min-h-11 flex-1 rounded-2xl border border-line bg-input px-3 py-2 outline-none"
              />
              <button
                type="button"
                onClick={() => void runSearch()}
                className="rounded-2xl bg-accent px-4 py-2 font-semibold text-on-accent"
              >
                {searching ? "…" : "Search"}
              </button>
            </div>
            <p className="mt-2 text-xs text-muted">
              {usdaEnabled
                ? "USDA whole foods and packaged Open Food Facts."
                : "Search foods by name, or enter a barcode."}
            </p>
            <ul className="mt-3 space-y-2">
              {hits.map((hit) => (
                <li
                  key={hit.id}
                  className="flex items-start justify-between gap-3 rounded-2xl bg-background px-3 py-2"
                >
                  <div>
                    <p className="font-semibold">{hit.name}</p>
                    <p className="text-xs text-muted">
                      {hit.source.toUpperCase()}
                      {hit.brand ? ` · ${hit.brand}` : ""}
                      {formatMacros(hit) ? ` · ${formatMacros(hit)}` : ""}
                      {hit.servingLabel ? ` · ${hit.servingLabel}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setImportHit(hit);
                      setImportCategories([category]);
                    }}
                    className="rounded-full bg-accent-soft px-3 py-1 text-sm font-semibold text-accent-dark"
                  >
                    Import
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <ul className="space-y-3">
            {visibleFoods.map((food) => (
              <li key={food.id} className="rounded-[1.5rem] bg-card p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{food.name}</p>
                    <p className="text-sm capitalize text-muted">
                      {food.categories.join(" · ")} · weight {food.weight.toFixed(2)}
                    </p>
                    {formatMacros(food) ? (
                      <p className="mt-1 text-sm text-muted">{formatMacros(food)}</p>
                    ) : null}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEditor(food)}
                      className="rounded-full bg-background px-3 py-1 text-sm font-semibold"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setFoods((current) =>
                          current.filter((item) => item.id !== food.id),
                        )
                      }
                      className="rounded-full bg-background p-2 text-accent-dark"
                      aria-label={`Delete ${food.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {tab === "settings" ? (
        <section className="flex flex-col gap-4">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex items-center justify-between rounded-[1.5rem] bg-card px-4 py-4 text-left font-semibold shadow-sm"
          >
            <span>{theme === "dark" ? "Dark mode" : "Light mode"}</span>
            <span className="text-sm font-medium text-muted">
              {theme === "dark" ? "Switch to light" : "Switch to dark"}
            </span>
          </button>

          <div className="rounded-[1.5rem] bg-card p-4 shadow-sm">
            <p className="mb-3 font-semibold">Meal start hours</p>
            {(
              [
                ["breakfastStartHour", "Breakfast"],
                ["lunchStartHour", "Lunch"],
                ["dinnerStartHour", "Dinner"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="mb-3 flex items-center justify-between">
                <span>{label}</span>
                <select
                  value={settings[key]}
                  onChange={(event) =>
                    setSettings({
                      ...settings,
                      [key]: Number(event.target.value),
                    })
                  }
                  className="min-h-11 w-24 rounded-xl border border-line bg-input px-3 py-2"
                >
                  {Array.from({ length: 24 }, (_, hour) => (
                    <option
                      key={hour}
                      value={hour}
                      disabled={!settingsAreValid({ ...settings, [key]: hour })}
                    >
                      {formatHour(hour)}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setFoods((current) =>
                current.map((food) => ({ ...food, weight: WEIGHT_DEFAULT })),
              );
              flash("Weights reset to 1.0.");
            }}
            className="rounded-[1.5rem] bg-card px-4 py-4 text-left font-semibold shadow-sm"
          >
            Reset all weights
          </button>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => downloadBackup(foods, settings)}
              className="rounded-[1.5rem] bg-accent px-4 py-4 font-semibold text-on-accent"
            >
              Export JSON
            </button>
            <label className="flex cursor-pointer items-center justify-center rounded-[1.5rem] bg-card px-4 py-4 font-semibold shadow-sm">
              Import JSON
              <input
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void onImportFile(file);
                  event.target.value = "";
                }}
              />
            </label>
          </div>
        </section>
      ) : null}

      <footer className="mt-auto pt-6 text-center text-sm text-muted">
        Made by{" "}
        <a
          href="https://github.com/FavourAlofe"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block py-2 font-semibold text-accent-dark underline underline-offset-4"
        >
          FavourAlofe
        </a>
      </footer>

      <nav className="fixed inset-x-0 bottom-0 mx-auto flex w-full max-w-lg justify-around border-t border-line bg-[var(--nav)] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
        {(
          [
            ["home", Home, "Home"],
            ["library", BookOpen, "Library"],
            ["settings", SettingsIcon, "Settings"],
          ] as const
        ).map(([id, Icon, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex min-h-11 min-w-16 flex-col items-center justify-center gap-1 text-xs font-semibold ${
              tab === id ? "text-accent" : "text-muted"
            }`}
          >
            <Icon className="h-5 w-5" />
            {label}
          </button>
        ))}
      </nav>

      {ratingFor ? (
        <div className="fixed inset-0 z-20 flex items-end bg-[var(--overlay)] p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto w-full max-w-lg rounded-[2rem] bg-card p-5">
            <div className="mb-4 flex items-center gap-2">
              <Heart className="h-5 w-5 text-accent" />
              <p className="font-semibold">How was {ratingFor.name}?</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {RATINGS.map((rating) => (
                <button
                  key={rating.id}
                  type="button"
                  onClick={() => confirmRating(rating.id)}
                  className="rounded-2xl bg-background px-4 py-3 text-left"
                >
                  <span className="block font-semibold">{rating.label}</span>
                  <span className="text-sm text-muted">{rating.hint}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setRatingFor(null)}
              className="mt-3 w-full py-2 text-sm text-muted"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {editor ? (
        <div className="fixed inset-0 z-20 flex items-end bg-[var(--overlay)] p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-[2rem] bg-card p-5">
            <p className="mb-3 font-semibold">
              {editor === "new" ? "Add a meal" : "Edit meal"}
            </p>
            <input
              value={draft.name}
              onChange={(event) =>
                setDraft((current) => ({ ...current, name: event.target.value }))
              }
              placeholder="Meal name"
              className="mb-3 min-h-11 w-full rounded-2xl border border-line bg-input px-3 py-2"
            />
            <div className="mb-3 flex gap-2">
              {MEAL_CATEGORIES.map((meal) => {
                const active = draft.categories.includes(meal);
                return (
                  <button
                    key={meal}
                    type="button"
                    onClick={() =>
                      setDraft((current) => ({
                        ...current,
                        categories: active
                          ? current.categories.filter((item) => item !== meal)
                          : [...current.categories, meal],
                      }))
                    }
                    className={`flex-1 rounded-full px-3 py-2 text-sm font-semibold capitalize ${
                      active ? "bg-accent text-on-accent" : "bg-background"
                    }`}
                  >
                    {meal}
                  </button>
                );
              })}
            </div>
            <div className="mb-4 grid grid-cols-2 gap-2">
              {(
                [
                  ["calories", "Calories"],
                  ["proteinG", "Protein g"],
                  ["carbsG", "Carbs g"],
                  ["fatG", "Fat g"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="text-sm">
                  {label}
                  <MacroInput
                    value={draft[key]}
                    onChange={(value) =>
                      setDraft((current) => ({ ...current, [key]: value }))
                    }
                  />
                </label>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setEditor(null)}
                className="rounded-2xl bg-background py-3 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveEditor}
                className="rounded-2xl bg-accent py-3 font-semibold text-on-accent"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {importHit ? (
        <div className="fixed inset-0 z-20 flex items-end bg-[var(--overlay)] p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto w-full max-w-lg rounded-[2rem] bg-card p-5">
            <p className="font-semibold">Import {importHit.name}</p>
            <p className="mt-1 text-sm text-muted">Choose meal categories.</p>
            <div className="my-4 flex gap-2">
              {MEAL_CATEGORIES.map((meal) => {
                const active = importCategories.includes(meal);
                return (
                  <button
                    key={meal}
                    type="button"
                    onClick={() =>
                      setImportCategories((current) =>
                        active
                          ? current.filter((item) => item !== meal)
                          : [...current, meal],
                      )
                    }
                    className={`flex-1 rounded-full px-3 py-2 text-sm font-semibold capitalize ${
                      active ? "bg-accent text-on-accent" : "bg-background"
                    }`}
                  >
                    {meal}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setImportHit(null)}
                className="rounded-2xl bg-background py-3 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmImport}
                className="rounded-2xl bg-accent py-3 font-semibold text-on-accent"
              >
                Add to library
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
