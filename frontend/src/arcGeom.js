import { color, fmt, pc } from "./util.js";

export const RO = 100;
export const RI = 64;
const pt = (a, r) => [r * Math.cos(a), r * Math.sin(a)];

// Geometría del arco (semicírculo): coordenadas en el viewBox "-108 -108 216 134".
export function buildArc(parts, ro = RO, ri = RI) {
  const total = parts.reduce((a, p) => a + p.votos, 0);
  let a0 = -Math.PI; // de izquierda (−π) a derecha (0) pasando por arriba
  const items = parts.map((p, k) => {
    const a1 = a0 + (total ? (p.votos / total) * Math.PI : 0);
    const [ox0, oy0] = pt(a0, ro), [ox1, oy1] = pt(a1, ro), [ix1, iy1] = pt(a1, ri), [ix0, iy0] = pt(a0, ri);
    const d = `M${ox0} ${oy0}A${ro} ${ro} 0 0 1 ${ox1} ${oy1}L${ix1} ${iy1}A${ri} ${ri} 0 0 0 ${ix0} ${iy0}Z`;
    a0 = a1;
    return { p, k, d, col: p.color || color(k), txt: `${p.partido}: ${pc(p.pct)} · ${fmt(p.votos)} votos` };
  });
  return { total, items };
}
