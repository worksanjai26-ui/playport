"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { readTheme, setTheme, subscribeTheme, type Theme } from "@/lib/theme";
import { Switch } from "@/components/ui/switch";

export function useTheme(): Theme {
  return useSyncExternalStore(subscribeTheme, readTheme, () => "light");
}

/** Icon button: sun in dark mode (go light), moon in light mode (go dark). Icon spins on change. */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const theme = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      className={`flex h-11 w-11 items-center justify-center rounded-xl text-zinc-700 hover:bg-zinc-100 cursor-pointer ${className}`}
    >
      <span key={theme} className="animate-theme-swap">
        {theme === "dark" ? (
          <Sun className="h-5 w-5" strokeWidth={1.85} />
        ) : (
          <Moon className="h-5 w-5" strokeWidth={1.85} />
        )}
      </span>
    </button>
  );
}

/** Settings row version. */
export function ThemeSwitchRow() {
  const theme = useTheme();
  return (
    <div className="flex items-center justify-between gap-3 text-sm text-zinc-700">
      <span>Dark theme</span>
      <Switch
        label="Dark theme"
        checked={theme === "dark"}
        onChange={(on) => setTheme(on ? "dark" : "light")}
      />
    </div>
  );
}
