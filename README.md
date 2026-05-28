# Lentera — Bicara dengan Sejarah

Platform interaktif bertenaga AI untuk bercakap dengan tokoh-tokoh sejarah Indonesia. Dibangun dengan React + Vite + Google Gemini API.

**Fitur:** Gallery 7 tokoh · Chat 1-on-1 streaming · Mode Debat 6 ronde · Dark mode · Export transkrip

---

## Menjalankan Secara Lokal

```bash
cp .env.example .env
# Edit .env, isi VITE_GEMINI_API_KEY dengan API key kamu

npm install
npm run dev
```

---

## Deployment ke Google Cloud Run

### Prasyarat

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) terinstall
- [Google Cloud SDK](https://cloud.google.com/sdk/docs/install) (`gcloud`) terinstall dan sudah login
- Project GCP dengan Cloud Run API aktif dan billing enabled

```bash
gcloud auth login
gcloud config set project YOUR_PROJECT_ID
```

---

### Kenapa `VITE_GEMINI_API_KEY` harus jadi `--build-arg`, bukan env var Cloud Run?

Vite mem-*bundle* semua variabel bertanda `VITE_` ke dalam file JavaScript **saat proses build** (`npm run build`). Artinya nilai key di-*embed* langsung ke `dist/assets/index-*.js` — bukan dibaca saat aplikasi berjalan.

Konsekuensinya:
- `--set-env-vars` di Cloud Run **tidak berpengaruh** karena nginx hanya serve file statis, tidak ada Node.js yang membaca env var saat runtime.
- Key harus diberikan lewat `--build-arg` saat `docker build` supaya Vite bisa menyisipkannya ke bundle.
- Jika key berubah, image harus **di-rebuild** dari awal.

> ⚠️ Key yang ter-embed bisa dilihat lewat DevTools browser (Network tab atau Sources).
> Batasi izin key di [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials) menggunakan **API restrictions** dan **HTTP referrer restrictions**.

---

### Langkah 1 — Build Image Lokal

```bash
docker build \
  --build-arg VITE_GEMINI_API_KEY=AIza... \
  -t lentera \
  .
```

Verifikasi image berjalan dengan benar sebelum push:

```bash
docker run --rm -p 8080:8080 lentera
# Buka http://localhost:8080
```

---

### Langkah 2 — Push Image ke Artifact Registry

```bash
# Ganti nilai ini sesuai project kamu
PROJECT_ID=your-gcp-project-id
REGION=asia-southeast2
IMAGE=$REGION-docker.pkg.dev/$PROJECT_ID/lentera/app

# Autentikasi Docker ke Artifact Registry
gcloud auth configure-docker $REGION-docker.pkg.dev

# Build ulang dengan tag registry, lalu push
docker build \
  --build-arg VITE_GEMINI_API_KEY=AIza... \
  -t $IMAGE \
  .

docker push $IMAGE
```

> **Alternatif — Cloud Build** (build langsung di GCP, tidak perlu Docker lokal):
> ```bash
> gcloud builds submit \
>   --tag $IMAGE \
>   --build-arg VITE_GEMINI_API_KEY=AIza...
> ```

---

### Langkah 3 — Deploy ke Cloud Run

```bash
gcloud run deploy lentera \
  --image $IMAGE \
  --platform managed \
  --region $REGION \
  --port 8080 \
  --allow-unauthenticated \
  --memory 128Mi \
  --min-instances 0 \
  --max-instances 3
```

Setelah deploy selesai, `gcloud` akan mencetak URL publik seperti:
```
https://lentera-xxxxxxxx-as.a.run.app
```

---

### Update (deploy ulang setelah ada perubahan kode)

Karena key ter-embed di bundle, setiap update kode **atau** pergantian key perlu rebuild image:

```bash
docker build --build-arg VITE_GEMINI_API_KEY=AIza... -t $IMAGE . \
  && docker push $IMAGE \
  && gcloud run deploy lentera --image $IMAGE --region $REGION
```

---

## Stack

| Layer | Teknologi |
|---|---|
| Frontend | React 19 + TypeScript + Vite 8 |
| Styling | Tailwind CSS v4 |
| AI | Google Gemini API (`gemini-2.5-flash`) |
| Routing | React Router v7 |
| Serve (prod) | Nginx Alpine via Docker |
| Deployment | Google Cloud Run |
