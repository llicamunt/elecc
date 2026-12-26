import { useEffect, useMemo, useState } from "react";
import { useJSON } from "./hooks.js";
import { fmt, pc, TIPOS } from "./util.js";
import Icon from "./Icons.jsx";
import Arc from "./Arc.jsx";
import Compare from "./Compare.jsx";
import Evolution from "./Evolution.jsx";

const EMPTY = { total: 0, partidos: [] };

export default function Stats({ rev }) {
  const [tipo, setTipo] = useState("");
  const [eleccion, setEleccion] = useState("");
  const [etipo, setEtipo] = useState("generales");

  const { data: raw, error: e1 } = useJSON("/api/elecciones", rev);
  const list = useMemo(() => raw || [], [raw]);
  const visibles = useMemo(() => list.filter(e => !tipo || e.tipo === tipo), [list, tipo]);
  useEffect(() => {
    if (!visibles.some(e => e.eleccion === eleccion)) setEleccion(visibles[0]?.eleccion ?? "");
  }, [visibles, eleccion]);

  const curTipo = list.find(e => e.eleccion === eleccion)?.tipo;
  useEffect(() => { if (curTipo) setEtipo(curTipo); }, [curTipo]); // evolución sigue al tipo de la elección activa

  const { data: st, error: e2 } = useJSON(eleccion ? "/api/stats?eleccion=" + encodeURIComponent(eleccion) : null, rev);
  const stats = eleccion && st ? st : EMPTY;
  const w = stats.partidos[0];
  const q = eleccion ? "&eleccion=" + encodeURIComponent(eleccion) : "";

  return (
    <>
      <header><p className="crumb">Elecciones / Estadístiques</p><h1>Estadístiques</h1><p>Explora, compara y exporta resultados por elección y partido.</p></header>
      <p className="hint" role="status">{e1 || e2}</p>

      <section className="card filters">
        <select aria-label="Tipo" value={tipo} onChange={e => setTipo(e.target.value)}>
          <option value="">Todos los tipos</option>
          {TIPOS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select aria-label="Elección" value={eleccion} onChange={e => setEleccion(e.target.value)}>
          {visibles.map(e => <option key={e.eleccion} value={e.eleccion}>{e.eleccion}</option>)}
        </select>
        <span className="sp" />
        <a className="btn" href={"/api/export?formato=csv" + q}>CSV</a>
        <a className="btn" href={"/api/export?formato=xlsx" + q}>Excel</a>
      </section>

      <section className="kpis">
        <div className="card kpi"><div><small>Votos</small><b>{fmt(stats.total)}</b></div><span className="kico"><Icon name="check" /></span></div>
        <div className="card kpi"><div><small>Partidos</small><b>{fmt(stats.partidos.length)}</b></div><span className="kico"><Icon name="flag" /></span></div>
        <div className="card kpi"><div><small>Más votado</small><b>{w ? `${w.partido} (${pc(w.pct)})` : "—"}</b></div><span className="kico"><Icon name="trophy" /></span></div>
      </section>

      <section className="card">
        <h2>Reparto de votos</h2>
        <Arc parts={stats.partidos} empty={list.length ? "Sin votos en esta elección." : "Aún no hay datos. Carga un CSV o Excel en «Cargar datos y alias»."} />
        <div className="scroll">
          <table>
            <thead><tr><th>Partido</th><th>Votos</th><th>%</th></tr></thead>
            <tbody>{stats.partidos.map(p => <tr key={p.partido}><td>{p.partido}</td><td>{fmt(p.votos)}</td><td>{pc(p.pct)}</td></tr>)}</tbody>
          </table>
        </div>
      </section>

      <Compare list={list} />
      <Evolution tipo={etipo} onTipo={setEtipo} rev={rev} />
    </>
  );
}
