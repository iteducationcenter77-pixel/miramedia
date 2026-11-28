import type { CSSProperties } from "react";

/** The open-peak Λ — the signature letter of MIRΛ. No crossbar, ever. */
const LAMBDA_PATHS = {
  light: "M0 72 L32 0 H38 L70 72 H63.4 L35 6.5 L6.6 72 Z",
  regular: "M0 72 L30.5 0 H39.5 L70 72 H61.3 L35 9.5 L8.7 72 Z",
  bold: "M0 72 L28 0 H42 L70 72 H58.5 L35 11.5 L11.5 72 Z",
};

export function Lambda({
  className,
  style,
  weight = 700,
}: {
  className?: string;
  style?: CSSProperties;
  weight?: number;
}) {
  const d = weight <= 300 ? LAMBDA_PATHS.light : weight <= 500 ? LAMBDA_PATHS.regular : LAMBDA_PATHS.bold;
  return (
    <svg className={className} style={style} viewBox="0 0 70 72" aria-hidden="true" focusable="false">
      <path d={d} fill="currentColor" />
    </svg>
  );
}

/** "MIRΛ" set with the custom Λ glyph so it renders correctly in any font. */
export function MiraWord({
  className = "",
  weight = 400,
  style,
}: {
  className?: string;
  weight?: number;
  style?: CSSProperties;
}) {
  return (
    <span className={`mira-word ${className}`} style={{ fontWeight: weight, ...style }} aria-label="MIRA">
      <span aria-hidden="true">MIR</span>
      <Lambda className="lambda" weight={weight} />
    </span>
  );
}

export function MiraLockup({
  dark = false,
  sub = "Digital Marketing Agency",
  size = 22,
}: {
  dark?: boolean;
  sub?: string | null;
  size?: number;
}) {
  return (
    <span className="lockup" style={{ display: "inline-flex", alignItems: "center", gap: 12 }}>
      <img
        src={dark ? "/brand/icon-dark.webp" : "/brand/icon-light.webp"}
        alt=""
        width={size * 1.75}
        height={size * 1.75}
        style={{ width: size * 1.75, height: size * 1.75, borderRadius: size * 0.42 }}
      />
      <span style={{ display: "inline-flex", flexDirection: "column", lineHeight: 1 }}>
        <MiraWord style={{ fontSize: size }} weight={500} />
        {sub ? (
          <span
            style={{
              fontSize: Math.max(8, size * 0.36),
              letterSpacing: "0.28em",
              textTransform: "uppercase",
              marginTop: size * 0.28,
              opacity: 0.6,
              fontWeight: 600,
            }}
          >
            {sub}
          </span>
        ) : null}
      </span>
    </span>
  );
}
