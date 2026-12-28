import type { FoodItem, NutritionHit } from "@/types/food";

export function formatMacros(
  item: Pick<FoodItem, "calories" | "proteinG" | "carbsG" | "fatG">,
): string | null {
  const parts: string[] = [];
  if (item.calories !== undefined) parts.push(`${item.calories} kcal`);
  if (item.proteinG !== undefined) parts.push(`${item.proteinG}g protein`);
  if (item.carbsG !== undefined) parts.push(`${item.carbsG}g carbs`);
  if (item.fatG !== undefined) parts.push(`${item.fatG}g fat`);
  return parts.length > 0 ? parts.join(" · ") : null;
}

export function optionalNumber(value: string): number | undefined {
  if (value.trim() === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

export function hitToFood(
  hit: NutritionHit,
  categories: FoodItem["categories"],
): FoodItem {
  return {
    id: crypto.randomUUID(),
    name: hit.brand ? `${hit.name} (${hit.brand})` : hit.name,
    categories,
    weight: 1,
    calories: hit.calories,
    proteinG: hit.proteinG,
    carbsG: hit.carbsG,
    fatG: hit.fatG,
    timesEaten: 0,
    source: hit.source,
  };
}
