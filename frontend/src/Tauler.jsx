import { useMemo, useState } from "react";
import { useJSON } from "./hooks.js";
import { fmt, pc, TIPOS } from "./util.js";
import Icon from "./Icons.jsx";
import Arc from "./Arc.jsx";
import { downloadPng, slug } from "./exportPng.js";

const EMPTY = { total: 0, partidos: [] };

export default function Tauler({ colors, list, visibles, tipo, onTipo, eleccion, onEleccion, rev }) {
  const { data: st, error } = useJSON(eleccion ? "/api/stats?eleccion=" + encodeURIComponent(eleccion) : null, rev);
  const stats = eleccion && st ? st : EMPTY;
  const w = stats.partidos[0];
  const parts = useMemo(() => stats.partidos.map(p => ({ ...p, color: colors.get(p.partido) })), [stats, colors]);
  const [msg, setMsg] = useState("");
  const savePng = () => downloadPng({ titulo: eleccion, parts }, `tauler-${slug(eleccion)}.png`)
    .then(() => setMsg("Imagen generada.")).catch(e => setMsg(e.message));
  const q = eleccion ? "&eleccion=" + encodeURIComponent(eleccion) : "";

  return (
    <>
      <header><p className="crumb">Elecciones / Tauler</p><h1>Tauler</h1><p>Resumen de la elección seleccionada: reparto de votos, totales y detalle por partido.</p></header>
      <p className="hint" role="status">{error}</p>

      <section className="card">
        <h2>{eleccion || "Sin elección seleccionada"}</h2>
        <Arc parts={parts} empty={list.length ? "Sin votos en esta elección." : "Aún no hay datos. Carga un CSV o Excel en «Dades › Importar / Exportar»."} />
      </section>

      <section className="card filters">
        <select aria-label="Tipo" value={tipo} onChange={e => onTipo(e.target.value)}>
          <option value="">Todos los tipos</option>
          {TIPOS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select aria-label="Elección" value={eleccion} onChange={e => onEleccion(e.target.value)}>
          {visibles.map(e => <option key={e.eleccion} value={e.eleccion}>{e.eleccion}</option>)}
        </select>
      </section>

      <section className="kpis">
        <div className="card kpi"><div><small>Votos</small><b>{fmt(stats.total)}</b></div><span className="kico"><Icon name="check" /></span></div>
        <div className="card kpi"><div><small>Partidos</small><b>{fmt(stats.partidos.length)}</b></div><span className="kico"><Icon name="flag" /></span></div>
        <div className="card kpi"><div><small>Más votado</small><b>{w ? `${w.partido} (${pc(w.pct)})` : "—"}</b></div><span className="kico"><Icon name="trophy" /></span></div>
      </section>

      <section className="card">
        <h2>Reparto de votos</h2>
        <div className="scroll">
          <table>
            <thead><tr><th>Partido</th><th>Votos</th><th>%</th></tr></thead>
            <tbody>{stats.partidos.map(p => <tr key={p.partido}><td>{p.partido}</td><td>{fmt(p.votos)}</td><td>{pc(p.pct)}</td></tr>)}</tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2>Exportar</h2>
        <p className="hint">Descarga los datos de la elección seleccionada o una imagen de su tarjeta Tauler.</p>
        <div className="row">
          <a className="btn" href={"/api/export?formato=csv" + q}>CSV</a>
          <a className="btn" href={"/api/export?formato=xlsx" + q}>Excel</a>
          <button type="button" className="ghost btn" onClick={savePng} disabled={!stats.total}>Imagen PNG</button>
        </div>
        <p className="hint" role="status">{msg}</p>
      </section>
    </>
  );
}
