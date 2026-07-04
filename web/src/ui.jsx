import React from "react";
import clsx from "clsx";

export function Container({ className, ...props }) {
  return (
    <div
      className={clsx("mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8", className)}
      {...props}
    />
  );
}

export function Card({ className, ...props }) {
  return (
    <div
      className={clsx(
        "rounded-2xl border border-slate-800/60 bg-slate-900/40 shadow-glow backdrop-blur",
        className
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }) {
  return (
    <div className={clsx("border-b border-slate-800/60 p-5", className)} {...props} />
  );
}

export function CardBody({ className, ...props }) {
  return <div className={clsx("p-5", className)} {...props} />;
}

export function Button({ className, variant = "primary", ...props }) {
  const styles =
    variant === "ghost"
      ? "bg-transparent hover:bg-slate-800/50 border border-slate-700/60 text-slate-100"
      : variant === "danger"
        ? "bg-rose-600 hover:bg-rose-500 text-white"
        : "bg-blue-600 hover:bg-blue-500 text-white";
  return (
    <button
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60",
        styles,
        className
      )}
      {...props}
    />
  );
}

export function Input({ className, ...props }) {
  return (
    <input
      className={clsx(
        "h-11 w-full rounded-xl border border-slate-800/70 bg-slate-950/40 px-3 text-sm text-slate-100 placeholder:text-slate-500 outline-none ring-blue-500/30 transition focus:ring-4",
        className
      )}
      {...props}
    />
  );
}

export function Label({ className, ...props }) {
  return <label className={clsx("text-sm font-medium text-slate-200", className)} {...props} />;
}

export function Badge({ className, tone = "slate", ...props }) {
  const tones = {
    slate: "border-slate-700/70 bg-slate-900/50 text-slate-200",
    green: "border-emerald-700/40 bg-emerald-900/30 text-emerald-200",
    amber: "border-amber-700/40 bg-amber-900/25 text-amber-200",
    red: "border-rose-700/40 bg-rose-900/25 text-rose-200",
    blue: "border-blue-700/40 bg-blue-900/25 text-blue-200",
  };
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold",
        tones[tone] || tones.slate,
        className
      )}
      {...props}
    />
  );
}

export function Divider({ className }) {
  return <div className={clsx("h-px w-full bg-slate-800/70", className)} />;
}

