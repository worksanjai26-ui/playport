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
      className={`flex h-11 w-11 items-center justify-center rounded-full text-zinc-700 hover:bg-zinc-100 cursor-pointer ${className}`}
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
export function ThemeSwitchRow({ menuItem = false }: { menuItem?: boolean }) {
  const theme = useTheme();
  if (menuItem) {
    // Same look as the other menu rows (icon, bold black label).
    return (
      <div className="flex min-h-10 w-full items-center gap-2.5 rounded-[14px] px-2.5 text-sm font-semibold whitespace-nowrap text-black">
        <Moon className="h-[18px] w-[18px] text-zinc-500" strokeWidth={1.75} />
        <span className="flex-1">Dark theme</span>
        <Switch
          label="Dark theme"
          checked={theme === "dark"}
          onChange={(on) => setTheme(on ? "dark" : "light")}
        />
      </div>
    );
  }
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="min-w-0">
        <span className="block text-base text-black">Dark theme</span>
        <span className="mt-0.5 block text-[13px] leading-snug text-zinc-500">Easier on the eyes at night</span>
      </span>
      <Switch
        label="Dark theme"
        checked={theme === "dark"}
        onChange={(on) => setTheme(on ? "dark" : "light")}
      />
    </div>
  );
}
