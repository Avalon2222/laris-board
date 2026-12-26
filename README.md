# Laris Board

**Every order, every channel, one screen.**

Dashboard penjualan untuk brand yang berjualan di banyak tempat sekaligus. Omzet, produk terlaris, dan stok yang menipis dari lima channel terbaca dalam satu layar, lengkap dengan ringkasan otomatis yang menjelaskan arti angkanya.

**Live demo: [laris.adfastones.com](https://laris.adfastones.com)**

![Laris Board: ringkasan penjualan Tiga Lesung](docs/screenshots/01-ringkasan.png)

> **Concept project.** Laris Board dibuat oleh [ADFA STONES](https://adfastones.com) sebagai contoh layanan data dashboard. Tiga Lesung, brand sambal dan camilan dari Solo yang tampil di sini, bukan brand sungguhan, dan seluruh pesanannya fiktif.

## 🇬🇧 In English

Laris Board is a sales dashboard for a brand that sells in many places at once: Shopee, Tokopedia, TikTok Shop, WhatsApp and its own website. It answers the three questions a small business owner asks every day: how much did we sell, which products carry the business, and what is about to run out.

It is a concept project by [ADFA STONES](https://adfastones.com). The brand, Tiga Lesung, is fictional and so is every order. The data is generated in the browser from today's date, so the dashboard always looks alive without a server or a database. Switch to English with the `EN` button, or open [the English view](https://laris.adfastones.com/?lang=en) directly.

## Masalah yang dijawab

Pemilik brand online biasanya menutup hari dengan membuka empat dashboard marketplace, menyalin angka ke spreadsheet, lalu menebak stok mana yang harus diproduksi lagi. Laris Board merangkum pekerjaan itu:

| Pertanyaan pemilik bisnis | Jawaban di dashboard |
| --- | --- |
| Berapa omzet kita, dan naik atau turun? | Empat angka utama dengan perbandingan ke periode sebelumnya |
| Channel mana yang paling menghasilkan? | Omzet, porsi, pertumbuhan, dan margin per channel setelah biaya platform |
| Produk apa yang paling laris? | Peringkat produk menurut omzet atau unit, dengan margin dan tren |
| Stok apa yang hampir habis? | Perkiraan hari sampai habis, dibandingkan dengan lama restok |
| Kapan pembeli paling ramai? | Peta jam ramai per hari dan per jam |
| Jadi, apa yang harus saya lakukan? | "Yang perlu Anda tahu": empat kalimat ringkas yang ditulis otomatis dari data |

## Fitur

- **Rentang waktu dan filter channel** yang berlaku untuk seluruh halaman. Pilihan tersimpan di URL, jadi tampilan yang sama bisa dibagikan lewat tautan.
- **Hari ini secara live.** Pesanan bertambah mengikuti jam sebenarnya (WIB) dan dibandingkan dengan kemarin sampai jam yang sama.
- **Tren omzet** melawan periode sebelumnya, atau dipecah per channel. Setiap grafik punya tampilan tabel.
- **Promo tanggal kembar** (10.10, 11.11, 12.12) ditandai langsung di grafik.
- **Peringatan stok** yang membedakan "menipis" dari "akan habis sebelum restok tiba", dengan saran jumlah restok dan tombol untuk menyalin daftarnya.
- **Tabel pesanan** dengan pencarian, filter status, dan ekspor CSV.
- **Dua bahasa** (Indonesia dan Inggris), **tema terang dan gelap**, dan nyaman dipakai di HP.

| Hari ini, tema gelap | Tampilan HP |
| --- | --- |
| ![Tampilan hari ini dengan tema gelap](docs/screenshots/02-hari-ini-gelap.png) | ![Tampilan di HP](docs/screenshots/04-mobile.png) |

Tangkapan layar satu halaman penuh ada di [docs/screenshots/03-halaman-penuh.png](docs/screenshots/03-halaman-penuh.png).

## Dari mana datanya

Tidak ada server dan tidak ada database. Setiap hari dibangkitkan dari tanggalnya sendiri dengan generator acak berbenih (seeded), sehingga tanggal yang sama selalu menghasilkan pesanan yang sama dan "hari ini" selalu mengikuti tanggal sebenarnya.

Pola yang ditanamkan ke dalam data dibuat mirip toko sungguhan:

- akhir pekan dan masa gajian lebih ramai, tanggal kembar melonjak di marketplace;
- TikTok Shop ramai pada jam live malam, WhatsApp ramai pada jam kerja;
- pembeli WhatsApp dan website lebih sering kembali dan belanja lebih banyak per pesanan;
- hampers naik musiman di bulan Desember;
- stok dihitung dari jadwal restok tiap produk dikurangi penjualan sejak restok terakhir.

Pada proyek nyata, bagian ini diganti dengan data yang ditarik otomatis dari marketplace, WhatsApp, dan website pemilik bisnis. Tampilan dan perhitungannya tetap sama.

## Stack

- React 19 dan TypeScript, dibangun dengan Vite
- Grafik SVG buatan sendiri, tanpa pustaka chart
- CSS biasa dengan design token, font di-host sendiri
- Tanpa tracker, tanpa cookie, dengan Content Security Policy yang ketat
- Deploy di Vercel

## Menjalankan di komputer sendiri

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # tes data, analitik, dan teks
npm run typecheck
npm run build
```

Butuh Node.js 22 atau lebih baru.

## Struktur

```
src/
  data/catalog.ts      produk, channel, dan kota
  data/generate.ts     pembangkit pesanan dari tanggal
  lib/analytics.ts     periode, ringkasan, dan laporan stok
  lib/insights.ts      kalimat "Yang perlu Anda tahu"
  lib/format.ts        rupiah, persen, dan tanggal dalam dua bahasa
  lib/i18n.ts          seluruh teks antarmuka
  components/          grafik dan kartu dashboard
tests/                 tes untuk data, analitik, format, dan teks
```

## Lisensi

Hak cipta dilindungi, bukan open source. Lihat [LICENSE](LICENSE).
