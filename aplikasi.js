'use strict';
{
const API = 'https://script.google.com/macros/s/AKfycbyz2GVcj7zpDwsYuGvF-quo2tRJIMNTTrqRoZv_F5nk6IIDJV15RUfhJ7VNfgrksLYfiA/exec';
const L = Logika, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const aman = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`); // isi sheet selalu dianggap teks, bukan HTML
const simpanan = { ambil(k, d) { try { return JSON.parse(localStorage.getItem('keu.' + k)) ?? d; } catch { return d; } }, taruh(k, v) { try { localStorage.setItem('keu.' + k, JSON.stringify(v)); } catch {} } };
const tenang = matchMedia('(prefers-reduced-motion:reduce)').matches;

let mentah = simpanan.ambil('data', null), diambil = simpanan.ambil('waktu', null), ubahan = simpanan.ambil('kategori', {}), batas = simpanan.ambil('batas', {}), target = simpanan.ambil('target', []), tutupAngka = simpanan.ambil('tutup', false);
let kini = new Date(), bulan = L.kunciBulan(kini), T = [], R = null, lalu = null, RUTIN = [], gagal = false, tampil = 60, saringKat = '';

const rp = n => tutupAngka ? 'Rp•••' : (n < 0 ? '\u2212' : '') + 'Rp' + Math.abs(Math.round(n)).toLocaleString('id-ID');
const singkat = n => tutupAngka ? '•••' : n >= 1e6 ? (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt' : Math.round(n / 1e3).toLocaleString('id-ID') + ' rb';
const tglB = (b, o) => { const [y, m] = b.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString('id-ID', o); };
const namaB = b => tglB(b, { month: 'long' }), pendekB = b => tglB(b, { month: 'short' });
const angka = el => +el.value.replace(/\D/g, '');
const ANAK = (d, l = '') => `<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/>${l}</svg>`;

// ---------- hitung ulang lalu gambar semua
function hitung() {
  kini = new Date(); T = L.olah(mentah || [], ubahan); R = L.ringkas(T, bulan, kini); lalu = L.ringkas(T, L.geserBulan(bulan, -1), kini); RUTIN = L.rutin(T, kini); gambar();
}
function gambar() {
  const b0 = L.kunciBulan(kini), awalB = T.reduce((a, t) => t.b && t.b < a ? t.b : a, b0);
  $$('[data-pilih]').forEach(p => { p.innerHTML = `<button type="button" data-g="-1" aria-label="Bulan sebelumnya" ${bulan <= awalB ? 'disabled' : ''}>${ANAK('M15 5l-7 7 7 7')}</button><b>${tglB(bulan, { month: 'long', year: 'numeric' })}</b><button type="button" data-g="1" aria-label="Bulan berikutnya" ${bulan >= b0 ? 'disabled' : ''}>${ANAK('M9 5l7 7-7 7')}</button><button type="button" data-tutup-angka aria-pressed="${tutupAngka}" aria-label="Sembunyikan angka">${tutupAngka ? ANAK('M4 4l16 16M9.5 5.4A10 10 0 0112 5c6 0 9.5 7 9.5 7a17 17 0 01-3 3.7M6 7.5A17 17 0 002.500 12S6 19 12 19a9.500 9.500 0 004-.9') : ANAK('M2.500 12S6 5 12 5s9.500 7 9.500 7-3.500 7-9.500 7-9.500-7-9.500-7z', '<circle cx="12" cy="12" r="3"/>')}</button>`; });
  const ada = !!mentah;
  $('#labelSaldo').textContent = R.ini ? 'Saldo sekarang' : `Saldo akhir ${namaB(bulan)}`;
  const s = $('#saldo'); s.textContent = ada ? rp(R.saldo) : gagal ? 'Rp\u2013' : 'Memuat'; s.style.setProperty('--n', s.textContent.length);
  const a = L.amanPerHari(R, RUTIN), akhir = `${R.h} ${namaB(bulan)}`;
  $('#aman').textContent = !ada ? (gagal ? 'Data belum bisa diambil. Periksa internet, lalu muat ulang.' : 'Mengambil catatan dari Google Sheet.') : a ? (a.n > 0 ? `Aman dipakai ${rp(a.n)} ${R.sisaHari > 1 ? `sehari sampai ${akhir}` : 'di hari terakhir bulan ini'}${a.tagihan ? `, setelah menyisihkan ${rp(a.tagihan)} untuk tagihan` : ''}.` : R.masuk ? `Uang masuk bulan ini sudah habis terpakai${a.tagihan ? ' atau disisihkan untuk tagihan' : ''}. Pengeluaran berikutnya memakai saldo lama.` : `Belum ada uang masuk di ${namaB(bulan)}. Sudah keluar ${rp(R.keluar)}.`) : `${namaB(bulan)} ditutup ${R.masuk >= R.keluar ? 'lebih' : 'kurang'} ${rp(Math.abs(R.masuk - R.keluar))}.`;
  $('#air').hidden = !ada; $('#air').textContent = `${Math.round(R.persen * 100)}% uang ${namaB(bulan)} masih ada`;
  Sawah.tuju(ada ? R.persen : 1);

  const simpan = R.masuk ? Math.round((1 - R.keluar / R.masuk) * 100) : null, dulu = v => lalu.masuk + lalu.keluar ? `${pendekB(lalu.b)}: ${rp(v)}` : '';
  $('#tiga').innerHTML = `<p><i style="background:var(--masuk)"></i>Masuk<b class="angka">${rp(R.masuk)}</b><span class="kecil">${dulu(lalu.masuk)}</span></p><p><i style="background:var(--keluar)"></i>Keluar<b class="angka">${rp(R.keluar)}</b><span class="kecil">${dulu(lalu.keluar)}</span></p><p>${simpan !== null && simpan < 0 ? 'Lebih boros dari pemasukan' : 'Tersimpan'}<b class="angka">${simpan === null ? '\u2013' : Math.abs(simpan) + '%'}</b><span class="kecil">${simpan === null ? 'Belum ada uang masuk' : 'dari uang masuk'}</span></p>`;
  gambarLaju(); gambarKategori(); gambarBatang(); gambarDaftar(); gambarRencana(); gambarStatus();
}
function gambarStatus() {
  const w = diambil && new Date(diambil).toLocaleString('id-ID', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  $('#status').textContent = gagal ? (mentah ? `Data terbaru belum bisa diambil. Ini data terakhir, ${w}.` : '') : w ? `Data Google Sheet per ${w}. Kategori, batas, dan target disimpan di perangkat ini.` : '';
}

// ---------- grafik laju: total keluar hari demi hari dibanding bulan lalu
let hariPilih = null;
const kumulatif = a => { let s = 0; return a.map(v => s += v); };
function gambarLaju() {
  const A = kumulatif(R.harian).slice(0, R.hariKe), B = kumulatif(lalu.harian), hari = R.hariKe, y0 = B[Math.min(hari, B.length) - 1] || 0, beda = R.keluar - y0, waktu = R.ini ? ' di tanggal yang sama' : '';
  $('#judulLaju').textContent = !R.keluar ? `Belum ada pengeluaran di ${namaB(bulan)}` : !lalu.keluar ? `Keluar ${rp(R.keluar)} selama ${hari} hari` : Math.abs(beda) < 1000 ? `Belanja sama dengan ${namaB(lalu.b)}${waktu}` : `${rp(Math.abs(beda))} lebih ${beda < 0 ? 'hemat' : 'boros'} dari ${namaB(lalu.b)}${waktu}`;
  const g = $('#grafik'), W = g.clientWidth, H = g.clientHeight; if (!W) return;
  const n = Math.max(R.h, lalu.h), top = Math.max(1, ...A, ...B) * 1.06, ki = 4, ka = 4, ba = 26, x = i => ki + (W - ki - ka) * i / (n - 1), y = v => H - ba - (H - ba - 18) * v / top;
  const garis = a => a.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const langkah = [1, 2, 2.5, 5, 10].map(k => k * 10 ** Math.floor(Math.log10(top / 3))).find(k => top / k <= 4), p = hariPilih === null ? hari - 1 : hariPilih;
  let h = ''; for (let v = langkah; v < top; v += langkah) h += `<path d="M0 ${y(v)}H${W}" stroke="#e2e7e0"/><text x="0" y="${y(v) - 6}">${singkat(v)}</text>`;
  h += [1, 8, 15, 22, n].map((d, i) => `<text x="${x(d - 1)}" y="${H - 4}" text-anchor="${i === 0 ? 'start' : i === 4 ? 'end' : 'middle'}">${d}</text>`).join('') + `<path d="M0 ${H - ba}H${W}" stroke="#c6cfc4"/>`;
  if (lalu.keluar) h += `<path d="${garis(B)}" fill="none" stroke="#97a698" stroke-width="2" stroke-dasharray="1 5" stroke-linecap="round"/>`;
  if (A.length) h += `<path d="${garis(A)}L${x(A.length - 1)} ${H - ba}L${x(0)} ${H - ba}Z" fill="#c4532b" opacity=".1"/><path d="${garis(A)}" fill="none" stroke="#c4532b" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
  h += `<path d="M${x(p)} 10V${H - ba}" stroke="#16301b" opacity=".35"/>` + (lalu.keluar && p < B.length ? `<circle cx="${x(p)}" cy="${y(B[p])}" r="4.5" fill="#97a698" stroke="#fff" stroke-width="2"/>` : '') + (p < A.length ? `<circle cx="${x(p)}" cy="${y(A[p])}" r="6" fill="#c4532b" stroke="#fff" stroke-width="2"/>` : '');
  g.innerHTML = h;
  $('#kunciLaju').innerHTML = `<span><i style="background:var(--keluar)"></i>${namaB(bulan)}</span>` + (lalu.keluar ? `<span><i style="background:#97a698"></i>${namaB(lalu.b)}</span>` : '');
  $('#hari').textContent = `Tanggal ${p + 1}: ` + (p < A.length ? `keluar ${rp(R.harian[p])}, total ${rp(A[p])}` : 'belum terjadi') + (lalu.keluar && p < B.length ? `. ${namaB(lalu.b)}: total ${rp(B[p])}` : '') + '.';
}
const keHari = e => { const r = $('#grafik').getBoundingClientRect(), n = Math.max(R.h, lalu.h); hariPilih = Math.max(0, Math.min(n - 1, Math.round((e.clientX - r.left - 4) / (r.width - 8) * (n - 1)))); gambarLaju(); };
$('#grafik').addEventListener('pointermove', keHari); $('#grafik').addEventListener('pointerdown', keHari);
$('#grafik').addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { hariPilih = null; gambarLaju(); } });
$('#grafik').addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); hariPilih = Math.max(0, Math.min(Math.max(R.h, lalu.h) - 1, (hariPilih ?? R.hariKe - 1) + d)); gambarLaju(); });
new ResizeObserver(() => R && gambarLaju()).observe($('#grafik'));

function gambarKategori() {
  const k = Object.entries(R.kat).sort((a, b) => b[1] - a[1]), maks = k[0]?.[1] || 1; $('#kategori').hidden = !k.length; if (!k.length) return;
  $('#judulKategori').textContent = k[0][0] === 'Lainnya' ? `${Math.round(k[0][1] / R.keluar * 100)}% pengeluaran belum dikenali. Ketuk Lainnya untuk memilahnya` : `${k[0][0]} paling banyak menghabiskan uang, ${Math.round(k[0][1] / R.keluar * 100)}% dari pengeluaran`;
  $('#kategori ul').innerHTML = k.map(([n, v]) => { const l = lalu.kat[n] || 0; return `<li><button type="button" data-kat="${n}"><span>${n}</span><span class="angka">${rp(v)}</span><span class="rel"><span class="isian" style="width:${v / maks * 100}%"></span></span><small>${!lalu.keluar ? Math.round(v / R.keluar * 100) + '% dari pengeluaran' : l ? R.ini ? `${namaB(lalu.b)}: ${rp(l)}` : `${v >= l ? 'Naik' : 'Turun'} ${rp(Math.abs(v - l))} dari ${namaB(lalu.b)}` : `Tidak ada di ${namaB(lalu.b)}`}</small></button></li>`; }).join('');
}
function gambarBatang() {
  const b0 = L.kunciBulan(kini), n = innerWidth < 700 ? 6 : 12, awalB = T.reduce((a, t) => t.b && t.b < a ? t.b : a, b0);
  let ujung = bulan > L.geserBulan(b0, -n) ? b0 : bulan, D = []; for (let i = n - 1; i >= 0; i--) { const b = L.geserBulan(ujung, -i); if (b >= awalB) D.push(L.ringkas(T, b, kini)); }
  const m = Math.max(1, ...D.flatMap(d => [d.masuk, d.keluar])), untung = D.filter(d => d.masuk > d.keluar).length;
  $('#judulBatang').textContent = D.length > 1 ? `${untung} dari ${D.length} bulan terakhir, uang masuk lebih besar dari uang keluar` : 'Masuk dan keluar bulan ini';
  $('#batang').innerHTML = D.map(d => `<button type="button" data-b="${d.b}" aria-pressed="${d.b === bulan}" aria-label="${namaB(d.b)}: masuk ${rp(d.masuk)}, keluar ${rp(d.keluar)}" title="Masuk ${rp(d.masuk)}\nKeluar ${rp(d.keluar)}"><span><i style="height:${d.masuk / m * 100}%;background:var(--masuk)"></i><i style="height:${d.keluar / m * 100}%;background:var(--keluar)"></i></span>${pendekB(d.b)}</button>`).join('');
  $('#ketBatang').textContent = `Batang tertinggi ${rp(m)}. Ketuk bulan untuk melihat rinciannya.`;
}

// ---------- transaksi
const jam = d => d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
function tersaring() {
  const q = L.rapi($('#cari').value), tipe = $('#sTipe').value;
  return T.filter(t => (q ? L.rapi(t.ket + ' ' + t.k).includes(q) : t.b === bulan || (!t.d && bulan === L.kunciBulan(kini))) && (!tipe || (tipe === 'Income') === t.masuk) && (!saringKat || t.k === saringKat)).sort((a, b) => (b.d || 0) - (a.d || 0) || b.i - a.i);
}
function gambarDaftar() {
  $('#sKat').innerHTML = '<option value="">Semua kategori</option>' + ['Pemasukan', ...L.NAMA].map(k => `<option ${k === saringKat ? 'selected' : ''}>${k}</option>`).join('');
  const D = tersaring(), q = $('#cari').value.trim(), keluar = D.reduce((s, t) => s + (t.masuk ? 0 : t.n), 0);
  $('#judulTransaksi').textContent = `${D.length} transaksi ${q ? `untuk \u201c${q}\u201d` : `di ${namaB(bulan)}`}${keluar ? `, keluar ${rp(keluar)}` : ''}`;
  $('#unduh').disabled = !D.length;
  let h = '', hari = null;
  D.slice(0, tampil).forEach(t => {
    const k = t.d ? t.d.toDateString() : '-'; if (k !== hari) { hari = k; const s = D.filter(u => !u.masuk && (u.d ? u.d.toDateString() : '-') === k).reduce((a, u) => a + u.n, 0); h += `<h3><span>${t.d ? t.d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', ...(q && { year: 'numeric' }) }) : 'Tanpa tanggal'}</span>${s ? `<span class="angka">${rp(-s)}</span>` : ''}</h3>`; }
    h += `<button type="button" data-i="${t.i}"><b>${aman(t.ket) || 'Tanpa keterangan'}</b><span class="angka ${t.masuk ? 'plus' : ''}">${t.masuk ? '+' : ''}${rp(t.masuk ? t.n : -t.n)}</span><span class="kecil">${t.k}${t.d ? ', ' + jam(t.d) : ''}</span></button>`;
  });
  if (D.length > tampil) h += `<p style="padding-top:18px"><button type="button" class="tombol muda" data-lagi style="display:inline-flex;width:auto;border:0">Tampilkan ${Math.min(60, D.length - tampil)} lagi</button></p>`;
  $('#daftar').innerHTML = h || `<p style="padding:30px 0">${q || saringKat || $('#sTipe').value ? 'Tidak ada yang cocok. Coba kata lain atau kosongkan saringan.' : 'Belum ada catatan. Ketuk Catat untuk menambah.'}</p>`;
}
$('#cari').oninput = $('#sTipe').onchange = () => { tampil = 60; gambarDaftar(); };
$('#sKat').onchange = e => { saringKat = e.target.selectedIndex ? e.target.value : ''; tampil = 60; gambarDaftar(); };
$('#unduh').onclick = () => {
  const sel = v => { v = String(v); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; }; // cegah isi dibaca sebagai rumus
  const baris = tersaring().map(t => [t.d ? `${L.kunciBulan(t.d)}-${String(t.d.getDate()).padStart(2, '0')}` : '', t.masuk ? 'Masuk' : 'Keluar', sel(t.ket), t.k, t.n].join(';'));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeffTanggal;Tipe;Keterangan;Kategori;Jumlah\n' + baris.join('\n')], { type: 'text/csv' })); a.download = `keuangan-${bulan}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
let dipilih = null;
$('#daftar').onclick = e => {
  if (e.target.closest('[data-lagi]')) { tampil += 60; return gambarDaftar(); }
  const b = e.target.closest('[data-i]'); if (!b) return; const t = dipilih = T.find(x => x.i === +b.dataset.i);
  $('#jKat').textContent = t.ket || 'Tanpa keterangan'; $('#rincian').textContent = `${t.masuk ? 'Masuk' : 'Keluar'} ${rp(t.n)}${t.d ? ', ' + t.d.toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}`;
  $('#pilihKat').innerHTML = t.masuk ? '' : L.NAMA.map(k => `<label><input type="radio" name="kat" value="${k}" ${k === t.k ? 'checked' : ''}><span>${k}</span></label>`).join('');
  $('#ketKat').textContent = t.masuk ? 'Untuk mengubah atau menghapus, buka Google Sheet.' : 'Pilihan kategori berlaku untuk semua catatan dengan keterangan yang sama. Untuk mengubah jumlah atau menghapus, buka Google Sheet.'; $('#dKat').showModal();
};
$('#pilihKat').onchange = e => { ubahan[L.rapi(dipilih.ket)] = e.target.value; simpanan.taruh('kategori', ubahan); hitung(); $('#dKat').close(); kabar(`Dipindah ke ${e.target.value}`); };

// ---------- rencana
function gambarRencana() {
  const pos = R.hariKe / R.h * 100, D = L.NAMA.filter(k => batas[k] || R.kat[k]).sort((a, b) => !!batas[b] - !!batas[a] || (R.kat[b] || 0) - (R.kat[a] || 0)), kosong = L.NAMA.filter(k => !D.includes(k)), total = Object.values(batas).reduce((a, b) => a + b, 0), pakai = Object.keys(batas).reduce((s, k) => s + (R.kat[k] || 0), 0);
  $('#judulAnggaran').textContent = !total ? 'Pasang batas belanja per kategori' : pakai <= total ? `Batas belanja ${namaB(bulan)} masih sisa ${rp(total - pakai)}` : `Batas belanja ${namaB(bulan)} terlewati ${rp(pakai - total)}`;
  $('#anggaran ul').innerHTML = D.map(k => { const v = R.kat[k] || 0, m = batas[k]; return `<li class="${m && v > m ? 'lewat' : ''}"><button type="button" data-batas="${k}"><b>${k}</b><span class="angka">${rp(v)}</span>${m ? `<span class="rel"><span class="isian" style="width:${Math.min(100, v / m * 100)}%"></span>${R.ini ? `<span class="kini" style="left:${pos}%"></span>` : ''}</span>` : ''}<span class="kecil" style="grid-column:1/-1">${!m ? 'Belum ada batas' : v > m ? `Lewat ${rp(v - m)} dari batas ${rp(m)}` : `Sisa ${rp(m - v)} dari ${rp(m)}`}</span></button></li>`; }).join('') + (kosong.length ? `<li><p class="kecil" style="padding:16px 0 8px">Kategori lain</p><div class="keping">${kosong.map(k => `<button type="button" data-batas="${k}" style="display:grid;width:auto;border:0;padding:0 15px;background:var(--lembut)">${k}</button>`).join('')}</div></li>` : '');
  $('#target ul').innerHTML = target.map((t, i) => { const s = Math.max(0, t.jumlah - t.ada), b0 = L.kunciBulan(kini), sisa = t.kapan ? (+t.kapan.slice(0, 4) - +b0.slice(0, 4)) * 12 + +t.kapan.slice(5) - +b0.slice(5) + 1 : 0; return `<li><button type="button" data-target="${i}"><h3>${aman(t.nama)}</h3><b class="angka">${rp(t.ada)}</b><span class="rel" style="display:block"><span class="isian" style="width:${Math.min(100, t.ada / t.jumlah * 100)}%"></span></span><span class="kecil">${!s ? 'Tercapai' : `Kurang ${rp(s)} dari ${rp(t.jumlah)}` + (t.kapan ? sisa > 0 ? `. Sisihkan ${rp(Math.ceil(s / sisa / 1000) * 1000)} per bulan sampai ${tglB(t.kapan, { month: 'long', year: 'numeric' })}` : '. Tenggatnya sudah lewat' : '')}</span></button></li>`; }).join('') || '<li><p>Belum ada target. Buat satu, misalnya dana darurat atau mudik.</p></li>';
  const belum = RUTIN.filter(x => !x.sudah), jml = belum.reduce((s, x) => s + x.n, 0);
  $('#judulRutin').textContent = !RUTIN.length ? 'Belum ada tagihan rutin yang dikenali' : belum.length ? `${belum.length} tagihan rutin belum dibayar bulan ini, sekitar ${rp(jml)}` : 'Semua tagihan rutin bulan ini sudah dibayar';
  $('#rutin ul').innerHTML = RUTIN.map(x => `<li><span class="tgl">${x.tgl}</span><span><b>${aman(x.ket)}</b><br><span class="kecil">${x.sudah ? 'Sudah dibayar' : x.tgl < kini.getDate() ? 'Biasanya sudah dibayar' : 'Belum dibayar'}</span></span><span class="angka">${rp(x.n)}</span></li>`).join('');
}
let batasKat = null, targetI = null;
$('#anggaran').onclick = e => { const b = e.target.closest('[data-batas]'); if (!b) return; batasKat = b.dataset.batas; $('#jBatas').textContent = batasKat; $('#batas').value = batas[batasKat] ? batas[batasKat].toLocaleString('id-ID') : '';
  const b3 = [1, 2, 3].map(i => L.ringkas(T, L.geserBulan(L.kunciBulan(kini), -i), kini)).filter(r => r.keluar), r = b3.length ? b3.reduce((s, x) => s + (x.kat[batasKat] || 0), 0) / b3.length : 0; $('#rata').textContent = r ? `Rata-rata ${b3.length} bulan terakhir ${rp(r)}.` : ''; $('#dBatas [data-hapus]').hidden = !batas[batasKat]; $('#dBatas').showModal(); };
const taruhBatas = n => { if (n) batas[batasKat] = n; else delete batas[batasKat]; simpanan.taruh('batas', batas); $('#dBatas').close(); gambarRencana(); };
$('#dBatas form').onsubmit = e => { e.preventDefault(); taruhBatas(angka($('#batas'))); }; $('#dBatas [data-hapus]').onclick = () => taruhBatas(0);
function bukaTarget(i) { targetI = i; const t = target[i]; $('#jTarget').textContent = t ? 'Ubah target' : 'Target baru'; $('#tNama').value = t?.nama || ''; $('#tJumlah').value = t ? t.jumlah.toLocaleString('id-ID') : ''; $('#tAda').value = t?.ada ? t.ada.toLocaleString('id-ID') : ''; $('#tKapan').value = t?.kapan || ''; $('#dTarget [data-hapus]').hidden = !t; $('#dTarget').showModal(); }
$('#tambahTarget').onclick = () => bukaTarget(-1); $('#target ul').onclick = e => { const b = e.target.closest('[data-target]'); if (b) bukaTarget(+b.dataset.target); };
const taruhTarget = () => { simpanan.taruh('target', target); $('#dTarget').close(); gambarRencana(); };
$('#dTarget form').onsubmit = e => { e.preventDefault(); const t = { nama: $('#tNama').value.trim(), jumlah: angka($('#tJumlah')), ada: angka($('#tAda')), kapan: /^\d{4}-\d\d$/.test($('#tKapan').value) ? $('#tKapan').value : '' }; if (!t.nama || !t.jumlah) return $(t.nama ? '#tJumlah' : '#tNama').focus(); if (targetI < 0) target.push(t); else target[targetI] = t; taruhTarget(); };
$('#dTarget [data-hapus]').onclick = () => { target.splice(targetI, 1); taruhTarget(); };

// ---------- catat
const f = $('#dCatat form'), tipe = () => f.elements.type.value;
function sering() {
  const g = {}; for (const t of T) if (t.masuk === (tipe() === 'Income') && t.ket) (g[L.rapi(t.ket)] ??= []).push(t);
  $('#sering').innerHTML = Object.values(g).filter(a => a.length > 1).sort((a, b) => b.length - a.length).slice(0, 5).map(a => { const t = a.at(-1); return `<button type="button" data-ket="${aman(t.ket)}" data-n="${t.n}">${aman(t.ket)} ${singkat(t.n)}</button>`; }).join('');
}
const tebak = () => { const k = $('#ket').value.trim(); $('#tebak').textContent = k && tipe() === 'Expense' ? `Masuk kategori ${L.kategori(k, ubahan)}` : ''; };
const galat = s => { $('#galat').textContent = s; $('#galat').hidden = !s; };
const isiUang = (el, n) => { el.value = n ? n.toLocaleString('id-ID') : ''; };
$('#catat').onclick = () => { galat(''); sering(); tebak(); $('#dCatat').showModal(); $('#jumlah').focus(); };
f.addEventListener('change', e => { if (e.target.name === 'type') { sering(); tebak(); } }); $('#ket').oninput = tebak;
$('#sering').onclick = e => { const b = e.target.closest('button'); if (b) { $('#ket').value = b.dataset.ket; isiUang($('#jumlah'), +b.dataset.n); tebak(); } };
$$('[data-uang]').forEach(el => el.addEventListener('input', () => isiUang(el, angka(el))));
f.onsubmit = async e => {
  e.preventDefault(); const n = angka($('#jumlah')), ket = $('#ket').value.trim(), tp = tipe(); galat('');
  if (!n || !ket) return galat(n ? 'Isi dulu keterangannya.' : 'Isi dulu jumlahnya.');
  const tombol = $('#simpan'); tombol.disabled = true; tombol.textContent = 'Menyimpan';
  try {
    const d = new FormData(); d.set('type', tp); d.set('category', ket); d.set('amount', n); // nama kolom sama dengan versi lama
    const r = await fetch(API, { method: 'POST', body: d }); if (!r.ok) throw new Error(r.status);
    let j = null; try { j = JSON.parse(await r.text()); } catch {} if (j && (j.result === 'error' || j.status === 'error')) throw new Error('sheet');
    mentah = [...(mentah || []), { type: tp, category: ket, amount: n, timestamp: new Date().toISOString() }]; simpanan.taruh('data', mentah);
    f.reset(); $('#dCatat').close(); bulan = L.kunciBulan(new Date()); hitung(); kabar(`${tp === 'Income' ? 'Masuk' : 'Keluar'} ${rp(n)} tercatat`); muat();
  } catch { galat('Belum tersimpan. Periksa internet, lalu ketuk Simpan lagi.'); }
  tombol.disabled = false; tombol.textContent = 'Simpan';
};
const Suara = window.SpeechRecognition || window.webkitSpeechRecognition;
if (!Suara) $('#suara').hidden = true; else {
  const s = new Suara(); s.lang = 'id-ID'; let aktif = false; const henti = () => { aktif = false; $('#suara').classList.remove('dengar'); };
  $('#suara').onclick = () => { if (aktif) return s.stop(); galat(''); try { s.start(); aktif = true; $('#suara').classList.add('dengar'); $('#tebak').textContent = 'Mendengarkan. Contoh: \u201cbensin lima puluh ribu\u201d'; } catch { henti(); } };
  s.onresult = e => { const u = L.ucapan(e.results[0][0].transcript); f.elements.type.value = u.masuk ? 'Income' : 'Expense'; isiUang($('#jumlah'), u.n); $('#ket').value = u.ket; sering(); tebak(); if (!u.n) galat('Jumlahnya belum terdengar. Isi manual atau ulangi.'); else $('#simpan').focus(); };
  s.onerror = () => { henti(); tebak(); galat('Suara tidak terbaca. Pastikan izin mikrofon menyala.'); }; s.onend = henti;
}

// ---------- umum
let tKabar; const kabar = s => { const k = $('#kabar'); k.textContent = s; k.classList.add('tampil'); clearTimeout(tKabar); tKabar = setTimeout(() => k.classList.remove('tampil'), 2600); };
$$('dialog').forEach(d => { d.addEventListener('click', e => { if (e.target === d) d.close(); }); d.querySelector('.tutup').onclick = e => { e.preventDefault(); d.close(); }; });
document.addEventListener('click', e => {
  const g = e.target.closest('[data-g]'), b = e.target.closest('[data-b]'), k = e.target.closest('[data-kat]');
  if (g || b) { bulan = g ? L.geserBulan(bulan, +g.dataset.g) : b.dataset.b; hariPilih = null; tampil = 60; hitung(); }
  if (e.target.closest('[data-tutup-angka]')) { tutupAngka = !tutupAngka; simpanan.taruh('tutup', tutupAngka); gambar(); }
  if (k) { saringKat = k.dataset.kat; $('#cari').value = ''; $('#sTipe').value = ''; location.hash = 'transaksi'; gambarDaftar(); }
});
let sebelum = null;
function rute() {
  const h = ['transaksi', 'rencana'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'ringkasan'; if (h === sebelum) return; const awal = sebelum === null; sebelum = h;
  $$('[data-di]').forEach(x => { x.hidden = x.dataset.di !== h; }); $('#kepala').hidden = h === 'ringkasan'; $('#lembar').style.marginTop = h === 'ringkasan' ? '' : 0;
  $$('#menu a').forEach(a => a.hash === '#' + h ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); if (!awal) scrollTo(0, 0); if (R) gambarLaju(); Sawah.ukur();
}
addEventListener('hashchange', rute);
async function muat() {
  try { const r = await fetch(API); if (!r.ok) throw new Error(r.status); const d = await r.json(); if (!Array.isArray(d)) throw new Error('bentuk data'); mentah = d; diambil = Date.now(); gagal = false; simpanan.taruh('data', d); simpanan.taruh('waktu', diambil); }
  catch (e) { console.error('Gagal memuat data:', e); gagal = true; }
  hitung();
}

// ---------- sawah: air menggenang sesuai sisa uang. Hanya digambar saat ada yang bergerak, supaya hemat baterai
const Sawah = (() => {
  const kv = $('#kanvas'), at = $('#atas'); let P = null, tegak = false, nama = 'sawah', air = 0, ke = 1, tx = 0, ty = 0, x = 0, y = 0, jalan = false, akhir = 0, lihat = true;
  const lukis = kini => {
    if (!P || !P.siap(nama) || !lihat || document.hidden) { jalan = false; return; }
    const dt = Math.min(.05, (kini - akhir) / 1000); akhir = kini; const p = tenang ? 1 : 1 - Math.exp(-dt * 2.2);
    air += (ke - air) * p; x += (tx - x) * p; y += (ty - y) * p; const g = Math.min(1, scrollY / at.clientHeight), k = { nama, geser: [x * 2.4, -y * .8, g * 5 + (1 - Math.abs(ke - air)) * 1.5], besar: 1, nyala: air, detik: 0 }, c = P.kamera(k);
    k.gy = -(c.T[1] / c.L[1] - 1) * (tegak ? .92 : -.3); P.gambar(k, null, 0); kv.classList.add('siap');
    if (Math.abs(ke - air) + Math.abs(tx - x) + Math.abs(ty - y) > .003) requestAnimationFrame(lukis); else { air = ke; jalan = false; }
  };
  const bangun = () => { if (!jalan && P) { jalan = true; akhir = performance.now(); requestAnimationFrame(lukis); } };
  const ukur = () => { const w = at.clientWidth, h = at.clientHeight; if (!P || !w) return; const t = w / h < .9, n = t ? 'sawah_hp' : 'sawah', d = Math.min(devicePixelRatio || 1, w < 800 ? 1.75 : 1.25); P.ukuran(w * d, h * d); tegak = t; nama = n; P.muat(n).then(bangun, () => kv.classList.remove('siap')); bangun(); };
  fetch('gambar/data.json').then(r => r.json()).then(d => { P = Pemandangan.mulai(kv, d, 'gambar/'); ukur(); }).catch(e => console.error(e));
  addEventListener('resize', ukur); addEventListener('scroll', bangun, { passive: true }); document.addEventListener('visibilitychange', bangun);
  new IntersectionObserver(e => { lihat = e[0].isIntersecting; bangun(); }).observe(at);
  if (matchMedia('(pointer:fine)').matches && !tenang) at.addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; bangun(); }, { passive: true });
  kv.addEventListener('webglcontextlost', () => { P = null; kv.classList.remove('siap'); });
  return { tuju(v) { ke = v; bangun(); }, ukur };
})();

hitung(); rute(); muat();
}
