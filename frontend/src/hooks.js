import { useEffect, useState } from "react";
import { getJSON } from "./api.js";

// GET JSON con cancelación: ignora respuestas obsoletas (sin condiciones de carrera).
export function useJSON(url, rev = 0) {
  const [s, setS] = useState({ data: null, error: "" });
  useEffect(() => {
    if (!url) { setS({ data: null, error: "" }); return undefined; }
    let off = false;
    getJSON(url).then(data => { if (!off) setS({ data, error: "" }); })
      .catch(e => { if (!off) setS({ data: null, error: e.message }); });
    return () => { off = true; };
  }, [url, rev]);
  return s;
}

// Ruta por hash (#nombre): sin dependencias de router.
export function useHash(def) {
  const read = () => (typeof location === "undefined" ? "" : location.hash.slice(1)) || def;
  const [h, setH] = useState(read);
  useEffect(() => {
    const f = () => setH(read());
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  return h;
}
