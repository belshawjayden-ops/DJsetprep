import { camelotHue, type CamelotKey } from "@/lib/music/camelot";
import { cn } from "@/lib/utils";

const NUMBERS = Array.from({ length: 12 }, (_, i) => i + 1);

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const a = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
}

function arcPath(cx: number, cy: number, rIn: number, rOut: number, start: number, end: number) {
  const p1 = polar(cx, cy, rOut, start);
  const p2 = polar(cx, cy, rOut, end);
  const p3 = polar(cx, cy, rIn, end);
  const p4 = polar(cx, cy, rIn, start);
  return [
    `M ${p1.x} ${p1.y}`,
    `A ${rOut} ${rOut} 0 0 1 ${p2.x} ${p2.y}`,
    `L ${p3.x} ${p3.y}`,
    `A ${rIn} ${rIn} 0 0 0 ${p4.x} ${p4.y}`,
    "Z",
  ].join(" ");
}

/**
 * Camelot wheel. Outer ring = major (B), inner ring = minor (A).
 * `active` keys are lit; everything else is dimmed.
 */
export function CamelotWheel({
  active = [],
  focus,
  size = 220,
  className,
}: {
  active?: CamelotKey[];
  focus?: CamelotKey;
  size?: number;
  className?: string;
}) {
  const c = 100;
  const lit = new Set<string>(active);
  const rings: Array<{ mode: "A" | "B"; rIn: number; rOut: number; rLabel: number }> = [
    { mode: "B", rIn: 70, rOut: 96, rLabel: 83 },
    { mode: "A", rIn: 42, rOut: 68, rLabel: 55 },
  ];

  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className={cn("select-none", className)}
      role="img"
      aria-label="Camelot wheel"
    >
      {rings.map((ring) =>
        NUMBERS.map((n) => {
          const key = `${n}${ring.mode}` as CamelotKey;
          const start = (n - 1) * 30 - 15 + 1;
          const end = n * 30 - 15 - 1;
          const hue = camelotHue(key);
          const isLit = lit.has(key);
          const isFocus = focus === key;
          const label = polar(c, c, ring.rLabel, (n - 1) * 30);
          return (
            <g key={key}>
              <path
                d={arcPath(c, c, ring.rIn, ring.rOut, start, end)}
                fill={
                  isLit
                    ? `hsl(${hue} 75% ${isFocus ? 56 : 46}% / ${isFocus ? 0.95 : 0.55})`
                    : "#14171c"
                }
                stroke={isFocus ? "#f1f3f6" : "#232830"}
                strokeWidth={isFocus ? 1.2 : 0.8}
              />
              <text
                x={label.x}
                y={label.y}
                textAnchor="middle"
                dominantBaseline="central"
                className="font-mono"
                fontSize="8.5"
                fontWeight={600}
                fill={isLit ? "#f1f3f6" : "#4d5560"}
              >
                {key}
              </text>
            </g>
          );
        }),
      )}
      <circle cx={c} cy={c} r={38} fill="#0c0e11" stroke="#232830" />
      <text x={c} y={c - 5} textAnchor="middle" fontSize="7" fill="#626a77" letterSpacing="1">
        CAMELOT
      </text>
      <text
        x={c}
        y={c + 8}
        textAnchor="middle"
        fontSize="11"
        fontWeight={600}
        fill="#f1f3f6"
        className="font-mono"
      >
        {focus ?? "--"}
      </text>
    </svg>
  );
}
