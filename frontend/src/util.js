export const fmt = n => n.toLocaleString("es-ES");
export const pc = n => n.toLocaleString("es-ES", { maximumFractionDigits: 2 }) + "%";
const PAL = ["#2563eb", "#f59e0b", "#10b981", "#ef4444", "#8b5cf6", "#14b8a6", "#ec4899", "#84cc16"];
export const color = k => PAL[k] || `hsl(${(k * 137.5) % 360} 62% 50%)`; // color único para cualquier nº de partidos
export const TIPOS = [["municipales", "Municipales"], ["generales", "Generales"], ["senado", "Senado"], ["europeas", "Europeas"], ["autonomicas", "Autonómicas"]];
