import {
  DEFAULT_SETTINGS,
  MEAL_CATEGORIES,
  type FoodItem,
  type FoodSource,
  type MealCategory,
  type Settings,
} from "@/types/food";
import { clampWeight } from "@/lib/weights";
import { settingsAreValid } from "@/lib/mealWindow";

export interface BackupPayload {
  version: 1;
  exportedAt: string;
  foods: FoodItem[];
  settings: Settings;
}

function isMealCategory(value: unknown): value is MealCategory {
  return (
    typeof value === "string" &&
    (MEAL_CATEGORIES as string[]).includes(value)
  );
}

function isSource(value: unknown): value is FoodSource {
  return value === "manual" || value === "usda" || value === "off";
}

function optionalNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

export function parseBackup(raw: unknown): BackupPayload {
  if (!raw || typeof raw !== "object") {
    throw new Error("Backup must be a JSON object.");
  }
  const data = raw as Record<string, unknown>;
  if (!Array.isArray(data.foods)) {
    throw new Error("Backup is missing a foods list.");
  }

  const foods: FoodItem[] = data.foods.map((item, index) => {
    if (!item || typeof item !== "object") {
      throw new Error(`Food at index ${index} is invalid.`);
    }
    const food = item as Record<string, unknown>;
    if (typeof food.id !== "string" || typeof food.name !== "string") {
      throw new Error(`Food at index ${index} is missing an id or name.`);
    }
    const categories = Array.isArray(food.categories)
      ? food.categories.filter(isMealCategory)
      : [];
    if (categories.length === 0) {
      throw new Error(`"${food.name}" needs at least one meal category.`);
    }
    return {
      id: food.id,
      name: food.name.trim(),
      categories,
      weight: clampWeight(
        typeof food.weight === "number" ? food.weight : 1,
      ),
      calories: optionalNumber(food.calories),
      proteinG: optionalNumber(food.proteinG),
      carbsG: optionalNumber(food.carbsG),
      fatG: optionalNumber(food.fatG),
      timesEaten:
        typeof food.timesEaten === "number" && Number.isFinite(food.timesEaten)
          ? food.timesEaten
          : 0,
      lastEatenAt:
        typeof food.lastEatenAt === "string" ? food.lastEatenAt : undefined,
      source: isSource(food.source) ? food.source : "manual",
    };
  });

  const incoming = (data.settings ?? {}) as Partial<Settings>;
  const settings: Settings = {
    breakfastStartHour:
      incoming.breakfastStartHour ?? DEFAULT_SETTINGS.breakfastStartHour,
    lunchStartHour: incoming.lunchStartHour ?? DEFAULT_SETTINGS.lunchStartHour,
    dinnerStartHour:
      incoming.dinnerStartHour ?? DEFAULT_SETTINGS.dinnerStartHour,
  };
  if (!settingsAreValid(settings)) {
    throw new Error("Backup settings have invalid meal start hours.");
  }

  return {
    version: 1,
    exportedAt:
      typeof data.exportedAt === "string"
        ? data.exportedAt
        : new Date().toISOString(),
    foods,
    settings,
  };
}

export function downloadBackup(foods: FoodItem[], settings: Settings): void {
  const payload: BackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    foods,
    settings,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `platenudge-backup-${payload.exportedAt.slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}
