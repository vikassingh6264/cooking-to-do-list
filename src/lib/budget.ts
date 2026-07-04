import { GroceryItem } from "./grocery";

export interface BudgetFeasibilityResult {
  estimatedTotalCost: number;
  budget: number;
  remainingBudget: number;
  isBudgetFeasible: boolean;
  budgetMessage: string;
}

/**
 * Deterministically calculates the budget feasibility based on grocery items
 * that need to be purchased (excluding kitchen inventory, which is already done).
 */
export function calculateBudgetFeasibility(
  groceryList: GroceryItem[],
  userBudget: number
): BudgetFeasibilityResult {
  const estimatedTotalCost = groceryList.reduce(
    (sum, item) => sum + (item.estimatedCost || 0),
    0
  );

  const formattedCost = Number(estimatedTotalCost.toFixed(2));
  const remainingBudget = Number((userBudget - formattedCost).toFixed(2));
  const isBudgetFeasible = formattedCost <= userBudget;

  let budgetMessage = "";
  if (isBudgetFeasible) {
    budgetMessage = `Your cooking plan is budget-feasible! The estimated grocery cost is $${formattedCost}, leaving a surplus of $${remainingBudget} from your $${userBudget} budget.`;
  } else {
    const deficit = Number((formattedCost - userBudget).toFixed(2));
    budgetMessage = `Your plan is over budget by $${deficit} (estimated cost: $${formattedCost} vs. budget of $${userBudget}). We recommend applying substitutions or using more inventory ingredients.`;
  }

  return {
    estimatedTotalCost: formattedCost,
    budget: userBudget,
    remainingBudget,
    isBudgetFeasible,
    budgetMessage,
  };
}
