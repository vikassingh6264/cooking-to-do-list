import { AIProvider } from "./provider";
import { PlannerInput } from "../schema";

export class MockProvider implements AIProvider {
  name = "mock";
  latencyMs: number;

  constructor(latencyMs = 800) {
    this.latencyMs = latencyMs;
  }

  async generate(input: PlannerInput): Promise<string> {
    if (this.latencyMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, this.latencyMs));
    }

    const budget = input.dailyBudget;
    const isVeg = input.dietPreference === "Vegetarian" || input.dietPreference === "Vegan";
    const proteinItem = isVeg ? "Paneer" : "Chicken";
    const proteinSubstitute = isVeg ? "Tofu" : "Soya Chunks";
    const proteinCost = isVeg ? 6.5 : 8.5;

    const mockData = {
      summary: {
        estimatedTotalCost: 15.5 + proteinCost,
        budget: budget,
        isBudgetFeasible: 15.5 + proteinCost <= budget,
        budgetMessage: `This plan fits the daily budget of $${budget} for ${input.numPeople} person(s). Adjusted for a ${input.dayType}.`,
        totalCookingTimeMinutes: 50,
      },
      meals: {
        breakfast: {
          name: "Masala Oats & Toast",
          description: `Fast 15-minute breakfast matching your ${input.dayType} settings.`,
          estimatedCost: 3.0,
          estimatedCookingMinutes: 15,
          ingredients: [
            { item: "Oats", quantity: "1 cup", estimatedCost: 1.0 },
            { item: "Onion", quantity: "0.5 piece", estimatedCost: 0.25 },
            { item: "Tomato", quantity: "0.5 piece", estimatedCost: 0.25 },
            { item: "Bread", quantity: "2 slices", estimatedCost: 0.5 },
            { item: "Spices", quantity: "1 pinch", estimatedCost: 1.0 },
          ],
          instructions: [
            "Sauté chopped onions and tomatoes with spices in a small pan.",
            "Add oats and 2 cups of water, then cook for 5 minutes.",
            "Toast the bread slices and serve alongside oats.",
          ],
        },
        lunch: {
          name: "Tomato Dal & Rice",
          description: `Prep-ahead lunch ideal for a ${input.dayType}. Utilizes pantry inventory.`,
          estimatedCost: 5.0,
          estimatedCookingMinutes: 20,
          ingredients: [
            { item: "Dal", quantity: "1 cup", estimatedCost: 1.5 },
            { item: "Tomato", quantity: "1 piece", estimatedCost: 0.5 },
            { item: "Rice", quantity: "2 cups", estimatedCost: 1.0 },
            { item: "Onion", quantity: "0.5 piece", estimatedCost: 0.5 },
            { item: "Oil & Spices", quantity: "1 spoon", estimatedCost: 1.5 },
          ],
          instructions: [
            "Boil dal with onions, tomatoes, and spices.",
            "Cook rice in a separate pot.",
            "Pack or set aside to serve at lunch.",
          ],
        },
        dinner: {
          name: `${proteinItem} Stir-fry with Rice`,
          description: `Comforting, easy dinner that reuses leftover rice from lunch to minimize cooking effort on a ${input.dayType}.`,
          estimatedCost: 7.5 + proteinCost,
          estimatedCookingMinutes: 15,
          ingredients: [
            { item: proteinItem, quantity: "200g", estimatedCost: proteinCost },
            { item: "Onion", quantity: "1 piece", estimatedCost: 0.5 },
            { item: "Tomato", quantity: "1 piece", estimatedCost: 0.5 },
            { item: "Leftover Rice", quantity: "1 cup", estimatedCost: 0.0 },
            { item: "Spices", quantity: "1 pinch", estimatedCost: 1.5 },
          ],
          instructions: [
            `Dice ${proteinItem.toLowerCase()} and sauté with onion, tomato, and spices.`,
            "Reheat the leftover rice from lunch.",
            "Serve stir-fry over warm rice.",
          ],
        },
      },
      cookingTodoList: [
        {
          time: "08:00 AM",
          task: "Prepare and cook Masala Oats breakfast",
          durationMinutes: 15,
          meal: "breakfast",
        },
        {
          time: "12:30 PM",
          task: "Reheat Dal and Rice for lunch",
          durationMinutes: 5,
          meal: "lunch",
        },
        {
          time: "07:00 PM",
          task: `Sauté ${proteinItem} Stir-fry and reheat lunch leftovers`,
          durationMinutes: 15,
          meal: "dinner",
        },
      ],
      groceryList: [
        { item: "Oats", quantity: "1 cup", estimatedCost: 1.0, category: "Grains", requiredFor: ["breakfast"] },
        { item: "Bread", quantity: "2 slices", estimatedCost: 0.5, category: "Grains", requiredFor: ["breakfast"] },
        { item: "Dal", quantity: "1 cup", estimatedCost: 1.5, category: "Grains", requiredFor: ["lunch"] },
        { item: "Oil & Spices", quantity: "1 spoon", estimatedCost: 1.5, category: "Spices", requiredFor: ["breakfast", "lunch", "dinner"] },
        { item: proteinItem, quantity: "200g", estimatedCost: proteinCost, category: "Protein", requiredFor: ["dinner"] },
        { item: "Onion", quantity: "2 pieces", estimatedCost: 1.25, category: "Vegetables", requiredFor: ["breakfast", "lunch", "dinner"] },
        { item: "Tomato", quantity: "2 pieces", estimatedCost: 1.25, category: "Vegetables", requiredFor: ["breakfast", "lunch", "dinner"] },
      ],
      substitutions: [
        { originalIngredient: proteinItem, substitute: proteinSubstitute, reason: `Affordable ${input.dietPreference.toLowerCase()}-friendly protein substitution.` },
        { originalIngredient: "Oats", substitute: "Dalia", reason: "Budget friendly alternative." },
      ],
      budgetOptimizationTips: [
        "Buying loose oats in bulk can lower breakfast cost further.",
        "Reusing rice from lunch saves 20 minutes and fuel today.",
      ],
    };

    return JSON.stringify(mockData);
  }
}
