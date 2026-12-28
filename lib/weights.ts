import type { Rating } from "@/types/food";
import {
  WEIGHT_DEFAULT,
  WEIGHT_MAX,
  WEIGHT_MIN,
} from "@/types/food";

export function clampWeight(weight: number): number {
  if (!Number.isFinite(weight)) return WEIGHT_DEFAULT;
  return Math.min(WEIGHT_MAX, Math.max(WEIGHT_MIN, weight));
}

export function applySkipNudge(weight: number): number {
  return clampWeight(weight * 0.9);
}

export function applyRating(weight: number, rating: Rating): number {
  switch (rating) {
    case "love":
      return clampWeight(weight * 1.25);
    case "good":
      return clampWeight(weight * 1.1);
    case "meh":
      return clampWeight(weight * 0.8);
    case "dislike":
      return clampWeight(weight * 0.5);
  }
}

export const RECENCY_HOURS = 18;
export const RECENCY_MULTIPLIER = 0.25;

export function hoursSince(iso: string | undefined, now = Date.now()): number | null {
  if (!iso) return null;
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return null;
  return (now - then) / 3_600_000;
}

export function effectiveWeight(
  weight: number,
  lastEatenAt: string | undefined,
  poolSize: number,
  now = Date.now(),
): number {
  const base = clampWeight(weight);
  if (poolSize <= 1) return base;
  const hours = hoursSince(lastEatenAt, now);
  if (hours !== null && hours < RECENCY_HOURS) {
    return base * RECENCY_MULTIPLIER;
  }
  return base;
}
