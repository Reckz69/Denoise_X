"use client";

import { useState } from "react";

type ThemeName = "vibrant-dark" | "clean-white" | "midnight-blue" | "warm-neutral" | "emerald-medical" | "frosted-glass";

const themes = {
  "vibrant-dark": {
    name: "Vibrant Dark (Current)",
    bg: "linear-gradient(180deg, #0f0f17 0%, #1a1a2e 100%)",
    cardBg: "rgba(22, 22, 42, 0.7)",
    accent: "#06b6d4",
    accent2: "#8b5cf6",
    text: "#f1f5f9",
    textMuted: "#94a3b8",
    border: "rgba(255, 255, 255, 0.08)",
    style: "Glassmorphism with animated orbs",
  },
  "clean-white": {
    name: "Clean Medical White",
    bg: "linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)",
    cardBg: "rgba(255, 255, 255, 0.9)",
    accent: "#0d9488",
    accent2: "#2563eb",
    text: "#0f172a",
    textMuted: "#64748b",
    border: "rgba(0, 0, 0, 0.08)",
    style: "Clean cards with subtle shadows",
  },
  "midnight-blue": {
    name: "Midnight Blue",
    bg: "linear-gradient(180deg, #0f172a 0%, #1e293b 100%)",
    cardBg: "rgba(30, 41, 59, 0.8)",
    accent: "#3b82f6",
    accent2: "#6366f1",
    text: "#f1f5f9",
    textMuted: "#94a3b8",
    border: "rgba(255, 255, 255, 0.1)",
    style: "Frosted glass with subtle grid",
  },
  "warm-neutral": {
    name: "Warm Neutral",
    bg: "linear-gradient(180deg, #1c1917 0%, #292524 100%)",
    cardBg: "rgba(41, 37, 36, 0.8)",
    accent: "#f59e0b",
    accent2: "#ea580c",
    text: "#fafaf9",
    textMuted: "#a8a29e",
    border: "rgba(255, 255, 255, 0.06)",
    style: "Warm accents with earthy undertones",
  },
  "emerald-medical": {
    name: "Emerald Medical",
    bg: "linear-gradient(180deg, #0f172a 0%, #111827 100%)",
    cardBg: "rgba(17, 24, 39, 0.8)",
    accent: "#10b981",
    accent2: "#22c55e",
    text: "#f9fafb",
    textMuted: "#9ca3af",
    border: "rgba(255, 255, 255, 0.08)",
    style: "Health-focused green accents",
  },
  "frosted-glass": {
    name: "Frosted Glass Dark",
    bg: "linear-gradient(180deg, #030712 0%, #111827 100%)",
    cardBg: "rgba(255, 255, 255, 0.05)",
    accent: "#38bdf8",
    accent2: "#a78bfa",
    text: "#f8fafc",
    textMuted: "#94a3b8",
    border: "rgba(255, 255, 255, 0.1)",
    style: "Heavy glassmorphism with aurora",
  },
};

interface ThemeConfig {
  name: string;
  bg: string;
  cardBg: string;
  accent: string;
  accent2: string;
  text: string;
  textMuted: string;
  border: string;
  style: string;
}

function ThemePreview({ theme, isActive, onClick }: { theme: ThemeConfig; isActive: boolean; onClick: () => void }) {
  return (
    <div
      onClick={onClick}
      className={`cursor-pointer rounded-2xl overflow-hidden transition-all duration-300 ${isActive ? 'ring-4 ring-offset-4 ring-offset-[#0f0f17]' : 'opacity-60 hover:opacity-90'}`}
      style={{ background: theme.bg }}
    >
      <div className="p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center"
            style={{ background: `linear-gradient(135deg, ${theme.accent} 0%, ${theme.accent2} 100%)` }}
          >
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <div>
            <h3 className="font-semibold" style={{ color: theme.text }}>Rayzen</h3>
            <p className="text-xs" style={{ color: theme.textMuted }}>AI-Powered X-Ray</p>
          </div>
        </div>

        <div
          className="rounded-xl p-4 border"
          style={{ background: theme.cardBg, borderColor: theme.border }}
        >
          <div className="h-20 rounded-lg flex items-center justify-center border-2 border-dashed" style={{ borderColor: theme.border }}>
            <span className="text-sm" style={{ color: theme.textMuted }}>Drop X-ray here</span>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            className="flex-1 py-2.5 rounded-lg text-sm font-medium text-white"
            style={{ background: `linear-gradient(135deg, ${theme.accent} 0%, ${theme.accent2} 100%)` }}
          >
            Analyze
          </button>
          <button
            className="flex-1 py-2.5 rounded-lg text-sm font-medium border"
            style={{ color: theme.text, borderColor: theme.border }}
          >
            Sign In
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            { label: "Condition", value: "Normal", color: theme.accent },
            { label: "Noise", value: "12%", color: theme.accent2 },
            { label: "Confidence", value: "94%", color: "#10b981" },
          ].map((item, i) => (
            <div key={i} className="rounded-lg p-2 border" style={{ borderColor: theme.border }}>
              <span className="text-xs block" style={{ color: theme.textMuted }}>{item.label}</span>
              <span className="text-sm font-semibold" style={{ color: item.color }}>{item.value}</span>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs" style={{ color: theme.textMuted }}>
          <span className="w-2 h-2 rounded-full" style={{ background: theme.accent }} />
          <span>AI-Powered X-Ray Analysis</span>
        </div>
      </div>

      <div className="px-6 pb-4">
        <p className="text-xs font-medium" style={{ color: theme.text }}>{theme.name}</p>
        <p className="text-xs" style={{ color: theme.textMuted }}>{theme.style}</p>
      </div>
    </div>
  );
}

export default function ThemePreviewPage() {
  const [selectedTheme, setSelectedTheme] = useState<ThemeName>("vibrant-dark");
  const currentTheme = themes[selectedTheme];

  return (
    <div className="min-h-screen bg-[#0f0f17] p-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-white mb-4">UI Theme Preview</h1>
          <p className="text-slate-400 max-w-2xl mx-auto">
            Click on any theme card to see how it transforms your Rayzen interface.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {(Object.entries(themes) as [ThemeName, ThemeConfig][]).map(([key, theme]) => (
            <ThemePreview
              key={key}
              theme={theme}
              isActive={selectedTheme === key}
              onClick={() => setSelectedTheme(key)}
            />
          ))}
        </div>

        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold text-white mb-6 text-center">Selected Theme Details</h2>
          
          <div
            className="rounded-2xl p-8 border"
            style={{ background: currentTheme.cardBg, borderColor: currentTheme.border }}
          >
            <div className="grid md:grid-cols-2 gap-8">
              <div>
                <h3 className="text-lg font-semibold mb-4" style={{ color: currentTheme.text }}>Color Palette</h3>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg" style={{ background: currentTheme.bg }} />
                    <div>
                      <p className="text-sm" style={{ color: currentTheme.text }}>Background</p>
                      <p className="text-xs" style={{ color: currentTheme.textMuted }}>{currentTheme.bg.slice(35, -1).split(" ").pop()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg" style={{ background: currentTheme.accent }} />
                    <div>
                      <p className="text-sm" style={{ color: currentTheme.text }}>Primary Accent</p>
                      <p className="text-xs" style={{ color: currentTheme.textMuted }}>{currentTheme.accent}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg" style={{ background: currentTheme.accent2 }} />
                    <div>
                      <p className="text-sm" style={{ color: currentTheme.text }}>Secondary Accent</p>
                      <p className="text-xs" style={{ color: currentTheme.textMuted }}>{currentTheme.accent2}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-4" style={{ color: currentTheme.text }}>Applied Style</h3>
                <div className="space-y-3">
                  <div className="p-3 rounded-lg border" style={{ background: "rgba(0,0,0,0.2)", borderColor: currentTheme.border }}>
                    <p className="text-sm" style={{ color: currentTheme.text }}>{currentTheme.style}</p>
                  </div>
                  <p className="text-sm" style={{ color: currentTheme.textMuted }}>
                    This theme uses a {currentTheme.bg.includes("#0f0f17") || currentTheme.bg.includes("#030712") || currentTheme.bg.includes("#0f172a") || currentTheme.bg.includes("#1c1917") ? "dark" : "light"} background with glassmorphism effects.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t" style={{ borderColor: currentTheme.border }}>
              <p className="text-sm" style={{ color: currentTheme.textMuted }}>
                To apply this theme, the CSS variables in <code className="px-2 py-1 rounded bg-black/30 text-cyan-400">globals.css</code> would be updated with these colors.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
