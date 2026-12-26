import { useCallback, useState } from "react";
import { useHash } from "./hooks.js";
import Stats from "./Stats.jsx";
import Admin from "./Admin.jsx";
import Icon from "./Icons.jsx";

const NAV = [
  { label: null, items: [["estadistiques", "Estadístiques", "chart"]] },
  { label: "Gestión", items: [["dades", "Datos", "db"]] },
];
const KEYS = NAV.flatMap(g => g.items.map(i => i[0]));

export default function App() {
  const [rev, setRev] = useState(0);
  const reload = useCallback(() => setRev(r => r + 1), []);
  const route = useHash("estadistiques");
  const active = KEYS.includes(route) ? route : "estadistiques";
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
          <a className="btn white" href="#dades">Cargar datos</a>
        </div>
      </aside>
      <main>
        <div hidden={active !== "estadistiques"}><Stats rev={rev} /></div>
        <div hidden={active !== "dades"}><Admin onChange={reload} /></div>
      </main>
    </div>
  );
}
