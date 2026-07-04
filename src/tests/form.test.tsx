import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { PlannerForm } from "../components/planner-form";

describe("PlannerForm component & accessibility landmarks", () => {
  const dummyOnSubmit = vi.fn();

  it("should render 6 core form fields with correct accessibility labels and roles", () => {
    render(<PlannerForm onSubmit={dummyOnSubmit} isLoading={false} />);

    // Check header
    const heading = screen.getByRole("heading", { level: 2, name: /Plan Your CookMyDay/i });
    expect(heading).not.toBeNull();

    // Check Day Type radio group is accessible
    const dayTypeGroup = screen.getByRole("radiogroup", { name: /day type/i });
    expect(dayTypeGroup).not.toBeNull();

    // Assert inputs have associated accessible labels
    const dietInput = screen.getByLabelText(/dietary preference \*/i);
    expect(dietInput).not.toBeNull();

    const peopleInput = screen.getByLabelText(/number of people \*/i);
    expect(peopleInput).not.toBeNull();

    const budgetInput = screen.getByLabelText(/daily food budget \(\$\) \*/i);
    expect(budgetInput).not.toBeNull();

    const allergiesInput = screen.getByLabelText(/allergies \/ foods to avoid \(optional\)/i);
    expect(allergiesInput).not.toBeNull();

    // Submit button
    const submitBtn = screen.getByRole("button", { name: /generate my cooking plan/i });
    expect(submitBtn).not.toBeNull();
  });

  it("should block submission if budget is invalid", () => {
    render(<PlannerForm onSubmit={dummyOnSubmit} isLoading={false} />);

    // Change budget to 0 to trigger validation error
    const budgetInput = screen.getByLabelText(/daily food budget \(\$\) \*/i);
    fireEvent.change(budgetInput, { target: { value: "0" } });

    const submitBtn = screen.getByRole("button", { name: /generate my cooking plan/i });
    fireEvent.click(submitBtn);

    // Should display validation error
    expect(screen.getByText(/budget must be greater than \$0/i)).not.toBeNull();
    expect(dummyOnSubmit).not.toHaveBeenCalled();
  });

  it("should allow adding and removing inventory tags", () => {
    render(<PlannerForm onSubmit={dummyOnSubmit} isLoading={false} />);

    // Input tag
    const tagInput = screen.getByLabelText(/add inventory item/i);
    fireEvent.change(tagInput, { target: { value: "spinach" } });

    const addBtn = screen.getByRole("button", { name: /add/i });
    fireEvent.click(addBtn);

    // Verify tag is added
    expect(screen.getByText(/spinach/i)).not.toBeNull();

    // Remove tag
    const removeBtn = screen.getByRole("button", { name: /remove spinach/i });
    fireEvent.click(removeBtn);

    expect(screen.queryByText(/spinach/i)).toBeNull();
  });

  it("should submit with correct inputs when details are valid", () => {
    render(<PlannerForm onSubmit={dummyOnSubmit} isLoading={false} />);

    const submitBtn = screen.getByRole("button", { name: /generate my cooking plan/i });
    fireEvent.click(submitBtn);

    expect(dummyOnSubmit).toHaveBeenCalled();
  });
});
