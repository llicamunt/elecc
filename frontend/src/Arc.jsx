import { useEffect, useState } from "react";
import { fmt, pc } from "./util.js";
import { buildArc } from "./arcGeom.js";

const short = s => (s.length > 16 ? s.slice(0, 15) + "…" : s);

// Arco (semicírculo tipo "donut"): un tramo por partido; el centro muestra el total o el tramo elegido.
export default function Arc({ parts, empty }) {
  const [sel, setSel] = useState(null);
  const [info, setInfo] = useState("");
  useEffect(() => { setSel(null); setInfo(""); }, [parts]);
  const { total, items } = buildArc(parts);
  if (!total) return <p className="hint">{empty}</p>;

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
