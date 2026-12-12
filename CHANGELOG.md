# Changelog

## [v2.5.0] — 2026-12-13

### ✨ Fitur Baru
- **Jendela Settings bergaya macOS (`SettingsModal.tsx`):**
  - 9 kategori lengkap (*General*, *Pages*, *Appearance*, *Music Player*, *Timer*, *AI Chat Assistant*, *Calendar*, *Shelf*, *About*) dilengkapi pencarian real-time di sidebar, navigasi *Back/Forward*, logo Widgnot di halaman *About*, serta dukungan tombol `Esc`.
  - Pengaturan *Appearance* mendukung tema **Dark** & **Light** secara langsung (*Classic*), toggle *Subtle Notch Border*, serta preview *Glass Effect (Soon Update)*.
  - Pengaturan *Timer* untuk mengelola preset aktivitas (**Focus time** & **Break time**) dengan ikon duotone baru, stepper `±1 min`, tombol hapus merah, serta form *Quick Add Custom Activity*.
- **Dukungan Penuh Light Mode di Seluruh Widget & Status Idle/Minimize:**
  - Seluruh token warna, stroke, teks, dan ikon diadaptasi sesuai desain Figma Light Mode (`Navbar`, `BatteryRing`, `EqBars`, `Music`, `Bluetooth`, `AI Chat Assistant`, `Note`, `Calendar`, `Timer`, `Todo`, `Drag Once`, `IdlePill`, `TimerMinimize`, dan `TimerSquirclePill`).
- **Indikator Pager Hover-to-Icons (`Pager.tsx`):**
  - Saat kursor diarahkan ke titik-titik paginasi di bagian bawah notch, indikator otomatis berubah mulus menjadi deretan ikon widget + tombol **Settings** di posisi paling kanan.
  - Navigasi panah kiri/kanan kini menghormati halaman yang disembunyikan dari *Settings > Pages*.
- **Struktur Baru Widget Timer dengan Dropdown Preset (`TimerWidget.tsx`):**
  - Menambahkan dropdown preset di samping tombol *Start/Pause* yang langsung memuat seluruh daftar aktivitas dari *Settings > Timer* lengkap dengan ikon *Focus time* / *Break time*.

### 🛠 Masalah yang Diselesaikan (*Solved*)
- **Window Settings dan Dropdown Timer tidak bisa diklik di aplikasi Tauri terinstal (terutama setelah mengganti tema ke Light Mode):**
  - Mengaktifkan `pointer-events: auto` pada `.settings-backdrop`, `.settings-win`, dan `.timer-dd__menu` di dalam `.desktop-overlay`, serta menjaga mode interaktif penuh pada `Island.tsx` selama Settings atau dropdown sedang terbuka agar tidak kalah oleh *hit-testing click-through* Rust.
- **Ikon & teks putih tidak terbaca saat Light Mode:**
  - Mengubah ikon `Stopwatch`, `PenSquare`, `Circle`, `Bolt`, teks editor `Note`, bubble asisten `AI`, serta tampilan *idle/minimize* Timer agar otomatis kontras di Light Mode.

## [v2.4-beta] — 2026-12-03

### ✨ Fitur Baru
- **Synced Lyrics (Lirik Tersinkron Realtime) pada Play Music:**
  - Mendukung lirik tersinkron otomatis dari **LRCLIB** untuk musik yang diputar di **Spotify**, **YouTube Music**, browser, maupun media player lainnya (`src/lib/lyrics.ts`).
  - Menambahkan **segmented mode switcher** (`Headphones` | `Lyrics`) sesuai desain Figma `5:2927`, `244:2743`, dan `5:2933` (tombol lirik nonaktif sebelum ada musik yang diputar).
  - Tampilan lirik dengan header mini cover (`36×36`, klik untuk play/pause), durasi berjalan, *fade mask* halus atas-bawah, teks aktif `19px` bold yang *auto-tracking* konsisten di tengah viewport, serta otomatis kembali ke baris aktif setelah 2 detik berhenti scroll manual.
- **Akurasi Posisi Waktu Windows SMTC:**
  - Menyempurnakan `src-tauri/scripts/get-media.ps1` (kompensasi `LastUpdatedTime`) dan memperhalus ticker `useMusic` menjadi `250ms` agar sorotan lirik selalu tepat mengikuti vokal lagu.

## [v2.3.0] — 2026-11-22

### 🛠 Masalah yang Diselesaikan (*Solved*)
- **AI Record Meeting tidak merekam suara Google Meet / rapat:**
  - Mengganti pendekatan lama berbasis `webkitSpeechRecognition` (yang tidak didukung di WebView2 Windows dan tidak menangkap suara sistem) dengan perekaman **Windows WASAPI Loopback + Mikrofon** secara native di backend Rust (`src-tauri/src/audio_capture.rs`).
  - Kini seluruh suara peserta Google Meet, Zoom, Teams, atau speaker/headset sekaligus suara mikrofon pengguna direkam dan digabung ke WAV 16 kHz mono, lalu ditranskripsikan secara realtime oleh Gemini (native audio input) atau OpenAI Whisper dengan timestamp `[MM:SS]`.
  - Menghapus teks placeholder palsu, menambahkan deteksi keheningan otomatis, indikator level suara pada titik merah rekam, serta peringatan jika API Key AI belum diisi.
- **Penyusunan Otomatis Poin-Poin Penting Rapat oleh AI (Bukan Sekadar Transkrip Mentah):**
  - Mengubah alur setelah merekam rapat agar AI otomatis mengolah rekaman menjadi **Poin-Poin Penting Rapat** yang terstruktur (*Ringkasan Konteks*, *Poin Pembahasan*, *Keputusan & Kesimpulan*, serta *Action Items* / *Tindak Lanjut*), alih-alih hanya menampilkan transkrip mentah per baris waktu.
  - Menghapus kata pengisi (*filler words*), menjembatani kalimat yang terpotong antar segmen, dan menonjolkan data krusial seperti nama orang, angka, dan tenggat waktu.
  - Tampilan widget kini langsung menampilkan hasil ringkasan poin penting lengkap dengan tautan *accordion* untuk melihat transkrip mentah jika sewaktu-waktu dibutuhkan.
  - Dokumen Word (`.docx`) hasil ekspor kini rapi dan profesional dengan format *heading* & *bold* asli, berfokus langsung pada intisari rapat.
- **Halaman selalu kembali ke Music saat dibuka ulang:**
  - Menambahkan persistensi `page` pada `useUI` (`src/store/ui.ts`) dan menghapus paksa reset ke `music` saat membuka ulang island dari pill, shortcut `Alt+W`, maupun status bar (`Island.tsx`, `App.tsx`, `DesktopShell.tsx`). Kini island otomatis membuka fitur terakhir yang sebelumnya ditutup (kecuali saat recording meeting atau timer sedang aktif).
- **Bug tampilan Music Widget (judul memanjang & tombol player hilang):**
  - Mengembalikan `min-width: 0` dan `overflow: hidden` pada `.music__top` agar judul/artis panjang terpotong rapi dengan ellipsis (`...`) dan tombol Bluetooth tetap terlihat di sisi kanan.
  - Menyesuaikan padding vertikal serta `flex: none` pada wrapper `Pager` sehingga tombol kontrol player (`Prev`, `Play/Pause`, `Next`) tampil utuh dan tidak terpotong.
  - Menghapus badge *"Otomatis sinkron YouTube & Spotify"* dari tampilan Music kosong agar lebih bersih sesuai desain Figma.
- **Area mati tidak bisa diklik di sekitar Idle Pill:**
  - Memperketat padding hit-testing di `src-tauri/src/lib.rs` agar area di luar kapsul pill 84×84 px 100% *click-through*.
- **Kartu menumpuk vertikal pada tampilan maximize "Drag once, paste later":**
  - Memisahkan wrapper scroll vertikal dari elemen CSS Grid di `src/components/widgets/DropWidget.tsx` serta menetapkan `rowGap: 12` = `columnGap: 12` dengan `gridAutoRows: 'max-content'` agar kartu `1:1` tidak terkompresi/menumpuk saat mencapai $\ge 3$ baris.

### ✨ Fitur Baru
- **AI Meeting Recording, Ringkasan Eksekutif & Ekspor `.docx`** (Figma `212:2537`, `207:2418`, `211:2532`, `155:2352`).
- **Dynamic Music Bottom Glow Gradient** yang tersinkronisasi dengan warna dominan cover lagu (Figma `5:2927`).
- **Update Ikon Kamera Video** pada idle pill recording (Figma `219:2343`).
