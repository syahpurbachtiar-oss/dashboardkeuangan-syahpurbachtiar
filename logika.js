// Perhitungan murni, tanpa tampilan, supaya bisa dites: node --test
'use strict';
const Logika = (() => {
const KATEGORI = { // urutan menentukan prioritas pencocokan
  'Investasi': 'investasi saham reksadana emas antam deposito tabungan crypto kripto bitcoin triv indodax ajaib bareksa',
  'Cicilan': 'cicilan angsuran kredit kpr paylater pinjaman hutang utang leasing',
  'Tagihan': 'listrik pln token air pdam pam internet wifi indihome pulsa kuota paket iuran ipl sewa kontrakan kos bpjs pajak asuransi netflix spotify youtube langganan gas',
  'Anak': 'anak sekolah spp susu popok pampers les mainan buku',
  'Kesehatan': 'obat dokter apotek klinik sakit herbal vitamin periksa',
  'Transport': 'bensin pertamax pertalite parkir tol ojek gojek grab gocar goride maxim krl kereta busway transjakarta mrt lrt bus angkot servis bengkel oli ban motor mobil transport ongkos kendaraan carwash wash',
  'Belanja rumah': 'belanja sayur beras minyak telur galon sembako toko hypermart superindo madura sabun deterjen alfamart indomaret pasar supermarket bulanan',
  'Makan': 'makan sarapan siang malam kopi nasi ayam bakso mie warteg jajan snack minum es roti martabak sate resto restoran solaria cafe kafe gofood grabfood shopeefood warung kedai kantin warkop rm food coffee coffe cappuccino capucinno kitchen chicken burger dimsum kue sop soto gorengan bubur pecel lele bakar',
  'Belanja pribadi': 'baju sepatu celana tas shopee tokopedia lazada tiktok skincare kosmetik hp laptop charger cukur handphone salon barbershop',
  'Hiburan': 'nonton bioskop game topup liburan hotel wisata rekreasi rokok bowling timezone',
  'Keluarga dan sedekah': 'ortu istri suami adik kakak sedekah infaq infak zakat donasi kondangan sumbangan arisan'
};
const NAMA = [...Object.keys(KATEGORI), 'Lainnya'];
const PETA = Object.entries(KATEGORI).map(([k, v]) => [k, new Set(v.split(' '))]);
const rapi = s => String(s ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
function kategori(ket, ubahan = {}) {
  const k = rapi(ket); if (Object.hasOwn(ubahan, k)) return ubahan[k];
  const cari = t => { const kata = t.split(/[^a-z0-9]+/); return PETA.find(([, s]) => kata.some(w => s.has(w)))?.[0]; };
  return cari(k.split(' - ')[0]) || cari(k) || 'Lainnya'; // "makan - Rumah X": kata di depan tanda hubung didahulukan
}
const kunciBulan = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const geserBulan = (b, n) => { const [y, m] = b.split('-').map(Number); return kunciBulan(new Date(y, m - 1 + n, 1)); };
const jumlahHari = b => { const [y, m] = b.split('-').map(Number); return new Date(y, m, 0).getDate(); };

// data mentah dari Google Sheet: { type, category, amount, timestamp }
function olah(mentah, ubahan) {
  return mentah.map((x, i) => {
    const d = new Date(x.timestamp), sah = x.timestamp && !isNaN(d);
    return { i, masuk: x.type === 'Income', ket: String(x.category ?? ''), n: parseFloat(x.amount) || 0, d: sah ? d : null, b: sah ? kunciBulan(d) : '', k: x.type === 'Income' ? 'Pemasukan' : kategori(x.category, ubahan) };
  }).filter(x => x.masuk || mentah[x.i].type === 'Expense');
}
function ringkas(T, b, kini) {
  const h = jumlahHari(b), harian = Array(h).fill(0), kat = {}; let masuk = 0, keluar = 0, awal = 0, tanpaTanggal = 0;
  for (const t of T) {
    const v = t.masuk ? t.n : -t.n;
    if (!t.d) { tanpaTanggal += v; continue; }
    if (t.b < b) awal += v;
    if (t.b !== b) continue;
    if (t.masuk) masuk += t.n; else { keluar += t.n; harian[t.d.getDate() - 1] += t.n; kat[t.k] = (kat[t.k] || 0) + t.n; }
  }
  awal += tanpaTanggal;
  const ini = b === kunciBulan(kini), saldo = awal + masuk - keluar, tersedia = awal + masuk;
  return { b, h, harian, kat, masuk, keluar, awal, saldo, ini, hariKe: ini ? kini.getDate() : h, sisaHari: ini ? h - kini.getDate() + 1 : 0, persen: tersedia > 0 ? Math.max(0, Math.min(1, saldo / tersedia)) : 0 };
}
const tengah = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
// pengeluaran yang muncul kira-kira sebulan sekali dengan jumlah mirip, minimal 3 dari 5 bulan terakhir
function rutin(T, kini) {
  const b0 = kunciBulan(kini), dari = geserBulan(b0, -4), g = {};
  for (const t of T) if (!t.masuk && t.d && t.b >= dari && t.b <= b0) (g[rapi(t.ket)] ??= []).push(t);
  return Object.values(g).flatMap(a => {
    const bulan = new Set(a.map(t => t.b)), n = tengah(a.map(t => t.n));
    if (bulan.size < 3 || a.length > bulan.size * 1.3 || a.some(t => Math.abs(t.n - n) > n * .3) || (!bulan.has(b0) && !bulan.has(geserBulan(b0, -1)))) return [];
    return [{ ket: a.at(-1).ket, n, tgl: Math.min(jumlahHari(b0), Math.round(tengah(a.map(t => t.d.getDate())))), sudah: bulan.has(b0) }];
  }).sort((x, y) => x.tgl - y.tgl);
}
// uang bulan ini yang belum terpakai, dikurangi tagihan rutin yang belum dibayar, dibagi sisa hari
function amanPerHari(r, daftarRutin) {
  if (!r.ini) return null; const t = daftarRutin.filter(x => !x.sudah).reduce((s, x) => s + x.n, 0);
  return { n: Math.max(0, Math.floor((r.masuk - r.keluar - t) / r.sisaHari / 1000) * 1000), tagihan: t };
}

const SATU = { nol: 0, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10, sebelas: 11, seratus: 100 };
const KALI = { ribu: 1e3, rb: 1e3, juta: 1e6, jt: 1e6, miliar: 1e9 };
// "pengeluaran bensin 1 juta 500 ribu" -> { masuk:false, n:1500000, ket:'bensin' }
function ucapan(teks) {
  let s = ' ' + rapi(teks).replace(/rp\.?\s*/g, ' ').replace(/(\d)(rb|ribu|jt|juta)\b/g, '$1 $2') + ' ';
  const masuk = /\b(pemasukan|masuk|gaji|terima|dapat)\b/.test(s) && !/\bpengeluaran\b/.test(s);
  let total = 0, ratus = 0, ada = false; const sisa = [];
  for (const w of s.trim().split(/\s+/)) {
    let v = null;
    if (/^\d{1,3}(\.\d{3})+$/.test(w)) v = +w.replace(/\./g, ''); else if (/^\d+([.,]\d+)?$/.test(w)) v = +w.replace(',', '.'); else if (Object.hasOwn(SATU, w)) v = SATU[w];
    if (v !== null) { ratus += v; ada = true; }
    else if (w === 'setengah') { ratus += .5; ada = true; }
    else if (w === 'seribu') { total += 1000; ada = true; }
    else if (w === 'sejuta') { total += 1e6; ada = true; }
    else if (w === 'belas' && ada) ratus += 10;
    else if (w === 'puluh' && ada) ratus = ratus - ratus % 10 + ratus % 10 * 10;
    else if (w === 'ratus' && ada) ratus *= 100;
    else if (KALI[w] && ada) { total += ratus * KALI[w]; ratus = 0; }
    else if (!/^(pemasukan|pengeluaran|rupiah|sebesar|masuk|keluar)$/.test(w)) sisa.push(w);
  }
  return { masuk, n: Math.round(total + ratus), ket: sisa.join(' ') };
}
return { NAMA, rapi, kategori, kunciBulan, geserBulan, jumlahHari, olah, ringkas, rutin, amanPerHari, ucapan, tengah };
})();
if (typeof module !== 'undefined') module.exports = Logika;
