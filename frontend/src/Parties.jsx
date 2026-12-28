import { useEffect, useState } from "react";
import { api } from "./api.js";
import { color, fmt } from "./util.js";

function Row({ p, index, onSave, onRemove }) {
  const [nombre, setNombre] = useState(p.nombre);
  const [col, setCol] = useState(p.color || "#888888");
  useEffect(() => { setNombre(p.nombre); setCol(p.color || (color(index).startsWith("#") ? color(index) : "#888888")); }, [p, index]);
  return (
    <form className="party" onSubmit={e => { e.preventDefault(); onSave(p.nombre, nombre.trim(), col); }}>
      <input type="color" aria-label={"Color de " + p.nombre} value={col} onChange={e => setCol(e.target.value)} />
      <input aria-label={"Nombre de " + p.nombre} value={nombre} maxLength={120} required onChange={e => setNombre(e.target.value)} />
      <small>{fmt(p.votos)} votos</small>
      <button>Guardar</button>
      <button type="button" className="ghost" onClick={() => onRemove(p)}>Quitar</button>
    </form>
  );
}

export default function Parties({ parties, token, onToken, onChange }) {
  const [nombre, setNombre] = useState("");
  const [col, setCol] = useState("#2563eb");
  const [msg, setMsg] = useState("");
  const headers = { "X-Token": token };

  async function save(anterior, nuevo, c) {
    if (!nuevo) return false;
    if (anterior !== nuevo && parties.some(p => p.nombre === nuevo) && !window.confirm(`«${nuevo}» ya existe. ¿Fusionar ambos partidos?`)) return false;
    try {
      await api("/api/partidos", { method: "PUT", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ nombre: nuevo, color: c, anterior }) });
      setMsg(`Guardado: ${nuevo}`); onChange(); return true;
    } catch (e) { setMsg(e.message); return false; }
  }
  async function remove(p) {
    if (!window.confirm(p.votos ? `¿Quitar el color de «${p.nombre}»? Sus votos no se borran.` : `¿Quitar «${p.nombre}»?`)) return;
    try { await api("/api/partidos?nombre=" + encodeURIComponent(p.nombre), { method: "DELETE", headers }); setMsg("Actualizado."); onChange(); }
    catch (e) { setMsg(e.message); }
  }
  async function add(ev) {
    ev.preventDefault();
    const n = nombre.trim();
    if (parties.some(p => p.nombre === n)) { setMsg("Ese partido ya existe: edítalo en la lista."); return; }
    if (await save(null, n, col)) setNombre("");
  }

  return (
    <section className="card">
      <h2>Partits</h2>
      <p className="hint">Gestiona nombres y colores. Los colores se aplican a todos los gráficos.</p>
      <input type="password" aria-label="Token de administración (partits)" placeholder="Token admin" autoComplete="off" value={token} onChange={e => onToken(e.target.value)} />
      {parties.map((p, i) => <Row key={p.nombre} p={p} index={i} onSave={save} onRemove={remove} />)}
      <form className="party" onSubmit={add}>
        <input type="color" aria-label="Color del nuevo partido" value={col} onChange={e => setCol(e.target.value)} />
        <input aria-label="Nombre del nuevo partido" placeholder="Nuevo partido" value={nombre} maxLength={120} required onChange={e => setNombre(e.target.value)} />
        <button>Añadir</button>
      </form>
      <p className="hint" role="status">{msg}</p>
    </section>
  );
}
