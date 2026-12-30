# Blocky Character Studio 3D v1.0

Generator karakter 3D bergaya **Blocky Chibi-Tinggi** berbasis web (*zero-build*, tanpa `npm install`) yang dirancang khusus untuk **produksi video Three.js**, **pipeline Blender**, dan **pembuatan karakter otomatis oleh AI**.

---

## Fitur Utama

- **Rigging & Optimasi Video:** Rig **R15** (siku & lutut artikulasi) / **R6**, 3 tingkat **LOD** (*Video Ringan*, *Medium*, *High Hero*), serta 4 slider *Body Morph* dengan kaki selalu menapak presisi di `y = 0`.
- **Kustomisasi Lengkap (7 Tab, 98 Properti):**
  - **Tubuh & Wajah:** 4 bentuk kepala, 9 telinga/antena, 3 bentuk tangan, 12 preset ekspresi cepat, 12 mata (+ heterochromia), 6 alis, 12 mulut, 12 viseme lip-sync + tes audio VO, kosmetik, kumis/janggut, dan 9 emote wajah.
  - **Rambut, Hijab & Headwear:** 24 gaya rambut (*2-tone* & pegas gerak), 8 opsi hijab (termasuk mode *auto-tucked* rapi saat dipadukan jaket terbuka), serta 21 topi/helm.
  - **Outfit & Aksesori:** 6 atasan, 12 luaran berlapis, 12 kostum profesi/seragam, 9 pola kain, 9 ikon dada + upload logo PNG/SVG custom, 12 bawahan, 9 sepatu, 9 gaya headphone/audio, 9 kacamata, 9 aksesori leher, 6 pergelangan, 15 punggung/ekor pegas, 18 prop dua tangan (termasuk papan teks multi-baris), dan 12 VFX animasi di atas kepala.
- **Smart Prop Ergonomics & Anti-Clipping:** Pergelangan tangan otomatis menjaga posisi alami benda genggam (*upright* untuk piala/minuman/payung/papan teks, *pendulum* gravitasi untuk tote bag/koper) serta pembersihan otomatis antar-lapisan rambut, topi, hijab, dan jaket.
- **Studio Preview & Color Picker:** 6 shader (*Matte*, *Vinyl*, *Neon*, *Toon Outline*, *Clay*, *Voxel*), 4 lighting, 6 latar/panggung (*Green Screen*, *Transparan*, *Podium*), 8 preset karakter, mode *Lineup Cast*, serta HSV/HEX/Eyedropper Color Picker terintegrasi untuk seluruh 29 input warna.
- **9 Attachment Sockets & Pipeline Blender:** Node socket persisten (`rightHand`, `leftHand`, `headTop`, `face`, `neck`, `chest`, `back`, `waist`, `overhead`) untuk memasang prop `.GLB` custom di Three.js maupun Blender.
- **AI-Ready (Level 1):** Kontrak JSON resmi (`character.schema.json`), CLI validasi tanpa dependensi (`blocky-cli.js`), serta loader URL `#cfg=` secara langsung.

---

## Menjalankan Secara Lokal

Cukup sajikan folder ini menggunakan server HTTP statis (tanpa proses build):

```bash
# Opsi 1: Node.js
npx --yes http-server . -p 4173 -c-1

# Opsi 2: Python 3
python -m http.server 4173
```

Buka di browser: `http://127.0.0.1:4173/`

> Menggunakan Three.js `r147` (`three.min.js`, `GLTFExporter.js`, `GLTFLoader.js`) via jsDelivr CDN.

---

## Integrasi Video Three.js

Ekspor **`BlockyActor.bundle.js`** dan **`episode-cast.json`** (~2 KB per karakter) dari menu **Ekspor**, lalu jalankan secara deterministik di loop render video:

```js
const castData = await fetch('./cast/episode-cast.json').then((r) => r.json());
const cfg = castData.cast['pak-rt'];

const actor = BlockyStudio.createBlockyActor(THREE, cfg);
scene.add(actor.root);

// Opsional: muat prop .GLB custom pada 9 actor.sockets
await actor.loadAttachments(cfg.attachments, { baseUrl: './' });
actor.setAnimation(cfg.anim || 'idle');

// Evaluasi deterministik per-frame (30 FPS) — aman untuk render video offline
function renderFrame(frame) {
  const t = frame / 30;
  actor.lookAt(camera.position);
  actor.setViseme(BlockyStudio.syntheticSpeechViseme(t));
  actor.setTime(t);
  renderer.render(scene, camera);
}
```

---

## CLI & Workflow AI (`blocky-cli.js`)

Alat CLI tanpa dependensi (Node.js) dengan `js/config.js` sebagai satu sumber kebenaran (*Single Source of Truth*):

```bash
# Lihat seluruh katalog opsi valid
node blocky-cli.js catalog

# Buat, validasi, dan simpan karakter baru ke episode-cast.json
node blocky-cli.js create \
  --name "Pak RT" \
  --face senyum \
  --set "costume=batik,hat=peci,bottomStyle=sarung,hpStyle=none,anim=talk_1" \
  --cast cast/episode-cast.json

# Validasi ketat JSON karakter atau bundle cast
node blocky-cli.js validate cast/episode-cast.json

# Buat link preview instan (#cfg=...) atau cuplikan kode Three.js
node blocky-cli.js link cast/episode-cast.json --slug pak-rt
node blocky-cli.js snippet cast/episode-cast.json --slug pak-rt

# Sinkronkan ulang character.schema.json setelah mengubah js/config.js
node blocky-cli.js sync-schema
```

Detail lengkap aturan desain AI tersedia di [AI-CHARACTER-GUIDE.md](./AI-CHARACTER-GUIDE.md).

---

## Opsi Ekspor

| Format | Kegunaan |
| :--- | :--- |
| **`BlockyActor.bundle.js` + `episode-cast.json`** | Pipeline video Three.js real-time (ekspresi, kedip, `lookAt`, dan lip-sync tetap aktif). |
| **Model 3D `.GLB` (Blender-Ready)** | Node sendi (`Torso`, `Arm_L/R`, `Head`), material `Mat_*`, 9 Empty `Socket_*`, skala `1.60m`, pilihan A/T-Pose, dan klip animasi baked. |
| **Face Atlas `4×4` (`.PNG`) + Skrip `.py`** | Atlas 2048×2048 (16 ekspresi/viseme) + skrip Python otomatis untuk setup rig & driver ekspresi di Blender. |
| **Video `.WebM` (60 FPS) & `.PNG` (1×/2×)** | Klip animasi atau avatar/stiker dengan pilihan latar Transparan, Green Screen, atau Studio. |
| **JSON & Link `#cfg=`** | Simpan, bagikan, atau muat ulang konfigurasi karakter secara instan. |

---

## Struktur Proyek

```text
.
├── index.html                  # UI Studio 7-tab, viewport 3D, dialog ekspor & color popover
├── styles.css                  # Tema gelap/terang, grid presisi, dan komponen kontrol studio
├── blocky-cli.js               # CLI zero-dependency untuk pembuatan, validasi & sync schema
├── character.schema.json       # JSON Schema resmi (Draft 2020-12, 98 properti)
├── AI-CHARACTER-GUIDE.md       # Panduan resmi pembuatan karakter oleh model AI
├── ROADMAP.md                  # Rencana pengembangan lanjutan (v1.1+)
├── preview-stylized.html       # Halaman perbandingan proporsi tubuh referensi
├── cast/
│   └── episode-cast.json       # Contoh bundle multi-karakter siap pakai
├── .agents/skills/
│   └── blocky-character-creator/SKILL.md  # Skill agent untuk workflow AI
└── js/
    ├── config.js               # Skema default, ENUMS, palet warna, 8 preset & 8 pose dasar
    ├── geometry.js             # Generator bevel box proporsional & tekstur prosedural
    ├── face.js                 # Renderer Canvas 2D wajah, viseme, baju, decal, papan teks & atlas
    ├── animations.js           # 21 animasi deterministik, kedip otomatis & pemetaan lip-sync
    ├── BlockyActor.js          # Runtime aktor 3D Three.js, sockets, VFX & prop ergonomics
    ├── blenderHelper.js        # Generator skrip Python auto-rig & Face Atlas untuk Blender
    ├── studio.js               # Scene Three.js, kamera orbit, lighting, WebM/PNG/GLB exporter
    └── ui.js                   # Pengikat UI, undo/redo, color picker popover & penyimpanan cast
```
