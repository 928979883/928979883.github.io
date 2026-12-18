// WCAG contrast helpers for the design-token verification test.
// Blends semi-transparent colors before computing luminance.

function parseColor(value) {
  const v = value.trim();
  if (v.startsWith('#')) {
    const hex = v.slice(1);
    const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex;
    return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
  }
  const m = v.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+))?\s*\)$/);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
  throw new Error(`unsupported color: ${v}`);
}

export function blend(fg, bg) {
  const f = parseColor(fg);
  const b = parseColor(bg);
  const a = f[3] === undefined ? 1 : f[3];
  return [0, 1, 2].map((i) => a * f[i] + (1 - a) * b[i]);
}

export function luminance(rgb) {
  const [r, g, b] = [0, 1, 2].map((i) => {
    const c = rgb[i] / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(fg, bg) {
  const l1 = luminance(blend(fg, bg));
  const l2 = luminance(parseColor(bg));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function parseBlock(css) {
  return Object.fromEntries(
    [...css.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()])
  );
}

const PAIRS = [
  { name: 'label on bg-grouped', fg: 'label', bg: 'bg-grouped' },
  { name: 'label on bg-cell', fg: 'label', bg: 'bg-cell' },
  { name: 'label-2 on bg-grouped', fg: 'label-2', bg: 'bg-grouped' },
  { name: 'label-2 on bg-cell', fg: 'label-2', bg: 'bg-cell' },
  { name: 'placeholder on bg-cell', fg: 'placeholder', bg: 'bg-cell' },
  { name: 'white on accent-fill', fg: '#ffffff', bg: 'accent-fill' },
  { name: 'accent-text on bg-cell', fg: 'accent-text', bg: 'bg-cell' },
];

export function collectTextPairs(css) {
  const lightMatch = css.match(/:root\s*\{([\s\S]*?)\}/);
  const darkMatch = css.match(/@media\s*\(prefers-color-scheme:\s*dark\)\s*\{([\s\S]*?)\n\}/);
  if (!lightMatch) throw new Error(':root token block not found');
  if (!darkMatch) throw new Error('dark token block not found');
  const light = parseBlock(lightMatch[1]);
  const dark = parseBlock(darkMatch[1]);
  const build = (tokens) => PAIRS.map((p) => ({
    name: p.name,
    fg: tokens[p.fg] || p.fg,
    bg: tokens[p.bg],
  }));
  return { light: build(light), dark: build(dark) };
}
