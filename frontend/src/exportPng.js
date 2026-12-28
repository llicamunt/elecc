import { buildArc } from "./arcGeom.js";
import { fmt, pc } from "./util.js";

const W = 900, PAD = 36, K = 2.3, ROW = 30, S = 2; // ancho (px), margen, escala del arco, alto de fila, nitidez
const FONT = "system-ui, -apple-system, 'Segoe UI', sans-serif";

export const slug = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "eleccion";

const fit = (ctx, s, max) => {
  if (ctx.measureText(s).width <= max) return s;
  while (s.length > 1 && ctx.measureText(s + "…").width > max) s = s.slice(0, -1);
  return s + "…";
};

// Dibuja la tarjeta "Tauler" (título, resumen, arco y leyenda) en un canvas, sin librerías ni imágenes externas.
export function renderTauler({ titulo, parts }) {
  const { total, items } = buildArc(parts);
  const cols = items.length > 10 ? 2 : 1, rows = Math.ceil(items.length / cols);
  const arcTop = 126, cx = W / 2, cy = arcTop + 108 * K, legendTop = arcTop + 134 * K + 28;
  const H = Math.ceil(legendTop + rows * ROW + PAD - 10);
  const canvas = document.createElement("canvas");
  canvas.width = W * S; canvas.height = H * S;
  const ctx = canvas.getContext("2d");
  ctx.scale(S, S);
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#e9edf5"; ctx.lineWidth = 1; ctx.strokeRect(0.5, 0.5, W - 1, H - 1);
  ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
  ctx.fillStyle = "#0f172a"; ctx.font = `700 30px ${FONT}`; ctx.fillText(fit(ctx, titulo, W - 2 * PAD), PAD, 62);
  ctx.fillStyle = "#64748b"; ctx.font = `16px ${FONT}`;
  ctx.fillText(`Reparto de votos · ${fmt(items.length)} partidos · ${fmt(total)} votos`, PAD, 92);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(K, K); ctx.lineWidth = 1.5 / K; ctx.strokeStyle = "#fff";
  items.forEach(i => { const p = new Path2D(i.d); ctx.fillStyle = i.col; ctx.fill(p); ctx.stroke(p); });
  ctx.restore();
  ctx.textAlign = "center";
  ctx.fillStyle = "#0f172a"; ctx.font = `700 34px ${FONT}`; ctx.fillText(fmt(total), cx, cy - 12 * K);
  ctx.fillStyle = "#64748b"; ctx.font = `16px ${FONT}`; ctx.fillText("votos", cx, cy + 8 * K);
  ctx.textAlign = "left"; ctx.font = `16px ${FONT}`;
  const colW = (W - 2 * PAD) / cols;
  items.forEach((i, n) => {
    const c = Math.floor(n / rows), r = n % rows, x = PAD + c * colW, y = legendTop + r * ROW;
    ctx.fillStyle = i.col; ctx.fillRect(x, y - 12, 14, 14);
    ctx.fillStyle = "#0f172a"; ctx.fillText(fit(ctx, `${i.p.partido} · ${pc(i.p.pct)} · ${fmt(i.p.votos)} votos`, colW - 28), x + 24, y);
  });
  return canvas;
}

export function downloadPng(opts, filename) {
  return new Promise((resolve, reject) => {
    renderTauler(opts).toBlob(blob => {
      if (!blob) return reject(new Error("No se pudo generar la imagen"));
      const url = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      resolve();
    }, "image/png");
  });
}
