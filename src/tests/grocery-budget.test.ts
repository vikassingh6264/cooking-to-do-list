import { describe, it, expect } from "vitest";
import { postProcessGroceryList, parseInventory } from "../lib/grocery";
import { calculateBudgetFeasibility } from "../lib/budget";

describe("Grocery post-processing & budget feasibility calculations", () => {
  describe("parseInventory", () => {
    it("should parse inventory string to trimmed lowercase tags", () => {
      const result = parseInventory("Rice, Tomato, Onion,  Ghee");
      expect(result).toEqual(["rice", "tomato", "onion", "ghee"]);
    });

    it("should handle empty inventory strings safely", () => {
      expect(parseInventory("")).toEqual([]);
    });
  });

  describe("postProcessGroceryList", () => {
    const rawGroceryItems = [
      { item: "Rice", quantity: "1 cup", estimatedCost: 1.0, category: "Grains", requiredFor: ["lunch"] },
      { item: "rice", quantity: "2 cups", estimatedCost: 2.0, category: "Grains", requiredFor: ["dinner"] },
      { item: "Tomato", quantity: "1 piece", estimatedCost: 0.50, category: "Vegetables", requiredFor: ["lunch"] },
      { item: "Paneer", quantity: "200g", estimatedCost: 6.50, category: "Protein", requiredFor: ["dinner"] },
    ];

    it("should exclude ingredients available in the kitchen inventory", () => {
      const inventoryStr = "rice, onion";
      const processed = postProcessGroceryList(rawGroceryItems, inventoryStr);

      // Rice should be excluded completely
      const hasRice = processed.some((i) => i.item.toLowerCase() === "rice");
      expect(hasRice).toBe(false);

      // Tomato and Paneer should remain
      expect(processed.length).toBe(2);
      expect(processed[0].item).toBe("Tomato");
      expect(processed[1].item).toBe("Paneer");
    });

    it("should deduplicate and merge identical ingredients", () => {
      // With no inventory exclusions, Rice should merge
      const processed = postProcessGroceryList(rawGroceryItems, "");

      const riceItem = processed.find((i) => i.item.toLowerCase() === "rice");
      expect(riceItem).toBeDefined();
      // Total cost of 1.0 + 2.0 = 3.0
      expect(riceItem?.estimatedCost).toBe(3.0);
      // Merged quantities 1 cup + 2 cups = 3 cup
      expect(riceItem?.quantity).toBe("3 cup");
      // Merged meals
      expect(riceItem?.requiredFor).toContain("lunch");
      expect(riceItem?.requiredFor).toContain("dinner");
    });
  });

  describe("calculateBudgetFeasibility", () => {
    const processedGroceries = [
      { item: "Tomato", quantity: "1 piece", estimatedCost: 0.50, category: "Vegetables", requiredFor: ["lunch"] },
      { item: "Paneer", quantity: "200g", estimatedCost: 6.50, category: "Protein", requiredFor: ["dinner"] },
    ];

    it("should calculate remainingBudget and isBudgetFeasible correctly when within budget", () => {
      const budget = 10.0;
      const result = calculateBudgetFeasibility(processedGroceries, budget);

      expect(result.estimatedTotalCost).toBe(7.0);
      expect(result.remainingBudget).toBe(3.0);
      expect(result.isBudgetFeasible).toBe(true);
      expect(result.budgetMessage).toContain("feasible");
    });

    it("should detect when plan is over budget and report deficit", () => {
      const budget = 5.0;
      const result = calculateBudgetFeasibility(processedGroceries, budget);

      expect(result.estimatedTotalCost).toBe(7.0);
      expect(result.remainingBudget).toBe(-2.0);
      expect(result.isBudgetFeasible).toBe(false);
      expect(result.budgetMessage).toContain("over budget by $2");
    });
  });
});
