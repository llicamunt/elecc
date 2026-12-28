import { useCallback, useEffect, useMemo, useState } from "react";
import { useHash, useJSON } from "./hooks.js";
import Tauler from "./Tauler.jsx";
import Stats from "./Stats.jsx";
import Admin from "./Admin.jsx";
import Icon from "./Icons.jsx";

const NAV = [
  { label: null, items: [["tauler", "Tauler", "dash"], ["estadistiques", "Estadístiques", "chart"]] },
  { label: "Gestión", items: [["dades", "Dades", "db"]] },
];
const KEYS = NAV.flatMap(g => g.items.map(i => i[0]));

export default function App() {
  const [rev, setRev] = useState(0);
  const reload = useCallback(() => setRev(r => r + 1), []);
  const route = useHash("tauler");
  const active = KEYS.includes(route) ? route : "tauler";

  // Estado compartido: elección activa (Tauler) y tipo por defecto de la evolución (Estadístiques).
  const [tipo, setTipo] = useState("");
  const [eleccion, setEleccion] = useState("");
  const [etipo, setEtipo] = useState("generales");
  const { data: raw, error } = useJSON("/api/elecciones", rev);
  const { data: rawParties } = useJSON("/api/partidos", rev);
  const parties = useMemo(() => rawParties || [], [rawParties]);
  const colors = useMemo(() => new Map(parties.filter(p => p.color).map(p => [p.nombre, p.color])), [parties]);
  const list = useMemo(
    () => [...(raw || [])].sort((a, b) => (b.anio ?? -1) - (a.anio ?? -1) || a.eleccion.localeCompare(b.eleccion)),
    [raw]); // la más reciente primero: es la elección por defecto
  const visibles = useMemo(() => list.filter(e => !tipo || e.tipo === tipo), [list, tipo]);
  useEffect(() => {
    if (!visibles.some(e => e.eleccion === eleccion)) setEleccion(visibles[0]?.eleccion ?? "");
  }, [visibles, eleccion]);
  const curTipo = list.find(e => e.eleccion === eleccion)?.tipo;
  useEffect(() => { if (curTipo) setEtipo(curTipo); }, [curTipo]);

  // Los módulos permanecen montados (solo se ocultan) para conservar filtros y selecciones.
  return (
    <div className="shell">
      <aside className="side">
        <div className="brand"><span className="logo"><Icon name="chart" /></span><span>Elecciones</span></div>
        <nav aria-label="Principal">
          {NAV.map(g => (
            <div key={g.label || "main"} className="navgrp" role="group" aria-label={g.label || undefined}>
              {g.label && <div className="navlbl" aria-hidden="true">{g.label}</div>}
              {g.items.map(([k, l, ic]) => (
                <a key={k} href={"#" + k} aria-current={active === k ? "page" : undefined}>
                  <span className="ico"><Icon name={ic} /></span>{l}
                </a>
              ))}
            </div>
          ))}
        </nav>
        <div className="help">
          <span className="ico2"><Icon name="star" /></span>
          <b>Formato de carga</b>
          <small>CSV o Excel con las columnas elecciones, partido político y votos.</small>
          <a className="btn white" href="#dades">Importar / Exportar</a>
        </div>
      </aside>
      <main>
        <p className="hint" role="status">{error}</p>
        <div hidden={active !== "tauler"}>
          <Tauler colors={colors} list={list} visibles={visibles} tipo={tipo} onTipo={setTipo} eleccion={eleccion} onEleccion={setEleccion} rev={rev} />
        </div>
        <div hidden={active !== "estadistiques"}><Stats colors={colors} list={list} defTipo={curTipo || "generales"} etipo={etipo} onEtipo={setEtipo} rev={rev} /></div>
        <div hidden={active !== "dades"}><Admin parties={parties} onChange={reload} /></div>
      </main>
    </div>
  );
}
