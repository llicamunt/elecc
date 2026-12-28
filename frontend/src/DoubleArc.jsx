import { useEffect, useState } from "react";
import { buildArc } from "./arcGeom.js";
import { fmt, pc } from "./util.js";

const RINGS = [[100, 74], [70, 44]]; // radios [exterior, interior]: fuera la más reciente, dentro la anterior
const short = s => (s.length > 14 ? s.slice(0, 13) + "…" : s);
const year = s => s.match(/\d{4}/)?.[0] ?? short(s);
const signed = n => (n > 0 ? "+" : "") + n.toLocaleString("es-ES", { maximumFractionDigits: 2 }) + " pp";

export default function DoubleArc({ arcs }) {
  const [sel, setSel] = useState(null); // partido resaltado en ambos arcos
  useEffect(() => setSel(null), [arcs]);
  const rings = arcs.slice(0, 2).map((a, i) => ({ ...a, ...buildArc(a.parts, ...RINGS[i]) }));
  if (rings.length < 2) return null;
  const [rec, ant] = rings;
  const find = (r, n) => r.parts.find(p => p.partido === n);
  const parties = new Map(rings.flatMap(r => r.items.map(i => [i.p.partido, i.col])));
  const desc = (r, n) => {
    const p = find(r, n);
    return `${r.eleccion}: ` + (p ? `${pc(p.pct)} (${fmt(p.votos)} votos)` : "sin datos");
  };
  const diff = sel ? (find(rec, sel)?.pct ?? 0) - (find(ant, sel)?.pct ?? 0) : 0;

  return (
    <>
      <p className="hint">Exterior: {rec.eleccion} · {fmt(rec.total)} votos<br />Interior: {ant.eleccion} · {fmt(ant.total)} votos</p>
      <div className="pie doble">
        <svg viewBox="-108 -108 216 118" role="img" aria-label={`Arcos concéntricos: exterior ${rec.eleccion}, interior ${ant.eleccion}`}>
          {rings.map(r => r.items.map(i => (
            <path key={r.eleccion + i.p.partido} d={i.d} fill={i.col} className={"sl" + (sel && sel !== i.p.partido ? " dim" : "")}
              tabIndex={0} onClick={() => setSel(i.p.partido)} onFocus={() => setSel(i.p.partido)}>
              <title>{`${r.eleccion} · ${i.txt}`}</title>
            </path>
          )))}
          <text x="0" y="-13" textAnchor="middle" className="ctr2">{sel ? signed(diff) : year(rec.eleccion)}</text>
          <text x="0" y="0" textAnchor="middle" className="ctl2">{sel ? short(sel) : "vs " + year(ant.eleccion)}</text>
        </svg>
        <div className="legend vert">
          {[...parties].map(([n, col]) => (
            <span key={n}><i style={{ background: col }} />{n} · {find(rec, n) ? pc(find(rec, n).pct) : "—"} / {find(ant, n) ? pc(find(ant, n).pct) : "—"}</span>
          ))}
        </div>
      </div>
      <p className="hint" role="status">{sel ? `${sel} — ${desc(rec, sel)} · ${desc(ant, sel)}` : "Toca un tramo para comparar ese partido en las dos elecciones."}</p>
    </>
  );
}
