import { useEffect, useState } from "react";
import { useJSON } from "./hooks.js";
import { fmt, pc, TIPOS } from "./util.js";

export default function Compare({ list }) {
  const [ctipo, setCtipo] = useState("");
  const [chosen, setChosen] = useState([]);
  const [info, setInfo] = useState("");
  useEffect(() => setChosen(c => {
    const n = c.filter(x => list.some(e => e.eleccion === x));
    return n.length === c.length ? c : n;
  }), [list]);

  const valid = chosen.length >= 2 && chosen.length <= 6;
  const { data, error } = useJSON(valid ? "/api/comparar?" + chosen.map(x => "e=" + encodeURIComponent(x)).join("&") : null);
  useEffect(() => setInfo(""), [data]);
  const toggle = v => setChosen(c => c.includes(v) ? c.filter(x => x !== v) : [...c, v]);
  const msg = valid ? error : `Selecciona entre 2 y 6 elecciones (${chosen.length} marcadas).`;
  const shown = valid ? data : null;
  const max = shown ? Math.max(1, ...shown.partidos.flatMap(p => Object.values(p.valores).map(v => v.pct))) : 1;

  return (
    <section className="card">
      <h2>Comparar elecciones</h2>
      <p className="hint">Porcentaje sobre el total de cada elección (2 a 6).</p>
      <select aria-label="Filtrar por tipo" value={ctipo} onChange={e => setCtipo(e.target.value)}>
        <option value="">Todos los tipos</option>
        {TIPOS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <div className="pick">
        {list.filter(e => !ctipo || e.tipo === ctipo).map(e => (
          <label key={e.eleccion}>
            <input type="checkbox" checked={chosen.includes(e.eleccion)} onChange={() => toggle(e.eleccion)} />{e.eleccion}
          </label>
        ))}
      </div>
      {shown && (
        <>
          <div className="legend">
            {shown.elecciones.map((e, k) => <span key={e.eleccion}><i className={"c" + k} />{e.eleccion} ({fmt(e.total)})</span>)}
          </div>
          <div className="chart">
            <div className="cmp">
              {shown.partidos.map(p => (
                <div className="grp" key={p.partido}>
                  <div className="cols">
                    {shown.elecciones.map((e, k) => {
                      const v = p.valores[e.eleccion], val = v ? v.pct : 0;
                      const txt = `${p.partido} · ${e.eleccion}: ${pc(val)}` + (v ? ` · ${fmt(v.votos)} votos` : "");
                      return (
                        <div className="col" key={e.eleccion} tabIndex={0} onClick={() => setInfo(txt)} onFocus={() => setInfo(txt)}>
                          <small>{shown.elecciones.length <= 3 ? pc(val) : ""}</small>
                          <i className={"c" + k} style={{ height: (val / max * 85) + "%" }} title={txt} />
                        </div>
                      );
                    })}
                  </div>
                  <span className="lbl">{p.partido}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
      <p className="hint" role="status">{info}</p>
      <p className="hint" role="status">{msg}</p>
    </section>
  );
}
