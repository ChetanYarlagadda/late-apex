"use client";

import type { ReactNode } from "react";

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  format,
  onChange,
  hint,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  format?: (v: number) => string;
  onChange: (v: number) => void;
  hint?: string;
}) {
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <label className="block">
      <div className="flex items-baseline justify-between mb-1.5">
        <span className="text-sm text-fg">{label}</span>
        <span className="font-mono text-sm text-fg-muted tabular-nums">
          {format ? format(value) : value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ ["--fill" as string]: `${fill}%` }}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {hint && <div className="mt-1 text-xs text-fg-faint">{hint}</div>}
    </label>
  );
}

export function Stat({
  label,
  value,
  unit,
  tone = "default",
  sub,
}: {
  label: string;
  value: string | number;
  unit?: string;
  tone?: "default" | "accent" | "speed" | "throttle" | "brake" | "ghost" | "steer";
  sub?: ReactNode;
}) {
  const color =
    tone === "accent"
      ? "text-accent"
      : tone === "speed"
        ? "text-speed"
        : tone === "throttle"
          ? "text-throttle"
          : tone === "brake"
            ? "text-brake"
            : tone === "ghost"
              ? "text-ghost"
              : tone === "steer"
                ? "text-steer"
                : "text-fg";
  return (
    <div className="rounded-lg bg-bg-elev border border-line px-3 py-2.5 min-w-0">
      <div className="eyebrow truncate">{label}</div>
      <div className={`font-mono text-xl leading-tight mt-1 tabular-nums ${color}`}>
        {value}
        {unit && <span className="text-xs text-fg-faint ml-1">{unit}</span>}
      </div>
      {sub && <div className="text-xs text-fg-faint mt-0.5">{sub}</div>}
    </div>
  );
}

export function Toggle({
  options,
  value,
  onChange,
}: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="inline-flex rounded-lg bg-bg-elev border border-line p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`px-3 py-1 text-xs rounded-md transition-colors ${
            value === o.value ? "bg-white/10 text-fg" : "text-fg-muted hover:text-fg"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Button({
  children,
  onClick,
  variant = "primary",
  className = "",
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost";
  className?: string;
  type?: "button" | "submit";
}) {
  const base =
    "inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors";
  const look =
    variant === "primary"
      ? "bg-accent text-black hover:bg-[#ff7a49]"
      : "bg-white/5 text-fg hover:bg-white/10 border border-line";
  return (
    <button type={type} onClick={onClick} className={`${base} ${look} ${className}`}>
      {children}
    </button>
  );
}
