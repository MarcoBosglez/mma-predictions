// The logo: a green mantis from the side, with its front legs up. The colors are
// written out because the link preview images can't read the ones in globals.css.
// src/app/icon.svg (the favicon) is the same drawing on that background: change both together.
const GREEN = "#3ddc97";
const SHADE = "#1f9f6b"; // the legs on the far side
const GAP = "#0e1730"; // the page's background, between the parts that overlap

const FAR_ARM = [
  "M113.1 89.2 L140.1 104.2 A6 6 0 0 0 145.9 93.8 L118.9 78.8 A6 6 0 0 0 113.1 89.2 Z",
  "M149.7 103.4 L178.2 54.8 A5 5 0 0 0 169.8 49.2 L136.3 94.6 A8 8 0 0 0 149.7 103.4 Z",
  "M169.8 49.3 C171 38 184 39 190 48 C198 61 197 78 190 96 C187 80 182 66 171 58 Z",
];
const FAR_LEGS = "M74 130 L58 162 L36 192 M90 126 L116 152 L122 192";
const BODY = [
  "M104 110 C70 108 26 144 6 194 C50 192 100 174 110 121 Z",
  "M110 46 L131 58 C125 82 116 101 110 122 L84 120 C93 96 101 72 110 46 Z",
];
const NEAR_LEG = "M84 140 L98 164 L82 192";
const NEAR_ARM = [
  "M99.7 104.1 L121.1 135.8 A7 7 0 0 0 132.9 128.2 L112.3 95.9 A7.5 7.5 0 0 0 99.7 104.1 Z",
  "M137 137.7 L158.7 89.2 A6.5 6.5 0 0 0 147.3 82.8 L117 126.3 A11.5 11.5 0 0 0 137 137.7 Z",
  // the four spikes
  "M127.4 117.1 L122.9 106.8 L131 110.7 Z",
  "M131 110.7 L126.5 100.4 L134.6 104.4 Z",
  "M134.6 104.4 L130 94.1 L138.1 98.1 Z",
  "M138.1 98.1 L133.6 87.8 L141.7 91.8 Z",
  "M147.3 82.8 C149 70 162 69 169 79 C179 93 179 110 172 129 C168 112 162 100 149 92 Z",
];
const ANTENNAE = "M128 22 C132 8 144 2 158 3 M138 22 C148 10 164 8 178 14";
const FACE = "M112 26 C124 15 142 16 153 25 C156 42 148 62 137 73 C124 66 110 46 112 26 Z";
const EYE = { cx: 120, cy: 32, rx: 11.5, ry: 17, transform: "rotate(-24 120 32)" };

const line = (stroke: string, strokeWidth: number) =>
  ({ fill: "none", stroke, strokeWidth, strokeLinecap: "round", strokeLinejoin: "round" }) as const;

export function Mantis({ size, className }: { size: number; className?: string }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="1 -2 200 200" className={className}>
      {FAR_ARM.map((d) => (
        <path key={d} d={d} fill={SHADE} />
      ))}
      <path d={FAR_LEGS} {...line(SHADE, 7)} />
      {BODY.map((d) => (
        <path key={d} d={d} fill={GREEN} />
      ))}
      <path d={NEAR_LEG} {...line(GREEN, 7)} />
      {NEAR_ARM.map((d) => (
        <path key={d} d={d} {...line(GAP, 7)} />
      ))}
      {NEAR_ARM.map((d) => (
        <path key={d} d={d} fill={GREEN} />
      ))}
      <path d={ANTENNAE} {...line(GREEN, 5)} />
      <path d={FACE} {...line(GAP, 6)} />
      <path d={FACE} fill={GREEN} />
      <ellipse {...EYE} {...line(GAP, 6)} />
      <ellipse {...EYE} fill={GREEN} />
    </svg>
  );
}
