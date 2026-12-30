# AI Character Creator Guide — Blocky Character Studio 3D v1.0 (Level 1)

Dokumen ini menjadi panduan resmi agar **model AI atau coding agent mana pun** (Antigravity, OpenCode, Claude Code, Codex, Gemini, dll.) bisa membuat, memvalidasi, dan memasang karakter 3D Blocky secara instan, konsisten, dan 100% bebas halusinasi opsi.

---

## Prinsip Kerja (Level 1)
1. **Karakter = JSON (~2 KB):** AI tidak perlu mengklik UI browser atau membuat mesh 3D dari nol. Cukup buat objek JSON sesuai kontrak [character.schema.json](./character.schema.json).
2. **Satu Sumber Kebenaran:** Semua enum, batas angka morph, palet warna, preset, dan 9 socket diambil langsung dari `js/config.js` melalui CLI tanpa dependensi `blocky-cli.js`.
3. **Alur Cepat AI → Preview Studio → Three.js / Blender:**
   - Cek katalog opsi: `node blocky-cli.js catalog`
   - Buat + validasi + simpan ke cast episode: `node blocky-cli.js create ... --cast cast/episode-cast.json`
   - Validasi file JSON mana pun: `node blocky-cli.js validate cast/episode-cast.json`
   - Buka link `#cfg=...` hasil output CLI di browser (`http://127.0.0.1:4173/#cfg=...`) untuk pratinjau/poles manual atau ekspor `.GLB` Blender.

---

## Daftar Perintah `blocky-cli.js`

```bash
# 1. Lihat seluruh katalog opsi valid (atau --json untuk output terstruktur)
node blocky-cli.js catalog
node blocky-cli.js catalog --json

# 2. Buat karakter baru + langsung validasi + simpan ke episode-cast.json
node blocky-cli.js create \
  --name "Pak RT" \
  --face senyum \
  --set "heightScale=1.04,widthScale=1.08,skin=#c67d53,facialHair=kumis,hat=peci,hatColor=#18181b,hatAccent=#f59e0b,costume=batik,shirt=#7c2d12,patternColor=#f59e0b,hpStyle=none,bottomStyle=sarung,pants=#1e293b,shoeStyle=sandal,rightProp=senter,anim=talk_1" \
  --cast cast/episode-cast.json

# 3. Buat karakter dari file JSON atau stdin (paling cocok untuk AI!)
node blocky-cli.js create --from-json spec.json --cast cast/episode-cast.json --slug dokter-gigi --json

# 4. Pasang prop .GLB custom (buatan Blender) pada salah satu dari 9 socket
node blocky-cli.js create \
  --name "Juara Lomba" \
  --preset original12 \
  --attach "socket=rightHand,glb=props/piala.glb,name=Piala Emas,scale=1.1,pos=0:0.1:0,rotDeg=0:0:0" \
  --cast cast/episode-cast.json

# 5. Validasi ketat + lint konflik visual
node blocky-cli.js validate cast/episode-cast.json

# 6. Daftar semua karakter di episode-cast.json + link preview Studio
node blocky-cli.js cast-list cast/episode-cast.json

# 7. Hasilkan link preview Studio atau cuplikan kode Three.js
node blocky-cli.js link cast/episode-cast.json --slug pak-rt
node blocky-cli.js snippet cast/episode-cast.json --slug pak-rt

# 8. Sinkronkan ulang character.schema.json jika js/config.js ditambah fitur baru
node blocky-cli.js sync-schema
```

---

## Aturan Desain Karakter Berkualitas (Checklist AI)
- **Pilih Preset Dasar Terdekat Dulu:** Gunakan `--preset` (`original12`, `host_edukasi`, `hijab_siswa`, `dokter_pro`, `cyber_gamer`, `astronot_space`, `street_skater`, `bapak_proyek`) agar palet dan proporsi langsung harmonis, lalu ubah field yang berbeda saja.
- **Jangan Tabrakkan Aksesori:**
  - Jika `hijab !== "none"`: biarkan `hat: "none"` (kecuali `mahkota`/`wisuda`/`baret`/`ikat_kepala`/`penyihir`) dan `neckAcc: "none"` (kecuali `hijab === "turban"` yang membiarkan leher terbuka).
  - Jika `hijab` + `outerLayer` terbuka (`blazer`/`flanel`/`jas_lab`/`kardigan`/`puffer`/`trench`/`kimono`): `bergo`, `pashmina`, `segi_empat`, dan `sport` otomatis rapi masuk ke dalam kerah (*tucked-in*).
  - Jika `hat === "helm_motor"`: kacamata, masker, dan headphone otomatis disembunyikan.
  - Jika karakter bukan atlet/gamer: matikan headphone default dengan `hpStyle: "none"` dan kosongkan nomor jersey dengan `num: ""`, `showBackPrint: false`.
- **Prop Custom di Luar Katalog (`attachments`):**
  - 9 socket resmi: `rightHand`, `leftHand`, `headTop`, `face`, `neck`, `chest`, `back`, `waist`, `overhead`.
  - Di proyek video Three.js, muat prop eksternal otomatis dengan:
    ```js
    const actor = BlockyStudio.createBlockyActor(THREE, castData.cast['pak-rt']);
    scene.add(actor.root);
    await actor.loadAttachments(castData.cast['pak-rt'].attachments, { baseUrl: './' });
    ```
- **Kontras Warna:** Gunakan warna dari `SWATCHES` di `catalog` atau kombinasikan warna terang & gelap (misal baju terang + celana gelap + sepatu netral) agar karakter terbaca jelas di video Three.js maupun render Blender.
