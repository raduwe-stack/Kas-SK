/* ============================================================
   Laporan bulanan (PDF, kertas A4) — Kas Setia Kawan
   KasLaporan.build(data, opt) → HTML 2–3 halaman A4.
   Dicetak lewat window.print() → "Simpan sebagai PDF".
   ============================================================ */
(function () {
  'use strict';
  const BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const HARI = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (n) => Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const rp = (n) => (n < 0 ? '−' : '') + 'Rp ' + num(n);
  const rpU = (n) => (Math.abs(n) >= 100 ? rp(n) : 'Rp ' + (Math.round(n * 100) / 100).toString().replace('.', ','));
  const pct = (a, b) => (b ? a / b * 100 : 0);
  const f1 = (n) => n.toFixed(1).replace('.', ',');
  const mLabel = (m) => BLN[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4);
  const mShort = (m) => BLN[+m.slice(5, 7) - 1];
  const dLabel = (s) => { const d = new Date(s.replace(' ', 'T')); return d.getDate() + ' ' + BLN[d.getMonth()].slice(0, 3) + ' ' + d.getFullYear() + (s.length > 10 ? ' ' + s.slice(11, 16) : ''); };
  const wdOf = (y, m, d) => (new Date(y, m - 1, d).getDay() + 6) % 7; // 0 = Senin

  function chg(a, b, inv) {
    if (!b) return '<span class="chg nt">bulan lalu belum ada data</span>';
    const p = pct(a - b, Math.abs(b)), up = p >= 0, good = up !== !!inv;
    return '<span class="chg ' + (good ? 'up' : 'dn') + '">' + (up ? '▲' : '▼') + ' ' + f1(Math.abs(p)) + '%</span>';
  }

  function barDaily(daily, y, m, days, best, avg) {
    const W = 640, H = 135, pad = 30, mx = Math.max.apply(null, daily.concat([1])), bw = (W - pad) / days;
    let s = '<svg viewBox="0 0 ' + W + ' ' + (H + 22) + '" width="100%" xmlns="http://www.w3.org/2000/svg">';
    [0.5, 1].forEach((g) => {
      const yy = H - (H - 10) * g;
      s += '<line x1="' + pad + '" x2="' + W + '" y1="' + yy + '" y2="' + yy + '" stroke="#E9E6CF"/>' +
        '<text x="' + (pad - 4) + '" y="' + (yy + 3) + '" font-size="8" text-anchor="end" fill="#8E9C95">' + num(mx * g / 1000) + 'k</text>';
    });
    daily.forEach((v, i) => {
      const h = (H - 10) * v / mx, x = pad + i * bw + 1.5, wd = wdOf(y, m, i + 1), w = Math.max(bw - 3, 1);
      if (!v) s += '<rect x="' + x + '" y="' + (H - 2) + '" width="' + w + '" height="2" fill="#E9E6CF"/>';
      else s += '<rect x="' + x + '" y="' + (H - h) + '" width="' + w + '" height="' + h + '" rx="2.5" fill="' + (i === best ? '#C3E43C' : '#06413D') + '" opacity="' + (wd >= 5 || i === best ? 1 : 0.72) + '"/>';
      if ((i + 1) % 5 === 0 || i === 0) s += '<text x="' + (x + w / 2) + '" y="' + (H + 12) + '" font-size="8" text-anchor="middle" fill="#8E9C95">' + (i + 1) + '</text>';
    });
    if (avg > 0) {
      const ya = H - (H - 10) * avg / mx;
      s += '<line x1="' + pad + '" x2="' + W + '" y1="' + ya + '" y2="' + ya + '" stroke="#E0533A" stroke-dasharray="4 3"/>' +
        '<text x="' + W + '" y="' + (ya - 4) + '" font-size="8" text-anchor="end" fill="#E0533A">rata-rata ' + rp(avg) + '</text>';
    }
    return s + '</svg>';
  }
  function donut(a, b, la, lb) {
    const tot = a + b, fa = tot ? a / tot : 0, r = 34, c = 2 * Math.PI * r;
    return '<div class="donut"><svg viewBox="0 0 90 90" width="88"><circle cx="45" cy="45" r="' + r + '" fill="none" stroke="#C3E43C" stroke-width="14"/>' +
      (fa ? '<circle cx="45" cy="45" r="' + r + '" fill="none" stroke="#06413D" stroke-width="14" stroke-dasharray="' + (c * fa).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 45 45)"/>' : '') +
      '<text x="45" y="45" text-anchor="middle" font-size="13" font-weight="800" fill="#0B2A26" font-family="Montserrat">' + Math.round(fa * 100) + '%</text><text x="45" y="57" text-anchor="middle" font-size="8" fill="#8E9C95">' + la + '</text></svg>' +
      '<div class="leg"><div><i style="background:#06413D"></i>' + la + '<b>' + rp(a) + '</b></div><div><i style="background:#C3E43C"></i>' + lb + '<b>' + rp(b) + '</b></div></div></div>';
  }
  function hbar(items, total) {
    if (!items.length) return '<div class="empty">Belum ada biaya operasional</div>';
    const mx = Math.max.apply(null, items.map((x) => x.v));
    return items.map((x) => {
      const over = x.bud && x.v > x.bud;
      return '<div class="hb"><div class="hb-l"><span>' + esc(x.n) + '</span><b>' + rp(x.v) + '</b></div><div class="hb-t"><div style="width:' + (x.v / mx * 100).toFixed(1) + '%;background:' + (over ? '#E0533A' : '#06413D') + '"></div></div>' +
        '<div class="hb-s">' + Math.round(pct(x.v, total)) + '% dari biaya' + (x.bud ? ' · budget ' + rp(x.bud) + (over ? ' <span class="dn">lewat</span>' : '') : '') + '</div></div>';
    }).join('');
  }
  const kv = (k, v, cls) => '<div class="kv"><span>' + k + '</span><b' + (cls ? ' class="' + cls + '"' : '') + '>' + v + '</b></div>';

  function build(D, opt) {
    opt = opt || {};
    const cafe = esc(opt.cafe || 'Cafe'), logo = opt.logo || 'icons/logo.png';
    const r = D.cur, p = D.prev, y = +D.month.slice(0, 4), m = +D.month.slice(5, 7), days = new Date(y, m, 0).getDate();
    const daily = []; for (let i = 1; i <= days; i++) daily.push(D.daily[D.month + '-' + String(i).padStart(2, '0')] || 0);
    const buka = daily.filter((x) => x > 0).length, best = daily.indexOf(Math.max.apply(null, daily));
    const avg = buka ? r.omset / buka : 0;
    const byWd = [0, 0, 0, 0, 0, 0, 0], cnt = [0, 0, 0, 0, 0, 0, 0];
    daily.forEach((v, i) => { if (v) { const w = wdOf(y, m, i + 1); byWd[w] += v; cnt[w]++; } });
    const avgWd = byWd.map((v, i) => (cnt[i] ? v / cnt[i] : 0)), mxWd = Math.max.apply(null, avgWd.concat([1]));
    const hppPct = pct(r.hpp, r.omset), prevHppPct = pct(p.hpp, p.omset), target = D.targetHpp || 40;
    const budget = {}; (r.budget || []).forEach((b) => { budget[b.nama] = b.budget; });
    const opex = Object.keys(r.opex || {}).map((k) => ({ n: k === 'Minus' ? 'Minus kas laci' : k, v: r.opex[k], bud: budget[k] || 0 })).filter((x) => x.v).sort((a, b) => b.v - a.v);
    const menu = (r.menu || []).slice().sort((a, b) => b.laba - a.laba);
    const menuShow = menu.slice(0, 12);
    const lowM = menu.filter((x) => x.omset > 0).sort((a, b) => pct(a.laba, a.omset) - pct(b.laba, b.omset))[0];
    const lainLabel = Object.keys(r.lain || {}).join(', ');

    // ---- sorotan otomatis ----
    const hl = [];
    if (p.omset) hl.push('<b>Omzet ' + (r.omset >= p.omset ? 'naik' : 'turun') + ' ' + f1(Math.abs(pct(r.omset - p.omset, p.omset))) + '%</b> dibanding ' + mShort(D.prevMonth) + ' (' + rp(p.omset) + ').');
    if (cnt[5] + cnt[6] && cnt.slice(0, 5).some((x) => x)) {
      const we = (byWd[5] + byWd[6]) / (cnt[5] + cnt[6]), wk = byWd.slice(0, 5).reduce((a, b) => a + b, 0) / cnt.slice(0, 5).reduce((a, b) => a + b, 0);
      hl.push('Rata-rata akhir pekan <b>' + rp(we) + '</b>/hari, hari kerja <b>' + rp(wk) + '</b>/hari.');
    }
    if (menu[0] && r.labaKotor > 0) hl.push('<b>' + esc(menu[0].nama) + '</b> menyumbang laba terbesar: ' + rp(menu[0].laba) + ' (' + Math.round(pct(menu[0].laba, r.labaKotor)) + '% dari laba kotor).');
    if (r.omset) hl.push('<b>HPP ' + f1(hppPct) + '%</b>, ' + (hppPct <= target ? 'masih di bawah' : 'melewati') + ' target ' + target + '%.' + (D.harga && D.harga[0] ? ' Harga ' + esc(D.harga[0].nama) + ' ' + (D.harga[0].ubah > 0 ? 'naik' : 'turun') + ' ' + Math.round(Math.abs(D.harga[0].ubah)) + '% bulan ini.' : ''));
    const lewat = opex.filter((x) => x.bud && x.v > x.bud);
    if (lewat.length) hl.push('Biaya <b>' + lewat.map((x) => esc(x.n)).join(', ') + '</b> melewati budget.');
    if (D.shift.otomatis || D.shift.selisihShift) hl.push((D.shift.otomatis ? '<b>' + D.shift.otomatis + ' shift ditutup otomatis</b>' + (D.shift.selisihShift ? ' dan ' : '. ') : '') + (D.shift.selisihShift ? '<b>' + D.shift.selisihShift + ' shift ada selisih laci</b> (total ' + rp(D.shift.selisih) + '). ' : '') + 'Perlu diingatkan ke kasir.');
    if (!r.opnameAda) hl.push('Stok opname bulan ini belum diisi, jadi selisih stok belum masuk laba.');

    const lr = [['Penjualan (omzet)', r.omset, 'b'], ['HPP bahan terpakai', -r.hpp, ''], ['Laba kotor', r.labaKotor, 'sub'],
      ['Biaya operasional', -r.opexTotal, ''], ['Jatah karyawan (HPP)', -r.jatahHpp, ''],
      ['Pendapatan lain' + (lainLabel ? ' (' + esc(lainLabel.toLowerCase()) + ')' : ''), r.lainTotal, ''],
      ['Selisih stok opname' + (r.opnameAda ? '' : ' (belum diisi)'), r.selisihStok, ''], ['Laba bersih', r.labaBersih, 'tot']];
    const saldo = (r.saldo && r.saldo.akun) || {};
    const saldoKeys = Object.keys(saldo).filter((k) => saldo[k]);
    const saldoTot = saldoKeys.reduce((a, k) => a + saldo[k], 0);
    const dibuat = dLabel(D.dibuat);
    const kpi = (lab, val, sub) => '<div class="kpi"><span>' + lab + '</span><b>' + val + '</b><small>' + sub + '</small></div>';

    let page1 = '<section class="page">' +
      '<header class="hero"><div class="brand"><img src="' + esc(logo) + '" alt=""><div><small>Laporan Bulanan</small><h1>' + cafe + '</h1></div></div>' +
      '<div class="period"><small>Periode</small><b>' + mLabel(D.month) + '</b><small>' + buka + ' hari buka · dibuat ' + dibuat + '</small></div>' +
      '<div class="hero-main"><small>Laba bersih bulan ini</small><div class="big">' + rp(r.labaBersih) + '</div>' +
      '<div class="hero-sub">' + chg(r.labaBersih, p.labaBersih) + (p.omset ? ' dibanding ' + mShort(D.prevMonth) + ' (' + rp(p.labaBersih) + ')' : '') + ' · margin bersih ' + f1(pct(r.labaBersih, r.omset)) + '%</div></div></header>' +
      '<div class="kpis">' +
      kpi('Omzet', rp(r.omset), chg(r.omset, p.omset) + (p.omset ? ' vs ' + mShort(D.prevMonth).slice(0, 3) : '')) +
      kpi('Cup terjual', num(D.cup), chg(D.cup, D.cupPrev) + (buka ? ' · ' + Math.round(D.cup / buka) + '/hari' : '')) +
      kpi('HPP', f1(hppPct) + '%', 'target ≤ ' + target + '%' + (p.omset ? ' · ' + mShort(D.prevMonth).slice(0, 3) + ' ' + f1(prevHppPct) + '%' : '')) +
      kpi('Laba kotor', rp(r.labaKotor), Math.round(pct(r.labaKotor, r.omset)) + '% dari omzet') + '</div>' +
      '<div class="card"><div class="ch"><h2>Penjualan harian</h2><span>' + (buka ? 'hari terbaik: ' + (best + 1) + ' ' + mShort(D.month).slice(0, 3) + ' · ' + rp(daily[best]) : 'belum ada penjualan') + '</span></div>' + barDaily(daily, y, m, days, best, avg) + '</div>' +
      '<div class="grid2"><div class="card"><div class="ch"><h2>Metode bayar</h2></div>' + donut(D.metode.Cash, D.metode.QRIS, 'Cash', 'QRIS') +
      '<p class="note">Potongan QRIS (MDR) bulan ini: ' + rp(D.mdr || 0) + '.</p></div>' +
      '<div class="card"><div class="ch"><h2>Rata-rata per hari</h2><span>per hari dalam seminggu</span></div><div class="wds">' +
      avgWd.map((v, i) => '<div class="wd"><div class="wd-b"><div style="height:' + Math.round(v / mxWd * 100) + '%;background:' + (v === mxWd && v ? '#C3E43C' : '#06413D') + '"></div></div><span>' + HARI[i] + '</span><b>' + (v ? Math.round(v / 1000) + 'k' : '–') + '</b></div>').join('') + '</div></div></div>' +
      '<div class="card"><div class="ch"><h2>Laba rugi ringkas</h2><span>% terhadap omzet</span></div><table class="lr">' +
      lr.map((x) => '<tr class="' + x[2] + '"><td>' + x[0] + '</td><td class="n">' + rp(x[1]) + '</td><td class="n">' + f1(pct(Math.abs(x[1]), r.omset)) + '%</td></tr>').join('') + '</table></div>' +
      (hl.length ? '<div class="card hl"><div class="ch"><h2>Sorotan bulan ini</h2></div><ul>' + hl.slice(0, 4).map((x) => '<li>' + x + '</li>').join('') + '</ul></div>' : '') +
      '<footer>' + cafe + ' · Laporan ' + mLabel(D.month) + ' · halaman 1/2</footer></section>';

    let page2 = '<section class="page">' +
      '<div class="card"><div class="ch"><h2>Menu terlaris</h2><span>diurutkan dari laba terbesar</span></div>' +
      (menuShow.length ? '<table class="tb"><thead><tr><th>#</th><th>Menu</th><th class="n">Terjual</th><th class="n">Omzet</th><th class="n">HPP</th><th class="n">Laba</th><th class="n">Margin</th></tr></thead><tbody>' +
        menuShow.map((x, i) => { const mg = pct(x.laba, x.omset); return '<tr><td>' + (i + 1) + '</td><td>' + esc(x.nama) + '</td><td class="n">' + num(x.qty) + '</td><td class="n">' + rp(x.omset) + '</td><td class="n">' + rp(x.hpp) + '</td><td class="n"><b>' + rp(x.laba) + '</b></td><td class="n"><span class="pill' + (mg < 100 - target - 0.0001 + 0 && mg < 70 ? ' warn' : '') + '">' + Math.round(mg) + '%</span></td></tr>'; }).join('') +
        '</tbody></table>' + (menu.length > menuShow.length ? '<p class="note">… dan ' + (menu.length - menuShow.length) + ' menu lainnya.</p>' : '') +
        (lowM ? '<p class="note">💡 Margin terendah: <b>' + esc(lowM.nama) + '</b> (' + Math.round(pct(lowM.laba, lowM.omset)) + '%). Pertimbangkan cek harga jual atau resepnya.</p>' : '')
        : '<div class="empty">Belum ada penjualan</div>') + '</div>' +
      '<div class="grid2"><div class="card"><div class="ch"><h2>Biaya operasional</h2><span>' + rp(r.opexTotal) + '</span></div>' + hbar(opex, r.opexTotal) + '</div><div>' +
      '<div class="card"><div class="ch"><h2>Kas & shift</h2></div>' +
      kv('Shift ditutup', D.shift.jumlah) +
      kv('Shift ada selisih laci', D.shift.selisihShift + ' shift' + (D.shift.selisihShift ? ' · ' + rp(D.shift.selisih) : ''), D.shift.selisih < 0 ? 'dn' : '') +
      kv('Shift ditutup otomatis', D.shift.otomatis, D.shift.otomatis ? 'dn' : '') +
      kv('Cek QRIS cocok', D.shift.qrisCek ? D.shift.qrisCocok + '/' + D.shift.qrisCek + ' shift dicek' : 'belum ada yang dicek') +
      kv('Setoran diterima owner', rp(D.shift.setoranDiterima)) +
      (D.shift.setoranMenunggu ? kv('Setoran belum diterima', rp(D.shift.setoranMenunggu), 'dn') : '') + '</div>' +
      '<div class="card"><div class="ch"><h2>Saldo akun</h2><span>per ' + dibuat + '</span></div>' +
      // susunan sama dengan Beranda: Kedai = laci tunai + QRIS/bank
      (saldoKeys.length ? saldoKeys.map((k) => kv(esc(k), rp(saldo[k])) + (k === 'Kedai' && r.saldo.laci != null ? '<div class="kv sub"><span>↳ Laci tunai belum disetor</span><b>' + rp(r.saldo.laci) + '</b></div><div class="kv sub"><span>↳ QRIS / bank</span><b>' + rp(r.saldo.nonTunai) + '</b></div>' : '')).join('') +
        '<div class="kv tot"><span>Total</span><b>' + rp(saldoTot) + '</b></div><p class="note">Laci tunai di luar modal laci. Sama dengan "Posisi uang saat ini" di Beranda.</p>' : '<div class="empty">—</div>') + '</div>' +
      '</div></div>' +
      '<div class="grid2"><div class="card"><div class="ch"><h2>Perubahan harga bahan</h2><span>awal → akhir bulan</span></div>' +
      (D.harga && D.harga.length ? '<table class="tb sm"><thead><tr><th>Bahan</th><th class="n">Awal</th><th class="n">Akhir</th><th class="n">Rata-rata</th></tr></thead><tbody>' +
        D.harga.map((x) => '<tr><td>' + esc(x.nama) + ' <small>/' + esc(x.satuan) + '</small></td><td class="n">' + rpU(x.awal) + '</td><td class="n">' + rpU(x.akhir) + ' <span class="chg ' + (x.ubah > 0 ? 'dn' : 'up') + '">' + (x.ubah > 0 ? '▲' : '▼') + Math.round(Math.abs(x.ubah)) + '%</span></td><td class="n"><b>' + rpU(x.rata) + '</b></td></tr>').join('') + '</tbody></table>'
        : '<div class="empty">Tidak ada perubahan harga bahan baku bulan ini</div>') + '</div>' +
      '<div class="card"><div class="ch"><h2>Stok bahan</h2></div>' +
      (D.stok ? '<div class="kv tot"><span>Total nilai bahan baku</span><b>' + rp(D.stok.nilai) + '</b></div>' + kv('Jumlah bahan', D.stok.items.length + ' bahan') + '<p class="note">Rincian semua bahan per kategori di halaman 3. Posisi per ' + dLabel(D.stok.waktu) + '.</p>'
        : '<div class="empty">Data stok belum tersedia.</div>') +
      kv('Selisih stok opname', r.opnameAda ? rp(r.selisihStok) : 'belum diisi', r.selisihStok < 0 ? 'dn' : '') + '</div></div>' +
      '<div class="card notes"><div class="ch"><h2>Catatan owner</h2></div><div class="lines"></div></div>' +
      '<footer>Dibuat otomatis oleh aplikasi ' + cafe + ' · ' + dibuat + ' · halaman 2/2</footer></section>';

    // halaman 3: semua bahan baku per kategori, subtotal & total nilai
    let page3 = '';
    if (D.stok && D.stok.items.length) {
      const g = {}; D.stok.items.forEach((x) => { (g[x.kategori || 'Lainnya'] = g[x.kategori || 'Lainnya'] || []).push(x); });
      const ks = Object.keys(g).sort((a, b) => (a === 'Lainnya') - (b === 'Lainnya') || a.localeCompare(b, 'id'));
      page3 = '<section class="page"><div class="card"><div class="ch"><h2>Stok bahan baku</h2><span>posisi ' + (D.stok.akhirBulan ? 'akhir bulan, ' : '') + dLabel(D.stok.waktu) + '</span></div>' +
        '<div class="stk">' + ks.map((k) => { const sub = g[k].reduce((a, x) => a + x.nilai, 0);
          return '<div class="stk-g"><div class="stk-h"><b>' + esc(k) + '</b><b>' + rp(sub) + '</b></div>' + g[k].sort((a, b) => a.bahan.localeCompare(b.bahan, 'id')).map((x) =>
            '<div class="stk-r' + (x.stok < 0 ? ' dn' : '') + '"><span>' + esc(x.bahan) + '</span><span>' + (x.stok < 0 ? '−' : '') + num(Math.abs(x.stok)) + ' ' + esc(x.satuan) + '</span><span>' + rp(x.nilai) + '</span></div>').join('') + '</div>'; }).join('') + '</div>' +
        '<div class="kv tot" style="margin-top:8px"><span>Total nilai bahan baku</span><b>' + rp(D.stok.nilai) + '</b></div>' +
        '<p class="note">Nilai = sisa stok × harga rata-rata bahan' + (D.stok.akhirBulan ? ' saat ini' : '') + '. Stok minus (merah) tidak dihitung nilainya; cek resep atau isi stok opname.</p></div>' +
        '<footer>' + cafe + ' · Laporan ' + mLabel(D.month) + ' · halaman 3/3</footer></section>';
    }
    if (page3) { page1 = page1.replace('halaman 1/2', 'halaman 1/3'); page2 = page2.replace('halaman 2/2', 'halaman 2/3'); }
    return '<div class="rpt">' + page1 + page2 + page3 + '</div>';
  }
  window.KasLaporan = { build: build, monthLabel: mLabel };
})();
