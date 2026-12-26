# --- 1) build del frontend (React + Vite) ---
FROM node:20-alpine AS ui
WORKDIR /ui
COPY frontend/package*.json ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi
COPY frontend/ .
RUN npm run build

# --- 2) runtime Python (FastAPI sirve API + estáticos) ---
FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
RUN useradd -r -u 10001 -s /usr/sbin/nologin app && mkdir /data && chown app /data
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app/ .
COPY --from=ui /ui/dist ./static
# permisos legibles para el usuario no root, sin escritura (independiente de los permisos del host)
RUN chmod -R a=rX /app
USER app
EXPOSE 8000
CMD ["uvicorn","main:app","--host","0.0.0.0","--port","8000","--no-server-header"]
