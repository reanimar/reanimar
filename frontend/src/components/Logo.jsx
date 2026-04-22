import React from "react";

/**
 * Adaptive REANIMAR logo.
 * - variant="light" (default): outlined version for white/light backgrounds.
 * - variant="dark": original colors for dark backgrounds (sidebar accents, footer).
 * - container="rounded": wraps in a soft rounded container (for tight spots / app-icon style).
 */
export default function Logo({
  variant = "light",
  className = "h-8 w-auto",
  container = "none",     // "none" | "rounded-blue" | "rounded-dark" | "rounded-grey"
  alt = "REANIMAR",
}) {
  const src = variant === "dark" ? "/brand/logo-icon.png" : "/brand/logo-icon-light.png";
  const img = <img src={src} alt={alt} className={className} loading="eager" />;

  if (container === "none") return img;

  const wrapMap = {
    "rounded-blue": "bg-brand-50 border border-brand-100 rounded-xl p-1.5",
    "rounded-dark": "bg-ink rounded-xl p-1.5",
    "rounded-grey": "bg-secondary border border-border rounded-xl p-1.5",
  };
  return (
    <span className={`inline-flex items-center justify-center ${wrapMap[container] || ""}`}>
      {variant === "dark" || container === "rounded-dark" ? (
        <img src="/brand/logo-icon.png" alt={alt} className={className} loading="eager" />
      ) : img}
    </span>
  );
}
