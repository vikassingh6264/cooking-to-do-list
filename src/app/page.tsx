"use client";

import React, { useState, useEffect } from "react";
import { PlannerForm } from "../components/planner-form";
import { Dashboard } from "../components/dashboard";
import { PlannerInput, CookingPlan } from "../lib/schema";

export default function Home() {
  const [view, setView] = useState<"landing" | "form" | "loading" | "dashboard">("landing");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<CookingPlan | null>(null);

  // Status message for screen readers during generation loading
  const [loadingStatus, setLoadingStatus] = useState("Preparing your cooking plan...");

  // Effect to rotate loading statuses for better UX
  useEffect(() => {
    if (view !== "loading") return;

    const messages = [
      "Analyzing your daily schedule and cooking windows...",
      "Excluding ingredients already in your kitchen inventory...",
      "Validating meal plans against allergy restrictions...",
      "Running calculations for budget feasibility...",
      "Structuring your daily timeline and grocery checklists..."
    ];

    let index = 0;
    const interval = setInterval(() => {
      index = (index + 1) % messages.length;
      setLoadingStatus(messages[index]);
    }, 2500);

    return () => clearInterval(interval);
  }, [view]);

  const handleFormSubmit = async (formData: PlannerInput) => {
    setIsLoading(true);
    setError(null);
    setView("loading");
    setLoadingStatus("Sending request to CookMyDay planner...");

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to generate plan");
      }

      setPlan(data);
      setView("dashboard");
    } catch (err: unknown) {
      console.error("[Planner Error]:", err);
      const errMessage = err instanceof Error ? err.message : String(err);
      setError(errMessage || "An unexpected error occurred while planning your day.");
      setView("form");
    } finally {
      setIsLoading(false);
    }
  };

  const handleStart = () => {
    setError(null);
    setView("form");
  };

  const handleRegenerate = () => {
    setPlan(null);
    setError(null);
    setView("form");
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Visual Header Brand */}
      <header
        style={{
          background: "var(--bg-card)",
          borderBottom: "1px solid var(--border-card)",
          padding: "1rem 2rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          backdropFilter: "blur(12px)",
          position: "sticky",
          top: 0,
          zIndex: 50,
        }}
      >
        <button
          onClick={() => setView("landing")}
          style={{
            background: "none",
            border: "none",
            fontSize: "1.5rem",
            fontWeight: 800,
            color: "var(--primary)",
            cursor: "pointer",
            fontFamily: "var(--font-heading)"
          }}
        >
          🍳 CookMyDay
        </button>
        <span style={{ fontSize: "0.85rem", fontWeight: "600", color: "var(--text-muted)" }}>
          PromptWars AI Challenge
        </span>
      </header>

      {/* Main Container */}
      <div style={{ flex: 1, padding: "2rem 1rem", width: "100%" }}>
        {/* VIEW 1: LANDING SCREEN */}
        {view === "landing" && (
          <div className="animate-fade-in" style={{ textAlign: "center", maxWidth: "800px", margin: "3rem auto" }}>
            <h1 style={{ fontSize: "3rem", lineHeight: "1.2", marginBottom: "1.5rem", fontWeight: 800 }}>
              Your Day is Busy. <br />
              <span style={{ color: "var(--primary)" }}>Let AI Plan Your Kitchen.</span>
            </h1>
            <p style={{ fontSize: "1.15rem", color: "var(--text-muted)", marginBottom: "2.5rem", lineHeight: "1.7" }}>
              Generate a personalized cooking to-do timeline and shopping checklist based on your schedule,
              budget, dietary requirements, and available ingredients at home.
            </p>

            <button onClick={handleStart} className="btn btn-primary" style={{ fontSize: "1.1rem", padding: "1rem 2rem" }}>
              Start Planning Your Day
            </button>

            {/* Core Features Grid */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "1.5rem",
                marginTop: "4rem",
                textAlign: "left"
              }}
            >
              <div className="glass-card" style={{ padding: "1.5rem" }}>
                <h3 style={{ fontSize: "1.1rem", marginBottom: "0.5rem" }}>📅 Schedule Alignment</h3>
                <p style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                  Recommends meals based on your available prep windows and college or work hours.
                </p>
              </div>

              <div className="glass-card" style={{ padding: "1.5rem" }}>
                <h3 style={{ fontSize: "1.1rem", marginBottom: "0.5rem" }}>🛒 Smart Grocery Checklist</h3>
                <p style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                  Deduplicates ingredients and completely filters out items you already have.
                </p>
              </div>

              <div className="glass-card" style={{ padding: "1.5rem" }}>
                <h3 style={{ fontSize: "1.1rem", marginBottom: "0.5rem" }}>💰 Budget Feasibility</h3>
                <p style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                  Performs deterministic budget calculations and suggests substitutions to fit constraints.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 2: FORM PLANNER FLOW */}
        {view === "form" && (
          <div style={{ maxWidth: "700px", margin: "0 auto" }}>
            {error && (
              <div
                style={{
                  padding: "1rem",
                  background: "var(--danger-light)",
                  color: "var(--danger)",
                  border: "1px solid rgba(220, 38, 38, 0.2)",
                  borderRadius: "var(--radius-sm)",
                  marginBottom: "1.5rem",
                  fontWeight: "600",
                  fontSize: "0.9rem"
                }}
                role="alert"
              >
                {error}
              </div>
            )}
            <PlannerForm onSubmit={handleFormSubmit} isLoading={isLoading} />
          </div>
        )}

        {/* VIEW 3: LOADING SCREEN */}
        {view === "loading" && (
          <div
            className="glass-card"
            style={{
              maxWidth: "500px",
              margin: "5rem auto",
              padding: "3rem",
              textAlign: "center",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "1.5rem",
            }}
          >
            {/* Elegant Spinning Loader */}
            <div
              style={{
                width: "50px",
                height: "50px",
                borderRadius: "50%",
                border: "4px solid var(--primary-light)",
                borderTopColor: "var(--primary)",
                animation: "spin 1s linear infinite",
              }}
            />
            <style>{`
              @keyframes spin {
                to { transform: rotate(360deg); }
              }
            `}</style>
            
            {/* Screen Reader Announcements */}
            <div role="status" aria-live="polite">
              <h2 style={{ fontSize: "1.2rem", fontWeight: "700", color: "var(--text-main)" }}>
                {loadingStatus}
              </h2>
              <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginTop: "0.5rem" }}>
                This will take only a moment.
              </p>
            </div>
          </div>
        )}

        {/* VIEW 4: DASHBOARD DISPLAY */}
        {view === "dashboard" && plan && (
          <Dashboard plan={plan} onRegenerate={handleRegenerate} />
        )}
      </div>

      {/* Footer Branding */}
      <footer
        style={{
          textAlign: "center",
          padding: "2rem 1rem",
          color: "var(--text-muted)",
          fontSize: "0.85rem",
          borderTop: "1px solid var(--border-card)",
          background: "var(--bg-card)",
        }}
      >
        <p>© 2026 CookMyDay. Built for Google PromptWars &quot;Build with AI&quot; Challenge.</p>
        <p style={{ marginTop: "0.25rem", color: "var(--primary)", fontWeight: "600" }}>
          Primary Engine: Groq Llama-3.3-70b • Fallback Engine: Gemini Flash 1.5
        </p>
      </footer>
    </div>
  );
}
