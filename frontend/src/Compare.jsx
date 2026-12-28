import { useMemo, useState } from "react";
import { useJSON } from "./hooks.js";
import { color, TIPOS } from "./util.js";
import DoubleArc from "./DoubleArc.jsx";

// Compara 2 elecciones del mismo tipo: arcos concéntricos, la más reciente por fuera.
export default function Compare({ colors, list, defTipo, rev }) {
  const [ctipo, setCtipo] = useState(null);
  const [chosen, setChosen] = useState(null); // null = las 2 más recientes del tipo
  const tipo = ctipo ?? defTipo;
  const options = list.filter(e => e.tipo === tipo); // ya ordenadas: la más reciente primero
  const sel = options.filter((e, n) => (chosen ? chosen.includes(e.eleccion) : n < 2)).map(e => e.eleccion);
  const url = sel.length === 2 ? "/api/comparar?" + sel.map(x => "e=" + encodeURIComponent(x)).join("&") : null;
  const { data, error } = useJSON(url, rev);

  const toggle = v => {
    setCtipo(tipo);
    setChosen(sel.includes(v) ? sel.filter(x => x !== v) : [...sel, v].slice(0, 2));
  };
  // El mismo partido conserva color y orden en los dos arcos.
  const arcs = useMemo(() => (data ? data.elecciones.map(e => ({
    eleccion: e.eleccion,
    parts: data.partidos.map((p, k) => ({ partido: p.partido, color: colors.get(p.partido) ?? color(k), ...p.valores[e.eleccion] })).filter(p => p.votos !== undefined),
  })) : []), [data, colors]);
  const fresh = url && arcs.every(a => sel.includes(a.eleccion));
  const msg = options.length < 2 ? "Se necesitan al menos 2 elecciones de este tipo."
    : sel.length < 2 ? `Selecciona 2 elecciones (${sel.length} marcadas).` : error;

  return (
    <section className="card">
      <h2>Comparar</h2>
      <p className="hint">2 elecciones del mismo tipo: la más reciente en el arco exterior y la anterior en el interior.</p>
      <select aria-label="Tipo a comparar" value={tipo} onChange={e => { setCtipo(e.target.value); setChosen(null); }}>
        {TIPOS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <div className="pick">
        {options.map(e => (
          <label key={e.eleccion}>
            <input type="checkbox" checked={sel.includes(e.eleccion)} disabled={sel.length >= 2 && !sel.includes(e.eleccion)}
              onChange={() => toggle(e.eleccion)} />{e.eleccion}
          </label>
        ))}
      </div>
      {sel.length === 2 && <p className="hint">Para cambiar, desmarca una elección y marca otra.</p>}
      {fresh && arcs.length === 2 && <DoubleArc arcs={arcs} />}
      <p className="hint" role="status">{msg}</p>
    </section>
  );
}
