import io, os, re, secrets, sqlite3, unicodedata
from contextlib import closing
import pandas as pd
from fastapi import FastAPI, File, Header, HTTPException, Query, UploadFile
from fastapi.responses import StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

DB = os.getenv("DB_PATH", "/data/elecciones.db")
TOKEN = os.getenv("ADMIN_TOKEN", "")
MAX_BYTES, MAX_ROWS = 10 * 1024 * 1024, 200_000
TIPOS = {"municipales", "generales", "senado", "europeas", "autonomicas"}
ALIAS = {"eleccion": "eleccion", "elecciones": "eleccion", "partido": "partido",
         "partidopolitico": "partido", "votos": "votos"}

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)


@app.middleware("http")
async def security_headers(request, call_next):
    r = await call_next(request)
    r.headers.update({
        "Content-Security-Policy": "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
        "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer",
        "X-Frame-Options": "DENY", "Cache-Control": "no-store"})
    return r


def norm(s):
    return unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode().lower().strip()

def key(s):
    return re.sub(r"[^a-z]", "", norm(s))

YEAR = re.compile(r"\b(?:19|20)\d{2}\b")

def anio(e):
    m = YEAR.search(str(e))
    return int(m.group()) if m else None

DEFAULT_COLORS = [("PP", "#1d84ce"), ("PSC", "#e30613"), ("ERC", "#ffb232"), ("Podem", "#6a2e68"), ("Junts", "#20c0b2")]

def db():
    c = sqlite3.connect(DB)
    c.execute("""CREATE TABLE IF NOT EXISTS resultados(id INTEGER PRIMARY KEY,
        eleccion TEXT NOT NULL, tipo TEXT NOT NULL, partido TEXT NOT NULL,
        votos INTEGER NOT NULL CHECK(votos>=0))""")
    c.execute("CREATE TABLE IF NOT EXISTS alias(clave TEXT PRIMARY KEY, partido TEXT NOT NULL)")
    c.execute("CREATE INDEX IF NOT EXISTS ix_el ON resultados(eleccion)")
    if not c.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='partidos'").fetchone():
        c.execute("CREATE TABLE IF NOT EXISTS partidos(nombre TEXT PRIMARY KEY, color TEXT NOT NULL)")
        c.executemany("INSERT OR IGNORE INTO partidos VALUES(?,?)", DEFAULT_COLORS)
        c.commit()
    if "anio" not in [r[1] for r in c.execute("PRAGMA table_info(resultados)")]:  # migración
        c.execute("ALTER TABLE resultados ADD COLUMN anio INTEGER")
        for (e,) in c.execute("SELECT DISTINCT eleccion FROM resultados").fetchall():
            c.execute("UPDATE resultados SET anio=? WHERE eleccion=?", (anio(e), e))
        c.commit()
    return c

def auth(t):  # falla cerrado si ADMIN_TOKEN no está definido
    if not TOKEN or not secrets.compare_digest(t.encode(), TOKEN.encode()):
        raise HTTPException(401, "Token inválido")

def safe(v):  # mitiga CSV/Excel formula injection
    return "'" + v if isinstance(v, str) and v and v[0] in "=+-@\t\r" else v


@app.post("/api/upload")
async def upload(file: UploadFile = File(...),
                 modo: str = Query("append", pattern="^(append|replace)$"),
                 x_token: str = Header("")):
    auth(x_token)
    data = await file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "Archivo > 10 MB")
    name = (file.filename or "").lower()
    try:
        if name.endswith(".csv"):
            try:
                df = pd.read_csv(io.BytesIO(data), sep=None, engine="python",
                                 encoding="utf-8-sig", nrows=MAX_ROWS)
            except UnicodeDecodeError:
                df = pd.read_csv(io.BytesIO(data), sep=None, engine="python",
                                 encoding="latin-1", nrows=MAX_ROWS)
        elif name.endswith(".xlsx"):
            df = pd.read_excel(io.BytesIO(data), engine="openpyxl", nrows=MAX_ROWS)
        else:
            raise HTTPException(415, "Solo .csv o .xlsx")
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(400, "Archivo ilegible")
    df.columns = [ALIAS.get(key(c), key(c)) for c in df.columns]
    if not {"eleccion", "partido", "votos"} <= set(df.columns):
        raise HTTPException(400, "Columnas requeridas: elecciones, partido político, votos")
    df = df[["eleccion", "partido", "votos"]].dropna()
    n0 = len(df)
    df["votos"] = pd.to_numeric(df["votos"], errors="coerce")
    df["eleccion"] = df["eleccion"].astype(str).str.strip().str[:80]
    df["partido"] = df["partido"].astype(str).str.strip().str[:120]
    with closing(db()) as c:
        amap = dict(c.execute("SELECT clave,partido FROM alias"))
    df["partido"] = df["partido"].map(lambda x: amap.get(norm(x), x))  # normaliza siglas/coaliciones
    df["tipo"] = df["eleccion"].map(lambda e: (norm(e).split() or [""])[0])
    df["anio"] = df["eleccion"].map(anio)
    ok = df["votos"].notna() & (df["votos"] >= 0) & df["tipo"].isin(TIPOS) & (df["partido"] != "")
    df = df[ok]
    rows = [(r.eleccion, r.tipo, r.partido, int(r.votos), None if pd.isna(r.anio) else int(r.anio)) for r in df.itertuples()]
    with closing(db()) as c, c:
        if modo == "replace":
            c.execute("DELETE FROM resultados")
        c.executemany("INSERT INTO resultados(eleccion,tipo,partido,votos,anio) VALUES(?,?,?,?,?)", rows)
    return {"insertadas": len(rows), "rechazadas": n0 - len(rows)}


@app.get("/api/elecciones")
def elecciones():
    with closing(db()) as c:
        rs = c.execute("SELECT eleccion,tipo,MAX(anio),SUM(votos) FROM resultados GROUP BY eleccion,tipo ORDER BY MAX(anio) IS NULL, MAX(anio) DESC, eleccion").fetchall()
    return [{"eleccion": e, "tipo": t, "anio": a, "votos": v} for e, t, a, v in rs]


@app.get("/api/stats")
def stats(eleccion: str = Query(..., max_length=80)):
    with closing(db()) as c:
        rs = c.execute("SELECT partido,SUM(votos) v FROM resultados WHERE eleccion=? GROUP BY partido ORDER BY v DESC", (eleccion,)).fetchall()
    total = sum(v for _, v in rs)
    return {"eleccion": eleccion, "total": total,
            "partidos": [{"partido": p, "votos": v, "pct": round(v * 100 / total, 2) if total else 0} for p, v in rs]}


@app.get("/api/export")
def export(formato: str = Query("csv", pattern="^(csv|xlsx)$"),
           eleccion: str | None = Query(None, max_length=80)):
    q, p = "SELECT eleccion AS elecciones, partido AS 'partido político', votos FROM resultados", ()
    if eleccion:
        q, p = q + " WHERE eleccion=?", (eleccion,)
    with closing(db()) as c:
        df = pd.read_sql_query(q + " ORDER BY eleccion, votos DESC", c, params=p)
    for col in ("elecciones", "partido político"):
        df[col] = df[col].map(safe)
    buf = io.BytesIO()
    if formato == "xlsx":
        with pd.ExcelWriter(buf, engine="openpyxl") as w:
            df.to_excel(w, index=False, sheet_name="resultados")  # 1ª hoja: reimportable
            if not eleccion:  # exportación completa: añade configuración
                with closing(db()) as c:
                    for hoja, sql in (("partidos", "SELECT nombre,color FROM partidos ORDER BY nombre"),
                                      ("alias", "SELECT clave AS alias,partido FROM alias ORDER BY partido,clave")):
                        pd.read_sql_query(sql, c).map(safe).to_excel(w, index=False, sheet_name=hoja)
        mt = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    else:
        buf.write(df.to_csv(index=False).encode("utf-8-sig"))
        mt = "text/csv"
    buf.seek(0)
    return StreamingResponse(buf, media_type=mt,
        headers={"Content-Disposition": f'attachment; filename="resultados.{formato}"'})


@app.delete("/api/data")
def purge(x_token: str = Header("")):
    auth(x_token)
    with closing(db()) as c, c:
        c.execute("DELETE FROM resultados")
    return {"ok": True}


@app.get("/api/comparar")
def comparar(e: list[str] = Query(..., min_length=2, max_length=2)):
    if any(len(x) > 80 for x in e):
        raise HTTPException(422, "Nombre de elección demasiado largo")
    e = list(dict.fromkeys(e))
    if len(e) != 2:
        raise HTTPException(422, "Selecciona 2 elecciones distintas")
    with closing(db()) as c:
        if len(c.execute("SELECT DISTINCT tipo FROM resultados WHERE eleccion IN (?,?)", e).fetchall()) > 1:
            raise HTTPException(422, "Solo se pueden comparar elecciones del mismo tipo")
    with closing(db()) as c:
        rs = c.execute(f"SELECT eleccion,partido,SUM(votos) FROM resultados WHERE eleccion IN ({','.join('?' * len(e))}) GROUP BY eleccion,partido", e).fetchall()
    tot, par = {}, {}
    for el, p, v in rs:
        tot[el] = tot.get(el, 0) + v
        par.setdefault(p, {})[el] = v
    out = [{"partido": p, "valores": {el: {"votos": v, "pct": round(v * 100 / tot[el], 2)} for el, v in d.items()},
            "suma": sum(d.values())} for p, d in par.items()]
    out.sort(key=lambda x: -x["suma"])
    return {"elecciones": [{"eleccion": el, "total": tot.get(el, 0)} for el in e], "partidos": out[:200]}


@app.get("/api/evolucion")
def evolucion(tipo: str = Query(..., pattern="^(municipales|generales|senado|europeas|autonomicas)$")):
    # últimas 10 elecciones del tipo (por año más reciente)
    q = """SELECT anio,partido,SUM(votos) FROM resultados WHERE tipo=? AND anio IS NOT NULL AND eleccion IN
           (SELECT eleccion FROM resultados WHERE tipo=? AND anio IS NOT NULL
            GROUP BY eleccion ORDER BY MAX(anio) DESC, eleccion DESC LIMIT 10)
           GROUP BY anio,partido"""
    with closing(db()) as c:
        rs = c.execute(q, (tipo, tipo)).fetchall()
    tot, par = {}, {}
    for a, p, v in rs:
        tot[a] = tot.get(a, 0) + v
        par.setdefault(p, []).append((a, v))
    top = sorted(par, key=lambda p: -sum(v for _, v in par[p]))[:200]  # tope de seguridad
    return {"tipo": tipo, "anios": sorted(tot),
            "series": [{"partido": p, "puntos": [{"anio": a, "pct": round(v * 100 / tot[a], 2)} for a, v in sorted(par[p])]} for p in top]}


class Partido(BaseModel):
    nombre: str = Field(min_length=1, max_length=120)
    color: str = Field(pattern=r"^#[0-9a-fA-F]{6}$")
    anterior: str | None = Field(default=None, max_length=120)  # para renombrar


@app.get("/api/partidos")
def partidos_list():
    with closing(db()) as c:
        col = dict(c.execute("SELECT nombre,color FROM partidos"))
        votos = dict(c.execute("SELECT partido,SUM(votos) FROM resultados GROUP BY partido"))
    return [{"nombre": n, "color": col.get(n), "votos": votos.get(n, 0)} for n in sorted(set(col) | set(votos), key=str.casefold)]


@app.put("/api/partidos")
def partidos_put(p: Partido, x_token: str = Header("")):
    auth(x_token)
    nombre = p.nombre.strip()
    if not nombre:
        raise HTTPException(422, "Nombre vacío")
    with closing(db()) as c, c:
        if p.anterior and p.anterior != nombre:  # renombra (o fusiona) votos y alias
            c.execute("UPDATE resultados SET partido=? WHERE partido=?", (nombre, p.anterior))
            c.execute("UPDATE alias SET partido=? WHERE partido=?", (nombre, p.anterior))
            c.execute("DELETE FROM partidos WHERE nombre=?", (p.anterior,))
        c.execute("INSERT OR REPLACE INTO partidos VALUES(?,?)", (nombre, p.color.lower()))
    return {"ok": True}


@app.delete("/api/partidos")
def partidos_del(nombre: str = Query(..., max_length=120), x_token: str = Header("")):
    auth(x_token)
    with closing(db()) as c, c:  # solo quita la configuración; no borra votos
        c.execute("DELETE FROM partidos WHERE nombre=?", (nombre,))
    return {"ok": True}


class Alias(BaseModel):
    alias: str = Field(min_length=1, max_length=120)
    partido: str = Field(min_length=1, max_length=120)


@app.get("/api/alias")
def alias_list():
    with closing(db()) as c:
        return [{"alias": a, "partido": p} for a, p in c.execute("SELECT clave,partido FROM alias ORDER BY partido,clave")]


@app.put("/api/alias")
def alias_put(a: Alias, x_token: str = Header("")):
    auth(x_token)
    k, canon = norm(a.alias), a.partido.strip()
    with closing(db()) as c, c:
        c.execute("INSERT OR REPLACE INTO alias VALUES(?,?)", (k, canon))
        for (o,) in c.execute("SELECT DISTINCT partido FROM resultados").fetchall():
            if norm(o) == k and o != canon:  # reescribe datos ya cargados
                c.execute("UPDATE resultados SET partido=? WHERE partido=?", (canon, o))
    return {"ok": True}


@app.delete("/api/alias")
def alias_del(alias: str = Query(..., max_length=120), x_token: str = Header("")):
    auth(x_token)
    with closing(db()) as c, c:
        c.execute("DELETE FROM alias WHERE clave=?", (norm(alias),))
    return {"ok": True}


app.mount("/", StaticFiles(directory="static", html=True), name="static")
