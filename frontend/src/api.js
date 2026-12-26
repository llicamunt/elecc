export async function api(url, opt) {
  let r;
  try { r = await fetch(url, opt); } catch { throw new Error("Sin conexión con el servidor"); }
  if (!r.ok) {
    let m = r.statusText || "Error " + r.status;
    try { const d = (await r.json()).detail; m = typeof d === "string" ? d : Array.isArray(d) ? "Datos no válidos" : m; } catch { /* sin cuerpo JSON */ }
    throw new Error(m);
  }
  return r;
}
export const getJSON = async (url, opt) => (await api(url, opt)).json();
