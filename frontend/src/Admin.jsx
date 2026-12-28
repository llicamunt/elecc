import { useRef, useState } from "react";
import { api, getJSON } from "./api.js";
import { fmt } from "./util.js";
import Parties from "./Parties.jsx";

// El token solo vive en memoria (estado de React); nunca se guarda en el navegador.
export default function Admin({ parties, onChange }) {
  const [token, setToken] = useState("");
  const [modo, setModo] = useState("append");
  const [alias, setAlias] = useState("");
  const [canon, setCanon] = useState("");
  const [msg, setMsg] = useState("");
  const [amsg, setAmsg] = useState("");
  const [busy, setBusy] = useState(false);
  const file = useRef(null);
  const hdr = { "X-Token": token };

  async function upload(ev) {
    ev.preventDefault();
    const f = file.current.files[0];
    if (!f) return;
    if (modo === "replace" && !window.confirm("Se reemplazarán todos los datos existentes. ¿Continuar?")) return;
    setBusy(true);
    try {
      const fd = new FormData(); fd.append("file", f);
      const r = await getJSON("/api/upload?modo=" + modo, { method: "POST", body: fd, headers: hdr });
      setMsg(`Insertadas: ${fmt(r.insertadas)} · Rechazadas: ${fmt(r.rechazadas)}`);
      file.current.value = ""; onChange();
    } catch (e) { setMsg(e.message); } finally { setBusy(false); }
  }
  async function purge() {
    if (!window.confirm("¿Borrar todos los datos?")) return;
    try { await api("/api/data", { method: "DELETE", headers: hdr }); setMsg("Datos borrados."); onChange(); }
    catch (e) { setMsg(e.message); }
  }
  async function saveAlias(ev) {
    ev.preventDefault(); setBusy(true);
    try {
      await api("/api/alias", { method: "PUT", headers: { ...hdr, "Content-Type": "application/json" }, body: JSON.stringify({ alias, partido: canon }) });
      setAmsg("Alias guardado y datos existentes actualizados."); setAlias(""); setCanon(""); onChange();
    } catch (e) { setAmsg(e.message); } finally { setBusy(false); }
  }

  return (
    <>
      <header><p className="crumb">Elecciones / Dades</p><h1>Dades</h1><p>Carga de resultados (CSV o Excel) y normalización de nombres de partido.</p></header>
      <Parties parties={parties} token={token} onToken={setToken} onChange={onChange} />
      <section className="card">
      <h2>Importar / Exportar</h2>
      <h3>Importar</h3>
      <form onSubmit={upload}>
        <input type="password" aria-label="Token de administración" placeholder="Token admin" autoComplete="off" required value={token} onChange={e => setToken(e.target.value)} />
        <input type="file" aria-label="Archivo CSV o XLSX" accept=".csv,.xlsx" required ref={file} />
        <select aria-label="Modo de carga" value={modo} onChange={e => setModo(e.target.value)}>
          <option value="append">Añadir</option><option value="replace">Reemplazar todo</option>
        </select>
        <div className="row"><button disabled={busy}>Subir</button><button type="button" className="ghost" onClick={purge}>Borrar todo</button></div>
        <p className="hint" role="status">{msg}</p>
      </form>
      <h3>Exportar toda la información</h3>
      <p className="hint">Todas las elecciones. El Excel incluye además las hojas de partidos y alias; el CSV, solo los resultados.</p>
      <div className="row">
        <a className="btn" href="/api/export?formato=xlsx">Excel completo</a>
        <a className="btn" href="/api/export?formato=csv">CSV completo</a>
      </div>
      </section>
      <section className="card">
      <h2>Alias de partido</h2>
      <form onSubmit={saveAlias}>
        <input aria-label="Alias" placeholder="Alias (ej. PP-Coalición)" maxLength={120} required value={alias} onChange={e => setAlias(e.target.value)} />
        <input aria-label="Nombre canónico" placeholder="Nombre canónico" maxLength={120} required value={canon} onChange={e => setCanon(e.target.value)} />
        <button disabled={busy}>Guardar alias</button>
        <p className="hint" role="status">{amsg}</p>
      </form>
      </section>
    </>
  );
}
