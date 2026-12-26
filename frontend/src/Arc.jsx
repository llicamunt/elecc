import { useEffect, useState } from "react";
import { color, fmt, pc } from "./util.js";

const RO = 100, RI = 64;
const pt = (a, r) => [r * Math.cos(a), r * Math.sin(a)];
const short = s => (s.length > 16 ? s.slice(0, 15) + "…" : s);

// Arco (semicírculo tipo "donut"): un tramo por partido; el centro muestra el total o el tramo elegido.
export default function Arc({ parts, empty }) {
  const [sel, setSel] = useState(null);
  const [info, setInfo] = useState("");
  useEffect(() => { setSel(null); setInfo(""); }, [parts]);
  const total = parts.reduce((a, p) => a + p.votos, 0);
  if (!total) return <p className="hint">{empty}</p>;

  let a0 = -Math.PI; // de izquierda (−π) a derecha (0) pasando por arriba
  const items = parts.map((p, k) => {
    const a1 = a0 + (p.votos / total) * Math.PI;
    const [ox0, oy0] = pt(a0, RO), [ox1, oy1] = pt(a1, RO), [ix1, iy1] = pt(a1, RI), [ix0, iy0] = pt(a0, RI);
    const d = `M${ox0} ${oy0}A${RO} ${RO} 0 0 1 ${ox1} ${oy1}L${ix1} ${iy1}A${RI} ${RI} 0 0 0 ${ix0} ${iy0}Z`;
    a0 = a1;
    return { p, k, d, col: color(k), txt: `${p.partido}: ${pc(p.pct)} · ${fmt(p.votos)} votos` };
  });
  const s = items[sel] ?? null;
  const pick = i => { setSel(i); setInfo(items[i].txt); };
  const resumen = parts.slice(0, 5).map(p => `${p.partido} ${pc(p.pct)}`).join(", ") + (parts.length > 5 ? "…" : "");

  return (
    <>
      <div className="pie">
        <svg viewBox="-108 -108 216 134" role="img" aria-label={"Reparto de votos por partido (arco): " + resumen}>
          {items.map(i => (
            <path key={i.p.partido} d={i.d} fill={i.col} className={"sl" + (s && s !== i ? " dim" : "")}
              tabIndex={0} onClick={() => pick(i.k)} onFocus={() => pick(i.k)}>
              <title>{i.txt}</title>
            </path>
          ))}
          <text x="0" y="-12" textAnchor="middle" className="ctr">{s ? pc(s.p.pct) : fmt(total)}</text>
          <text x="0" y="8" textAnchor="middle" className="ctl">{s ? short(s.p.partido) : "votos"}</text>
        </svg>
        <div className="legend vert">
          {items.map(i => <span key={i.p.partido}><i style={{ background: i.col }} />{i.p.partido} · {pc(i.p.pct)}</span>)}
        </div>
      </div>
      <p className="hint" role="status">{info || "Toca un tramo del arco para ver el detalle."}</p>
    </>
  );
}
