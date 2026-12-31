const { test } = require('node:test'), eq = require('node:assert').deepStrictEqual, L = require('../logika.js');
const t = (type, category, amount, y, m, d) => ({ type, category, amount, timestamp: new Date(y, m - 1, d, 12).toISOString() });
test('ucapan membaca jumlah uang', () => {
  for (const [s, n, ket, masuk] of [['pengeluaran bensin 50 ribu', 50000, 'bensin', false], ['makan siang 1,5 juta', 1500000, 'makan siang', false], ['sewa 1 juta 500 ribu', 1500000, 'sewa', false], ['pemasukan gaji Rp5.000.000', 5000000, 'gaji', true], ['kopi dua puluh lima ribu', 25000, 'kopi', false], ['parkir lima belas ribu', 15000, 'parkir', false], ['beras seratus dua puluh ribu', 120000, 'beras', false], ['listrik tiga ratus lima puluh ribu rupiah', 350000, 'listrik', false], ['kopi 25rb', 25000, 'kopi', false], ['halo', 0, 'halo', false]])
    eq(L.ucapan(s), { masuk, n, ket }, s);
});
test('kategori otomatis dan ubahan', () => {
  eq(L.kategori('Bensin motor'), 'Transport'); eq(L.kategori('Token listrik'), 'Tagihan'); eq(L.kategori('banyak hal'), 'Lainnya'); eq(L.kategori('Kopi', { kopi: 'Hiburan' }), 'Hiburan'); eq(L.kategori('makan - GRAB FOOD'), 'Makan'); eq(L.kategori('QRIS - Kedai Kopi'), 'Makan'); eq(L.kategori('belanja sembako - toko A'), 'Belanja rumah'); eq(L.kategori('constructor'), 'Lainnya');
});
test('ringkasan bulan membawa saldo bulan lalu', () => {
  const T = L.olah([t('Income', 'Gaji', 5000000, 2026, 11, 1), t('Expense', 'Makan', '1000000', 2026, 11, 5), t('Income', 'Gaji', 5000000, 2026, 12, 1), t('Expense', 'Bensin', 500000, 2026, 12, 3)]), r = L.ringkas(T, '2026-12', new Date(2026, 11, 22));
  eq([r.awal, r.masuk, r.keluar, r.saldo, r.sisaHari, r.persen, r.harian[2]], [4000000, 5000000, 500000, 8500000, 10, 8500000 / 9000000, 500000]);
  eq(L.amanPerHari(r, [{ n: 500000, sudah: false }, { n: 9, sudah: true }]), { n: 400000, tagihan: 500000 });
  const lalu = L.ringkas(T, '2026-11', new Date(2026, 11, 22)); eq([lalu.saldo, lalu.ini], [4000000, false]);
});
test('tagihan rutin', () => {
  const a = []; for (const m of [9, 10, 11]) a.push(t('Expense', 'Wifi', 350000, 2026, m, 10), t('Expense', 'Kopi', 20000, 2026, m, 2), t('Expense', 'Kopi', 20000, 2026, m, 9));
  eq(L.rutin(L.olah(a), new Date(2026, 11, 5)), [{ ket: 'Wifi', n: 350000, tgl: 10, sudah: false }]);
});
test('tanpa tanggal tetap dihitung di saldo, bulan melewati tahun', () => {
  const r = L.ringkas(L.olah([{ type: 'Income', category: 'x', amount: 100, timestamp: '' }]), '2027-01', new Date(2027, 0, 1)); eq(r.saldo, 100); eq(L.geserBulan('2027-01', -1), '2026-12');
});
