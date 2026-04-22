import React from "react";

/**
 * Adaptive REANIMAR logo system.
 *
 * Rules:
 * - Use OUTLINED variant on all light backgrounds and small UI elements.
 * - Use ORIGINAL (variant="dark") only on dark sections (sidebar dark, footer dark, splash).
 * - Minimum icon size: 24px height. Recommended: 32px+.
 * - On mobile (< 640px) the outlined logo automatically swaps to a thicker-stroke
 *   variant for stronger contrast at small sizes.
 *
 * Brand colors locked: blue #0052FF, dark navy #0A101D, white #FFFFFF.
 * High-res variants ship for PDF export.
 *
 * Props:
 *   variant   "light" (default, outlined) | "dark" (original colors)
 *   size      pixel height (number). Clamped to >= 24.
 *   className additional Tailwind classes (omit h-* to use `size` prop)
 *   container "none" (default) | "rounded-blue" | "rounded-dark" | "rounded-grey"
 *             — wraps in a soft container for tight spaces / app-icon style.
 */
export default function Logo({
  variant = "light",
  size = 32,
  className = "",
  container = "none",
  alt = "REANIMAR",
}) {
  const px = Math.max(24, Number(size) || 32);

  const srcLightDesktop = "/brand/logo-icon-light.png";
  const srcLightMobile = "/brand/logo-icon-light-mobile.png";
  const srcDark = "/brand/logo-icon.png";

  // Use <picture> to swap to thicker-stroke variant on mobile widths
  // for the outlined ("light") logo.
  const lightPicture = (
    <picture>
      <source media="(max-width: 639px)" srcSet={srcLightMobile} />
      <img
        src={srcLightDesktop}
        alt={alt}
        loading="eager"
        decoding="async"
        style={{ height: `${px}px`, width: "auto" }}
        className={className}
      />
    </picture>
  );

  const darkImg = (
    <img
      src={srcDark}
      alt={alt}
      loading="eager"
      decoding="async"
      style={{ height: `${px}px`, width: "auto" }}
      className={className}
    />
  );

  const inner = variant === "dark" ? darkImg : lightPicture;

  if (container === "none") return inner;

  const wrapMap = {
    "rounded-blue": "bg-brand-50 border border-brand-100 rounded-xl",
    "rounded-dark": "bg-ink rounded-xl",
    "rounded-grey": "bg-secondary border border-border rounded-xl",
  };
  // For dark container, force the dark (original) logo so white parts stay white.
  const innerForContainer =
    container === "rounded-dark" ? darkImg : inner;

  return (
    <span
      className={`inline-flex items-center justify-center ${wrapMap[container] || ""}`}
      style={{ padding: Math.max(4, Math.round(px * 0.18)) }}
    >
      {innerForContainer}
    </span>
  );
}
