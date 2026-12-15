// Small hex color helpers used by the character and background drawings.

const clamp255 = (n: number): number => Math.max(0, Math.min(255, Math.round(n)));

const parse = (hex: string): [number, number, number] => {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
};

const toHex = (rgb: [number, number, number]): string =>
  "#" + rgb.map((v) => clamp255(v).toString(16).padStart(2, "0")).join("");

// Blend color a towards color b. t = 0 gives a, t = 1 gives b.
export const mix = (a: string, b: string, t: number): string => {
  const [ar, ag, ab] = parse(a);
  const [br, bg, bb] = parse(b);
  return toHex([ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t]);
};

export const shade = (color: string, amount: number): string => mix(color, "#000000", amount);
export const lighten = (color: string, amount: number): string => mix(color, "#ffffff", amount);