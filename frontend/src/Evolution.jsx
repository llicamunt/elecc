import { useEffect, useState } from "react";
import { useJSON } from "./hooks.js";
import { color, pc, TIPOS } from "./util.js";

const W = 640, H = 260, L = 42, R = 28, T = 12, B = 28;

export default function Evolution({ colors, tipo, onTipo, rev }) {
  const { data: d, error } = useJSON("/api/evolucion?tipo=" + tipo, rev);
  const [info, setInfo] = useState("");
  useEffect(() => setInfo(""), [d]);
  const ok = d && d.anios.length >= 2;
  const msg = error || (d && !ok ? "Se necesitan al menos 2 años de este tipo." : "");

  let chart = null;
  if (ok) {
    const top = Math.ceil(Math.max(5, ...d.series.flatMap(s => s.puntos.map(p => p.pct))) / 20) * 20;
    const x = i => L + i * (W - L - R) / (d.anios.length - 1), y = v => T + (1 - v / top) * (H - T - B);
    chart = (
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Evolución del voto, ${d.anios[0]} a ${d.anios[d.anios.length - 1]}`}>
        {[0, 1, 2, 3, 4].map(i => i * top / 4).map(v => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="grid" />
            <text x={L - 6} y={y(v) + 4} className="ax" textAnchor="end">{v}%</text>
          </g>
        ))}
        {d.anios.map((a, i) => <text key={a} x={x(i)} y={H - 8} className="ax" textAnchor="middle">{a}</text>)}
        {d.series.map((s, k) => {
          const pts = s.puntos.map(p => ({ ...p, cx: x(d.anios.indexOf(p.anio)), cy: y(p.pct) }));
          return (
            <g key={s.partido} style={{ color: colors.get(s.partido) ?? color(k) }}>
              <polyline className="ln" points={pts.map(q => q.cx + "," + q.cy).join(" ")} />
              {pts.map(q => {
                const txt = `${s.partido} ${q.anio}: ${pc(q.pct)}`;
                return (
                  <circle key={q.anio} cx={q.cx} cy={q.cy} r="5" className="pt" tabIndex={0} onClick={() => setInfo(txt)} onFocus={() => setInfo(txt)}>
                    <title>{txt}</title>
                  </circle>
                );
              })}
            </g>
          );
        })}
      </svg>
    );
  }

  return (
    <section className="card">
      <h2>Evolució</h2>
      <p className="hint">% de voto de las últimas 10 elecciones del tipo elegido. Por defecto, el tipo de la elección activa.</p>
      <select aria-label="Tipo de elección" value={tipo} onChange={e => onTipo(e.target.value)}>
        {TIPOS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      {ok && <div className="legend">{d.series.map((s, k) => <span key={s.partido}><i style={{ background: colors.get(s.partido) ?? color(k) }} />{s.partido}</span>)}</div>}
      <div className="chart"><div className="evo">{chart}</div></div>
      <p className="hint" role="status">{info}</p>
      <p className="hint" role="status">{msg}</p>
    </section>
  );
}
