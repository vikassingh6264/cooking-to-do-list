import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CookMyDay — Personal Cooking To-Do List Generator",
  description: "Generate a personalized cooking to-do list based on your schedule, kitchen inventory, and budget. Optimized with AI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {/* WCAG AA Keyboard Accessibility Skip Link */}
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <main id="main-content">
          {children}
        </main>
      </body>
    </html>
  );
}
