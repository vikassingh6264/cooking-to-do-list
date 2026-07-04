"use client";

import React, { useState } from "react";
import { PlannerInput } from "../lib/schema";

interface PlannerFormProps {
  onSubmit: (data: PlannerInput) => void;
  isLoading: boolean;
}

export function PlannerForm({ onSubmit, isLoading }: PlannerFormProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Core 6 States
  const [dayType, setDayType] = useState<PlannerInput["dayType"]>("Normal Day");
  const [dietPreference, setDietPreference] = useState<PlannerInput["dietPreference"]>("Vegetarian");
  const [inventoryInput, setInventoryInput] = useState("");
  const [inventoryList, setInventoryList] = useState<string[]>(["rice", "onion", "tomato", "oil", "salt"]);
  const [allergies, setAllergies] = useState("");
  const [numPeople, setNumPeople] = useState<number>(1);
  const [dailyBudget, setDailyBudget] = useState<number>(25);

  // Tag helper: Add ingredient tag
  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    const val = inventoryInput.trim().toLowerCase();
    if (val && !inventoryList.includes(val)) {
      setInventoryList([...inventoryList, val]);
      setInventoryInput("");
    }
  };

  // Tag helper: Remove ingredient tag
  const handleRemoveTag = (tag: string) => {
    setInventoryList(inventoryList.filter((t) => t !== tag));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Simple Validation
    const newErrors: Record<string, string> = {};
    if (dailyBudget <= 0) newErrors.dailyBudget = "Budget must be greater than $0";
    if (numPeople <= 0) newErrors.numPeople = "Number of people must be at least 1";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const payload: PlannerInput = {
      dayType,
      dietPreference,
      kitchenInventory: inventoryList.join(", "),
      allergies: allergies.trim(),
      numPeople,
      dailyBudget,
    };
    
    onSubmit(payload);
  };

  return (
    <div className="glass-card" style={{ padding: "2rem", maxWidth: "600px", margin: "0 auto" }}>
      <h2 style={{ fontSize: "1.6rem", marginBottom: "0.25rem", color: "var(--primary)" }}>Plan Your CookMyDay</h2>
      <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", marginBottom: "1.5rem" }}>
        Tell us about your schedule and constraints, and let the AI generate a custom timeline and groceries.
      </p>

      <form onSubmit={handleSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        
        {/* 1. Day Type (Segmented Selector) */}
        <div className="form-group" style={{ marginBottom: "0" }}>
          <label className="form-label" style={{ fontWeight: "700" }}>Day Type *</label>
          <div 
            role="radiogroup" 
            aria-label="Day Type"
            style={{ 
              display: "flex", 
              background: "var(--primary-light)", 
              padding: "0.25rem", 
              borderRadius: "var(--radius-sm)",
              gap: "0.25rem"
            }}
          >
            {(["Busy Day", "Normal Day", "Relaxed Day"] as const).map((type) => {
              const isActive = dayType === type;
              return (
                <button
                  key={type}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  onClick={() => setDayType(type)}
                  style={{
                    flex: 1,
                    background: isActive ? "var(--primary)" : "transparent",
                    color: isActive ? "#fff" : "var(--primary)",
                    border: "none",
                    padding: "0.6rem 0.5rem",
                    borderRadius: "4px",
                    cursor: "pointer",
                    fontSize: "0.85rem",
                    fontWeight: "700",
                    transition: "all var(--transition-fast)",
                    minHeight: "40px"
                  }}
                >
                  {type}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Diet & 5. Number of People Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
          <div className="form-group" style={{ marginBottom: "0" }}>
            <label className="form-label" htmlFor="dietPreference">Dietary Preference *</label>
            <select
              className="form-input"
              id="dietPreference"
              value={dietPreference}
              onChange={(e) => setDietPreference(e.target.value as "Vegetarian" | "Vegan" | "Eggetarian" | "Non-vegetarian" | "Other")}
              style={{ cursor: "pointer", color: "var(--text-main)", backgroundColor: "var(--bg-card)" }}
            >
              <option value="Vegetarian">Vegetarian</option>
              <option value="Vegan">Vegan</option>
              <option value="Eggetarian">Eggetarian</option>
              <option value="Non-vegetarian">Non-vegetarian</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: "0" }}>
            <label className="form-label" htmlFor="numPeople">Number of People *</label>
            <div style={{ display: "flex", gap: "0.25rem", alignItems: "center" }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => numPeople > 1 && setNumPeople(numPeople - 1)}
                style={{ minWidth: "40px", height: "40px", padding: "0" }}
                aria-label="Decrease people count"
              >
                -
              </button>
              <input
                className="form-input"
                type="number"
                id="numPeople"
                value={numPeople}
                onChange={(e) => setNumPeople(parseInt(e.target.value) || 1)}
                style={{ textAlign: "center", height: "40px" }}
                min="1"
                required
              />
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setNumPeople(numPeople + 1)}
                style={{ minWidth: "40px", height: "40px", padding: "0" }}
                aria-label="Increase people count"
              >
                +
              </button>
            </div>
            {errors.numPeople && <span style={{ color: "var(--danger)", fontSize: "0.8rem" }}>{errors.numPeople}</span>}
          </div>
        </div>

        {/* 3. Available Kitchen Inventory (Tag Input) */}
        <div className="form-group" style={{ marginBottom: "0" }}>
          <label className="form-label">Ingredients at Home (Pantry)</label>
          <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.5rem" }}>
            <input
              className="form-input"
              type="text"
              placeholder="e.g. egg, onion, tomato (press Enter or click Add)"
              value={inventoryInput}
              onChange={(e) => setInventoryInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddTag(e))}
              maxLength={100}
              aria-label="Add inventory item"
            />
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleAddTag}
              style={{ whiteSpace: "nowrap" }}
            >
              Add
            </button>
          </div>
          <div style={{ 
            display: "flex", 
            flexWrap: "wrap", 
            gap: "0.4rem", 
            padding: "0.75rem", 
            border: "1px dashed var(--border-card)", 
            borderRadius: "var(--radius-sm)", 
            background: "rgba(255, 255, 255, 0.2)",
            minHeight: "60px"
          }}>
            {inventoryList.length === 0 ? (
              <span style={{ color: "var(--text-muted)", fontSize: "0.8rem", alignSelf: "center" }}>
                Pantry is empty. (Groceries will be calculated fully)
              </span>
            ) : (
              inventoryList.map((tag) => (
                <span
                  key={tag}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    padding: "0.2rem 0.6rem",
                    background: "var(--primary-light)",
                    color: "var(--primary)",
                    border: "1px solid rgba(217,119,6,0.15)",
                    borderRadius: "12px",
                    fontSize: "0.8rem",
                    fontWeight: "600",
                  }}
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    aria-label={`Remove ${tag}`}
                    style={{
                      background: "none",
                      border: "none",
                      color: "var(--primary)",
                      marginLeft: "0.3rem",
                      cursor: "pointer",
                      fontWeight: "800",
                    }}
                  >
                    ×
                  </button>
                </span>
              ))
            )}
          </div>
        </div>

        {/* 4. Allergies & Foods to Avoid (Compact Text) */}
        <div className="form-group" style={{ marginBottom: "0" }}>
          <label className="form-label" htmlFor="allergies">Allergies / Foods to Avoid (Optional)</label>
          <input
            className="form-input"
            type="text"
            id="allergies"
            placeholder="e.g. peanuts, dairy, mushrooms"
            value={allergies}
            onChange={(e) => setAllergies(e.target.value)}
            maxLength={300}
          />
        </div>

        {/* 6. Daily Budget */}
        <div className="form-group" style={{ marginBottom: "0" }}>
          <label className="form-label" htmlFor="dailyBudget">Daily Food Budget ($) *</label>
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", fontWeight: "600", color: "var(--text-muted)", fontSize: "0.9rem" }}>$</span>
            <input
              className="form-input"
              type="number"
              id="dailyBudget"
              value={dailyBudget}
              onChange={(e) => setDailyBudget(parseFloat(e.target.value) || 0)}
              style={{ paddingLeft: "1.6rem" }}
              min="1"
              required
            />
          </div>
          {errors.dailyBudget && <span style={{ color: "var(--danger)", fontSize: "0.8rem" }}>{errors.dailyBudget}</span>}
        </div>

        {/* Submit */}
        <button
          type="submit"
          className={`btn btn-primary ${isLoading ? "btn-disabled" : ""}`}
          disabled={isLoading}
          style={{ width: "100%", marginTop: "0.5rem" }}
        >
          {isLoading ? "Generating Your Plan..." : "Generate My Cooking Plan"}
        </button>

      </form>
    </div>
  );
}
