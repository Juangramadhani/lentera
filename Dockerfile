# ─── Stage 1: Builder ────────────────────────────────────────────────────────
# Node Alpine dipakai untuk install deps dan jalankan `npm run build` Vite.
# Hasilnya hanya folder dist/ yang akan dibawa ke stage berikutnya.
FROM node:20-alpine AS builder

WORKDIR /app

# Copy manifest dulu untuk memanfaatkan Docker layer cache.
# Layer ini hanya di-rebuild kalau package.json atau package-lock.json berubah.
COPY package.json package-lock.json ./
RUN npm ci

# VITE_ prefix berarti variable ini di-embed ke bundle JS saat build time
# (bukan runtime). Kita terima lewat --build-arg dan teruskan ke process.env
# supaya Vite bisa membacanya saat `npm run build`.
ARG VITE_GEMINI_API_KEY
ENV VITE_GEMINI_API_KEY=$VITE_GEMINI_API_KEY

COPY . .
RUN npm run build

# ─── Stage 2: Runner ─────────────────────────────────────────────────────────
# Nginx Alpine (~25 MB) cukup untuk serve static files.
# Node.js tidak dibawa ke stage ini — image final jauh lebih kecil.
FROM nginx:alpine AS runner

# Timpa konfigurasi server default nginx dengan config kita (port 8080, SPA routing).
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Ambil hasil build dari stage builder saja — source code tidak ikut.
COPY --from=builder /app/dist /usr/share/nginx/html

# Cloud Run meneruskan traffic ke port 8080 secara default.
EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
