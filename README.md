<p align="center">
  <img src="build/icon.png" width="112" height="112" alt="Widgnot Logo" />
</p>

<h1 align="center">Widgnot</h1>

<p align="center">
  <b>Living Dynamic Island Widget</b> untuk Windows, macOS & Linux.<br />
  Ringan, <i>freely draggable</i>, dan siap membantu aktivitas harian langsung dari layar Anda.
</p>

<p align="center">
  <a href="https://github.com/yassardaffa1427-ai/widgnot/releases/latest">
    <img src="https://img.shields.io/github/v/release/yassardaffa1427-ai/widgnot?style=for-the-badge&color=0088ff&label=Download" alt="Download Latest Release" />
  </a>
  <img src="https://img.shields.io/badge/Windows-10%20%7C%2011-0078d7?style=for-the-badge&logo=windows&logoColor=white" alt="Windows" />
  <img src="https://img.shields.io/badge/macOS-Apple%20Silicon%20%26%20Intel-000000?style=for-the-badge&logo=apple&logoColor=white" alt="macOS" />
  <img src="https://img.shields.io/badge/Linux-AppImage%20%7C%20Deb-FCC624?style=for-the-badge&logo=linux&logoColor=black" alt="Linux" />
</p>

---

## ✨ Baru di v2.5.0

- **⚙️ Jendela Settings** — Atur tampilan, visibilitas halaman, preset timer, AI, dan preferensi lainnya dalam satu menu bergaya macOS.
- **☀️ Light Mode Penuh** — Tema terang menyeluruh di setiap widget, *idle pill*, dan tampilan *minimize*.
- **🧭 Hover-to-Icons Pager** — Arahkan kursor ke titik navigasi untuk langsung berpindah halaman atau membuka Settings.
- **⏱️ Timer Preset Dropdown** — Pilih aktivitas *Focus* atau *Break* langsung dari widget Timer sesuai preset di Settings.

> Rincian lengkap perubahan tersedia di [CHANGELOG.md](CHANGELOG.md).

---

## ✦ Fitur Utama

- **🎵 Music & Synced Lyrics** — Sinkron otomatis dengan Spotify, YouTube Music, dan media player lainnya lengkap dengan lirik realtime & gradien warna cover.
- **🎧 Bluetooth Earphones** — Pantau koneksi TWS/AirPods beserta persentase baterai L & R.
- **✨ AI Chat & Record Meeting** — Asisten AI multimodal (Gemini, OpenAI, Claude, Qwen) dengan perekaman rapat *system audio + mic*, ringkasan poin penting otomatis, dan ekspor `.docx`.
- **📝 Quick Notes** — Catatan cepat yang tersimpan otomatis.
- **📅 Calendar & Todo** — Kelola jadwal dan tugas harian lengkap dengan pengingat deadline dari maskot Widgnot.
- **⏱️ Focus Timer** — Timer *Focus* & *Break* dengan tampilan *minimize* dan *idle pill* interaktif.
- **📋 Drag Once, Paste Later** — Simpan sementara gambar atau teks lewat *drag & drop* maupun `Ctrl + V` agar siap ditempel kapan saja.

---

## 🖱️ Pintasan & Interaksi

| Aksi | Fungsi |
| --- | --- |
| **Klik Pill** | Buka Widgnot di halaman terakhir yang ditutup |
| **Drag Pill / Header** | Pindahkan posisi widget bebas di layar |
| **Hover Titik Bawah** | Tampilkan ikon navigasi cepat & Settings |
| **`Esc`** | Tutup panel kembali ke *idle pill* |
| **`Alt + W`** | Toggle buka/tutup Widgnot *(opsional)* |

---

## 📦 Unduh & Instal

Unduh rilis terbaru di **[GitHub Releases](https://github.com/yassardaffa1427-ai/widgnot/releases/latest)**:

- **Windows:** Jalankan `Widgnot_2.5.0_x64-setup.exe` (installer) atau `Widgnot 2.5.0.exe` (portable).
- **macOS:** Buka `.dmg` lalu geser **Widgnot** ke folder **Applications**.
- **Linux:** Gunakan `.AppImage` (universal) atau `.deb` (Ubuntu/Debian).

<details>
<summary>Panduan tambahan untuk macOS & Linux</summary>

**macOS (jika muncul peringatan Gatekeeper):**
Klik kanan **Widgnot** di folder **Applications** → pilih **Open**, atau jalankan di Terminal:
```bash
xattr -cr /Applications/Widgnot.app
```

**Linux:**
```bash
# AppImage
chmod +x Widgnot_*.AppImage && ./Widgnot_*.AppImage

# Debian / Ubuntu
sudo apt install ./widgnot_*.deb
```

</details>

---

<p align="center">
  Dibuat dengan React, Vite, Motion, Rust, dan Tauri v2.
</p>
