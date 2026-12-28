import type { FoodItem, MealCategory } from "@/types/food";
import { effectiveWeight } from "@/lib/weights";

export function foodsForCategory(
  foods: FoodItem[],
  category: MealCategory,
): FoodItem[] {
  return foods.filter((food) => food.categories.includes(category));
}

export function pickWeightedFood(
  foods: FoodItem[],
  options?: {
    excludeId?: string;
    now?: number;
    random?: () => number;
  },
): FoodItem | null {
  const now = options?.now ?? Date.now();
  const random = options?.random ?? Math.random;
  const eligible =
    options?.excludeId && foods.length > 1
      ? foods.filter((food) => food.id !== options.excludeId)
      : foods;

  if (eligible.length === 0) return null;
  if (eligible.length === 1) return eligible[0];

  const weighted = eligible.map((food) => ({
    food,
    weight: effectiveWeight(food.weight, food.lastEatenAt, eligible.length, now),
  }));
  const total = weighted.reduce((sum, item) => sum + item.weight, 0);
  if (total <= 0) return eligible[0];

  let ticket = random() * total;
  for (const item of weighted) {
    ticket -= item.weight;
    if (ticket <= 0) return item.food;
  }
  return weighted[weighted.length - 1].food;
}
