"use client";

import React, { useState } from "react";
import { CookingPlan } from "../lib/schema";

interface DashboardProps {
  plan: CookingPlan;
  onRegenerate: () => void;
}

export function Dashboard({ plan, onRegenerate }: DashboardProps) {
  const { summary, meals, cookingTodoList, groceryList, substitutions } = plan;
  const [activeMealTab, setActiveMealTab] = useState<"breakfast" | "lunch" | "dinner">("breakfast");

  // Local Checklist States (Persisted in LocalStorage)
  const [checkedTimeline, setCheckedTimeline] = useState<Record<string, boolean>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const stored = localStorage.getItem("cookmyday_timeline");
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });

  const [checkedGroceries, setCheckedGroceries] = useState<Record<string, boolean>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const stored = localStorage.getItem("cookmyday_groceries");
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });

  // Helpers to toggle states and persist
  const toggleTimelineTask = (taskKey: string) => {
    const next = { ...checkedTimeline, [taskKey]: !checkedTimeline[taskKey] };
    setCheckedTimeline(next);
    localStorage.setItem("cookmyday_timeline", JSON.stringify(next));
  };

  const toggleGroceryItem = (itemKey: string) => {
    const next = { ...checkedGroceries, [itemKey]: !checkedGroceries[itemKey] };
    setCheckedGroceries(next);
    localStorage.setItem("cookmyday_groceries", JSON.stringify(next));
  };

  const resetChecklists = () => {
    setCheckedTimeline({});
    setCheckedGroceries({});
    localStorage.removeItem("cookmyday_timeline");
    localStorage.removeItem("cookmyday_groceries");
  };

  // Group groceries by category
  const groupedGroceries = groceryList.reduce<Record<string, typeof groceryList>>((acc, item) => {
    const cat = item.category || "Other";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(item);
    return acc;
  }, {});

  const activeMeal = meals[activeMealTab];

  return (
    <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "1rem" }}>
      {/* Banner */}
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
          marginBottom: "2rem",
          borderBottom: "1px solid var(--border-card)",
          paddingBottom: "1rem",
        }}
      >
        <div>
          <h1 style={{ fontSize: "2rem", color: "var(--primary)" }}>Today&apos;s Cooking Dashboard</h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
            Plan status: {summary.totalCookingTimeMinutes} mins total cook time.
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button onClick={resetChecklists} className="btn btn-secondary" aria-label="Clear all checklists">
            Clear Checklists
          </button>
          <button onClick={onRegenerate} className="btn btn-primary" aria-label="Create a new cooking plan">
            New Plan
          </button>
        </div>
      </header>

      {/* Main Grid layout */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(350px, 1fr))",
          gap: "1.5rem",
          alignItems: "start",
        }}
      >
        {/* LEFT COLUMN: MEAL TILES & ACTION TIMELINE */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          
          {/* Today's Meals Section */}
          <section className="glass-card" style={{ padding: "1.5rem" }} aria-label="Today's Meals">
            <h2 style={{ fontSize: "1.3rem", marginBottom: "1rem" }}>🍳 Today&apos;s Meals</h2>

            {/* Selector Tabs */}
            <div
              role="tablist"
              aria-label="Meals"
              style={{
                display: "flex",
                background: "var(--primary-light)",
                borderRadius: "var(--radius-sm)",
                padding: "0.25rem",
                marginBottom: "1.25rem",
              }}
            >
              {(["breakfast", "lunch", "dinner"] as const).map((m) => (
                <button
                  key={m}
                  role="tab"
                  aria-selected={activeMealTab === m}
                  aria-controls={`panel-${m}`}
                  id={`tab-${m}`}
                  onClick={() => setActiveMealTab(m)}
                  style={{
                    flex: 1,
                    background: activeMealTab === m ? "#fff" : "transparent",
                    color: activeMealTab === m ? "var(--primary)" : "var(--text-muted)",
                    border: "none",
                    padding: "0.5rem",
                    fontWeight: "700",
                    borderRadius: "4px",
                    cursor: "pointer",
                    textTransform: "capitalize",
                    transition: "all var(--transition-fast)",
                    minHeight: "38px",
                  }}
                >
                  {m}
                </button>
              ))}
            </div>

            {/* Tab Panel */}
            <div
              id={`panel-${activeMealTab}`}
              role="tabpanel"
              aria-labelledby={`tab-${activeMealTab}`}
              className="animate-fade-in"
              style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
            >
              {activeMeal ? (
                <>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem" }}>
                    <div>
                      <h3 style={{ fontSize: "1.25rem", color: "var(--text-main)" }}>{activeMeal.name}</h3>
                      <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
                        {activeMeal.description}
                      </p>
                    </div>
                    <div style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                      <span style={{ display: "block", fontSize: "0.8rem", fontWeight: "700", color: "var(--primary)" }}>
                        ⏱ {activeMeal.estimatedCookingMinutes} mins
                      </span>
                      <span style={{ display: "block", fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "0.1rem" }}>
                        Est: ${activeMeal.estimatedCost.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {activeMeal.ingredients.length > 0 && (
                    <div>
                      <h4 style={{ fontSize: "0.9rem", fontWeight: "700", marginBottom: "0.4rem" }}>Ingredients</h4>
                      <ul style={{ paddingLeft: "1.25rem", fontSize: "0.85rem" }}>
                        {activeMeal.ingredients.map((ing, idx) => (
                          <li key={idx} style={{ marginBottom: "0.2rem" }}>
                            <strong>{ing.item}</strong> — {ing.quantity} ({ing.estimatedCost > 0 ? `$${ing.estimatedCost.toFixed(2)}` : "Pantry"})
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {activeMeal.instructions.length > 0 && (
                    <div>
                      <h4 style={{ fontSize: "0.9rem", fontWeight: "700", marginBottom: "0.4rem" }}>Steps</h4>
                      <ol style={{ paddingLeft: "1.25rem", fontSize: "0.85rem", display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                        {activeMeal.instructions.map((stepStr, idx) => (
                          <li key={idx}>{stepStr}</li>
                        ))}
                      </ol>
                    </div>
                  )}
                </>
              ) : (
                <p style={{ color: "var(--text-muted)" }}>No meal details available.</p>
              )}
            </div>
          </section>

          {/* Chronological cooking checklist */}
          <section className="glass-card" style={{ padding: "1.5rem" }} aria-label="Cooking Schedule">
            <h2 style={{ fontSize: "1.3rem", marginBottom: "0.5rem" }}>⏱️ Cooking Schedule Timeline</h2>
            <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", marginBottom: "1rem" }}>
              Actionable milestones. Check them off as you prepare.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
              {cookingTodoList.length === 0 ? (
                <p style={{ color: "var(--text-muted)" }}>No timeline steps generated.</p>
              ) : (
                cookingTodoList.map((taskItem, idx) => {
                  const taskKey = `${taskItem.time}-${taskItem.task}`;
                  const isChecked = !!checkedTimeline[taskKey];
                  return (
                    <div
                      key={idx}
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: "0.75rem",
                        padding: "0.6rem 0.75rem",
                        background: isChecked ? "rgba(0,0,0,0.02)" : "rgba(255,255,255,0.4)",
                        border: "1px solid var(--border-card)",
                        borderRadius: "var(--radius-sm)",
                        opacity: isChecked ? 0.6 : 1,
                        transition: "all var(--transition-fast)"
                      }}
                    >
                      <input
                        type="checkbox"
                        id={`task-${idx}`}
                        checked={isChecked}
                        onChange={() => toggleTimelineTask(taskKey)}
                        style={{
                          marginTop: "0.25rem",
                          width: "1.1rem",
                          height: "1.1rem",
                          accentColor: "var(--primary)",
                          cursor: "pointer",
                        }}
                        aria-label={`Mark task completed: ${taskItem.task}`}
                      />
                      <label htmlFor={`task-${idx}`} style={{ flex: 1, cursor: "pointer", fontSize: "0.85rem" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ fontWeight: "700", color: "var(--primary)" }}>{taskItem.time}</span>
                          <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                            ⏱ {taskItem.durationMinutes} mins
                          </span>
                        </div>
                        <p style={{ textDecoration: isChecked ? "line-through" : "none", color: "var(--text-main)", marginTop: "0.15rem" }}>
                          {taskItem.task}
                        </p>
                        <span style={{ display: "inline-block", fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", background: "#f0ece9", padding: "0.05rem 0.3rem", borderRadius: "3px", marginTop: "0.15rem" }}>
                          {taskItem.meal}
                        </span>
                      </label>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: BUDGET GAUGE, SHOPPING CHECKLIST & DYNAMIC SUBSTITUTIONS */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          
          {/* Budget status Card */}
          <section className="glass-card" style={{ padding: "1.5rem" }} aria-label="Budget Status">
            <h2 style={{ fontSize: "1.3rem", marginBottom: "1rem" }}>💰 Budget Status</h2>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.75rem",
                padding: "0.85rem 1rem",
                borderRadius: "var(--radius-sm)",
                background: summary.isBudgetFeasible ? "var(--success-light)" : "var(--danger-light)",
                color: summary.isBudgetFeasible ? "var(--success)" : "var(--danger)",
                fontWeight: "700",
                fontSize: "0.95rem",
                marginBottom: "1rem",
                borderLeft: `5px solid ${summary.isBudgetFeasible ? "var(--success)" : "var(--danger)"}`,
              }}
              role="alert"
            >
              <span>{summary.isBudgetFeasible ? "✓ WITHIN BUDGET" : "⚠️ OVER BUDGET"}</span>
            </div>

            {/* Details table */}
            <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", fontSize: "0.9rem", marginBottom: "1rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--text-muted)" }}>User Budget:</span>
                <strong style={{ color: "var(--text-main)" }}>${summary.budget.toFixed(2)}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--text-muted)" }}>Estimated Grocery Cost:</span>
                <strong style={{ color: "var(--text-main)" }}>${summary.estimatedTotalCost.toFixed(2)}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px dashed var(--border-card)", paddingTop: "0.4rem", marginTop: "0.2rem" }}>
                <span style={{ color: "var(--text-muted)" }}>
                  {summary.estimatedTotalCost <= summary.budget ? "Surplus:" : "Deficit:"}
                </span>
                <strong style={{ color: summary.estimatedTotalCost <= summary.budget ? "var(--success)" : "var(--danger)" }}>
                  ${Math.abs(summary.budget - summary.estimatedTotalCost).toFixed(2)}
                </strong>
              </div>
            </div>

            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", lineHeight: "1.4" }}>
              {summary.budgetMessage}
            </p>
          </section>

          {/* Grocery checklist */}
          <section className="glass-card" style={{ padding: "1.5rem" }} aria-label="Shopping Grocery Checklist">
            <h2 style={{ fontSize: "1.3rem", marginBottom: "0.5rem" }}>🛒 Grocery List</h2>
            <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", marginBottom: "1rem" }}>
              Excludes pantry stock. Grouped by category.
            </p>

            {groceryList.length === 0 ? (
              <div
                style={{
                  textAlign: "center",
                  padding: "1.5rem",
                  border: "1px dashed var(--border-card)",
                  borderRadius: "var(--radius-sm)",
                  color: "var(--success)",
                  background: "var(--success-light)",
                  fontWeight: "600",
                  fontSize: "0.85rem"
                }}
              >
                ✓ All ingredients are already in your pantry!
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                {Object.entries(groupedGroceries).map(([category, items]) => (
                  <div key={category}>
                    <h3
                      style={{
                        fontSize: "0.8rem",
                        textTransform: "uppercase",
                        color: "var(--primary)",
                        borderBottom: "1px solid var(--border-card)",
                        paddingBottom: "0.2rem",
                        marginBottom: "0.4rem",
                        fontWeight: "700"
                      }}
                    >
                      {category}
                    </h3>
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                      {items.map((gItem, idx) => {
                        const itemKey = gItem.item;
                        const isChecked = !!checkedGroceries[itemKey];
                        return (
                          <div
                            key={idx}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "0.5rem",
                              fontSize: "0.85rem",
                              opacity: isChecked ? 0.6 : 1,
                            }}
                          >
                            <input
                              type="checkbox"
                              id={`gItem-${category}-${idx}`}
                              checked={isChecked}
                              onChange={() => toggleGroceryItem(itemKey)}
                              style={{
                                width: "1rem",
                                height: "1rem",
                                accentColor: "var(--primary)",
                                cursor: "pointer",
                              }}
                              aria-label={`Buy ${gItem.item}`}
                            />
                            <label
                              htmlFor={`gItem-${category}-${idx}`}
                              style={{
                                cursor: "pointer",
                                textDecoration: isChecked ? "line-through" : "none",
                                flex: 1,
                                display: "flex",
                                justifyContent: "space-between",
                              }}
                            >
                              <span>
                                {gItem.item} <span style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>({gItem.quantity})</span>
                              </span>
                              <span style={{ fontWeight: "600" }}>${gItem.estimatedCost.toFixed(2)}</span>
                            </label>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Substitution guide */}
          <section className="glass-card" style={{ padding: "1.5rem" }} aria-label="Ingredient Substitutions">
            <h2 style={{ fontSize: "1.3rem", marginBottom: "0.5rem" }}>🔄 Smart Substitutions</h2>
            <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", marginBottom: "1rem" }}>
              Tailored dietary and cost alternative swaps.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
              {substitutions.length === 0 ? (
                <p style={{ color: "var(--text-muted)", fontStyle: "italic", fontSize: "0.8rem" }}>
                  No substitutions suggested.
                </p>
              ) : (
                substitutions.map((sub, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: "0.6rem 0.75rem",
                      background: "rgba(255,255,255,0.4)",
                      border: "1px solid var(--border-card)",
                      borderRadius: "var(--radius-sm)",
                      fontSize: "0.8rem",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "700", marginBottom: "0.2rem" }}>
                      <span style={{ color: "var(--danger)" }}>{sub.originalIngredient}</span>
                      <span style={{ color: "var(--text-muted)" }}>→</span>
                      <span style={{ color: "var(--success)" }}>{sub.substitute}</span>
                    </div>
                    <p style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>
                      <strong>Reason:</strong> {sub.reason}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>

        </div>
      </div>
    </div>
  );
}
