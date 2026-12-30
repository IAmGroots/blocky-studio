# Roadmap Pengembangan v1.1+ — Blocky Character Studio 3D

Rencana peningkatan inti untuk tahap produksi video Three.js & pipeline AI (disimpan untuk eksekusi bertahap sesuai kebutuhan produksi):

## 1. Transisi Animasi Halus (*Crossfade*) & *Upper-Body Layering* (Three.js)
- Tambahkan `actor.blendTo(nextAnim, durationSec)` menggunakan interpolasi *slerp* quaternion antar-pose agar perpindahan animasi (misal `walk` → `talk_1` → `shock`) mulus tanpa *cut* kaku.
- Tambahkan *upper-body animation override* (`actor.setUpperBodyAnim('point')` / `'scroll_phone'` / `'melambai'`) sehingga karakter bisa **berjalan sambil bicara, menunjuk, atau main HP** secara bersamaan.

## 2. Helper Ringan Ganti Ekspresi & Emote Real-Time (`actor.setExpression` / `actor.setEmote`)
- Tambahkan metode ringan di runtime `BlockyActor` (`actor.setExpression(presetName)`, `actor.setEmote(emoteName)`, `actor.setMouth(shape)`) yang hanya me-*redraw* kanvas wajah 2D tanpa memanggil ulang `applyConfig()` atau *rebake* AO.
- Memungkinkan perubahan ekspresi instan di tengah adegan video (misal senyum → kaget → keringat dingin → tertawa) di frame mana pun.

## 3. Lip-Sync Deterministik dari File Timestamp (Rhubarb JSON / `.srt` / Viseme Track)
- Tambahkan `actor.setVisemeTrack(track)` dan `actor.visemeAt(t)` untuk membaca output **Rhubarb Lip Sync JSON**, subtitle `.srt`, atau array `[{ start, end, viseme }]`.
- Menjamin sinkronisasi bibir 100% deterministik dan akurat untuk render video *offline* frame-by-frame (Puppeteer/WebGL/FFmpeg) dengan suara VO bahasa Indonesia.

## 4. Salinan Lokal Three.js (`vendor/`) — 100% Offline
- Unduh dan simpan `three.min.js`, `GLTFExporter.js`, dan `GLTFLoader.js` (r147) secara lokal ke folder `vendor/` dengan fallback yang rapi.
- Menghilangkan ketergantungan pada CDN eksternal sehingga Studio, ekspor `.GLB`, dan pipeline render video tetap jalan 100% offline.

## 5. Auto-Render Preview PNG di `blocky-cli.js` (*Visual Self-Check* AI)
- Tambahkan perintah `node blocky-cli.js render <file.json> --out preview.png` (memakai headless browser lokal ke Studio) untuk memotret karakter buatan AI secara otomatis (tampak depan + ¾).
- Memungkinkan AI memeriksa hasil visual 3D-nya sendiri (deteksi warna nabrak, aksesori menumpuk, atau proporsi kurang pas) sebelum diserahkan ke user.
