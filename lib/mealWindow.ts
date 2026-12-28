import type { MealCategory, Settings } from "@/types/food";

export function mealForHour(hour: number, settings: Settings): MealCategory {
  const { breakfastStartHour, lunchStartHour, dinnerStartHour } = settings;
  if (hour >= breakfastStartHour && hour < lunchStartHour) return "breakfast";
  if (hour >= lunchStartHour && hour < dinnerStartHour) return "lunch";
  return "dinner";
}

export function currentMeal(
  settings: Settings,
  now = new Date(),
): MealCategory {
  return mealForHour(now.getHours(), settings);
}

export function mealLabel(category: MealCategory): string {
  return category[0].toUpperCase() + category.slice(1);
}

export function formatHour(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

export function mealWindowLabel(
  category: MealCategory,
  settings: Settings,
): string {
  const start =
    category === "breakfast"
      ? settings.breakfastStartHour
      : category === "lunch"
        ? settings.lunchStartHour
        : settings.dinnerStartHour;
  const endHour =
    category === "breakfast"
      ? settings.lunchStartHour
      : category === "lunch"
        ? settings.dinnerStartHour
        : settings.breakfastStartHour;
  const end = (endHour + 23) % 24;
  return `${formatHour(start)}–${String(end).padStart(2, "0")}:59`;
}

export function settingsAreValid(settings: Settings): boolean {
  const hours = [
    settings.breakfastStartHour,
    settings.lunchStartHour,
    settings.dinnerStartHour,
  ];
  if (hours.some((hour) => !Number.isInteger(hour) || hour < 0 || hour > 23)) {
    return false;
  }
  return (
    settings.breakfastStartHour < settings.lunchStartHour &&
    settings.lunchStartHour < settings.dinnerStartHour
  );
}
