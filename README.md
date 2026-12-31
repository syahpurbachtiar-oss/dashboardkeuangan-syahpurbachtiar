# Dashboard Keuangan

Situs statis tanpa proses build. Coba di komputer: `python3 -m http.server`, lalu buka http://localhost:8000.

- `index.html`: isi dan gaya
- `logika.js`: perhitungan (saldo, kategori otomatis, tagihan rutin, pembaca suara). Tes: `node --test`
- `aplikasi.js`: tampilan, ambil dan kirim data ke Google Sheet lewat Apps Script
- `pemandangan.js`, `gambar/`: sawah 3D di halaman depan. Air menggenang sesuai sisa uang bulan itu
- `huruf/`: Mona Sans (lisensi OFL)

Kategori yang diubah, batas belanja, dan target tabungan disimpan di browser (localStorage), belum di Google Sheet.
