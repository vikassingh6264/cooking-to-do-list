import { z } from "zod";
import { GroceryItemSchema } from "./schema";

type GroceryItem = z.infer<typeof GroceryItemSchema>;

export function normalizeIngredientName(name: string): string {
  return name.trim().toLowerCase();
}

/**
 * Parses inventory string split by commas into trimmed, lowercase strings.
 */
export function parseInventory(inventoryStr: string): string[] {
  if (!inventoryStr) return [];
  return inventoryStr
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter((item) => item.length > 0);
}

interface RawGroceryItem {
  item?: string;
  quantity?: string;
  estimatedCost?: number;
  category?: string;
  requiredFor?: string[];
}

/**
 * Post-processes a raw grocery list:
 * 1. Excludes ingredients already available in the kitchen inventory.
 * 2. Merges duplicate ingredients by summing costs, merging dependent meals, and combining quantities.
 * 3. Categorizes items.
 */
export function postProcessGroceryList(
  items: RawGroceryItem[],
  inventoryStr: string
): GroceryItem[] {
  const inventory = parseInventory(inventoryStr);
  const dedupedMap = new Map<string, GroceryItem>();

  for (const rawItem of items) {
    if (!rawItem || !rawItem.item) continue;
    const name = rawItem.item.trim();
    const norm = normalizeIngredientName(name);

    // Check if ingredient name contains or is equal to any inventory item
    const isAvailable = inventory.some(
      (invItem) => norm === invItem || norm.includes(invItem) || invItem.includes(norm)
    );
    if (isAvailable) {
      continue;
    }

    if (dedupedMap.has(norm)) {
      const existing = dedupedMap.get(norm)!;

      // Merge meals
      const mealsSet = new Set([...existing.requiredFor, ...(rawItem.requiredFor || [])]);
      existing.requiredFor = Array.from(mealsSet);

      // Add cost
      existing.estimatedCost = Number((existing.estimatedCost + (rawItem.estimatedCost || 0)).toFixed(2));

      // Attempt to sum quantities if unit is identical (or singular/plural equivalent)
      const q1 = existing.quantity.trim();
      const q2 = (rawItem.quantity || "").trim();
      if (q1 && q2 && q1 !== q2) {
        const num1 = parseFloat(q1);
        const num2 = parseFloat(q2);
        const unit1 = q1.replace(/^[0-9.]+\s*/, "").trim().toLowerCase();
        const unit2 = q2.replace(/^[0-9.]+\s*/, "").trim().toLowerCase();

        const isUnitMatch =
          unit1 === unit2 ||
          unit1 + "s" === unit2 ||
          unit2 + "s" === unit1;

        if (!isNaN(num1) && !isNaN(num2) && isUnitMatch) {
          const sum = num1 + num2;
          existing.quantity = `${sum} ${unit1}`;
        } else {
          existing.quantity = `${q1} + ${q2}`;
        }
      } else if (!q1) {
        existing.quantity = q2;
      }
    } else {
      dedupedMap.set(norm, {
        item: name,
        quantity: rawItem.quantity || "",
        estimatedCost: Number((rawItem.estimatedCost || 0).toFixed(2)),
        category: rawItem.category || "Other",
        requiredFor: rawItem.requiredFor || [],
      });
    }
  }

  return Array.from(dedupedMap.values());
}
export type { GroceryItem };
