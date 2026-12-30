/* ============================================================
   KAS CAFE v2 — Logika aplikasi (frontend). Tidak perlu diubah.
   ============================================================ */
(() => {
  'use strict';
  const CFG = window.APP_CONFIG || {};
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const app = $('#app');

  /* ---------------- Penyimpanan lokal ---------------- */
  const LS = {
    get(k, d) { try { const v = localStorage.getItem('kc2_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('kc2_' + k, JSON.stringify(v)); } catch (e) { /* */ } },
    del(k) { try { localStorage.removeItem('kc2_' + k); } catch (e) { /* */ } }
  };
  const newId = () => 'T' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 8).toUpperCase();

  const S = {
    token: LS.get('token', null), role: LS.get('role', null), exp: LS.get('exp', 0), name: LS.get('name', ''),
    deviceId: LS.get('device', null) || newId(), master: LS.get('master', null),
    tab: 'home', ktab: 'jual', period: LS.get('period', 'month'), custom: LS.get('custom', { from: '', to: '' }),
    cache: {}, hist: { q: '', cc: '', jenis: '', from: '', to: '', limit: 120, ex: null }, cart: {}, jcart: {},
    metode: LS.get('metode', 'Cash'), charts: [], month: null, kt: null
  };
  LS.set('device', S.deviceId);

  /* ---------------- Format ---------------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rp = (n) => (n < 0 ? '-' : '') + 'Rp ' + Math.abs(Math.round(n || 0)).toLocaleString('id-ID');
  const rpShort = (n) => { const a = Math.abs(n || 0), s = n < 0 ? '-' : ''; if (a >= 1e9) return s + (a / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' M'; if (a >= 1e6) return s + (a / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt'; if (a >= 1e3) return s + Math.round(a / 1e3) + ' rb'; return s + a; };
  const num = (n) => (Math.round((n || 0) * 100) / 100).toLocaleString('id-ID');
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parseYmd = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  const todayStr = () => ymd(new Date());
  // Tanggal bisnis: ikut tanggal buka shift; tanpa shift, sebelum jam 05.00 dihitung hari kemarin
  const bizToday = () => {
    const sh = S.master && S.master.shift; if (sh && sh.tanggal) return sh.tanggal;
    const d = new Date(); if (d.getHours() < ((S.master && S.master.jamGantiHari) || 5)) d.setDate(d.getDate() - 1);
    return ymd(d);
  };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const dayLabel = (s) => { const d = parseYmd(s); return d ? d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : s; };
  const shortDate = (s) => { const d = parseYmd(s); return d ? d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : s; };
  const monthLabel = (m) => { const d = parseYmd(m + '-01'); return d ? d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }) : m; };
  const pct = (a, b) => (b ? ((a - b) / Math.abs(b)) * 100 : null);
  const digits = (s) => String(s == null ? '' : s).replace(/\D/g, '');
  const fmtDigits = (s) => { const d = digits(s).replace(/^0+(?=\d)/, ''); return d ? Number(d).toLocaleString('id-ID') : ''; };
  const initials = (s) => String(s || '?').trim().slice(0, 1).toUpperCase();
  const cafe = () => (S.master && S.master.settings && S.master.settings.namaCafe) || CFG.CAFE_NAME || 'Cafe';

  const I = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    sync: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M3 21v-5h5"/></svg>',
    out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/><circle cx="10" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/></svg>',
    wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 7H5a2 2 0 0 1 0-4h13v4"/><path d="M3 5v14a2 2 0 0 0 2 2h15V7"/><circle cx="16" cy="14" r="1.3"/></svg>',
    cup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 2v3M12 2v3"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>'
  };

  /* ---------------- Toast & modal ---------------- */
  function toast(msg, type = '', ms = 2800) {
    const t = document.createElement('div');
    t.className = 'toast ' + type;
    t.innerHTML = '<b>' + (type === 'ok' ? (document.body.classList.contains('fx1') ? '<svg class="fx-ck" viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9"/></svg>' : '✓') : type === 'err' ? '!' : type === 'warn' ? '⏳' : '•') + '</b><span>' + esc(msg) + '</span>';
    $('#toasts').appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 260); }, ms);
  }
  /* v4.5: toast dengan tombol (mis. "Ganti ke Cash" setelah simpan) */
  function toastAksi(msg, label, fn, ms = 10000) {
    const t = document.createElement('div'); t.className = 'toast ok aksi';
    t.innerHTML = '<b>✓</b><span>' + esc(msg) + '</span><button type="button">' + esc(label) + '</button>';
    let habis = false; const tutup = () => { if (habis) return; habis = true; t.classList.add('out'); setTimeout(() => t.remove(), 260); };
    t.querySelector('button').onclick = () => { tutup(); fn(); };
    $('#toasts').appendChild(t); setTimeout(tutup, ms);
    return t;
  }
  /* ---------------- Tombol kembali HP ----------------
     Setiap jendela/fitur yang terbuka = satu entri riwayat browser, jadi satu tekan tombol kembali menutup satu lapisan:
     dialog → jendela → (tab lain → tab utama) → "tekan sekali lagi untuk keluar". */
  const NAV = { lay: [], d: (history.state && history.state.d) || 0, self: false, armed: false, t: 0 };
  const navLay = () => (NAV.lay = NAV.lay.filter((l) => !l.done && document.body.contains(l.el)));
  const navTab = () => (S.role === 'owner' ? S.tab !== 'home' : S.ktab !== 'jual' && !!$('.nav')) ? 1 : 0;
  const navWant = () => (!S.token || NAV.armed) ? 0 : 1 + navTab() + navLay().length;
  function navSync() {
    if (NAV.self) return;
    const w = navWant();
    while (NAV.d < w) { NAV.d++; history.pushState({ d: NAV.d }, ''); }
    if (NAV.d > w) { NAV.self = true; const n = w - NAV.d; NAV.d = w; history.go(n); setTimeout(() => { NAV.self = false; }, 400); }
  }
  const navSoon = () => { clearTimeout(NAV.t); NAV.t = setTimeout(navSync, 340); };   // ditunda: jendela sering ditutup lalu langsung dibuka lagi
  function layer(el, back) { const l = { el, back, done: false }; NAV.lay.push(l); navSync(); return () => { l.done = true; navSoon(); }; }
  function goBack() {
    if (combo.el) return comboHide();
    const l = navLay().slice(-1)[0];
    if (l) return l.back();
    if (navTab()) { if (S.role === 'owner') showTab('home'); else { S.ktab = 'jual'; renderKasir(); } return; }
    if (!S.token) return;
    NAV.armed = true; toast('Tekan sekali lagi untuk keluar', '', 2200);
    setTimeout(() => { NAV.armed = false; navSync(); }, 2300);
  }
  window.addEventListener('popstate', (e) => {
    const d = (e.state && e.state.d) || 0, mundur = d < NAV.d;
    if (NAV.self) { NAV.self = false; NAV.d = d; return navSoon(); }
    NAV.d = d;
    if (mundur) goBack();
    navSoon();
  });
  document.addEventListener('click', navSoon, true);

  /* opts.guard = tanya dulu bila ada isian yang belum disimpan (kolom ber-class "nog" diabaikan, mis. kotak cari) */
  function openSheet(html, opts = {}) {
    const n = navLay().filter((l) => l.sheet).length, z = Math.min(48, 40 + n * 2);
    const bd = document.createElement('div'); bd.className = 'backdrop';
    const sh = document.createElement('div'); sh.className = 'sheet';
    bd.style.zIndex = z; sh.style.zIndex = z + 1;   // latar gelap di atas jendela sebelumnya: ketukan di luar menutup jendela teratas
    sh.innerHTML = '<div class="grab"></div>' + html;
    document.body.append(bd, sh);
    document.body.style.overflow = 'hidden';
    let closed = false, kotor = false, tanya = false, off = null;
    if (opts.guard) ['input', 'change'].forEach((ev) => sh.addEventListener(ev, (e) => { if (!e.target.classList.contains('nog')) kotor = true; }));
    const close = () => {
      if (closed) return; closed = true; if (off) off();
      sh.classList.add('closing'); bd.classList.add('closing');
      setTimeout(() => {
        sh.remove(); bd.remove();
        if (!$('.sheet')) { document.body.style.overflow = ''; if (S.perluGambar && S.token) { S.perluGambar = false; refreshView(); } }
        if (opts.onClose) opts.onClose();
      }, 220);
    };
    const minta = async () => {
      if (closed || tanya) return; tanya = true;
      try {
        if (opts.beforeClose && !(await opts.beforeClose())) return;
        if (kotor && !await confirmBox('Ada isian yang belum disimpan', 'Isian ini akan hilang bila ditutup. Tetap tutup?', 'Ya, tutup', true)) return;
      } finally { tanya = false; }
      comboHide(); close();
    };
    bd.addEventListener('click', minta);
    off = layer(sh, minta); NAV.lay[NAV.lay.length - 1].sheet = true;
    // geser garis kecil di atas ke bawah untuk menutup
    const gr = sh.firstChild; let y0 = null, dy = 0;
    gr.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; dy = 0; }, { passive: true });
    gr.addEventListener('touchmove', (e) => { if (y0 === null) return; dy = Math.max(0, e.touches[0].clientY - y0); sh.style.transform = 'translateY(' + dy + 'px)'; e.preventDefault(); }, { passive: false });
    gr.addEventListener('touchend', () => { y0 = null; sh.style.transform = ''; if (dy > 80) minta(); });
    return { el: sh, close, bersih: () => { kotor = false; }, kotor: () => { kotor = true; } };
  }

  /* ---------------- Daftar panjang: cari, kategori & urutan tetap di atas; simpan tetap di bawah ---------------- */
  const abjad = (a, b) => String(a).localeCompare(String(b), 'id', { sensitivity: 'base', numeric: true });
  const beliTgl = (nama) => ((S.master && S.master.beli) || {})[String(nama).trim().toLowerCase()] || null;
  const URUT_BELI = [['az', 'Abjad'], ['baru', 'Terakhir dibeli'], ['lama', 'Pertama dibeli']];
  const urutBeli = () => (S.master && S.master.beli ? URUT_BELI : URUT_BELI.slice(0, 1));
  // bandingkan dua barang; tgl(x) = [pertama, terakhir] atau null (belum pernah dibeli → paling bawah)
  const cmpBeli = (mode, nama, tgl) => (a, b) => {
    const A = mode === 'az' ? null : tgl(a), B = mode === 'az' ? null : tgl(b);
    if (mode !== 'az') { if (!A !== !B) return A ? -1 : 1; if (A && B) { const c = mode === 'baru' ? B[1].localeCompare(A[1]) : A[0].localeCompare(B[0]); if (c) return c; } }
    return abjad(nama(a), nama(b));
  };
  function urutGet(key, opsi) { const v = LS.get('urut_' + key, 'az'); return opsi.some((o) => o[0] === v) ? v : 'az'; }
  const optHTML = (list, cur) => list.map((o) => '<option value="' + esc(o[0]) + '"' + (o[0] === cur ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('');
  /** o = { q, ph, kat, kats: [nama], semua, urut, opsi: [[k, label]] } */
  function barDaftar(o) {
    const k = o.kats && o.kats.length > 1, u = o.opsi && o.opsi.length > 1;
    return '<div class="ld-top"><input class="input sm nog" data-ld="q" placeholder="' + esc(o.ph || 'Cari…') + '" value="' + esc(o.q || '') + '" autocomplete="off">' +
      (k || u ? '<div class="' + (k && u ? 'row2' : '') + '" style="margin-top:8px">' +
        (k ? '<select class="input sm nog" data-ld="kat" aria-label="Kategori">' + optHTML([['', o.semua || 'Semua kategori']].concat(o.kats.map((x) => [x, x])), o.kat || '') + '</select>' : '') +
        (u ? '<select class="input sm nog" data-ld="urut" aria-label="Urutkan">' + optHTML(o.opsi, o.urut) + '</select>' : '') + '</div>' : '') + '</div>';
  }
  function pasangBar(root, st, key, ubah) {
    const bar = $('.ld-top', root); if (!bar) return;
    const f = (e) => {
      const k = e.target.dataset.ld; if (!k) return;
      st[k] = k === 'q' ? e.target.value.trim().toLowerCase() : e.target.value;
      if (k === 'urut') LS.set('urut_' + key, st.urut);
      ubah(k);
      const sc = root.closest('.sheet'); if (sc && k !== 'q') { const y = bar.offsetTop - 10; if (sc.scrollTop > y) sc.scrollTop = y; }
    };
    bar.addEventListener('input', (e) => { if (e.target.dataset.ld === 'q') f(e); });
    bar.addEventListener('change', (e) => { if (e.target.dataset.ld !== 'q') f(e); });
  }
  /* Baris ringkas yang dibuka di tempatnya (satu terbuka). isi(k) dipanggil saat dibuka. */
  function lipat(host, scroller, isi, onUbah) {
    host.addEventListener('click', (e) => {
      const h = e.target.closest('.lp-h'); if (!h || !host.contains(h)) return;
      const box = h.parentElement, buka = !box.classList.contains('on'), y = h.getBoundingClientRect().top;
      $$('.lp.on', host).forEach((x) => { x.classList.remove('on'); $('.lp-h', x).setAttribute('aria-expanded', 'false'); $('.lp-b', x).innerHTML = ''; });
      if (buka) { box.classList.add('on'); h.setAttribute('aria-expanded', 'true'); $('.lp-b', box).innerHTML = isi(box.dataset.k); }
      const beda = h.getBoundingClientRect().top - y;   // baris yang diketuk tidak bergeser dari tempatnya
      if (beda) { if (scroller) scroller.scrollTop += beda; else window.scrollBy(0, beda); }
      if (onUbah) onUbah(buka ? box.dataset.k : '');
    });
  }
  const lipatRow = (k, judul, sub, kanan, isi) => '<div class="lp' + (isi ? ' on' : '') + '" data-k="' + esc(k) + '"><button class="lp-h" aria-expanded="' + !!isi + '"><span class="lp-c">›</span><span class="lp-t"><b>' + judul + '</b><small>' + sub + '</small></span><span class="lp-r num">' + kanan + '</span></button><div class="lp-b">' + (isi || '') + '</div></div>';
  /* Tombol ↑ kembali ke atas, untuk jendela teratas atau halaman */
  (() => {
    const b = document.createElement('button'); b.id = 'keAtas'; b.setAttribute('aria-label', 'Kembali ke atas'); b.textContent = '↑'; document.body.append(b);
    const src = () => { const a = $$('.sheet:not(.closing)'); return a.length ? a[a.length - 1] : null; };
    const cek = () => { const sh = src(), y = sh ? sh.scrollTop : window.scrollY; b.classList.toggle('on', y > 500 && !$('#rptView') && !document.body.classList.contains('cart-open')); b.classList.toggle('di-sheet', !!sh); };
    document.addEventListener('scroll', cek, true); document.addEventListener('click', () => setTimeout(cek, 260), true);
    b.onclick = () => { const sh = src(); if (sh) sh.scrollTo({ top: 0, behavior: fxLv() ? 'smooth' : 'auto' }); else window.scrollTo({ top: 0, behavior: fxLv() ? 'smooth' : 'auto' }); };
  })();
  /* Dropdown pilihan buatan sendiri untuk semua <input list="...">.
     Datalist bawaan browser tidak muncul di sebagian HP Android / mode aplikasi (PWA). */
  const combo = { el: null, input: null };
  function comboOpts(inp) {
    const dl = document.getElementById(inp.dataset.list); if (!dl) return [];
    return [...dl.querySelectorAll('option')].map((o) => ({ v: o.value, l: o.getAttribute('label') || '' })).filter((o) => o.v);
  }
  function comboHide() { if (combo.el) combo.el.remove(); combo.el = null; combo.input = null; }
  function comboPlace() {
    const inp = combo.input, el = combo.el; if (!inp || !el) return;
    if (!document.body.contains(inp)) return comboHide();
    const r = inp.getBoundingClientRect(), vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    const below = vh - r.bottom - 8, above = r.top - 8, up = below < 160 && above > below;
    el.style.left = Math.max(8, r.left) + 'px'; el.style.width = Math.max(r.width, 200) + 'px';
    el.style.maxHeight = Math.max(120, Math.min(260, up ? above : below)) + 'px';
    if (up) { el.style.top = ''; el.style.bottom = (window.innerHeight - r.top + 4) + 'px'; } else { el.style.bottom = ''; el.style.top = (r.bottom + 4) + 'px'; }
  }
  function comboShow(inp) {
    const q = inp.value.trim().toLowerCase();
    let opts = comboOpts(inp);
    const exact = opts.some((o) => o.v.toLowerCase() === q);
    if (q && !exact) opts = opts.filter((o) => o.v.toLowerCase().includes(q) || o.l.toLowerCase().includes(q));
    if (!opts.length) return comboHide();
    if (!combo.el) { combo.el = document.createElement('div'); combo.el.className = 'combo-panel'; document.body.append(combo.el); }
    combo.input = inp;
    combo.el.innerHTML = opts.slice(0, 80).map((o) => '<button type="button" class="combo-opt' + (o.v.toLowerCase() === q ? ' on' : '') + '" data-v="' + esc(o.v) + '"><span>' + esc(o.v) + '</span>' + (o.l ? '<small>' + esc(o.l) + '</small>' : '') + '</button>').join('');
    comboPlace();
  }
  document.addEventListener('focusin', (e) => {
    const inp = e.target;
    if (!(inp instanceof HTMLInputElement)) return;
    if (inp.hasAttribute('list')) { inp.dataset.list = inp.getAttribute('list'); inp.removeAttribute('list'); inp.setAttribute('autocomplete', 'off'); }
    if (inp.dataset.list) comboShow(inp); else comboHide();
  });
  document.addEventListener('input', (e) => { if (!combo.skip && e.target.dataset && e.target.dataset.list) comboShow(e.target); });
  document.addEventListener('pointerdown', (e) => {
    if (!combo.el) return;
    const opt = e.target.closest('.combo-opt');
    if (opt) {
      e.preventDefault();
      const inp = combo.input; inp.value = opt.dataset.v; comboHide();
      combo.skip = true;
      try { inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); } finally { combo.skip = false; }
      return;
    }
    if (!e.target.closest('.combo-panel') && e.target !== combo.input) comboHide();
  }, true);
  document.addEventListener('focusout', (e) => { if (e.target === combo.input) setTimeout(() => { if (document.activeElement !== combo.input) comboHide(); }, 150); });
  window.addEventListener('resize', comboPlace);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', comboPlace);
  document.addEventListener('scroll', (e) => { if (combo.el && !combo.el.contains(e.target)) comboPlace(); }, true);

  function confirmBox(title, msg, okLabel = 'Ya', danger = false, info = false) {
    return new Promise((resolve) => {
      const bd = document.createElement('div'); bd.className = 'backdrop dialog-bd';
      const dl = document.createElement('div'); dl.className = 'dialog';
      dl.innerHTML = '<h4>' + esc(title) + '</h4><p>' + esc(msg) + '</p><div class="acts">' + (info ? '' : '<button class="btn btn-ghost btn-sm" data-r="0">Tidak</button>') +
        '<button class="btn btn-sm ' + (danger ? 'btn-danger' : 'btn-primary') + '" data-r="1">' + esc(okLabel) + '</button></div>';
      document.body.append(bd, dl);
      let off = null;
      const done = (v) => { if (off) off(); bd.remove(); dl.remove(); resolve(v); };
      off = layer(dl, () => done(false));
      bd.onclick = () => done(false);
      dl.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (b) done(b.dataset.r === '1'); });
    });
  }
  function busy(btn, on, label) {
    if (!btn) return;
    if (on) { btn.dataset.label = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>' + (label ? ' ' + esc(label) : ''); }
    else { btn.disabled = false; if (btn.dataset.label) btn.innerHTML = btn.dataset.label; }
  }
  const skeleton = (n) => Array.from({ length: n }, (_, i) => '<div class="sk" style="height:' + (i ? 70 : 140) + 'px;margin-bottom:12px"></div>').join('');
  function errBox(e, retry) {
    setTimeout(() => { const b = $('#retryBtn'); if (b) b.onclick = retry; });
    return '<div class="empty"><div class="e">' + (e.network ? '📡' : '⚠️') + '</div><b>' + esc(e.message) + '</b><br><br><button class="btn btn-ghost btn-sm" id="retryBtn" style="width:auto;padding:0 20px">Coba lagi</button></div>';
  }

  /* ---------------- API & antrian offline ---------------- */
  const err = (msg, extra) => Object.assign(new Error(msg), extra || {});
  /* Simpanan tampilan di HP: data terakhir tiap fitur tampil seketika, lalu diperbarui di belakang.
     Setiap ada perubahan data dari HP ini, simpanan halaman yang terkait dibuang; halaman lain ditandai "basi":
     tetap tampil seketika, tetapi tombol simpannya terkunci sampai data terbaru masuk. */
  const AKSI_BACA = { bootstrap: 1, list: 1, report: 1, shifts: 1, stokBahan: 1, stock: 1, purchases: 1, presensiList: 1, presensiFoto: 1, presensiRekap: 1,
    asetList: 1, kasirUsers: 1, cekNamaBahan: 1, infoBahan: 1, kasirToday: 1, rekap: 1, ping: 1, akunDetail: 1, racikan: 1, namaLama: 1 };
  const swrMem = {};
  function swrClear() { for (const k in swrMem) delete swrMem[k]; LS.del('swr'); }
  const TERKAIT = { presensiVerify: ['presensiList', 'presensiRekap'], confirmDeposit: ['shifts'], openShift: ['shifts'], closeShift: ['shifts'], saveKasirUser: ['kasirUsers'], deleteKasirUser: ['kasirUsers'],
    saveAset: ['asetList'], opnameAset: ['asetList'], saveOpname: ['stock', 'stokBahan'], tambahBahan: ['stock', 'stokBahan'], jadikanBahan: ['stock', 'stokBahan'], gabungBahan: ['stock', 'stokBahan'], hapusBahan: ['stock', 'stokBahan'], pulihkanBahan: ['stock', 'stokBahan'], saveBahanKat: ['stock', 'stokBahan'] };
  function swrBasi(action) {
    for (const k in swrMem) delete swrMem[k];
    const c = LS.get('swr', {}), T = TERKAIT[action] || [];
    for (const k in c) { if (T.indexOf(k.split('|')[1]) >= 0) delete c[k]; else c[k].b = 1; }
    LS.set('swr', c);
  }
  /* Tanda kecil di judul jendela: memperbarui… / gagal (ketuk untuk coba lagi) */
  function tandaBaru(host, txt, ulang) {
    if (!host) return;
    const h = $('h3', host), t = $('.mbr', host); if (t) t.remove();
    if (!txt || !h) return;
    h.insertAdjacentHTML('beforeend', ' <button type="button" class="mbr' + (ulang ? ' gagal' : '') + '">' + esc(txt) + '</button>');
    if (ulang) $('.mbr', h).onclick = ulang;
  }
  function apiCached(action, data, onFresh, host) {
    const key = (S.role || '') + '|' + action + '|' + JSON.stringify(data || {}), all = LS.get('swr', {}), hit = all[key];
    const net = () => { const mut = S.mut || 0; return api(action, data).then((v) => {
      const sah = mut === (S.mut || 0);   // tidak ada perubahan data selagi menunggu
      if (sah) swrMem[key] = Date.now();
      const js = JSON.stringify(v), c = LS.get('swr', {});
      if (js.length < 350000) { c[key] = { t: Date.now(), v }; if (!sah) c[key].b = 1; const ks = Object.keys(c).sort((a, b) => c[a].t - c[b].t); while (ks.length > 14) delete c[ks.shift()]; LS.set('swr', c); }
      return { v, berubah: !hit || JSON.stringify(hit.v) !== js };
    }); };
    if (!hit) return net().then((x) => x.v);
    if (!swrMem[key] || Date.now() - swrMem[key] > 8000) {
      const muat = () => {
        if (host) { host.classList.toggle('basi', !!hit.b); tandaBaru(host, 'memperbarui…'); }
        net().then((x) => { if (host) { host.classList.remove('basi'); tandaBaru(host); } if (x.berubah && onFresh) onFresh(x.v, !!hit.b); })
          .catch(() => tandaBaru(host, 'gagal memperbarui · coba lagi', muat));
      };
      muat();
    }
    return Promise.resolve(hit.v);
  }
  async function api(action, data = {}, timeout = 45000) {
    if (!CFG.API_URL || /^TEMPEL/.test(CFG.API_URL)) throw err('URL Apps Script belum diisi di config.js', { user: true });
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), timeout);
    let res;
    try {
      res = await fetch(CFG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action, data, token: S.token, deviceId: S.deviceId, name: S.name }), signal: ctrl.signal, redirect: 'follow' });
    } catch (e) { throw err(navigator.onLine ? 'Tidak bisa terhubung ke server.' : 'Tidak ada koneksi internet.', { network: true }); }
    finally { clearTimeout(timer); }
    let j;
    try { j = await res.json(); } catch (e) { throw err('Respons server tidak valid. Periksa URL dan pengaturan deploy.'); }
    if (!j.ok) { if (j.auth) { forceLogout(); throw err(j.error, { auth: true }); } throw err(j.error || 'Gagal memproses.', { user: true }); }
    if (action === 'login' || action === 'logout') { swrClear(); S.kt = null; LS.del('kt'); }
    if (!AKSI_BACA[action]) { swrBasi(action); S.mut = (S.mut || 0) + 1; }
    return j;
  }
  const QUEUEABLE = { addSale: 1, addPettyCash: 1, addStaffMeal: 1, addTransaction: 1, gantiMetode: 1 };
  /* v4.5: transaksi yang ditolak server tidak dibuang diam-diam: disimpan di HP sampai kasir mengirim ulang atau menghapusnya */
  const getTolak = () => LS.get('ditolak', []);
  function tolak(it, msg) {
    const l = getTolak(); l.push(Object.assign({}, it, { error: msg, waktu: Date.now() })); LS.set('ditolak', l.slice(-30));
    toast('Transaksi ditolak server: ' + msg, 'err', 6000); drawTolak();
  }
  const fmtJam = (t) => { const d = new Date(t); return ('0' + d.getHours()).slice(-2) + '.' + ('0' + d.getMinutes()).slice(-2); };
  function drawTolak() {
    const host = $('#kTolak'); if (!host) return;
    const l = getTolak();
    host.innerHTML = l.map((x, i) => '<div class="alert red" style="margin-bottom:10px;display:block"><b>⚠️ ' + (x.action === 'addSale' ? 'Penjualan' : x.action === 'gantiMetode' ? 'Ganti metode' : 'Transaksi') + ' belum tersimpan di server</b>' +
      '<div style="font-size:12.5px;margin:4px 0 8px">' + (x.meta ? rp(x.meta.total) + ' (' + esc(x.meta.metode) + ') · ' : '') + esc(fmtJam(x.waktu)) + ' — ' + esc(x.error) + '</div>' +
      '<div style="display:flex;gap:8px"><button class="btn btn-sm btn-primary" data-tl="ulang" data-i="' + i + '" style="width:auto;padding:0 14px">Kirim ulang</button><button class="btn btn-sm btn-ghost" data-tl="hapus" data-i="' + i + '" style="width:auto;padding:0 14px">Hapus</button></div></div>').join('');
    host.onclick = async (e) => {
      const b = e.target.closest('[data-tl]'); if (!b) return;
      const L = getTolak(), x = L[+b.dataset.i]; if (!x) return;
      if (b.dataset.tl === 'hapus' && !await confirmBox('Hapus dari HP?', 'Transaksi ini tidak akan tercatat. Pastikan memang tidak jadi atau sudah dicatat ulang.', 'Hapus', true)) return;
      L.splice(+b.dataset.i, 1); LS.set('ditolak', L);
      if (b.dataset.tl === 'ulang') { const y = Object.assign({}, x); delete y.error; delete y.waktu; enqueue(y); flush().then(refreshView); }
      drawTolak(); isiPending();
    };
  }
  /* penjualan yang belum terkirim ikut terhitung di "Penjualan shift ini" */
  function pendingJual() {
    const o = { cash: 0, qris: 0, qty: 0, n: 0 };
    getQueue().forEach((q) => { if (q.action !== 'addSale' || !q.meta) return; o.n++; o.qty += q.meta.qty || 0; if (q.meta.metode === 'QRIS') o.qris += q.meta.total; else o.cash += q.meta.total; });
    return o;
  }
  function isiPending() {
    const t = $('#kTotal'); if (!t || !S.kt) return;
    const r = S.kt, p = pendingJual();
    t.textContent = rp(r.cash + r.qris + p.cash + p.qris);
    $('#kSplit').textContent = 'Cash ' + rp(r.cash + p.cash) + ' · QRIS ' + rp(r.qris + p.qris) + ' · ' + (r.qty + p.qty) + ' item' + (p.n ? ' · ' + p.n + ' sedang dikirim' : '');
  }
  /* v4.5: ganti metode bayar (QRIS ↔ Cash) tanpa menghapus transaksi */
  async function gantiBayar(id, ke) {
    const q = getQueue(), it = q.find((x) => x.action === 'addSale' && x.data.id === id);
    if (it && !(flushing && q[0] === it)) {   // belum terkirim: cukup ubah di HP
      it.data.metode = ke; if (it.meta) it.meta.metode = ke; LS.set('queue', q);
      toast('Metode diganti ke ' + ke, 'ok'); isiPending(); return true;
    }
    if (it) { enqueue({ action: 'gantiMetode', data: { id, metode: ke } }); toast('Metode diganti ke ' + ke + ' (dikirim setelah penjualannya terkirim)', 'ok', 3500); return true; }
    const r = await submit('gantiMetode', { id, metode: ke });
    toast(r.queued ? 'Tidak ada sinyal. Ganti metode dikirim otomatis nanti.' : 'Metode diganti ke ' + ke + (r.fee ? ' · potongan QRIS ' + rp(r.fee) : ''), r.queued ? 'warn' : 'ok', 3500);
    loadKasir(); return true;
  }
  const getQueue = () => LS.get('queue', []);
  function enqueue(item) { const q = getQueue(); q.push(item); LS.set('queue', q); updateBadge(); }
  let flushing = false;
  async function flush(silent) {
    if (flushing || !S.token || !getQueue().length) return 0;
    flushing = true; let sent = 0;
    try {
      while (getQueue().length) {
        const it = getQueue()[0];
        try { await api(it.action, it.data); }
        catch (e) { if (e.network || e.auth) break; tolak(it, e.message); }
        const q = getQueue(); q.shift(); LS.set('queue', q); sent++;
      }
    } finally {
      flushing = false; updateBadge();
      if (sent) { if (!silent) toast(sent + ' transaksi tertunda terkirim', 'ok'); invalidate(); refreshView(); }
    }
    return sent;
  }
  async function submit(action, data) {
    if (QUEUEABLE[action] && !navigator.onLine) { enqueue({ action, data }); return { queued: true }; }
    try { return await api(action, data); }
    catch (e) { if (e.network && QUEUEABLE[action]) { enqueue({ action, data }); return { queued: true }; } throw e; }
  }
  function updateBadge() { const n = getQueue().length; $$('.q-badge').forEach((b) => { b.textContent = n; b.classList.toggle('hidden', !n); }); }
  window.addEventListener('online', () => flush());
  setInterval(() => flush(true), 30000);
  // v3.6: data lama tidak dibuang, hanya ditandai basi -> tetap bisa tampil sambil diperbarui di belakang
  const invalidate = () => { for (const k in S.cache) S.cache[k].t = 0; const sn = LS.get('snap', null); if (sn) { sn.t = 0; try { LS.set('snap', sn); } catch (e) { /* */ } } };
  // buang transaksi tertentu dari data tersimpan (setelah dihapus) agar tidak sempat muncul lagi
  const dropCached = (pred) => { for (const k in S.cache) S.cache[k].rows = S.cache[k].rows.filter((x) => !pred(x)); const sn = LS.get('snap', null); if (sn) { sn.rows = sn.rows.filter((x) => !pred(x)); try { LS.set('snap', sn); } catch (e) { /* */ } } };

  /* ---------------- Foto nota (dikompres di HP) ---------------- */
  function compressPhoto(file) {
    return new Promise((resolve, reject) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const max = 1280, k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', 0.7));
      };
      img.onerror = () => reject(new Error('Foto tidak bisa dibaca'));
      img.src = url;
    });
  }

  /* ============================================================
     LOGIN
     ============================================================ */
  function renderLogin(msg) {
    destroyCharts();
    let pin = '';
    app.innerHTML = '<div class="login"><img class="login-logo" src="icons/logo.png" alt="Logo ' + esc(cafe()) + '"><h1>Kas ' + esc(cafe()) + '</h1>' +
      '<div class="muted" style="margin-top:4px">Masukkan PIN untuk melanjutkan</div><div class="pin-dots" id="dots"></div>' +
      '<div class="err-msg" id="pinErr" style="min-height:18px">' + esc(msg || '') + '</div><div class="keypad">' +
      [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => '<button class="key" data-k="' + n + '">' + n + '</button>').join('') +
      '<button class="key fn" data-k="del">Hapus</button><button class="key" data-k="0">0</button><button class="key fn" data-k="ok">Masuk</button></div><div class="faint" style="font-size:12px;margin-top:18px">Versi ' + esc(VERSI[0].v) + '</div></div>';
    const dots = $('#dots');
    const draw = () => { dots.innerHTML = Array.from({ length: Math.max(6, pin.length) }, (_, i) => '<i class="' + (i < pin.length ? 'f' : '') + '"></i>').join(''); };
    draw();
    const go = async () => {
      if (pin.length < 6) { $('#pinErr').textContent = 'PIN minimal 6 angka'; return; }
      $('#pinErr').innerHTML = '<span class="spinner dark" style="display:inline-block;vertical-align:middle"></span>';
      try {
        const r = await api('login', { pin });
        Object.assign(S, { token: r.token, role: r.role, exp: r.exp }); setSrvTime(r.now);
        LS.set('token', r.token); LS.set('role', r.role); LS.set('exp', r.exp);
        if (r.nama) { S.name = r.nama; LS.set('name', r.nama); }
        if (r.role === 'kasir' && !r.nama && !S.name) askName(start); else start();
      } catch (e) { pin = ''; draw(); dots.classList.remove('shake'); void dots.offsetWidth; dots.classList.add('shake'); $('#pinErr').textContent = e.message; }
    };
    $('.keypad').addEventListener('click', (e) => {
      const k = e.target.closest('[data-k]'); if (!k) return;
      if (k.dataset.k === 'del') pin = pin.slice(0, -1); else if (k.dataset.k === 'ok') return go(); else if (pin.length < 12) pin += k.dataset.k;
      $('#pinErr').textContent = ''; draw();
    });
    document.onkeydown = (e) => {
      if (!$('.keypad')) return;
      if (/^\d$/.test(e.key) && pin.length < 12) { pin += e.key; draw(); } else if (e.key === 'Backspace') { pin = pin.slice(0, -1); draw(); } else if (e.key === 'Enter') go();
    };
  }
  function askName(next) {
    const m = openSheet('<h3>Siapa nama kasir?</h3><p class="muted" style="margin-top:-6px">Dicatat di setiap transaksi dan shift.</p>' +
      '<div class="field"><input class="input" id="nm" maxlength="30" placeholder="Contoh: Rina" value="' + esc(S.name) + '"></div><button class="btn btn-primary" id="okName">Simpan</button>', { onClose: () => next && next() });
    setTimeout(() => $('#nm', m.el).focus(), 300);
    $('#okName', m.el).onclick = () => { S.name = $('#nm', m.el).value.trim().slice(0, 30); LS.set('name', S.name); m.close(); };
  }
  function forceLogout(msg) {
    S.token = null; S.role = null; LS.del('token'); LS.del('role'); LS.del('exp'); LS.del('reps'); LS.del('swr'); LS.del('kt'); S.kt = null;
    $$('.sheet,.backdrop,.dialog').forEach((x) => x.remove()); document.body.style.overflow = ''; S.sudahPulih = false;
    renderLogin(msg || 'Sesi berakhir. Silakan masukkan PIN lagi.');
  }
  async function logout() {
    const q = getQueue().length + prsMine().length;
    if (!await confirmBox('Keluar?', q ? 'Masih ada ' + q + ' data (transaksi/presensi) belum terkirim; tetap tersimpan di HP ini dan terkirim saat kamu masuk lagi.' : 'Kamu perlu memasukkan PIN lagi untuk masuk.', 'Keluar', true)) return;
    api('logout').catch(() => { });
    kosongCart(); S.sudahPulih = false; S.tab = 'home'; S.ktab = 'jual';
    S.token = null; S.role = null; LS.del('token'); LS.del('role'); LS.del('exp');
    renderLogin();
  }

  /* ============================================================
     PRESENSI (v4.0) — selfie datang dengan watermark, antre bila tidak ada sinyal
     ============================================================ */
  // Jam server dicatat saat login/bootstrap, lalu dihitung maju dengan jam monoton (performance.now),
  // jadi mengubah jam di HP tidak mengubah jam di watermark.
  function setSrvTime(now) { if (!now) return; S.tBase = { srv: now, perf: performance.now() }; LS.set('tOff', now - Date.now()); }
  const srvNow = () => S.tBase ? Math.round(S.tBase.srv + performance.now() - S.tBase.perf) : Date.now() + (LS.get('tOff', 0) || 0);
  const HARI_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const BULAN_L = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const jkt = (ms) => { const d = new Date(ms + 7 * 3600e3); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), w: d.getUTCDay(), h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds() }; };
  const wmTgl = (ms) => { const t = jkt(ms); return HARI_ID[t.w] + ', ' + t.d + ' ' + BULAN_L[t.m] + ' ' + t.y; };
  const wmJam = (ms, sec) => { const t = jkt(ms); return pad(t.h) + '.' + pad(t.mi) + (sec ? '.' + pad(t.s) : ''); };
  const prsBiz = (ms) => { const t = jkt(ms - (jkt(ms).h < ((S.master && S.master.jamGantiHari) || 5) ? 864e5 : 0)); return t.y + '-' + pad(t.m + 1) + '-' + pad(t.d); };
  const prsQ = () => LS.get('prsQ', []);
  const prsQSave = (q) => { try { localStorage.setItem('kc2_prsQ', JSON.stringify(q)); return true; } catch (e) { return false; } };
  const prsMine = () => prsQ().filter((x) => x.nama === S.name);
  function needPresensi() {
    const p = S.role === 'kasir' && S.master && S.master.presensi;
    return !!(p && p.perlu && !prsMine().some((x) => x.tanggal === p.tanggal && x.jenis !== 'Pulang'));
  }
  function presensiChip() {
    const p = S.role === 'kasir' && S.master && S.master.presensi; if (!p) return '';
    const q = prsMine(), qPul = q.some((x) => x.jenis === 'Pulang');
    if (q.length) return ' · <span class="prs-chip wait">⏳ presensi ' + (qPul && q.length === 1 ? 'pulang ' : '') + 'belum terkirim</span>';
    if (p.pulang) return ' · <span class="prs-chip ok">🏁 sudah presensi pulang</span>';
    const pul = p.status === 'Disetujui' || p.status === 'Menunggu' ? ' · <button class="prs-chip go" id="prsPulang">🏁 Presensi pulang</button>' : '';
    if (p.status === 'Disetujui') return ' · <span class="prs-chip ok">✅ hadir</span>' + pul;
    if (p.status === 'Menunggu') return ' · <span class="prs-chip">📷 menunggu owner</span>' + pul;
    return '';
  }
  let prsSending = false;
  async function flushPresensi(silent) {
    if (prsSending || !S.token || S.role !== 'kasir') return 0;
    const mine = prsMine(); if (!mine.length) return 0;
    prsSending = true; let sent = 0;
    try {
      for (const it of mine) {
        try {
          const r = await api('presensiKirim', { id: it.id, foto: it.foto, fotoAt: it.fotoAt, jenis: it.jenis || 'Datang', shiftId: it.shiftId || '' }, 60000);
          if (S.master && S.master.presensi && S.master.presensi.tanggal === it.tanggal) S.master.presensi = Object.assign({}, S.master.presensi, it.jenis === 'Pulang' ? { pulang: true } : { status: r.status, perlu: r.status === 'Ditolak' });
          sent++;
        } catch (e) {
          if (e.network || e.auth) break;
          toast('Presensi ditolak server: ' + e.message, 'err', 6000);
        }
        prsQSave(prsQ().filter((x) => x.id !== it.id));
      }
    } finally {
      prsSending = false;
      if (sent) { LS.set('master', S.master); if (!silent) toast('Presensi terkirim ✓', 'ok', 3500); if (S.role === 'kasir' && $('#kView') && !$('.sheet')) renderKasir(); }
    }
    return sent;
  }
  window.addEventListener('online', () => flushPresensi());
  setInterval(() => flushPresensi(true), 45000);

  function drawWatermark(ctx, w, h, at, jenis) {
    const fs = Math.max(13, Math.round(w / 27)), pd = Math.round(fs * 0.8), lh = Math.round(fs * 1.4), bh = pd * 2 + lh * 3 + fs;
    const g = ctx.createLinearGradient(0, h - bh, 0, h);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.3, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,.78)');
    ctx.fillStyle = g; ctx.fillRect(0, h - bh, w, bh);
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'top'; ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 3;
    const y0 = h - pd - lh * 3;
    ctx.font = '800 ' + Math.round(fs * 1.2) + 'px sans-serif'; ctx.fillText(S.name || 'Karyawan', pd, y0);
    ctx.font = '600 ' + fs + 'px sans-serif'; ctx.fillText(wmTgl(at), pd, y0 + lh);
    ctx.fillText(wmJam(at) + ' WIB  ·  Presensi ' + (jenis === 'Pulang' ? 'pulang' : 'datang'), pd, y0 + lh * 2);
    ctx.font = '700 ' + Math.round(fs * 0.9) + 'px sans-serif'; ctx.textAlign = 'right';
    ctx.fillText('Kas ' + cafe(), w - pd, pd); ctx.textAlign = 'left'; ctx.shadowBlur = 0;
  }
  function prsShot(src, sw, sh, mirror, at, jenis) {
    const k = Math.min(1, 720 / Math.max(sw, sh)), w = Math.round(sw * k), h = Math.round(sh * k);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    if (mirror) { ctx.translate(w, 0); ctx.scale(-1, 1); }
    ctx.drawImage(src, 0, 0, w, h); ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawWatermark(ctx, w, h, at, jenis);
    return c.toDataURL('image/jpeg', 0.72);
  }
  function openPresensiCam(jenis) {
    if ($('#prsFull') || !S.master) return;
    jenis = jenis === 'Pulang' ? 'Pulang' : 'Datang';
    const pulang = jenis === 'Pulang', p = S.master.presensi || {}, ditolak = !pulang && p.status === 'Ditolak';
    const v = document.createElement('div'); v.id = 'prsFull';
    v.innerHTML = '<div class="prs-box"><img class="prs-logo" src="icons/logo.png" alt=""><h2>Presensi ' + (pulang ? 'pulang' : 'datang') + '</h2>' +
      '<p class="muted">' + (pulang ? 'Terima kasih, ' + esc(S.name || '') + '. Ambil foto selfie untuk mencatat jam pulang.' : ditolak ? 'Foto presensi sebelumnya <b>ditolak owner</b>. Ambil foto selfie lagi.' : 'Halo ' + esc(S.name || '') + ', ambil foto selfie untuk mencatat kehadiran hari ini.') + '</p>' +
      '<div class="prs-cam"><video id="prsVid" autoplay playsinline muted></video><img id="prsImg" class="hidden" alt="Foto presensi"><div class="prs-msg" id="prsMsg">Membuka kamera…</div></div>' +
      '<div class="prs-clock num" id="prsClock"></div><div id="prsAct" class="prs-act"></div>' +
      '<button class="btn btn-ghost btn-sm" id="prsOut" style="margin-top:12px">' + (pulang ? 'Nanti saja' : 'Bukan saya? Keluar') + '</button></div>';
    document.body.append(v); document.body.style.overflow = 'hidden';
    const offL = layer(v, () => { if (pulang) close(); });
    const vid = $('#prsVid', v), img = $('#prsImg', v), msg = $('#prsMsg', v), act = $('#prsAct', v);
    let stream = null, shot = null, shotAt = 0;
    const tick = () => { const c = $('#prsClock', v); if (c) c.textContent = wmTgl(srvNow()) + ' · ' + wmJam(srvNow(), true) + ' WIB'; };
    tick(); const clk = setInterval(tick, 1000);
    const stop = () => { if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; };
    const close = () => { offL(); stop(); clearInterval(clk); v.remove(); if (!$('.sheet')) document.body.style.overflow = ''; };
    const say = (t) => { msg.innerHTML = t; msg.classList.toggle('hidden', !t); };
    const fileBtn = '<label class="btn btn-ghost prs-file">📷 Buka kamera HP<input type="file" accept="image/*" capture="user" hidden></label>';
    const live = () => {
      shot = null; img.classList.add('hidden'); vid.classList.remove('hidden');
      act.innerHTML = stream ? '<button class="btn btn-primary" id="prsSnap">📸 Ambil foto</button>' : fileBtn;
      bindFile();
      const sn = $('#prsSnap', act); if (sn) sn.onclick = () => {
        if (!vid.videoWidth) return toast('Kamera belum siap, tunggu sebentar', 'warn');
        shotAt = srvNow(); shot = prsShot(vid, vid.videoWidth, vid.videoHeight, true, shotAt, jenis); preview();
        if (fxLv()) { const fl = document.createElement('div'); fl.className = 'fx-flash'; $('.prs-cam', v).append(fl); setTimeout(() => fl.remove(), 500); }
      };
    };
    const preview = () => {
      img.src = shot; img.classList.remove('hidden'); vid.classList.add('hidden'); say('');
      act.innerHTML = '<button class="btn btn-ghost" id="prsRe">Ulangi</button><button class="btn btn-primary" id="prsGo">Kirim presensi</button>';
      $('#prsRe', act).onclick = () => { if (!stream) { img.classList.add('hidden'); say('Ambil foto selfie dengan kamera depan.'); } live(); };
      $('#prsGo', act).onclick = send;
    };
    const bindFile = () => {
      const inp = $('input[type=file]', act); if (!inp) return;
      inp.onchange = () => {
        const f = inp.files && inp.files[0]; if (!f) return;
        if (f.lastModified && Math.abs(Date.now() - f.lastModified) > 10 * 60e3) { inp.value = ''; return say('Foto harus diambil langsung dari kamera <b>sekarang</b>, bukan dari galeri.'); }
        const u = URL.createObjectURL(f), im = new Image();
        im.onload = () => { URL.revokeObjectURL(u); shotAt = srvNow(); shot = prsShot(im, im.naturalWidth, im.naturalHeight, false, shotAt, jenis); preview(); };
        im.onerror = () => say('Foto tidak bisa dibaca. Coba lagi.');
        im.src = u;
      };
    };
    const send = async () => {
      const pi = S.master.presensi || {};
      const item = { id: 'PRS' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase(), nama: S.name, fotoAt: shotAt, tanggal: pi.tanggal || prsBiz(shotAt), foto: shot, jenis,
        shiftId: pulang ? (S.prsShift || pi.shiftId || '') : (S.master.shift && S.master.shift.id) || '' };
      if (!prsQSave(prsQ().concat([item]))) return toast('Memori HP penuh, foto tidak bisa disimpan. Coba lagi.', 'err');
      close();
      const n = await flushPresensi(true);
      if (n) toast(pulang ? 'Presensi pulang tercatat ✓ jam ' + wmJam(shotAt) : 'Presensi terkirim ✓ menunggu persetujuan owner', 'ok', 3500);
      else toast('Tidak ada sinyal. Foto presensi tersimpan dan terkirim otomatis saat sinyal kembali.', 'warn', 5000);
      if ($('#kView')) renderKasir();
    };
    $('#prsOut', v).onclick = () => { close(); if (!pulang) logout(); };
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 960 } }, audio: false })
        .then((st) => { if (!document.body.contains(v)) return st.getTracks().forEach((t) => t.stop()); stream = st; vid.srcObject = st; say(''); live(); })
        .catch(() => { say('Kamera tidak bisa dibuka di sini. Pakai tombol <b>Buka kamera HP</b>, lalu foto selfie.'); live(); });
    } else { say('Pakai tombol <b>Buka kamera HP</b>, lalu foto selfie.'); live(); }
  }

  /* ---------- Owner: verifikasi & rekap ---------- */
  const prsFotoCache = {};
  const mnt = (m) => m >= 60 ? Math.floor(m / 60) + ' j' + (m % 60 ? ' ' + m % 60 + ' m' : '') : m + ' mnt';
  const prsWaktu = (k) => { const a = []; if (k.telat) a.push('<span class="down">terlambat ' + mnt(k.telat) + '</span>'); if (k.lembur) a.push('<span class="up">lembur ' + mnt(k.lembur) + '</span>'); if (k.pulangAwal) a.push('<span class="down">pulang awal ' + k.pulangAwal + '×</span>'); if (k.tanpaPulang) a.push('<span class="faint">tanpa presensi pulang ' + k.tanpaPulang + '×</span>'); return a.length ? '<small class="prs-wk">' + a.join(' · ') + '</small>' : ''; };
  const prsKetCls = (k) => /terlambat|pulang awal|tidak presensi/.test(k || '') ? 'bad' : /lembur|lebih awal/.test(k || '') ? 'good' : '';
  const telatTxt = (m) => m >= 1440 ? Math.floor(m / 1440) + ' hari' : m >= 60 ? Math.floor(m / 60) + ' jam ' + (m % 60 ? m % 60 + ' mnt' : '') : m + ' menit';
  const prsKode = { '1': ['Hadir', 'ok'], s1: ['Hadir (S1)', 'ok'], s2: ['Hadir (S2)', 'ok'], s3: ['Hadir (S3)', 'ok'], i: ['Izin', 'info'], s: ['Sakit', 'info'], a: ['Tidak hadir', 'bad'] };
  async function openPresensi(tab) {
    let mode = tab || ((S.master.presensiMenunggu || 0) ? 'tunggu' : 'rekap'), bulan = bizToday().slice(0, 7), url = '';
    const m = openSheet('<h3>Presensi karyawan</h3><div class="seg" id="pMode" style="margin-bottom:12px"><button data-pm="tunggu">Menunggu</button><button data-pm="semua">Semua foto</button><button data-pm="rekap">Rekap bulan</button></div><div id="pBody"></div>', { onClose: () => { if (S.role === 'owner' && S.tab === 'home' && !$('.sheet')) viewHome(); } });
    const body = $('#pBody', m.el);
    const monthNav = () => '<div class="prs-month"><button class="icon-btn" data-mon="-1">‹</button><b>' + esc(monthLabel(bulan)) + '</b><button class="icon-btn" data-mon="1"' + (bulan >= bizToday().slice(0, 7) ? ' disabled' : '') + '>›</button></div>';
    const card = (r) => '<div class="card prs-card" data-id="' + esc(r.id) + '"><button class="prs-ph" data-big="' + esc(r.id) + '"><span class="faint">' + (r.dihapus ? 'foto sudah dihapus (lebih dari 3 bulan)' : 'memuat foto…') + '</span></button>' +
      '<div class="prs-info"><div><b>' + esc(r.nama) + '</b> ' + (r.jenis === 'Pulang' ? '<span class="prs-st pul">Pulang</span>' : '<span class="prs-st ' + (r.status === 'Disetujui' ? 'ok' : r.status === 'Ditolak' ? 'bad' : '') + '">' + esc(r.status) + '</span>') + '</div>' +
      '<div class="faint" style="font-size:13px">' + esc(dayLabel(r.tanggal)) + ' · ' + (r.jenis === 'Pulang' ? 'pulang' : 'datang') + ' <b class="num">' + esc(r.jam) + '</b>' + (r.jadwal ? ' <span class="faint">(jadwal ' + esc(r.jadwal) + ')</span>' : '') + (r.namaShift ? ' · ' + esc(r.namaShift) : '') + '</div>' +
      (r.ket ? '<div class="prs-ket ' + prsKetCls(r.ket) + '">' + esc(r.ket) + '</div>' : '') +
      (r.telat ? '<div class="prs-late">⚠️ terkirim terlambat ' + esc(telatTxt(r.telat)) + ' (jam kirim ' + esc(String(r.kirim).slice(11)) + ')</div>' : '') +
 (r.jenis === 'Pulang' ? (r.lemburAju ? '<div class="prs-lb"><span>Lembur disetujui</span><input class="input sm" data-lm inputmode="numeric" value="' + (r.statusLembur === 'Disetujui' && r.lemburSetuju != null ? r.lemburSetuju : r.lemburAju) + '" aria-label="Menit lembur disetujui"><span>mnt</span></div><div class="prs-btns">' +
   (r.statusLembur !== 'Ditolak' ? '<button class="btn btn-ghost btn-sm" data-lv="Ditolak">Tolak lembur</button>' : '') + '<button class="btn btn-primary btn-sm" data-lv="Disetujui">' + (r.statusLembur === 'Disetujui' ? 'Ubah' : 'Setujui lembur') + '</button></div>' : '')
   : '<div class="prs-btns">' + (r.status !== 'Ditolak' ? '<button class="btn btn-ghost btn-sm" data-v="Ditolak">Tolak</button>' : '') + (r.status !== 'Disetujui' ? '<button class="btn btn-primary btn-sm" data-v="Disetujui">Setujui</button>' : '') + '</div>') + '</div></div>';
    const loadFotos = async () => {
      const els = $$('.prs-ph', body);
      for (const el of els) {
        const id = el.dataset.big;
        if (!document.body.contains(el)) return;
        if (/dihapus/.test(el.textContent)) continue;
        try {
          if (!prsFotoCache[id]) { const r = await api('presensiFoto', { id }); prsFotoCache[id] = r.foto || ''; }
          if (prsFotoCache[id]) el.innerHTML = '<img src="' + prsFotoCache[id] + '" alt="Foto presensi">'; else el.innerHTML = '<span class="faint">foto sudah dihapus</span>';
        } catch (e) { el.innerHTML = '<span class="faint">foto gagal dimuat</span>'; }
      }
    };
    const draw = async () => {
      $$('#pMode button', m.el).forEach((b) => b.classList.toggle('on', b.dataset.pm === mode));
      body.innerHTML = (mode === 'semua' ? monthNav() : '') + skeleton(2);
      try {
        if (mode === 'rekap') return drawRekap();
        const md = mode, bl = bulan;
        const r = await apiCached('presensiList', mode === 'tunggu' ? { status: 'Menunggu' } : { bulan }, () => { if (document.body.contains(m.el) && mode === md && bulan === bl) draw(); }, m.el);
        url = r.url;
        if (mode === 'tunggu') { S.master.presensiMenunggu = r.list.length; LS.set('master', S.master); }
        body.innerHTML = (mode === 'semua' ? monthNav() : '') + (r.list.length ? r.list.map(card).join('') :
          '<div class="empty"><div class="e">' + (mode === 'tunggu' ? '✅' : '📷') + '</div><b>' + (mode === 'tunggu' ? 'Tidak ada presensi yang menunggu' : 'Belum ada foto presensi bulan ini') + '</b></div>') +
          (mode === 'tunggu' && r.list.length ? '<p class="faint" style="font-size:12px;margin:8px 2px 0">Hadir dihitung setelah kamu tekan <b>Setujui</b>. Lembur masuk rekap setelah disetujui; menitnya boleh diubah. Ketuk foto untuk memperbesar.</p>' : '');
        loadFotos();
      } catch (e) { body.innerHTML = errBox(e, draw); }
    };
    const drawRekap = async () => {
      body.innerHTML = monthNav() + skeleton(2);
      let rk;
      const bl = bulan;
      try { rk = await apiCached('presensiRekap', { bulan }, () => { if (document.body.contains(m.el) && mode === 'rekap' && bulan === bl) drawRekap(); }, m.el); } catch (e) { body.innerHTML = monthNav() + errBox(e, drawRekap); return; }
      if (mode !== 'rekap') return;
      const pc = (v) => (v * 100).toFixed(1).replace('.', ',') + '%';
      body.innerHTML = monthNav() + (rk.karyawan.length ? '<div class="card" style="padding:4px 14px">' +
        '<div class="prs-row head"><span>Nama</span><span>Hadir</span><span>I</span><span>S</span><span>A</span></div>' +
        rk.karyawan.map((k, i) => '<button class="prs-row" data-k="' + i + '"><span><b>' + esc(k.nama) + '</b><small class="faint">' + pc(k.persen) + ' dari total hadir</small>' + prsWaktu(k) + '</span><b class="num up">' + k.hadir + '</b><span class="num">' + k.izin + '</span><span class="num">' + k.sakit + '</span><span class="num down">' + k.alpa + '</span></button>').join('') + '</div>' :
        '<div class="empty"><div class="e">📋</div><b>Belum ada data bulan ini</b></div>') +
        (rk.jadwal && rk.jadwal.shift && rk.jadwal.shift.length ? '<p class="faint" style="font-size:12px;margin:10px 2px 0">Jadwal shift: ' + esc(rk.jadwal.shift.join(' · ')) + ' · toleransi terlambat ' + rk.jadwal.toleransi + ' mnt · lembur setelah ' + rk.jadwal.lembur + ' mnt (perlu persetujuan). Kode S1/S2/S3 = shift yang dikerjakan.</p>' : '') +
        (rk.jadwal && rk.jadwal.masuk ? '<p class="faint" style="font-size:12px;margin:10px 2px 0">Jadwal ' + esc(rk.jadwal.masuk) + '–' + esc(rk.jadwal.pulang || '?') + ' · toleransi terlambat ' + rk.jadwal.toleransi + ' mnt · lembur dihitung setelah ' + rk.jadwal.lembur + ' mnt. Ubah di Pengaturan usaha.</p>' : '<p class="faint" style="font-size:12px;margin:10px 2px 0">⚠️ Jam kerja belum diatur, jadi terlambat & lembur belum dihitung. Atur di Lainnya → Pengaturan usaha → Jadwal kerja.</p>') +
        '<p class="faint" style="font-size:12px;margin:10px 2px">I = izin, S = sakit, A = tidak hadir. Izin & sakit diketik owner di sheet <b>' + esc(rk.sheet) + '</b> (huruf i atau s); aplikasi tidak menimpanya. Ketuk nama untuk rincian & PDF.</p>' +
        '<a class="btn btn-ghost" style="text-decoration:none" href="' + esc(rk.url) + '" target="_blank" rel="noopener">📄 Buka spreadsheet Presensi SK</a>';
      $$('.prs-row[data-k]', body).forEach((b) => { b.onclick = () => openPrsKaryawan(rk, rk.karyawan[+b.dataset.k]); });
    };
    m.el.addEventListener('click', async (e) => {
      const pm = e.target.closest('[data-pm]'); if (pm) { mode = pm.dataset.pm; return draw(); }
      const mo = e.target.closest('[data-mon]'); if (mo) { const d = parseYmd(bulan + '-01'); d.setMonth(d.getMonth() + Number(mo.dataset.mon)); bulan = ymd(d).slice(0, 7); return mode === 'rekap' ? drawRekap() : draw(); }
      const big = e.target.closest('[data-big]'); if (big && prsFotoCache[big.dataset.big]) { openSheet('<img src="' + prsFotoCache[big.dataset.big] + '" alt="Foto presensi" style="width:100%;border-radius:14px">'); return; }
      const lv = e.target.closest('[data-lv]');
      if (lv) {   // v4.6: persetujuan lembur (menit boleh diubah)
        const c = lv.closest('.prs-card'), mnt = digits($('[data-lm]', c).value);
        busy(lv, true);
        try {
          const r = await api('presensiLembur', { id: c.dataset.id, status: lv.dataset.lv, menit: mnt });
          S.master.presensiMenunggu = r.pending; LS.set('master', S.master);
          toast(lv.dataset.lv === 'Disetujui' ? 'Lembur ' + mnt + ' mnt disetujui' : 'Lembur ditolak', 'ok');
          if (mode === 'tunggu') { c.remove(); if (!$('.prs-card', body)) draw(); } else draw();
        } catch (e2) { busy(lv, false); toast(e2.message, 'err', 4000); }
        return;
      }
      const vb = e.target.closest('[data-v]'); if (!vb) return;
      const c = vb.closest('.prs-card'), id = c.dataset.id;
      busy(vb, true);
      try {
        const r = await api('presensiVerify', { id, status: vb.dataset.v });
        S.master.presensiMenunggu = r.pending; LS.set('master', S.master);
        toast(vb.dataset.v === 'Disetujui' ? 'Disetujui · dihitung hadir' : 'Ditolak · karyawan diminta foto ulang', 'ok');
        const gone = () => { c.remove(); if (!$('.prs-card', body)) draw(); };
        if (mode === 'tunggu') { if (fxLv()) { c.classList.add(vb.dataset.v === 'Disetujui' ? 'fx-ok' : 'fx-no'); setTimeout(gone, 380); } else gone(); } else draw();
      } catch (e2) { busy(vb, false); toast(e2.message, 'err', 4000); }
    });
    draw();
  }
  function openPrsKaryawan(rk, k) {
    const byTgl = Object.fromEntries(k.hari.map((h) => [h.tgl, h]));
    const rows = [];
    for (let dd = 1; dd <= rk.hari; dd++) {
      const tgl = rk.bulan + '-' + pad(dd), h = byTgl[tgl];
      if (h) rows.push('<div class="prs-day"><span>' + esc(dayLabel(tgl)) + '</span><span style="text-align:right"><b class="' + ((prsKode[h.kode] || [])[1] || '') + '">' + esc(h.kode ? (prsKode[h.kode] || [h.kode.toUpperCase()])[0] : 'Belum disetujui') + '</b>' +
        (h.datang ? '<br><small>Datang ' + esc(h.datang.replace(':', '.')) + (h.ketDatang ? ' · <span class="' + prsKetCls(h.ketDatang) + '">' + esc(h.ketDatang) + '</span>' : '') + '</small>' : '') +
        (h.pulang || h.ketPulang ? '<br><small>Pulang ' + (h.pulang ? esc(h.pulang.replace(':', '.')) : '–') + (h.ketPulang ? ' · <span class="' + prsKetCls(h.ketPulang) + '">' + esc(h.ketPulang) + '</span>' : '') + '</small>' : '') + '</span></div>');
    }
    const m = openSheet('<h3>' + esc(k.nama) + '</h3><div class="faint" style="margin:-6px 0 12px">' + esc(monthLabel(rk.bulan)) + '</div>' +
      '<div class="grid2" style="grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px">' + [['Hadir', k.hadir, 'up'], ['Izin', k.izin, ''], ['Sakit', k.sakit, ''], ['Tidak hadir', k.alpa, 'down']].map(([l, v, c]) => '<div class="card" style="padding:10px;text-align:center"><div class="num ' + c + '" style="font-size:20px;font-weight:800">' + v + '</div><div class="faint" style="font-size:11.5px">' + l + '</div></div>').join('') + '</div>' + (prsWaktu(k) ? '<div class="card prs-wsum">' + prsWaktu(k) + '</div>' : '') +
      '<div class="card" style="padding:2px 14px;margin-bottom:12px">' + (rows.join('') || '<div class="empty">Belum ada catatan</div>') + '</div>' +
      '<button class="btn btn-primary" id="pkPdf">📄 Unduh PDF untuk karyawan</button>');
    $('#pkPdf', m.el).onclick = () => openPrsPdf(rk, k);
  }
  function openPrsPdf(rk, k) {
    const byTgl = Object.fromEntries(k.hari.map((h) => [h.tgl, h])), set = (S.master && S.master.settings) || {};
    let tr = '';
    for (let dd = 1; dd <= rk.hari; dd++) {
      const tgl = rk.bulan + '-' + pad(dd), d = parseYmd(tgl), h = byTgl[tgl];
      const ket = h && h.kode ? (prsKode[h.kode] || [h.kode.toUpperCase()])[0] : '–';
      const sel = (j, k2) => j ? esc(j.replace(':', '.')) + (k2 && k2 !== 'tepat waktu' ? '<br><small>' + esc(k2) + '</small>' : '') : (k2 ? '<small>' + esc(k2) + '</small>' : '');
      tr += '<tr' + (h && h.kode === 'a' ? ' style="color:#b91c1c"' : '') + '><td>' + dd + '</td><td>' + HARI_ID[d.getDay()] + '</td><td>' + esc(ket) + '</td><td>' + (h ? sel(h.datang, h.ketDatang) : '') + '</td><td>' + (h ? sel(h.pulang, h.ketPulang) : '') + '</td></tr>';
    }
    const box = (l, v) => '<div style="flex:1;border:1px solid #d6d3c4;border-radius:8px;padding:8px;text-align:center"><div style="font-size:18pt;font-weight:800">' + v + '</div><div style="font-size:8.5pt;color:#555">' + l + '</div></div>';
    const html = '<div class="rpt"><div class="page" style="width:210mm;min-height:297mm;background:#fff;color:#111;padding:14mm 16mm;box-sizing:border-box;font-family:Arial,Helvetica,sans-serif;font-size:9.5pt;display:flex;flex-direction:column">' +
      '<div style="display:flex;align-items:center;gap:12px;border-bottom:2px solid #06413D;padding-bottom:8px"><img src="icons/logo.png" alt="" style="width:46px;height:46px;object-fit:contain"><div style="flex:1"><div style="font-size:15pt;font-weight:800;color:#06413D">' + esc(cafe()) + '</div><div style="color:#555">' + esc(set.notaAlamat || '') + '</div></div><div style="text-align:right"><div style="font-size:12pt;font-weight:800">REKAP PRESENSI</div><div>' + esc(monthLabel(rk.bulan)) + '</div></div></div>' +
      '<div style="margin:10px 0 8px;font-size:11pt">Nama karyawan: <b>' + esc(k.nama) + '</b></div>' +
      '<div style="display:flex;gap:8px;margin-bottom:10px">' + box('Hadir', k.hadir) + box('Izin', k.izin) + box('Sakit', k.sakit) + box('Tidak hadir', k.alpa) + box('% dari total hadir', (k.persen * 100).toFixed(1).replace('.', ',') + '%') + '</div>' +
      '<div style="display:flex;gap:8px;margin-bottom:10px">' + box('Terlambat (menit)', k.telat || 0) + box('Lembur (menit)', k.lembur || 0) + box('Pulang awal', (k.pulangAwal || 0) + '×') + box('Tanpa presensi pulang', (k.tanpaPulang || 0) + '×') + '</div>' +
      '<table style="width:100%;border-collapse:collapse" class="prs-tbl"><thead><tr><th style="width:7%">Tgl</th><th style="width:13%">Hari</th><th style="width:20%">Keterangan</th><th>Datang</th><th>Pulang</th></tr></thead><tbody>' + tr + '</tbody></table>' +
      '<div style="margin-top:auto;padding-top:10px;color:#666;font-size:8pt">Hadir = presensi selfie datang yang disetujui owner. Izin & sakit dicatat owner.' + (rk.jadwal && rk.jadwal.masuk ? ' Jadwal ' + esc(rk.jadwal.masuk) + '–' + esc(rk.jadwal.pulang || '') + ', toleransi terlambat ' + rk.jadwal.toleransi + ' menit, lembur setelah ' + rk.jadwal.lembur + ' menit.' : '') + ' Dicetak ' + esc(dayLabel(bizToday())) + ' dari aplikasi Kas-SK.</div></div></div>';
    printView('Rekap presensi ' + k.nama + ' ' + monthLabel(rk.bulan), html);
  }
  function printView(title, html) {
    const v = document.createElement('div'); v.id = 'rptView';
    v.innerHTML = '<div class="rpt-bar"><button class="rpt-back">← Kembali</button><b>' + esc(title) + '</b><button class="rpt-print">Simpan PDF</button></div>' +
      '<div class="rpt-hint">Tekan <b>Simpan PDF</b>, lalu pilih <b>Simpan sebagai PDF</b> dengan ukuran kertas <b>A4</b>.</div><div class="rpt-wrap"><div class="rpt-scale">' + html + '</div></div>';
    document.body.append(v); document.body.style.overflow = 'hidden';
    const fit = () => {
      const sc = $('.rpt-scale', v), pg = $('.rpt', v); if (!pg) return;
      const w = 210 * 3.7795, k = Math.min(1, (window.innerWidth - 16) / w);
      sc.style.transform = 'scale(' + k + ')'; sc.style.width = w + 'px'; sc.style.marginLeft = Math.max(8, (window.innerWidth - w * k) / 2) + 'px';
      sc.style.height = (pg.offsetHeight * k) + 'px';
    };
    const offL = layer(v, () => close());
    const close = () => { offL(); v.remove(); document.body.classList.remove('printing'); if (!$('.sheet')) document.body.style.overflow = ''; window.removeEventListener('resize', fit); };
    $('.rpt-back', v).onclick = close;
    fit(); window.addEventListener('resize', fit);
    $('.rpt-print', v).onclick = () => {
      const old = document.title; document.title = title;
      document.body.classList.add('printing');
      const after = () => { document.body.classList.remove('printing'); document.title = old; window.removeEventListener('afterprint', after); };
      window.addEventListener('afterprint', after);
      setTimeout(() => { window.print(); setTimeout(after, 1500); }, 60);
    };
  }

  /* ============================================================
     EFEK TAMPILAN (v4.1) — ringan: hanya transform & opacity, tanpa ambil data tambahan.
     Level: 0 = mati, 1 = ringan, 2 = lengkap. Owner: Aktif = 2. Kasir: diatur owner (bawaan Ringan).
     Otomatis mati bila HP diatur "Kurangi animasi"; HP yang terukur lambat turun satu tingkat.
     ============================================================ */
  const FX = { slow: false, measured: false };
  const fxReduce = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  function fxLv() {
    const s = (S.master && S.master.settings) || {};
    if (fxReduce()) return 0;
    let lv = S.role === 'owner' ? (s.efekOwner === false ? 0 : 2) : ({ mati: 0, lengkap: 2 }[s.efekKasir] != null ? { mati: 0, lengkap: 2 }[s.efekKasir] : 1);
    if (FX.slow && lv > 1) lv = 1;
    return lv;
  }
  function fxApply() {
    const lv = fxLv();
    document.body.classList.toggle('fx1', lv >= 1);
    document.body.classList.toggle('fx2', lv >= 2);
    if (window.Chart) window.Chart.defaults.animation = lv >= 2 ? { duration: 650, easing: 'easeOutQuart' } : false;
    if (!FX.measured && lv) fxMeasure();
  }
  // Ukur kelancaran HP sekali: 40 frame. Rata-rata > 34 ms/frame (< 30 fps) dianggap lambat.
  function fxMeasure() {
    FX.measured = true;
    let n = 0, t0 = 0;
    const f = (t) => { if (!t0) t0 = t; if (++n < 40) return requestAnimationFrame(f); if ((t - t0) / 39 > 34) { FX.slow = true; fxApply(); } };
    setTimeout(() => requestAnimationFrame(f), 1500);
  }
  const fxVib = (ms) => { if (fxLv() && (S.master.settings || {}).efekGetar !== false && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* */ } };
  const fxRestart = (el, cls) => { if (!el || !fxLv()) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  // Angka uang menghitung naik dari 0 (hanya level lengkap, hanya saat tampilan baru dibuka)
  function fxCount(root) {
    if (fxLv() < 2 || !root) return;
    $$('.big.num, .stat .v.num', root).forEach((el) => {
      const txt = el.textContent, m = /^(−|-)?Rp\s?([\d.]+)$/.exec(txt.trim()); if (!m) return;
      const to = Number(m[2].replace(/\./g, '')), neg = !!m[1]; if (!to) return;
      const t0 = performance.now(), dur = 750;
      const step = (t) => { if (!document.body.contains(el)) return; const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = (neg ? '−' : '') + rp(Math.round(to * e)); if (k < 1) requestAnimationFrame(step); else el.textContent = txt; };
      requestAnimationFrame(step);
    });
  }
  // Isi baru muncul berurutan (sekali per pembukaan tab)
  function fxIn(root, count) {
    if (!root || fxLv() < 2 || !S.fxFresh) return;
    S.fxFresh = false;
    root.classList.add('fx-in'); setTimeout(() => root.classList.remove('fx-in'), 1200);
    if (count) fxCount(root);
  }
  // "+1" melayang dari titik ketuk
  function fxPlus(x, y) {
    if (fxLv() < 1) return;
    const f = document.createElement('span'); f.className = 'fx-plus'; f.textContent = '+1';
    f.style.left = (x - 10) + 'px'; f.style.top = (y - 18) + 'px';
    document.body.append(f); setTimeout(() => f.remove(), 700);
  }
  // Centang besar "Tersimpan"
  function fxSaved(label) {
    fxVib(30);
    if (fxLv() < 1) return;
    const d = document.createElement('div'); d.className = 'fx-done';
    d.innerHTML = '<svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="26"/><path d="M15 27l7 7 15-16"/></svg><b>' + esc(label || 'Tersimpan') + '</b>';
    document.body.append(d); setTimeout(() => d.classList.add('out'), 750); setTimeout(() => d.remove(), 1000);
  }
  // Konfeti kecil (lengkap saja, 16 potong)
  function fxConfetti() {
    if (fxLv() < 2) return;
    const box = document.createElement('div'); box.className = 'fx-conf';
    const cols = ['#D6F35B', '#06413D', '#E8A21F', '#138A5A', '#E0533A'];
    box.innerHTML = Array.from({ length: 16 }, (_, i) => '<i style="left:' + (5 + Math.random() * 90) + '%;background:' + cols[i % 5] + ';--x:' + Math.round(Math.random() * 80 - 40) + 'px;--r:' + Math.round(Math.random() * 540 - 270) + 'deg;animation-delay:' + Math.round(Math.random() * 300) + 'ms"></i>').join('');
    document.body.append(box); setTimeout(() => box.remove(), 2000);
  }
  // Struk kecil keluar di pojok saat mencetak (lengkap saja)
  function fxStruk(n) {
    if (fxLv() < 2) return;
    const tot = (n.items || []).reduce((s, x) => s + x.harga * x.qty, 0);
    const d = document.createElement('div'); d.className = 'fx-struk';
    d.innerHTML = '<div class="p"><b>' + esc(cafe()) + '</b>' + (n.items || []).slice(0, 4).map((x) => '<div>' + esc(x.nama) + ' ×' + x.qty + '</div>').join('') + '<div class="t">TOTAL ' + rp(tot) + '</div></div>';
    document.body.append(d); setTimeout(() => d.classList.add('out'), 1900); setTimeout(() => d.remove(), 2300);
  }
  // Salju (Natal) & kembang api (Tahun Baru) di Beranda owner — berhenti sendiri, tidak jalan di latar belakang
  function fxSeason() {
    const s = (S.master && S.master.settings) || {};
    if (fxLv() < 2 || FX.slow || s.efekMusim === false || S.role !== 'owner') return;
    const t = bizToday().slice(5), host = $('.screen');
    if (!host) return;
    if (t >= '12-20' && t <= '12-30') return fxSnow();
    if ((t === '12-31' || t === '01-01') && !sessionStorage.getItem('fxFw')) { try { sessionStorage.setItem('fxFw', '1'); } catch (e) { /* */ } fxFireworks(); }
  }
  function fxSnow() {
    if ($('#fxSnow')) return;
    const c = document.createElement('canvas'); c.id = 'fxSnow'; c.className = 'fx-snow'; document.body.append(c);
    const w = c.width = innerWidth, h = c.height = Math.min(innerHeight, 520), ctx = c.getContext('2d');
    const f = Array.from({ length: 28 }, () => ({ x: Math.random() * w, y: Math.random() * h - h, r: 1 + Math.random() * 2.2, s: .4 + Math.random() * .7, d: Math.random() * 6 }));
    const t0 = performance.now();
    const tick = (t) => {
      if (!document.body.contains(c) || S.tab !== 'home') return c.remove();
      const age = t - t0, a = age > 7000 ? Math.max(0, 1 - (age - 7000) / 1000) : 1;
      ctx.clearRect(0, 0, w, h); ctx.fillStyle = 'rgba(255,255,255,' + (.9 * a) + ')';
      f.forEach((p) => { p.y += p.s; p.x += Math.sin(t / 900 + p.d) * .3; if (p.y > h) p.y = -5; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); });
      if (a > 0 && !document.hidden) requestAnimationFrame(tick); else c.remove();
    };
    requestAnimationFrame(tick);
  }
  function fxFireworks() {
    const box = document.createElement('div'); box.className = 'fx-fw'; document.body.append(box);
    const cols = ['#D6F35B', '#FEFEE2', '#E8A21F', '#7fe0c0'];
    for (let k = 0; k < 3; k++) setTimeout(() => {
      const cx = 40 + Math.random() * (innerWidth - 80), cy = 90 + Math.random() * 120;
      for (let i = 0; i < 16; i++) {
        const s = document.createElement('i'), a = i / 16 * Math.PI * 2, d = 40 + Math.random() * 30;
        s.style.cssText = 'left:' + cx + 'px;top:' + cy + 'px;background:' + cols[(i + k) % 4] + ';--dx:' + Math.round(Math.cos(a) * d) + 'px;--dy:' + Math.round(Math.sin(a) * d + 20) + 'px';
        box.append(s);
      }
    }, k * 380);
    setTimeout(() => box.remove(), 2400);
  }

  /* ============================================================
     START
     ============================================================ */
  async function start() {
    document.onkeydown = null;
    if (!S.sudahPulih) { S.sudahPulih = true; pulihPosisi(); pulihCart(); }
    if (!S.master) {
      app.innerHTML = '<div class="screen">' + skeleton(4) + '</div>';
      // pemilik: data beranda diambil bersamaan dengan data pembuka (tidak menunggu bergantian)
      if (S.role === 'owner') { const r = periodRange(), c = compareRange(r); fetchRows(c.prev.from < r.from ? c.prev.from : r.from, r.to, true).catch(() => { }); }
    } else route();
    try {
      const had = !!S.master && !!$('#view'), mut = S.mut || 0;
      let m = await api('bootstrap');
      if (mut !== (S.mut || 0)) m = await api('bootstrap');   // ada perubahan data selagi menunggu
      if (m.saldo === undefined && S.master && S.master.saldo) m.saldo = S.master.saldo;
      S.master = m; LS.set('master', m); setSrvTime(m.now); fxApply();
      // pemilik yang layarnya sudah tampil: cukup segarkan view aktif tanpa membangun ulang seluruh layar
      if (had && S.role === 'owner') rerender(S.tab, () => showTab(S.tab, true))(); else route();
      flush(); flushPresensi();
    } catch (e) {
      if (e.auth) return;
      if (S.master) { toast('Mode offline — menampilkan data terakhir', 'warn'); route(); }
      else { app.innerHTML = '<div class="login">' + errBox(e, start) + '</div>'; }
    }
  }
  const route = () => (S.role === 'owner' ? renderOwner() : renderKasir());
  function refreshView() {
    if (!S.token) return;
    if (S.role === 'owner') showTab(S.tab, true); else loadKasir();
  }
  function applyMenu(r) {
    if (r && r.menu) S.master.menu = r.menu;
    if (r && r.hpp) S.master.hpp = r.hpp;
    LS.set('master', S.master);
    reloadMaster(); // lengkapi data lain di belakang, tidak perlu ditunggu
  }
  /** Ambil ulang data master. Hasil: true bila berhasil. Jawaban yang diminta sebelum ada perubahan data tidak dipakai (sudah basi). */
  async function reloadMaster() {
    try {
      for (let i = 0; i < 3; i++) {
        const mut = S.mut || 0, m = await api('bootstrap');
        if (mut !== (S.mut || 0) && i < 2) continue;
        S.master = m; LS.set('master', m); return true;
      }
    } catch (e) { /* tetap pakai yang lama */ }
    return false;
  }
  /** Tombol refresh: berputar sampai selesai, lalu memberi tahu hasilnya. */
  const putar = (on) => { S.putar = on; $$('#tSync,#kSync').forEach((b) => b.classList.toggle('putar', on)); };
  async function segarkan(gambar) {
    if (S.putar) return;
    putar(true); const t0 = Date.now(); let ok = false;
    try { await flush(); S.cache = {}; LS.del('snap'); swrClear(); ok = await reloadMaster(); await gambar(); }
    finally { setTimeout(() => putar(false), Math.max(0, 700 - (Date.now() - t0))); }
    toast(ok ? 'Data diperbarui' : 'Gagal memperbarui. Cek koneksi internet.', ok ? 'ok' : 'err');
  }
  /* Kembali ke tempat terakhir bila Android menutup aplikasi di latar belakang */
  const POS_MAKS = 30 * 60000;
  function simpanPosisi() {
    if (!S.token || !S.master) return;
    LS.set('pos', { t: Date.now(), role: S.role, tab: S.tab, ktab: S.ktab, y: Math.round(window.scrollY), hist: S.hist });
  }
  function pulihPosisi() {
    const p = LS.get('pos', null); if (!p || p.role !== S.role || Date.now() - p.t > POS_MAKS) return;
    if (['home', 'history', 'report', 'more'].includes(p.tab)) S.tab = p.tab;
    if (['jual', 'kas', 'jatah', 'tutup'].includes(p.ktab)) S.ktab = p.ktab;
    if (p.hist && typeof p.hist === 'object') { Object.assign(S.hist, p.hist); histHariIni(); }
    S.yAwal = p.y || 0;
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') simpanPosisi(); });
  window.addEventListener('pagehide', simpanPosisi);
  /* Keranjang disimpan di HP (maks. 12 jam) supaya pesanan tidak hilang */
  const cartOleh = () => S.role + '|' + (S.name || '');
  function simpanCart(meta) { if (meta) S.cartMeta = meta; LS.set('cart', { t: Date.now(), oleh: cartOleh(), jual: S.cart, jatah: S.jcart, meta: S.cartMeta || {} }); }
  function pulihCart() {
    const c = LS.get('cart', null); if (!c) return;
    if (c.oleh !== cartOleh() || Date.now() - c.t > 12 * 36e5) return LS.del('cart');
    Object.assign(S.cart, c.jual || {}); Object.assign(S.jcart, c.jatah || {}); S.cartMeta = c.meta || {};
  }
  const kosongCart = () => { [S.cart, S.jcart].forEach((c) => Object.keys(c).forEach((k) => delete c[k])); S.cartMeta = {}; LS.del('cart'); LS.del('pos'); };

  /* ============================================================
     KOMPONEN: pilih menu (POS)
     ============================================================ */
  function posHTML(prefix, withDate) {
    const cats = ['Semua'].concat([...new Set((S.master.menu || []).filter((m) => m.aktif).map((m) => m.cc))]);
    return '<div class="field" style="position:relative;margin-bottom:10px"><input class="input" id="' + prefix + 'Search" placeholder="Cari menu…" style="padding-left:42px"><span class="sicon">' + I.search + '</span></div>' +
      (cats.length > 2 ? '<div class="chips" id="' + prefix + 'Cats">' + cats.map((c, i) => '<button class="chip' + (i ? '' : ' on') + '" data-cat="' + esc(c) + '">' + esc(c.replace(/^Penjualan\s+/i, '')) + '</button>').join('') + '</div>' : '') +
      (withDate ? '<div class="field" style="margin:8px 0 10px"><label>Tanggal (isi untuk mencatat hari sebelumnya)</label><input type="date" class="input" id="' + prefix + 'Date" value="' + todayStr() + '" max="' + todayStr() + '"></div>' : '') +
      '<div class="pos-grid" id="' + prefix + 'Grid"></div>';
  }
  /** opts: {cart, cartHost, prefix, mode:'sale'|'jatah', onSave(items, total, dateVal)} */
  const kembaliText = (t, tot) => !t ? '<span class="faint">Isi bila ingin kembalian tercetak di nota</span>' : t < tot ? '<span class="down">Kurang ' + rp(tot - t) + '</span>' : 'Kembali <b class="num">' + rp(t - tot) + '</b>';
  function mountPOS(root, opts) {
    const mt = opts.mode === 'sale' ? (S.cartMeta || {}) : {};
    let cat = 'Semua', q = '', tunai = 0, pemesan = mt.pemesan || '', meja = mt.meja || '', open = false;
    const cart = opts.cart, P = opts.prefix;
    const ingat = () => simpanCart(opts.mode === 'sale' ? { pemesan, meja } : null);
    const menu = (S.master.menu || []).filter((m) => m.aktif);
    const byName = Object.fromEntries(menu.map((m) => [m.nama, m]));
    const grid = $('#' + P + 'Grid', root);
    const drawGrid = () => {
      const list = menu.filter((m) => (cat === 'Semua' || m.cc === cat) && (!q || m.nama.toLowerCase().includes(q)));
      grid.innerHTML = list.length ? list.map((m) => {
        const n = cart[m.nama] || 0;
        return '<button class="menu-btn' + (n ? ' sel' : '') + '" data-menu="' + esc(m.nama) + '"><span class="n">' + esc(m.nama) + '</span><span class="p num">' + (opts.mode === 'jatah' ? 'Jatah' : rp(m.harga)) + '</span>' + (n ? '<span class="q">' + n + '</span>' : '') + '</button>';
      }).join('') : '<div class="empty" style="grid-column:1/-1">Menu tidak ditemukan</div>';
    };
    const total = () => Object.entries(cart).reduce((s, [k, v]) => s + (byName[k] ? byName[k].harga * v : 0), 0);
    const host = opts.cartHost;
    let offCart = null;
    const lapisCart = () => { if (open && !offCart) offCart = layer(host, () => { open = false; drawCart(); }); else if (!open && offCart) { offCart(); offCart = null; } };
    const drawCart = () => { drawCart0(); lapisCart(); };
    const drawCart0 = () => {
      const lines = Object.entries(cart).filter(([k, v]) => v > 0 && byName[k]);
      if (!lines.length) { host.innerHTML = ''; host.classList.add('hidden'); open = false; document.body.classList.remove('cart-open'); return; }
      host.classList.remove('hidden');
      document.body.classList.toggle('cart-open', open);
      const nItem = lines.reduce((a, [, v]) => a + v, 0);
      if (!open) {
        // keranjang ringkas: satu baris, supaya daftar menu & hasil pencarian tetap terlihat
        host.innerHTML = '<button class="cart-bar" data-open="1"><span class="cb-n">🛒 <b>' + nItem + '</b> item</span><span class="num cb-t">' + (opts.mode === 'jatah' ? 'Jatah' : rp(total())) + '</span><span class="cb-go">' + (opts.mode === 'jatah' ? 'Simpan' : 'Bayar') + ' ›</span></button>';
        if (opts.afterCart) opts.afterCart(host);
        return;
      }
      host.innerHTML = '<div class="cart-inner"><button class="cart-close" data-close="1"><span>🛒 ' + nItem + ' item</span><span>Tutup ▾</span></button><div class="cart-lines">' + lines.map(([k, v]) =>
        '<div class="cart-line"><span class="nm">' + esc(k) + '</span><button class="qbtn" data-dec="' + esc(k) + '">−</button><b class="num" style="min-width:22px;text-align:center">' + v + '</b><button class="qbtn" data-inc="' + esc(k) + '">+</button>' +
        (opts.mode === 'jatah' ? '' : '<span class="num" style="min-width:84px;text-align:right;font-weight:700">' + rp(byName[k].harga * v) + '</span>') + '</div>').join('') + '</div>' +
        (opts.mode === 'jatah' ? (opts.extraHTML ? opts.extraHTML() : '') + '<button class="btn btn-primary" id="' + P + 'Save">Simpan jatah</button>' :
          '<div class="pay"><button data-pay="Cash" class="' + (S.metode === 'Cash' ? 'on' : '') + '">💵 Cash</button><button data-pay="QRIS" class="' + (S.metode === 'QRIS' ? 'on' : '') + '">📱 QRIS</button></div>' +
          (S.metode === 'Cash' ? tunaiHTML(total()) : '') +
          (opts.mode === 'sale' ? '<div class="row2 pemesan"><input class="input" id="' + P + 'Pem" maxlength="30" placeholder="Atas nama (opsional)" value="' + esc(pemesan) + '" autocomplete="off"><input class="input" id="' + P + 'Meja" maxlength="12" placeholder="No. meja" value="' + esc(meja) + '" autocomplete="off"></div>' : '') +
          '<button class="btn btn-primary" id="' + P + 'Save"><span>Simpan</span><span class="num">' + rp(total()) + '</span></button>') + '</div>';
      if (opts.afterCart) opts.afterCart(host);
    };
    const draw = () => { drawGrid(); drawCart(); ingat(); };
    root.addEventListener('click', (e) => {
      const c = e.target.closest('[data-cat]');
      if (c && root.contains(c) && c.closest('#' + P + 'Cats')) { cat = c.dataset.cat; $$('#' + P + 'Cats .chip', root).forEach((x) => x.classList.toggle('on', x === c)); drawGrid(); return; }
      const m = e.target.closest('[data-menu]');
      if (m && grid.contains(m)) {
        const wasEmpty = !Object.values(cart).some((v) => v > 0);
        cart[m.dataset.menu] = (cart[m.dataset.menu] || 0) + 1; if (navigator.vibrate) navigator.vibrate(8);
        fxPlus(e.clientX, e.clientY);
        // dari hasil pencarian: kosongkan kotak cari agar langsung bisa mengetik menu berikutnya
        if (q) { const se = $('#' + P + 'Search', root); se.value = ''; q = ''; }
        draw();
        const bar = $('.cart-bar', host); if (bar) { bar.classList.remove('pulse'); void bar.offsetWidth; bar.classList.add('pulse'); fxRestart($('.cb-n b', bar), 'fx-pop'); if (wasEmpty) fxRestart(bar, 'fx-rise'); }
        fxRestart($('[data-menu="' + CSS.escape(m.dataset.menu) + '"] .q', grid), 'fx-pop');
      }
    });
    const searchEl = $('#' + P + 'Search', root);
    searchEl.addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); drawGrid(); });
    // saat mengetik di kotak cari (keyboard terbuka), keranjang disembunyikan agar hasil pencarian terlihat penuh
    searchEl.addEventListener('focus', () => { document.body.classList.add('kb-search'); if (open) { open = false; drawCart(); } });
    searchEl.addEventListener('blur', () => setTimeout(() => document.body.classList.remove('kb-search'), 150));
    host.addEventListener('input', (e) => {
      if (e.target.id === P + 'Pem') { pemesan = e.target.value; ingat(); return; }
      if (e.target.id === P + 'Meja') { meja = e.target.value; ingat(); return; }
      if (e.target.id !== P + 'Tunai') return;
      e.target.value = fmtDigits(e.target.value); tunai = Number(digits(e.target.value)) || 0;
      const k = $('#' + P + 'Kembali', host); if (k) { k.innerHTML = kembaliText(tunai, total()); fxRestart(k.lastElementChild || k, 'fx-roll'); }
    });
    const tunaiHTML = (tot) => {
      const opsi = [...new Set([20000, 50000, 100000].filter((x) => x > tot))].slice(0, 3);
      return '<div class="tunai"><div class="tunai-row"><span>Uang diterima</span><div class="money sm"><span>Rp</span><input id="' + P + 'Tunai" inputmode="numeric" placeholder="opsional" autocomplete="off" value="' + (tunai ? fmtDigits(tunai) : '') + '"></div></div>' +
        '<div class="tunai-chips"><button data-tunai="pas">Uang pas</button>' + opsi.map((x) => '<button data-tunai="' + x + '">' + (x / 1000) + 'rb</button>').join('') + '</div>' +
        '<div class="tunai-kembali" id="' + P + 'Kembali">' + kembaliText(tunai, tot) + '</div></div>';
    };
    host.onclick = async (e) => {
      if (e.target.closest('[data-open]')) { open = true; return drawCart(); }
      if (e.target.closest('[data-close]')) { open = false; return drawCart(); }
      const inc = e.target.closest('[data-inc]'), dec = e.target.closest('[data-dec]'), pay = e.target.closest('[data-pay]');
      const roll = (k) => fxRestart($('[data-inc="' + CSS.escape(k) + '"]', host) && $('[data-inc="' + CSS.escape(k) + '"]', host).previousElementSibling, 'fx-roll');
      if (inc) { cart[inc.dataset.inc]++; draw(); return roll(inc.dataset.inc); }
      if (dec) {
        const k = dec.dataset.dec; cart[k]--;
        if (cart[k] <= 0) {
          delete cart[k];
          const ln = dec.closest('.cart-line');
          if (ln && fxLv() && Object.keys(cart).some((x) => cart[x] > 0)) { ln.classList.add('fx-gone'); return setTimeout(draw, 230); }
          return draw();
        }
        draw(); return roll(k);
      }
      if (pay) { S.metode = pay.dataset.pay; LS.set('metode', S.metode); return drawCart(); }
      const tq = e.target.closest('[data-tunai]');
      if (tq) { tunai = tq.dataset.tunai === 'pas' ? total() : Number(tq.dataset.tunai); drawCart(); const k = $('#' + P + 'Kembali', host); return fxRestart(k && (k.lastElementChild || k), 'fx-roll'); }
      const save = e.target.closest('#' + P + 'Save'); if (!save) return;
      const items = Object.entries(cart).filter(([k, v]) => v > 0 && byName[k]).map(([nama, qty]) => ({ nama, qty }));
      if (!items.length) return toast('Pilih menu dulu', 'err');
      const dEl = $('#' + P + 'Date', root);
      busy(save, true, 'Menyimpan…');
      try {
        const tot = total();
        if (S.metode === 'Cash' && tunai && tunai < tot) { busy(save, false); return toast('Uang diterima kurang dari total', 'err'); }
        const priced = items.map((x) => ({ nama: x.nama, qty: x.qty, harga: byName[x.nama].harga }));
        const ok = await opts.onSave(items, tot, dEl ? dEl.value : '', { tunai: S.metode === 'Cash' ? tunai : 0, priced, pemesan: pemesan.trim(), meja: meja.trim() });
        if (ok !== false) { Object.keys(cart).forEach((k) => delete cart[k]); tunai = 0; pemesan = ''; meja = ''; open = false; draw(); } else busy(save, false);
      } catch (ex) { busy(save, false); toast(ex.message, 'err', 4500); }
    };
    draw();
    return { redraw: draw };
  }

  /* ============================================================
     KASIR
     ============================================================ */
  function renderKasir() {
    destroyCharts(); fxApply();
    const sh = S.master.shift;
    app.innerHTML = '<div class="topbar"><div class="tb-brand"><img class="tb-logo" src="icons/logo.png" alt=""><div><div class="sub">' + esc(dayLabel(bizToday())) + (sh && sh.tanggal !== todayStr() ? ' · shift berjalan' : '') + presensiChip() + ' · <button class="ver-link" id="kVer">v' + esc(VERSI[0].v) + '</button></div><h1>Halo' + (S.name ? ', ' + esc(S.name) : '') + ' 👋</h1></div></div>' +
      '<div style="display:flex;gap:8px"><button class="icon-btn" id="kSync">' + I.sync + '<span class="badge-dot q-badge hidden">0</span></button><button class="icon-btn" id="kOpn" aria-label="Stok opname & aset">📦</button><button class="icon-btn" id="kOut">' + I.out + '</button></div></div>' +
      '<div id="kView"></div>' +
      (sh ? '<nav class="nav"><div class="nav-inner k4">' + [['jual', I.cart, 'Jual'], ['kas', I.wallet, 'Kas Kecil'], ['jatah', I.cup, 'Jatah'], ['tutup', I.lock, 'Tutup Shift']]
        .map(([k, ic, l]) => '<button class="nav-btn' + (S.ktab === k ? ' on' : '') + '" data-k="' + k + '">' + ic + '<span>' + l + '</span></button>').join('') + '</div></nav>' : '');
    updateBadge();
    $('#kOut').onclick = logout;
    $('#kOpn').onclick = () => {
      const m = openSheet('<h3>Stok opname & aset</h3><p class="faint" style="font-size:12.5px;margin-top:-6px">Isi hasil hitung fisik. Stok awal & daftar aset diatur owner.</p>' +
        '<button class="set-row" data-o="bahan"><span><b style="font-weight:600">📦 Stok opname bahan baku</b><br><span class="faint" style="font-size:12.5px">Per kategori: kopi, susu, sirup, kemasan…</span></span><span class="rk-chev">›</span></button>' +
        '<button class="set-row" data-o="aset"><span><b style="font-weight:600">🪑 Hitung aset</b><br><span class="faint" style="font-size:12.5px">Kursi, alat, ATK & perlengkapan habis pakai</span></span><span class="rk-chev">›</span></button>');
      m.el.onclick = (e) => { const b = e.target.closest('[data-o]'); if (!b) return; m.close(); setTimeout(() => (b.dataset.o === 'bahan' ? openStock() : openAset('hitung')), 240); };
    };
    if (needPresensi()) setTimeout(openPresensiCam, 50);
    const pp = $('#prsPulang'); if (pp) pp.onclick = () => openPresensiCam('Pulang');
    $('#kVer').onclick = openVersi;
    putar(!!S.putar); $('#kSync').onclick = () => segarkan(renderKasir);
    const nav = $('.nav-inner'); if (nav) nav.onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) { S.ktab = b.dataset.k; renderKasir(); } };
    if (!sh) return kasirNoShift();
    const set0 = S.master.settings;
    if (S.master.fitur46) {   // v4.6: peringatan 60 menit sebelum tutup otomatis (jam selesai shift + toleransi)
      if (sh.jadwalSelesai && set0.tutupOtomatis !== false) {
        const batas = parseWaktu(sh.jadwalSelesai) + (set0.tutupToleransi || 0) * 60e3, sisa = batas - srvNow();
        if (sisa < 60 * 60e3) { const w = document.createElement('div'); w.className = 'auto-warn'; w.innerHTML = '⏰ <b>Shift akan ditutup otomatis jam ' + jamDari(batas) + '.</b> Tutup shift atau lanjut shift berikutnya supaya uang laci dihitung.'; $('#kView').before(w); }
      }
    } else {
      const jam = new Date().getHours(), jg = S.master.jamGantiHari || 5;
      if (jam >= jg - 2 && jam < jg) {
        const w = document.createElement('div'); w.className = 'auto-warn';
        w.innerHTML = '⏰ <b>Shift akan ditutup otomatis jam 0' + jg + '.00.</b> Tutup shift sekarang supaya uang laci dihitung.';
        $('#kView').before(w);
      }
    }
    ({ jual: kasirJual, kas: kasirKas, jatah: kasirJatah, tutup: kasirTutup })[S.ktab]();
  }
  function autoCloseCard() {
    const a = S.master.autoClosed; if (!a) return '';
    if (a.dihitung) return '';
    const jamT = String(a.ditutup || '').slice(11, 16) || ('0' + (S.master.jamGantiHari || 5) + '.00');
    const key = 'autoSeen_' + (a.id || a.tanggal);
    if (!LS.get(key, false)) { LS.set(key, true); setTimeout(() => confirmBox('Shift ditutup otomatis', 'Shift ' + dayLabel(a.tanggal) + ' belum ditutup sampai jam ' + jamT + ', jadi ditutup otomatis oleh sistem. Uang laci belum dihitung. Hitung uang laci' + (a.id ? ' lewat tombol "Hitung laci susulan"' : '') + ' dan laporkan setoran ' + rp(a.setoran) + ' ke owner.', 'Mengerti', false, true), 300); }
    const milikku = a.id && S.master.fitur46 && (!a.kasir || a.kasir === 'Kasir - ' + S.name);
    setTimeout(() => {
      const b = $('#acLaci'); if (b) b.onclick = () => laciSusulan(a);
      const p = $('#acPul'); if (p) p.onclick = () => { S.prsShift = a.id; openPresensiCam('Pulang'); };
    }, 0);
    const pr = S.master.presensi;
    return '<div class="card" style="margin-bottom:14px;border:1.5px solid #f59e0b;background:#fffbeb"><b>⚠️ Shift ' + esc(dayLabel(a.tanggal)) + ' ditutup otomatis</b>' +
      '<div class="muted" style="font-size:13.5px;margin-top:6px">Shift belum ditutup sampai jam ' + esc(jamT) + ', jadi sistem menutupnya otomatis. <b>Uang laci belum dihitung.</b> Hitung uang laci, lalu laporkan ke owner.</div>' +
      (milikku ? '<button class="btn btn-primary btn-sm" id="acLaci" style="margin-top:10px">Hitung laci susulan</button>' : '') +
      (milikku && pr && !pr.pulang ? '<button class="btn btn-ghost btn-sm" id="acPul" style="margin-top:8px">🏁 Presensi pulang</button>' : '') +
      '<div style="display:flex;justify-content:space-between;margin-top:8px;font-size:13.5px"><span class="muted">Setoran seharusnya (Cash)</span><b class="num">' + rp(a.setoran) + '</b></div>' +
      '<div style="display:flex;justify-content:space-between;margin-top:4px;font-size:13.5px"><span class="muted">QRIS</span><b class="num">' + rp(a.qris) + '</b></div></div>';
  }
  /* v4.6: hitung laci susulan untuk shift yang ditutup otomatis */
  function laciSusulan(a) {
    const P = S.master.pecahan || [100000, 50000, 20000, 10000, 5000, 2000, 1000, 500, 200, 100];
    const m = openSheet('<h3>Hitung laci susulan</h3><p class="faint" style="font-size:12.5px;margin-top:-6px">Shift ' + esc(dayLabel(a.tanggal)) + '. Uang yang seharusnya ada di laci <b>' + rp(a.seharusnya || 0) + '</b> (modal + penjualan cash).</p>' +
      '<div class="card" style="padding:6px 14px">' + P.map((p) => '<div class="ls-row"><span>' + rp(p) + '</span><input class="input sm" inputmode="numeric" data-lp="' + p + '" placeholder="0"><b class="num" data-lt="' + p + '"></b></div>').join('') + '</div>' +
      '<div class="card" style="margin-top:10px;padding:10px 14px"><div style="display:flex;justify-content:space-between"><span class="muted">Total dihitung</span><b class="num" id="lsTot">Rp 0</b></div><div style="display:flex;justify-content:space-between;margin-top:6px"><span class="muted">Selisih</span><b class="num" id="lsSel">–</b></div></div>' +
      '<div class="field" style="margin-top:10px"><label>Catatan (wajib bila ada selisih)</label><textarea class="input" id="lsKet" maxlength="300"></textarea></div><button class="btn btn-primary" id="lsGo">Simpan hitungan laci</button>', { guard: true });
    const tot = () => P.reduce((t, p) => t + (Number($('[data-lp="' + p + '"]', m.el).value) || 0) * p, 0);
    m.el.addEventListener('input', (e) => { if (!e.target.dataset.lp) return; e.target.value = digits(e.target.value); m.kotor();
      const p = +e.target.dataset.lp; $('[data-lt="' + p + '"]', m.el).textContent = e.target.value ? rp(p * e.target.value) : '';
      const t = tot(), d = t - (a.seharusnya || 0); $('#lsTot', m.el).textContent = rp(t); $('#lsSel', m.el).innerHTML = '<span class="' + (d === 0 ? 'up' : 'down') + '">' + (d === 0 ? 'Pas' : rp(d)) + '</span>'; });
    $('#lsGo', m.el).onclick = async (e) => {
      const pec = {}; P.forEach((p) => { const n = Number($('[data-lp="' + p + '"]', m.el).value) || 0; if (n) pec[p] = n; });
      const t = tot(), ket = $('#lsKet', m.el).value.trim();
      if (!t) return toast('Isi jumlah uang di laci', 'err');
      if (t !== (a.seharusnya || 0) && !ket) return toast('Ada selisih. Isi catatan penyebabnya', 'err');
      busy(e.currentTarget, true, 'Menyimpan…');
      try {
        const r = await api('laciSusulan', { shiftId: a.id, pecahan: pec, catatan: ket });
        m.bersih(); m.close(); S.master.autoClosed = Object.assign({}, a, { dihitung: true }); LS.set('master', S.master);
        toast('Laci tersimpan. Setoran untuk owner ' + rp(r.setoran), 'ok', 4500); renderKasir();
      } catch (ex) { busy(e.currentTarget, false); toast(ex.message, 'err', 4500); }
    };
  }
  /* jadwal shift (v4.6): pilihan saat buka shift dihitung di HP dengan aturan yang sama dengan server */
  const parseWaktu = (t) => { const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec(String(t || '')); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] - 7, +m[5]) : 0; };
  const jamDari = (ms) => { const d = new Date(ms + 7 * 36e5); return ('0' + d.getUTCHours()).slice(-2) + '.' + ('0' + d.getUTCMinutes()).slice(-2); };
  function shiftOpsi() {
    const set = S.master.settings || {}, now = srvNow(), awal = (set.shiftBukaAwal == null ? 30 : set.shiftBukaAwal) * 60e3;
    const w = new Date(now + 7 * 36e5), y = w.getUTCFullYear(), mo = w.getUTCMonth(), dd = w.getUTCDate();
    return (set.shiftJadwal || []).filter((x) => x.aktif !== false && x.mulai && x.selesai).map((x) => {
      let pilih = null;
      [-1, 0, 1].forEach((off) => {
        const [mh, mm] = x.mulai.split(':').map(Number), [sh, sm] = x.selesai.split(':').map(Number);
        const mu = Date.UTC(y, mo, dd + off, mh - 7, mm); let se = Date.UTC(y, mo, dd + off, sh - 7, sm); if (se <= mu) se += 864e5;
        const jalan = now >= mu - awal && now < se, jarak = jalan ? -1 : Math.abs(mu - now);
        if (!pilih || jarak < pilih.jarak) pilih = { no: x.no, nama: x.nama, mulai: x.mulai, selesai: x.selesai, jalan, jarak, mu };
      });
      return pilih;
    });
  }
  function kasirNoShift() {
    const last = LS.get('lastClose', null);
    const set = S.master.settings;
    const opsi = S.master.fitur46 ? shiftOpsi() : [], pakaiShift = opsi.length > 0, bebas = set.shiftPilih === 'bebas';
    // bawaan: shift berjalan yang mulainya paling akhir (17.45: Malam 18.00, bukan Pagi yang hampir selesai)
    let pilihNo = (opsi.filter((x) => x.jalan).sort((a, b) => b.mu - a.mu)[0] || {}).no || 0;
    if (S.master.closedToday && !pakaiShift) {
      $('#kView').innerHTML = '<div class="screen"><div class="card big-cta"><div class="ic">🌙</div><h2 style="margin:4px 0 0">Shift hari ini sudah ditutup</h2>' +
        '<div class="muted">Ditutup pukul ' + esc(S.master.closedToday) + '. Shift hanya sekali sehari.' + (last && last.tanggal === bizToday() ? '<br>Setoran untuk owner: <b class="num">' + rp(last.setoran) + '</b>' : '') + '</div>' +
        '<div class="faint" style="font-size:12.5px">Kalau memang perlu buka lagi, minta owner membuka shift tambahan, lalu tekan tombol sinkron di atas.</div></div></div>';
      return;
    }
    $('#kView').innerHTML = '<div class="screen">' + autoCloseCard() +
      (last && last.tanggal === bizToday() ? '<div class="card" style="margin-bottom:14px"><b>Shift hari ini sudah ditutup ✓</b><div class="muted" style="font-size:13.5px;margin-top:6px">Setoran untuk owner: <b class="num">' + rp(last.setoran) + '</b> · QRIS ' + rp(last.qris) + (last.selisih ? ' · selisih <span class="' + (last.selisih > 0 ? 'up' : 'down') + '">' + rp(last.selisih) + '</span>' : '') + '</div></div>' : '') +
      (pakaiShift ? '<div class="section-title"><h2>Pilih shift</h2></div><div class="card" style="padding:4px 14px;margin-bottom:14px" id="shPick">' + opsi.map((x) => '<button class="sh-opt' + (x.no === pilihNo ? ' on' : '') + '" data-sn="' + x.no + '"' + (!x.jalan && !bebas ? ' disabled' : '') + '><span><b>' + esc(x.nama) + '</b><br><span class="faint">' + esc(x.mulai) + '–' + esc(x.selesai) + '</span></span><span class="faint">' + (x.jalan ? 'sedang berjalan' : bebas ? '' : 'belum/sudah lewat') + '</span></button>').join('') + '</div>' +
        (!pilihNo && !bebas ? '<div class="alert" style="margin-bottom:14px">Belum ada shift yang berjalan. Shift bisa dibuka ' + (set.shiftBukaAwal == null ? 30 : set.shiftBukaAwal) + ' menit sebelum jam mulai.</div>' : '') : '') +
      '<div class="card big-cta"><div class="ic">☀️</div><h2 style="margin:4px 0 0">Buka shift</h2><div class="muted">Hitung uang modal di laci. Seharusnya <b>' + rp(set.modalLaci) + '</b>.</div>' +
      '<button class="btn btn-primary" id="openShift" style="margin-top:8px">Pas ' + rp(set.modalLaci) + ', buka shift</button>' +
      '<button class="btn btn-ghost" id="openBeda" style="margin-top:8px">Modal tidak ' + rp(set.modalLaci) + '</button>' +
      '<div id="modalBeda" class="hidden" style="text-align:left;margin-top:12px"><div class="field"><label>Uang modal yang ada di laci</label><div class="money"><span>Rp</span><input id="mdNom" inputmode="numeric" placeholder="0" autocomplete="off"></div><div class="faint" id="mdSel" style="font-size:12.5px;margin-top:6px"></div></div>' +
      '<div class="field"><label>Catatan (wajib)</label><textarea class="input" id="mdKet" maxlength="200" placeholder="Contoh: uang receh dipakai kembalian kemarin"></textarea></div>' +
      '<button class="btn btn-primary" id="openShift2">Buka shift dengan modal ini</button><p class="faint" style="font-size:12px;margin:8px 2px 0">Selisih modal dicatat dan dilaporkan ke owner. Saat tutup shift, setoran dihitung supaya laci kembali ' + rp(set.modalLaci) + '.</p></div></div></div>';
    const doOpen = async (btn, data) => {
      busy(btn, true, 'Membuka…');
      if (pakaiShift) { if (!pilihNo) { busy(btn, false); return toast('Pilih shift dulu', 'err'); } data.shiftNo = pilihNo; }
      try { const r = await api('openShift', data); S.master.shift = r.shift; LS.set('master', S.master); S.ktab = 'jual'; toast((r.shift && r.shift.namaShift ? r.shift.namaShift + ' dibuka' : 'Shift dibuka') + '. Selamat bekerja!', 'ok');
        if (S.master.presensi && S.master.fitur46) S.master.presensi = Object.assign({}, S.master.presensi, { shiftId: r.shift.id });
        renderKasir(); }
      catch (ex) { busy(btn, false); toast(ex.message, 'err', 4500); }
    };
    $('#openShift').onclick = (e) => doOpen(e.currentTarget, { modal: set.modalLaci });
    const pk = $('#shPick'); if (pk) pk.onclick = (e) => { const b = e.target.closest('[data-sn]'); if (!b || b.disabled) return; pilihNo = +b.dataset.sn; $$('.sh-opt', pk).forEach((x) => x.classList.toggle('on', x === b)); };
    $('#openBeda').onclick = (e) => { e.currentTarget.classList.add('hidden'); $('#modalBeda').classList.remove('hidden'); setTimeout(() => $('#mdNom').focus(), 100); };
    $('#mdNom').oninput = (e) => { e.target.value = fmtDigits(e.target.value); const n = Number(digits(e.target.value)) || 0, d = n - set.modalLaci; $('#mdSel').innerHTML = !e.target.value ? '' : d === 0 ? '<span class="up">Pas</span>' : '<span class="' + (d > 0 ? 'up' : 'down') + '">' + (d > 0 ? 'Lebih ' : 'Kurang ') + rp(Math.abs(d)) + '</span>'; };
    $('#openShift2').onclick = (e) => {
      const n = Number(digits($('#mdNom').value)), ket = $('#mdKet').value.trim();
      if ($('#mdNom').value === '') return toast('Isi uang modal yang ada', 'err');
      if (n !== set.modalLaci && !ket) { $('#mdKet').classList.add('err'); return toast('Isi catatan penyebab selisih modal', 'err'); }
      doOpen(e.currentTarget, { modal: n, catatan: ket });
    };
  }
  /* Data shift terakhir di HP ini langsung tampil, lalu diganti angka terbaru dari server */
  const ktSah = () => {
    if (!S.kt) S.kt = LS.get('kt', null);
    return !!(S.kt && S.kt.shift && S.master.shift && S.kt.shift.id === S.master.shift.id);
  };
  async function loadKasir() {
    const isi = (r, segar) => {
      const t = $('#kTotal'); if (t) isiPending();
      const kk = $('#kkSaldo'); if (kk) kk.textContent = rp(r.saldoKasKecil);
      if ($('#kkList')) drawPettyList();
      if ($('#jList')) drawJatahList();
      if ($('#tutupBody')) drawTutup(segar);
    };
    if (ktSah()) isi(S.kt, false); else S.kt = null;
    drawTolak();
    try {
      const r = await api('kasirToday'); S.kt = r; LS.set('kt', r);
      if (!r.shift && S.master.shift) { S.master.shift = null; await reloadMaster(); return renderKasir(); }
      isi(r, true);
    } catch (e) {
      if (e.auth) return;
      const s = $('#kSplit'); if (s) s.textContent = e.network ? 'Offline' : e.message;
      const tb = $('#tutupBody'); if (!tb) return;
      const ti = $('#tInfo'); if (ti) { ti.innerHTML = '<span class="down">Angka terbaru belum bisa diambil.</span> <button class="link" id="tUlang" type="button">Coba lagi</button>'; $('#tUlang').onclick = () => { ti.textContent = 'Memeriksa angka terbaru…'; loadKasir(); }; } else tb.innerHTML = errBox(e, kasirTutup);
    }
  }
  function kasirJual() {
    $('#kView').innerHTML = '<div class="screen" style="padding-bottom:calc(var(--safe-b) + 340px)">' +
      '<button class="card" id="kToday" style="width:100%;text-align:left;display:flex;gap:12px;align-items:center;margin-bottom:14px"><div style="flex:1"><div class="muted" style="font-size:12px">Penjualan shift ini</div><div id="kTotal" class="num" style="font-size:20px;font-weight:800">—</div><div class="faint num" id="kSplit" style="font-size:12.5px">Memuat…</div></div><span class="link">Detail / batal ›</span></button>' +
      posHTML('k', false) + '</div><div class="cart hidden" id="cart" style="bottom:calc(var(--nav-h) + var(--safe-b) + 6px)"></div>';
    $('#kToday').onclick = showSalesToday;
    $('#kToday').insertAdjacentHTML('beforebegin', printerChip()); bindChip();
    $('#kToday').insertAdjacentHTML('beforebegin', '<div id="kTolak"></div>'); drawTolak();
    mountPOS($('#kView'), { cart: S.cart, cartHost: $('#cart'), prefix: 'k', mode: 'sale', onSave: async (items, total, _d, ex) => {
      // v4.5 simpan instan: disimpan di HP dulu, layar langsung siap; dikirim ke server di belakang layar
      const id = newId(), metode = S.metode, qty = items.reduce((a, x) => a + x.qty, 0);
      enqueue({ action: 'addSale', data: { id, items, metode, pemesan: ex.pemesan, meja: ex.meja }, meta: { total, metode, qty } });
      const lain = metode === 'QRIS' ? 'Cash' : 'QRIS', teks = 'Tersimpan ' + rp(total) + ' (' + metode + ')';
      if (!navigator.onLine) toast('Tidak ada sinyal. Disimpan di HP & dikirim otomatis nanti.', 'warn', 4000);
      else if (S.master.fitur45) toastAksi(teks, 'Ganti ke ' + lain, () => gantiBayar(id, lain).catch((e) => toast(e.message, 'err', 4500)));
      else toast(teks, 'ok');
      fxSaved('Tersimpan');
      if (S.master.settings.notaOtomatis !== false) autoPrint({ id, waktu: new Date(), kasir: S.name, items: ex.priced, metode, tunai: ex.tunai, pemesan: ex.pemesan, meja: ex.meja });
      isiPending();
      setTimeout(() => flush(true), 0);
    } });
    loadKasir();
  }
  function openKasirTx(r, opt) {
    if (!r) return;
    opt = opt || {};
    const L = (k, v) => v ? line(k, esc(v)) : '';
    const m = openSheet('<h3>' + esc(r.jenis) + '</h3><div class="num ' + (r.masuk ? 'up' : 'down') + '" style="font-size:28px;font-weight:800;margin-bottom:10px">' + (r.masuk ? rp(r.masuk) : r.keluar ? '−' + rp(r.keluar) : 'Rp 0') + '</div>' +
      L('Nama', r.nama + (r.jumlah > 1 ? ' ×' + num(r.jumlah) : '')) + L('Metode', r.metode) + L('Jam', r.jam) + L('Keterangan', r.ket) +
      (r.jenis === 'Penjualan' ? '<button class="btn btn-ghost" id="cxPrint" style="margin-top:14px">🖨️ Cetak ulang nota</button>' : '') +
      (r.jenis === 'Penjualan' && !opt.readOnly && S.master.shift && S.master.fitur45 ? '<button class="btn btn-ghost" id="cxMet" style="margin-top:10px">🔁 Ganti metode bayar ke ' + (r.metode === 'QRIS' ? 'Cash' : 'QRIS') + '</button><p class="faint" style="font-size:12px;text-align:center;margin:6px 0 0">Untuk pembeli yang berganti cara bayar. Semua item pesanan ikut berganti; tercatat di keterangan, bukan pembatalan.</p>' : '') +
      L('Kasir', r.oleh ? kasirOf(r) : '') +
      (opt.readOnly ? '<p class="faint" style="font-size:12.5px;text-align:center;margin-top:14px">Transaksi shift sebelumnya hanya bisa dilihat. Pembatalan hubungi owner.</p>' : S.master.shift ? '<div class="field" style="margin-top:16px"><label>Alasan pembatalan (wajib)</label><input class="input" id="cxWhy" maxlength="200" placeholder="Contoh: salah pilih menu"></div><button class="btn btn-danger" id="cxGo">Batalkan transaksi ini</button>' +
        '<p class="faint" style="font-size:12.5px;text-align:center;margin-top:8px">Pembatalan tercatat beserta alasannya dan bisa dilihat owner.</p>' : '<p class="faint" style="font-size:12.5px;text-align:center">Shift sudah ditutup. Pembatalan hanya bisa dilakukan owner.</p>'));
    const rp1 = $('#cxPrint', m.el); if (rp1) rp1.onclick = (e) => reprint(opt.list || (S.kt && S.kt.sales) || [r], r, e.currentTarget);
    const gm = $('#cxMet', m.el); if (gm) gm.onclick = async (e) => {
      const ke = r.metode === 'QRIS' ? 'Cash' : 'QRIS', psn = (opt.list || (S.kt && S.kt.sales) || [r]).filter((x) => baseId(x.id) === baseId(r.id)), tot = psn.reduce((a, x) => a + x.masuk, 0) || r.masuk;
      if (!await confirmBox('Ganti ke ' + ke + '?', 'Pesanan ' + rp(tot) + ' dicatat sebagai ' + ke + '.' + (ke === 'Cash' ? ' Uangnya masuk laci.' : ' Uangnya tidak masuk laci.'), 'Ya, ganti')) return;
      busy(e.currentTarget, true, 'Mengganti…');
      try { await gantiBayar(r.id, ke); $$('.sheet,.backdrop').forEach((x) => x.remove()); document.body.style.overflow = ''; }
      catch (ex) { busy(e.currentTarget, false); toast(ex.message, 'err', 4500); }
    };
    const go = $('#cxGo', m.el); if (!go) return;
    go.onclick = async (e) => {
      const why = $('#cxWhy', m.el).value.trim();
      if (why.length < 3) { $('#cxWhy', m.el).classList.add('err'); return toast('Tulis alasan pembatalan', 'err'); }
      if (!await confirmBox('Yakin batalkan transaksi ini?', r.nama + ' akan dihapus dari catatan shift ini.', 'Iya', true)) return;
      busy(e.currentTarget, true, 'Membatalkan…');
      try { await api('cancelTx', { id: r.id, alasan: why }); toast('Transaksi dibatalkan', 'ok'); $$('.sheet,.backdrop').forEach((x) => x.remove()); document.body.style.overflow = ''; loadKasir(); }
      catch (ex) { busy(e.currentTarget, false); toast(ex.message, 'err', 4500); }
    };
  }
  async function showSalesToday() {
    let mode = S.stMode || 'shift', who = '';
    const pend = getQueue().filter((q) => q.action === 'addSale').length;
    const m = openSheet('<h3>Penjualan</h3>' + (pend ? '<div class="alert">⏳ ' + pend + ' penjualan belum terkirim (belum masuk hitungan)</div>' : '') + '<div class="seg" id="stMode" style="margin-bottom:10px"><button data-sm="shift">Shift ini</button><button data-sm="hari">Hari ini (semua shift)</button></div>' +
      '<div class="chips" id="stWho" style="margin-bottom:10px"></div><div id="stBody">' + skeleton(3) + '</div>');
    let r = null;
    const draw = () => {
      if (!r) return;
      const src = mode === 'hari' ? (r.salesToday || r.sales) : r.sales;
      const names = [...new Set(src.map(kasirOf))].filter((x) => x && x !== '-');
      $('#stWho', m.el).innerHTML = ['', '__me'].concat(names.filter((n) => n !== S.name)).map((n) => '<button class="chip' + (who === n ? ' on' : '') + '" data-who="' + esc(n) + '">' + (n === '' ? 'Semua' : n === '__me' ? 'Saya' : esc(n)) + '</button>').join('');
      const list = src.filter((x) => !who || (who === '__me' ? kasirOf(x) === S.name : kasirOf(x) === who)).slice().sort(sortTx);
      const tot = list.reduce((a, x) => a + x.masuk, 0), cash = list.filter((x) => x.metode !== 'QRIS').reduce((a, x) => a + x.masuk, 0);
      $$('#stMode button', m.el).forEach((b) => b.classList.toggle('on', b.dataset.sm === mode));
      $('#stBody', m.el).innerHTML = '<div class="card" style="padding:12px 16px;margin-bottom:10px"><div style="display:flex;justify-content:space-between"><span class="muted">' + new Set(list.map((x) => baseId(x.id))).size + ' pesanan</span><b class="num">' + rp(tot) + '</b></div><div class="faint" style="font-size:12.5px;margin-top:4px">Cash ' + rp(cash) + ' · QRIS ' + rp(tot - cash) + '</div></div>' +
        '<div class="card" style="padding:4px 12px" id="stList">' + (list.length ? txList(list, { alwaysGroup: true }) : '<div class="empty">Belum ada penjualan</div>') + '</div>' +
        '<p class="faint" style="font-size:12px;margin:10px 2px 0">' + (mode === 'hari' ? 'Transaksi dari shift sebelumnya hanya bisa dilihat. Pembatalan hanya untuk shift yang sedang berjalan.' : 'Ketuk transaksi untuk cetak ulang atau batal.') + '</p>';
    };
    m.el.addEventListener('click', (e) => {
      const sm = e.target.closest('[data-sm]'); if (sm) { mode = S.stMode = sm.dataset.sm; return draw(); }
      const w = e.target.closest('[data-who]'); if (w) { who = w.dataset.who; return draw(); }
      const b = e.target.closest('#stList [data-id]'); if (!b) return;
      const src = mode === 'hari' ? (r.salesToday || r.sales) : r.sales;
      const x = src.find((y) => y.id === b.dataset.id); if (!x) return;
      const shiftNow = S.master.shift && x.shift === S.master.shift.id;
      openKasirTx(x, shiftNow ? null : { readOnly: true, list: src });
    });
    if (ktSah()) { r = S.kt; draw(); }
    try { r = await api('kasirToday'); S.kt = r; LS.set('kt', r); draw(); } catch (e) { if (r) return toast('Belum bisa memperbarui. Daftar mungkin belum terbaru.', 'warn'); $('#stBody', m.el).innerHTML = errBox(e, () => { m.close(); showSalesToday(); }); }
  }


  /* ----- Belanja: pilihan item, satuan beli & harga janggal (dipakai Pengeluaran & Kas kecil) ----- */
  const BB = 'Bahan Baku';
  /* Daftar item belanja + semua bahan baku terdaftar */
  function itemBelanja() {
    const it = S.master.items || [], ada = {}; it.forEach((i) => { ada[String(i.nama).trim().toLowerCase()] = 1; });
    return it.concat((S.master.bahan || []).filter((b) => !ada[b.nama.toLowerCase()]).map((b) => ({ nama: b.nama, cc: BB, satuan: b.satuan, bahan: true }))).sort((a, b) => abjad(a.nama, b.nama));
  }
  const optItem = (L) => L.map((i) => '<option value="' + esc(i.nama) + '"' + (i.bahan ? ' label="Bahan baku · ' + esc(i.satuan) + '"' : '') + '>').join('');
  const satHalus = (s) => /^(g|gr|gram|ml|cc)$/i.test(String(s || '').trim());
  const rpSat = (n) => (n < 100 ? 'Rp ' + num(n) : rp(n));
  const angkaKm = (v) => Number(String(v == null ? '' : v).trim().replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')) || 0;
  /* Kosong = wajar. Pembanding: harga bahan sekarang; tanpa pembanding, gram/ml di atas Rp 3.000 dianggap janggal. */
  function hargaJanggal(b, nominal, jumlah) {
    if (!b || !(nominal > 0) || !(jumlah > 0)) return '';
    const h = nominal / jumlah, kecil = satHalus(b.satuan), acuan = b.harga > 0 && !(kecil && b.harga > 3000) ? b.harga : 0;
    if (acuan ? h <= acuan * 3 && h >= acuan / 3 : !(kecil && h > 3000)) return '';
    return num(jumlah) + ' ' + b.satuan + ' seharga ' + rp(nominal) + ' = ' + rpSat(h) + ' per ' + b.satuan + (acuan ? ', biasanya ' + rpSat(acuan) : '') + '. Periksa lagi jumlah dan satuannya, karena stok & HPP menu ikut salah bila keliru.';
  }
  const tanyaHarga = async (b, nominal, jumlah) => { const t = hargaJanggal(b, nominal, jumlah); return !t || confirmBox('Harga janggal, sudah benar?', t, 'Ya, simpan', true); };
  /* Pilihan "Dibeli per": satuan stok, atau kemasan (Krat, Dus, Kg…) yang otomatis diubah ke satuan stok.
     o = { jml, sat, nom } elemen input; host = wadah. */
  function pasangKemasan(host, o) {
    const lbl = o.jml.closest('.field').querySelector('label');
    let b = null, k = null, ubah = false;
    const bawaan = () => { const s = b.satuan.toLowerCase(); return /^(g|gr|gram)$/.test(s) ? { sat: 'Kg', isi: 1000, tetap: true } : s === 'ml' ? { sat: 'Liter', isi: 1000, tetap: true } : null; };
    const isi = () => { if (!k) return 1; if (!ubah) return k.isi; return angkaKm($('[data-km="a"]', host).value) * angkaKm($('[data-km="b"]', host).value); };
    const nama = () => { const n = $('[data-km="nama"]', host); return n ? n.value.trim() : k ? k.sat : ''; };
    const info = () => {
      const el = $('.km-info', host); if (!el) return;
      const q = angkaKm(o.jml.value), f = isi(), j = Math.round(q * f * 100) / 100, n = Number(digits(o.nom.value));
      el.innerHTML = !(j > 0) ? (k && f > 0 ? '1 ' + esc(k.sat || 'kemasan') + ' = <b>' + num(f) + ' ' + esc(b.satuan) + '</b>' : 'Harga sekarang ' + rpSat(b.harga) + ' per ' + esc(b.satuan) + '.')
        : (k ? num(q) + ' ' + esc(nama() || 'kemasan') + ' = ' : '') + '<b>' + num(j) + ' ' + esc(b.satuan) + '</b>' + (n ? ' · ' + rpSat(n / j) + ' per ' + esc(b.satuan) : '');
      el.classList.toggle('down', !!hargaJanggal(b, n, j));
    };
    const draw = () => {
      host.classList.toggle('hidden', !b); if (!b) { host.innerHTML = ''; lbl.textContent = 'Jumlah'; return; }
      const L = [b.beli, bawaan()].filter((x, i, a) => x && !(i && a[0] && a[0].sat.toLowerCase() === x.sat.toLowerCase())), baru = k && !k.sat;
      o.sat.value = k ? k.sat : b.satuan; o.sat.readOnly = true; lbl.textContent = 'Jumlah' + (k ? k.sat ? ' (' + k.sat + ')' : ' kemasan' : ' (' + b.satuan + ')');
      host.innerHTML = '<label class="km-l">Dibeli per</label><div class="chips km-c"><button type="button" class="chip' + (!k ? ' on' : '') + '" data-kp="">' + esc(b.satuan) + '</button>' +
        L.map((x, i) => '<button type="button" class="chip' + (k && k.sat && k.sat.toLowerCase() === x.sat.toLowerCase() ? ' on' : '') + '" data-kp="' + i + '">' + esc(x.sat) + '</button>').join('') +
        '<button type="button" class="chip' + (baru || (k && k.baru) ? ' on' : '') + '" data-kp="baru">+ Kemasan lain</button></div>' +
        (k && ubah ? (k.baru ? '<div class="field" style="margin:8px 0"><label>Nama kemasan</label><input class="input sm" data-km="nama" maxlength="20" placeholder="Krat, Dus, Botol, Pack" autocomplete="off" value="' + esc(k.sat) + '"></div>' : '') +
          '<label class="km-l">Isi 1 <span class="km-n">' + esc(k.sat || 'kemasan') + '</span></label><div class="km-x"><input class="input sm" data-km="a" inputmode="decimal" value="' + (k.a || 1) + '" aria-label="Banyaknya"><span>×</span><input class="input sm" data-km="b" inputmode="decimal" value="' + (k.isi || '') + '" placeholder="390" aria-label="Isi satuan"><span>' + esc(b.satuan) + '</span></div><div class="faint" style="font-size:12px;margin-top:4px">Contoh 12 botol isi 390 ml: 12 × 390.</div>' : '') +
        '<div class="km-info faint"></div>' + (k && !ubah && !k.tetap ? '<button type="button" class="link km-u">Ubah isi per ' + esc(k.sat) + '</button>' : '');
      info();
    };
    host.addEventListener('click', (e) => {
      const c = e.target.closest('[data-kp]');
      if (c) {
        const v = c.dataset.kp, L = [b.beli, bawaan()].filter((x, i, a) => x && !(i && a[0] && a[0].sat.toLowerCase() === x.sat.toLowerCase()));
        ubah = v === 'baru'; k = v === '' ? null : v === 'baru' ? { sat: '', isi: '', baru: true } : Object.assign({}, L[+v]);
        draw(); if (ubah) $('[data-km="nama"]', host).focus(); return;
      }
      if (e.target.closest('.km-u')) { ubah = true; draw(); $('[data-km="b"]', host).focus(); }
    });
    host.addEventListener('input', (e) => { if (e.target.dataset.km === 'nama') { k.sat = e.target.value.trim(); o.sat.value = k.sat; $('.km-n', host).textContent = k.sat || 'kemasan'; } info(); });
    o.jml.addEventListener('input', info); o.nom.addEventListener('input', info);
    return {
      /** bahan dipilih / dilepas; pakai = langsung memakai satuan beli yang tersimpan */
      bahan(x, pakai) { if (x === b || (x && b && x.nama === b.nama)) return; b = x || null; ubah = false; k = b && pakai && b.beli ? Object.assign({}, b.beli) : null; draw(); },
      /** { jumlah, satuan, satuanBeli, ket } dalam satuan stok, atau { salah } */
      baca() {
        const q = angkaKm(o.jml.value); if (!b || !k) return { jumlah: q };
        const f = isi(), sat = nama();
        if (!sat) return { salah: 'Isi nama kemasan, misalnya Krat' };
        if (sat.toLowerCase() === b.satuan.toLowerCase()) return { salah: 'Nama kemasan tidak boleh sama dengan ' + b.satuan };
        if (!(f > 0)) return { salah: 'Isi berapa ' + b.satuan + ' dalam 1 ' + sat };
        return { jumlah: Math.round(q * f * 100) / 100, satuan: b.satuan, ket: num(q) + ' ' + sat + ' @ ' + num(f) + ' ' + b.satuan, satuanBeli: k.tetap ? null : { sat, isi: f } };
      }
    };
  }
  /* Satuan beli yang baru dipakai langsung dikenal di HP ini (server menyimpannya permanen) */
  function ingatSatBeli(nama, sb) {
    const b = sb && (S.master.bahan || []).find((x) => x.nama.toLowerCase() === nama.toLowerCase());
    if (b && (S.role === 'owner' || !b.beli)) { b.beli = sb; LS.set('master', S.master); }
  }

  /* ----- Kas kecil (kasir) ----- */
  function pettyForm(prefix) {
    const items = itemBelanja().filter((i) => (S.master.kasKecilCC || []).includes(i.cc));
    return '<div class="field"><label>Nominal</label><div class="money" id="' + prefix + 'MoneyBox"><span>Rp</span><input id="' + prefix + 'Nom" inputmode="numeric" placeholder="0" autocomplete="off"></div></div>' +
      '<div class="field"><label>Item belanja</label><input class="input" id="' + prefix + 'Nama" list="' + prefix + 'Sugg" placeholder="Contoh: Es Batu" autocomplete="off"><datalist id="' + prefix + 'Sugg">' + optItem(items) + '</datalist></div>' +
      '<div class="field"><label>Kategori</label><select class="input" id="' + prefix + 'CC">' + (S.master.kasKecilCC || []).map((c) => '<option>' + esc(c) + '</option>').join('') + '</select></div>' +
      '<div class="row2"><div class="field"><label>Jumlah</label><input class="input" id="' + prefix + 'Jml" inputmode="decimal" value="1"></div><div class="field"><label>Satuan</label><input class="input" id="' + prefix + 'Sat" placeholder="Kg, Pcs"></div></div>' +
      '<div class="km hidden" id="' + prefix + 'Km"></div>' +
      '<div class="field"><label>Foto nota ' + (S.master.settings.fotoWajib ? '(wajib)' : '(opsional)') + '</label><div style="display:flex;gap:12px;align-items:center"><label class="btn btn-ghost btn-sm" style="width:auto;padding:0 16px">📷 Ambil foto<input type="file" accept="image/*" capture="environment" id="' + prefix + 'Foto" hidden></label><img class="photo-prev hidden" id="' + prefix + 'Prev" alt="Nota"></div></div>' +
      '<div class="field"><label>Catatan</label><input class="input" id="' + prefix + 'Ket" maxlength="200" placeholder="Opsional"></div>';
  }
  function bindPettyForm(el, prefix) {
    const bahanBy = Object.fromEntries((S.master.bahan || []).map((b) => [b.nama.toLowerCase(), b]));
    const itemBy = Object.fromEntries(itemBelanja().map((i) => [String(i.nama).trim().replace(/\s+/g, ' ').toLowerCase(), i]));
    let foto = '';
    const nom = $('#' + prefix + 'Nom', el);
    nom.oninput = () => { nom.value = fmtDigits(nom.value); };
    const km = pasangKemasan($('#' + prefix + 'Km', el), { jml: $('#' + prefix + 'Jml', el), sat: $('#' + prefix + 'Sat', el), nom });
    const normK = (x) => String(x || '').trim().replace(/\s+/g, ' ').toLowerCase();
    $('#' + prefix + 'Nama', el).oninput = (e) => {
      const k = normK(e.target.value), it = itemBy[k], b = bahanBy[k];
      const ccSel = $('#' + prefix + 'CC', el), ccOk = it && (S.master.kasKecilCC || []).find((c) => normK(c) === normK(it.cc));
      if (ccOk) { ccSel.value = ccOk; ccSel.disabled = !it.bahan; } else ccSel.disabled = false;
      const sat = $('#' + prefix + 'Sat', el);
      if (b) { $('#' + prefix + 'Jml', el).value = ''; km.bahan(b, true); }
      else { km.bahan(null); if (it && it.satuan) { sat.value = it.satuan; sat.readOnly = true; } else sat.readOnly = false; }
    };
    $('#' + prefix + 'Foto', el).onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { foto = await compressPhoto(f); const p = $('#' + prefix + 'Prev', el); p.src = foto; p.classList.remove('hidden'); } catch (ex) { toast(ex.message, 'err'); }
    };
    const read = () => {
      const x = km.baca(), nama = $('#' + prefix + 'Nama', el).value.trim(), ket = $('#' + prefix + 'Ket', el).value.trim();
      const d = { nominal: Number(digits(nom.value)), nama, costCenter: $('#' + prefix + 'CC', el).value, jumlah: x.jumlah || 0, satuan: x.satuan || $('#' + prefix + 'Sat', el).value.trim(),
        keterangan: [ket, x.ket].filter(Boolean).join(' · '), foto, isBahan: !!bahanBy[normK(nama)], salah: x.salah || '' };
      if (x.satuanBeli) d.satuanBeli = x.satuanBeli;
      return d;
    };
    return read;
  }
  function validatePetty(d) {
    if (!d.nominal) return 'Nominal wajib diisi dan lebih dari 0';
    if (!d.nama) return 'Item belanja wajib diisi';
    if (d.salah) return d.salah;
    if (d.isBahan && !(d.jumlah > 0)) return 'Jumlah wajib diisi untuk bahan baku';
    if (S.master.settings.fotoWajib && !d.foto) return 'Foto nota wajib dilampirkan';
    return '';
  }
  function kasirKas() {
    $('#kView').innerHTML = '<div class="screen"><div class="card hero" style="padding:18px"><div class="label">Sisa saldo kas kecil</div><div class="big num" id="kkSaldo">' + rp(S.master.saldoKasKecil) + '</div><div class="label">Batas maksimal ' + rp(S.master.settings.saldoKasKecil) + ' · diisi ulang oleh owner</div></div>' +
      '<div class="section-title"><h2>Catat belanja</h2></div><div class="card">' + pettyForm('p') + '<button class="btn btn-primary" id="pSave">Simpan belanja</button></div>' +
      '<div class="section-title"><h2>Belanja shift ini</h2></div><div class="card" style="padding:4px 12px" id="kkList"><div class="empty">Memuat…</div></div></div>';
    const read = bindPettyForm($('#kView'), 'p');
    $('#pSave').onclick = async (e) => {
      const d = read(), msg = validatePetty(d);
      if (msg) return toast(msg, 'err');
      if (d.nominal > (S.kt ? S.kt.saldoKasKecil : S.master.saldoKasKecil)) return toast('Saldo kas kecil tidak cukup. Minta owner mengisi ulang.', 'err', 4000);
      const btn = e.currentTarget, nmEl = $('#pNama');
      if (!d.isBahan && d.costCenter.trim().toLowerCase() === 'bahan baku' && LS.get('beda', []).indexOf(d.nama.toLowerCase()) < 0) {
        const mp = bahanMirip(d.nama)[0];
        if (mp && await confirmBox('Apakah maksudnya "' + mp.nama + '"?', '"' + d.nama + '" mirip dengan bahan yang sudah terdaftar. Bila sama, pilih "Ya" lalu periksa jumlahnya.', 'Ya, pakai ' + mp.nama)) { nmEl.value = mp.nama; nmEl.dispatchEvent(new Event('input', { bubbles: true })); comboHide(); $('#pJml').focus(); return; }
        if (mp) LS.set('beda', LS.get('beda', []).concat(d.nama.toLowerCase()).slice(-50));   // dijawab "Tidak": tidak ditanya lagi di HP ini
      }
      if (d.isBahan && !await tanyaHarga((S.master.bahan || []).find((x) => x.nama.toLowerCase() === d.nama.toLowerCase()), d.nominal, d.jumlah)) return;
      busy(btn, true, 'Menyimpan…');
      try {
        delete d.isBahan; delete d.salah; d.id = newId();
        const r = await submit('addPettyCash', d); ingatSatBeli(d.nama, d.satuanBeli);
        toast(r.queued ? 'Disimpan di HP, dikirim otomatis nanti.' : 'Belanja ' + rp(d.nominal) + ' tersimpan', r.queued ? 'warn' : 'ok');
        kasirKas();
      } catch (ex) { busy(btn, false); toast(ex.message, 'err', 4500); }
    };
    loadKasir();
  }
  function drawPettyList() {
    const l = (S.kt && S.kt.petty) || [];
    $('#kkList').innerHTML = l.length ? l.map(txRow).join('') : '<div class="empty">Belum ada belanja</div>';
    $('#kkList').onclick = (e) => { const b = e.target.closest('[data-id]'); if (b) openKasirTx(l.find((x) => x.id === b.dataset.id)); };
    const kk = $('#kkSaldo'); if (kk && S.kt) kk.textContent = rp(S.kt.saldoKasKecil);
  }

  /* ----- Jatah karyawan ----- */
  function kasirJatah() {
    const max = S.master.settings.jatahMaks;
    let who = LS.get('jatahWho', '');
    $('#kView').innerHTML = '<div class="screen" style="padding-bottom:calc(var(--safe-b) + 300px)">' +
      '<div class="alert">☕ Jatah minuman karyawan tidak dibayar, tapi wajib dicatat supaya stok bahan akurat.' + (max ? ' Maksimal ' + max + ' per orang per shift.' : '') + '</div>' +
      '<div class="field"><label>Karyawan</label><input class="input" id="jWho" list="jWhoL" placeholder="Pilih / ketik nama" value="' + esc(who) + '"><datalist id="jWhoL">' + (S.master.karyawan || []).map((k) => '<option value="' + esc(k) + '">').join('') + '</datalist></div>' +
      '<div class="seg" id="jMode" style="margin-bottom:12px"><button data-jm="menu" class="' + (S.jmode !== 'rnd' ? 'on' : '') + '">Menu</button><button data-jm="rnd" class="' + (S.jmode === 'rnd' ? 'on' : '') + '">Racikan R&D</button></div>' +
      (S.jmode === 'rnd' ? rndHTML() : posHTML('j', false)) + '<div class="section-title"><h2>Jatah shift ini</h2></div><div class="card" style="padding:4px 12px" id="jList"><div class="empty">Memuat…</div></div></div>' +
      '<div class="cart hidden" id="jcart" style="bottom:calc(var(--nav-h) + var(--safe-b) + 6px)"></div>';
    $('#jWho').oninput = (e) => { who = e.target.value.trim(); LS.set('jatahWho', who); };
    $('#jMode').onclick = (e) => { const b = e.target.closest('[data-jm]'); if (!b || b.dataset.jm === (S.jmode || 'menu')) return; S.jmode = b.dataset.jm; kasirJatah(); };
    if (S.jmode === 'rnd') { bindRnd(() => who); loadKasir(); return; }
    mountPOS($('#kView'), { cart: S.jcart, cartHost: $('#jcart'), prefix: 'j', mode: 'jatah', onSave: async (items) => {
      if (!who) { toast('Pilih nama karyawan dulu', 'err'); return false; }
      const r = await submit('addStaffMeal', { id: newId(), karyawan: who, items });
      toast(r.queued ? 'Disimpan di HP, dikirim otomatis nanti.' : 'Jatah ' + who + ' tercatat', r.queued ? 'warn' : 'ok');
      loadKasir();
    } });
    loadKasir();
  }
  /* Racikan R&D: pilih bahan & gramasi untuk mencoba resep baru */
  function rndHTML() {
    return '<div class="card"><p class="faint" style="font-size:12.5px;margin:0 0 10px">Untuk mencoba resep baru. Pilih bahan & gramasi per porsi; biaya bahan dicatat sebagai R&D dan stok bahan ikut berkurang.</p>' +
      '<div class="row2"><div class="field"><label>Nama racikan</label><input class="input" id="rnNama" maxlength="50" placeholder="Contoh: Kopi Pandan"></div><div class="field"><label>Jumlah porsi</label><input class="input" id="rnQty" inputmode="numeric" value="1"></div></div>' +
      '<datalist id="rnL">' + (S.master.bahan || []).map((b) => '<option value="' + esc(b.nama) + '" label="Bahan baku · ' + esc(b.satuan) + '">').join('') + (S.master.menu || []).map((x) => '<option value="' + esc(x.nama) + '" label="Produk jadi · porsi">').join('') + '</datalist>' +
      '<div id="rnList"></div><button class="btn btn-ghost btn-sm" id="rnAdd">+ Tambah bahan</button>' +
      '<div style="display:flex;justify-content:space-between;margin-top:12px"><span class="muted">Perkiraan biaya bahan</span><b class="num" id="rnBiaya">Rp 0</b></div>' +
      '<button class="btn btn-primary" id="rnSave" style="margin-top:12px">Simpan racikan R&D</button></div>';
  }
  function bindRnd(getWho) {
    const lines = [{ bahan: '', takaran: '' }];
    const bahanBy = Object.fromEntries((S.master.bahan || []).map((b) => [b.nama.toLowerCase(), b]));
    const menuBy = Object.fromEntries((S.master.menu || []).map((x) => [x.nama.toLowerCase(), x]));
    const toNum = (v) => Number(String(v || '').replace(',', '.')) || 0;
    const info = (l) => { const k = String(l.bahan).trim().toLowerCase(), b = bahanBy[k]; if (b) return esc(b.satuan) + ' · ' + rp(toNum(l.takaran) * b.harga); if (menuBy[k]) return 'porsi · biaya dihitung dari resepnya'; return l.bahan.trim() ? '<span class="down">Pilih dari daftar</span>' : ''; };
    const draw = () => {
      $('#rnList').innerHTML = lines.map((l, i) => '<div class="rn-row" data-row="' + i + '"><div style="display:flex;gap:8px;align-items:center"><input class="input" list="rnL" data-f="bahan" placeholder="Bahan" value="' + esc(l.bahan) + '" style="flex:2;min-width:0"><input class="input num" data-f="takaran" inputmode="decimal" placeholder="Gram/ml" value="' + esc(l.takaran) + '" style="flex:1;min-width:0"><button class="qbtn" data-del="' + i + '">✕</button></div><div class="faint" data-info style="font-size:11.5px;margin:4px 2px 0">' + info(l) + '</div></div>').join('');
      calc();
    };
    const calc = () => { let t = 0; lines.forEach((l) => { const b = bahanBy[String(l.bahan).trim().toLowerCase()]; if (b) t += toNum(l.takaran) * b.harga; }); $('#rnBiaya').textContent = rp(t * Math.max(1, toNum($('#rnQty').value))) + (lines.some((l) => menuBy[String(l.bahan).trim().toLowerCase()] && !bahanBy[String(l.bahan).trim().toLowerCase()]) ? ' + produk jadi' : ''); };
    const box = $('#kView');
    box.addEventListener('input', (e) => { const row = e.target.closest('[data-row]'); if (row && e.target.dataset.f) { lines[+row.dataset.row][e.target.dataset.f] = e.target.value; $('[data-info]', row).innerHTML = info(lines[+row.dataset.row]); calc(); } else if (e.target.id === 'rnQty') calc(); });
    box.addEventListener('click', async (e) => {
      const d = e.target.closest('[data-del]'); if (d && d.closest('#rnList')) { lines.splice(+d.dataset.del, 1); if (!lines.length) lines.push({ bahan: '', takaran: '' }); return draw(); }
      if (e.target.closest('#rnAdd')) { lines.push({ bahan: '', takaran: '' }); draw(); const ins = $$('#rnList [data-f="bahan"]'); ins[ins.length - 1].focus(); return; }
      const sv = e.target.closest('#rnSave'); if (!sv) return;
      const who = getWho(), nama = $('#rnNama').value.trim(), qty = Math.max(1, Math.floor(toNum($('#rnQty').value)) || 1);
      if (!who) return toast('Pilih nama karyawan dulu', 'err');
      if (!nama) return toast('Isi nama racikan', 'err');
      const out = [];
      for (const l of lines) { const k = l.bahan.trim().toLowerCase(); if (!k) continue; if (!bahanBy[k] && !menuBy[k]) return toast('"' + l.bahan + '" tidak ada di daftar bahan', 'err'); if (!(toNum(l.takaran) > 0)) return toast('Isi takaran ' + l.bahan, 'err'); out.push({ bahan: l.bahan.trim(), takaran: toNum(l.takaran) }); }
      if (!out.length) return toast('Pilih minimal 1 bahan', 'err');
      busy(sv, true, 'Menyimpan…');
      try {
        const r = await submit('addStaffMeal', { id: newId(), karyawan: who, racikan: { nama, qty, lines: out } });
        toast(r.queued ? 'Disimpan di HP, dikirim otomatis nanti.' : 'Racikan ' + nama + ' tercatat' + (r.biaya ? ' (biaya ' + rp(r.biaya) + ')' : ''), r.queued ? 'warn' : 'ok', 3500);
        kasirJatah();
      } catch (ex) { busy(sv, false); toast(ex.message, 'err', 4500); }
    });
    draw();
  }
  function drawJatahList() {
    const l = (S.kt && S.kt.jatah) || [];
    $('#jList').onclick = (e) => { const b = e.target.closest('[data-id]'); if (b) openKasirTx(l.find((x) => x.id === b.dataset.id)); };
    $('#jList').innerHTML = l.length ? l.map((t) => '<button class="tx" data-id="' + esc(t.id) + '"><span class="ic out">' + esc(initials(t.ket.replace('Jatah: ', ''))) + '</span><span class="mid"><span class="t" style="display:block">' + esc(t.nama) + (t.jumlah > 1 ? ' ×' + t.jumlah : '') + '</span><span class="s">' + esc(t.ket) + ' · ' + esc(t.jam) + '</span></span><span class="amt faint">Rp 0</span></button>').join('') : '<div class="empty">Belum ada jatah</div>';
  }

  /* ----- Tutup shift ----- */
  function kasirTutup() {
    $('#kView').innerHTML = '<div class="screen" id="tutupBody">' + skeleton(3) + '</div>';
    loadKasir();
  }
  function drawTutup(segar) {
    const r = S.kt, set = S.master.settings, P = S.master.pecahan || [100000, 50000, 20000, 10000, 5000, 2000, 1000, 500, 200, 100];
    const cnt = LS.get('denom', {});
    const pend = getQueue().length + getTolak().length;
    let body = $('#tutupBody'); if (!body) return;
    const modal0 = (r.shift && r.shift.modal != null) ? r.shift.modal : set.modalLaci;
    const sig = JSON.stringify([r.cash, r.qris, r.qty, modal0, pend]);
    const buka = () => { const b = $('#tSave'), i = $('#tInfo'); if (b) b.disabled = !segar || !!pend; if (i) i.classList.toggle('hidden', !!segar); };
    if (body.dataset.sig === sig) return buka();
    let qmode = r.qris ? '' : 'skip', isian = null;
    if (body.dataset.sig) {   // angka berubah: gambar ulang, isian kasir tetap
      const sama = JSON.parse(body.dataset.sig)[1] === r.qris;
      isian = { ket: $('#tKet').value, qm: sama ? $('#tQm').value : '' }; if (sama) qmode = body.dataset.q;
      const baru = body.cloneNode(false); body.replaceWith(baru); body = baru;
    }
    body.dataset.sig = sig; body.dataset.q = qmode;
    body.innerHTML = (getTolak().length ? '<div class="alert red">⚠️ Ada ' + getTolak().length + ' transaksi ditolak server. Buka tab Jual untuk kirim ulang atau hapus, lalu tutup shift.</div>' : '') +
      (getQueue().length ? '<div class="alert red">⚠️ Ada ' + getQueue().length + ' transaksi belum terkirim. Tekan tombol sinkron di atas sebelum menutup shift.</div>' : '') +
      '<div class="section-title" style="margin-top:0"><h2>Ringkasan penjualan shift</h2><span class="faint" style="font-size:12px">' + esc(dayLabel(bizToday())) + '</span></div>' +
      '<div class="card"><div style="display:flex;justify-content:space-between"><span class="muted">💵 Penjualan Cash</span><b class="num">' + rp(r.cash) + '</b></div>' +
      '<div style="display:flex;justify-content:space-between;margin-top:6px"><span class="muted">📱 Penjualan QRIS</span><b class="num">' + rp(r.qris) + '</b></div>' +
      '<div style="display:flex;justify-content:space-between;margin-top:6px;padding-top:8px;border-top:1px dashed var(--line)"><b>Total penjualan</b><b class="num">' + rp(r.cash + r.qris) + '</b></div>' +
      '<div class="faint" style="font-size:12.5px;margin-top:4px">' + r.qty + ' item terjual</div></div>' +
      '<div class="section-title"><h2>Cek QRIS</h2></div><div class="card"><div style="display:flex;justify-content:space-between"><span class="muted">QRIS menurut aplikasi kasir</span><b class="num">' + rp(r.qris) + '</b></div>' +
      '<p class="faint" style="font-size:12.5px;margin:8px 0">Buka aplikasi merchant QRIS / m-banking, lalu cocokkan total QRIS masuk shift ini.</p>' +
      '<div class="qcek" id="tQc"><button data-q="cocok">✓ Cocok</button><button data-q="beda">Berbeda</button><button data-q="skip">Tidak bisa dicek</button></div>' +
      '<div id="tQbox" class="hidden"><div class="field" style="margin:10px 0 0"><label>Total QRIS menurut aplikasi merchant</label><div class="money"><span>Rp</span><input id="tQm" inputmode="numeric" placeholder="0" autocomplete="off"></div></div>' +
      '<div style="display:flex;justify-content:space-between;margin-top:8px"><span class="muted">Selisih QRIS</span><b class="num" id="tQs">—</b></div></div></div>' +
      '<div class="section-title"><h2>Uang di laci</h2></div>' +
      '<div class="card"><div style="display:flex;justify-content:space-between"><span class="muted">Modal awal laci</span><b class="num">' + rp(modal0) + '</b></div>' +
      '<div style="display:flex;justify-content:space-between;margin-top:6px"><span class="muted">Penjualan Cash</span><b class="num">' + rp(r.cash) + '</b></div>' +
      '<div style="display:flex;justify-content:space-between;margin-top:6px;padding-top:8px;border-top:1px dashed var(--line)"><b>Uang yang seharusnya ada</b><b class="num" id="tExp">' + rp(modal0 + r.cash) + '</b></div>' +
      '<div class="faint" style="font-size:12.5px;margin-top:6px">QRIS tidak masuk laci. Kas kecil terpisah, tidak dihitung.</div></div>' +
      '<div class="section-title"><h2>Hitung uang di laci</h2><span class="faint" style="font-size:12px">jumlah lembar / keping</span></div><div class="card" style="padding:4px 14px">' +
      P.map((p) => '<div class="denom"><b class="num">' + rp(p).replace('Rp ', '') + '</b><button class="qbtn" data-dm="' + p + '">−</button><input inputmode="numeric" data-dn="' + p + '" value="' + (cnt[p] || '') + '" placeholder="0"><button class="qbtn" data-dp="' + p + '">+</button><span class="num" style="text-align:right;font-weight:700" data-ds="' + p + '"></span></div>').join('') + '</div>' +
      '<div class="card" style="margin-top:14px"><div style="display:flex;justify-content:space-between"><span class="muted">Total dihitung</span><b class="num" id="tTot"></b></div><div style="display:flex;justify-content:space-between;margin-top:6px"><span class="muted">Selisih</span><b class="num" id="tSel"></b></div>' +
      '<div style="display:flex;justify-content:space-between;margin-top:6px;padding-top:8px;border-top:1px dashed var(--line)"><b>Setoran untuk owner</b><b class="num" id="tSet"></b></div></div>' +
      '<div class="field" style="margin-top:14px"><label>Catatan (wajib jika ada selisih uang laci atau QRIS)</label><textarea class="input" id="tKet" maxlength="300" placeholder="Contoh: kembalian pelanggan kurang 5.000"></textarea></div>' +
      '<div class="faint" id="tInfo" style="font-size:12.5px;text-align:center;margin-bottom:8px">Memeriksa angka terbaru…</div><div class="down hidden" id="tPerlu" style="font-size:13px;font-weight:600;text-align:center;margin-bottom:8px">⬆️ Pilih hasil Cek QRIS di atas dulu</div><button class="btn btn-primary" id="tSave" disabled>Tutup shift</button>' +
      (S.master.fitur46 && S.master.shift && S.master.shift.jadwalSelesai ? '<button class="btn btn-ghost" id="tLanjut" style="margin-top:10px">⏭ Lanjut shift berikutnya (lembur)</button><p class="faint" style="font-size:12px;text-align:center;margin:6px 2px 0">Untuk kasir yang sama yang tetap bekerja. Laci tidak dihitung sekarang; dihitung saat benar-benar selesai. Lembur perlu persetujuan owner.</p>' : '');
    buka();
    if (isian) { $('#tKet').value = isian.ket; $('#tQm').value = isian.qm; }
    const exp = modal0 + r.cash;
    const calc = () => {
      let tot = 0;
      P.forEach((p) => { const n = Number(digits($('[data-dn="' + p + '"]', body).value)) || 0; cnt[p] = n; tot += n * p; $('[data-ds="' + p + '"]', body).textContent = n ? rp(n * p) : ''; });
      LS.set('denom', cnt);
      const sel = tot - exp;
      $('#tTot').textContent = rp(tot);
      $('#tSel').innerHTML = sel === 0 ? '<span class="up">Pas ✓</span>' : '<span class="' + (sel > 0 ? 'up' : 'down') + '">' + (sel > 0 ? '+' : '') + rp(sel) + '</span>';
      $('#tSet').textContent = rp(tot - set.modalLaci);
      const qv = $('#tQm').value.trim(), qm = qmode === 'cocok' ? r.qris : qmode === 'beda' ? (qv === '' ? null : Number(digits(qv)) || 0) : null, qs = qm === null ? 0 : qm - r.qris;
      $('#tQs').innerHTML = qm === null ? '—' : qs === 0 ? '<span class="up">Cocok ✓</span>' : '<span class="' + (qs > 0 ? 'up' : 'down') + '">' + (qs > 0 ? '+' : '') + rp(qs) + '</span>';
      return { tot, sel, qm, qs };
    };
    body.addEventListener('input', (e) => { if (e.target.dataset.dn) { e.target.value = digits(e.target.value); calc(); } else if (e.target.id === 'tQm') { e.target.value = fmtDigits(e.target.value); calc(); } });
    body.addEventListener('click', async (e) => {
      const m = e.target.closest('[data-dm]'), p = e.target.closest('[data-dp]');
      if (m || p) { const k = (m || p).dataset[m ? 'dm' : 'dp'], inp = $('[data-dn="' + k + '"]', body); inp.value = Math.max(0, (Number(inp.value) || 0) + (m ? -1 : 1)) || ''; calc(); return; }
      if (e.target.closest('#tLanjut')) {   // v4.6: kasir yang sama lanjut ke shift berikutnya (lembur)
        const lb = e.target.closest('#tLanjut');
        if (pend) return toast('Kirim dulu transaksi yang belum terkirim (tombol sinkron).', 'err', 4000);
        if (!await confirmBox('Lanjut shift berikutnya?', 'Kamu tetap bekerja di shift berikutnya. Uang laci tidak dihitung sekarang; isinya pindah ke shift baru dan dihitung saat kamu tutup shift. Jam setelah shift ini dihitung lembur (perlu persetujuan owner).', 'Ya, lanjut')) return;
        busy(lb, true, 'Melanjutkan…');
        try { const r = await api('lanjutShift', { shiftId: S.master.shift.id }); S.master.shift = r.shift; LS.set('master', S.master); S.ktab = 'jual'; toast('Lanjut ke ' + (r.shift.namaShift || 'shift berikutnya') + ' ✓', 'ok', 3500); renderKasir(); }
        catch (ex) { busy(lb, false); toast(ex.message, 'err', 4500); }
        return;
      }
      const qb = e.target.closest('#tQc [data-q]');   // bukan #tutupBody (yang juga punya data-q)
      if (qb) { qmode = body.dataset.q = qb.dataset.q; $$('#tQc button', body).forEach((x) => x.classList.toggle('on', x === qb)); qb.closest('.card').classList.remove('perlu'); const qm0 = $('.qc-msg', body); if (qm0) qm0.remove(); $('#tPerlu').classList.add('hidden'); $('#tQbox').classList.toggle('hidden', qmode !== 'beda'); if (qmode === 'beda') setTimeout(() => $('#tQm').focus(), 50); calc(); return; }
      if (e.target.closest('#tSave')) {
        if (!qmode) {   // v4.5: tanda merah di kotak Cek QRIS & pesan di atas tombol (toast saja mudah terlewat)
          const qc = $('#tQc'), kartu = qc.closest('.card'); kartu.classList.add('perlu'); $('#tPerlu').classList.remove('hidden');
          if (!$('.qc-msg', kartu)) qc.insertAdjacentHTML('beforebegin', '<div class="qc-msg">Pilih dulu salah satu: Cocok, Berbeda, atau Tidak bisa dicek</div>');
          qc.scrollIntoView({ behavior: 'smooth', block: 'center' }); fxVib(60); return toast('Pilih hasil cek QRIS dulu: Cocok, Berbeda, atau Tidak bisa dicek', 'err', 5000);
        }
        if (qmode === 'beda' && $('#tQm').value.trim() === '') return toast('Isi total QRIS menurut aplikasi merchant', 'err');
        const { tot, sel, qm, qs } = calc(), ket = $('#tKet').value.trim();
        if ((sel !== 0 || qs !== 0) && !ket) { $('#tKet').classList.add('err'); return toast('Ada selisih' + (qs ? ' QRIS' : '') + '. Isi catatan penyebabnya.', 'err'); }
        if (!await confirmBox('Tutup shift?', 'Total penjualan ' + rp(r.cash + r.qris) + ' (Cash ' + rp(r.cash) + ', QRIS ' + rp(r.qris) + '). Uang dihitung ' + rp(tot) + (sel ? ', selisih ' + rp(sel) : ', pas') + (qs ? '. Selisih QRIS ' + rp(qs) : '') + '. Setelah ditutup, penjualan tidak bisa dicatat sampai shift baru dibuka.', 'Tutup shift')) return;
        const btn = $('#tSave'); busy(btn, true, 'Menutup…');
        try {
          const pec = {}; P.forEach((x) => { if (cnt[x]) pec[x] = cnt[x]; });
          const res = await api('closeShift', { pecahan: pec, catatan: ket, shiftId: S.master.shift.id, qrisMerchant: qm });
          LS.del('denom'); LS.set('lastClose', { tanggal: res.tanggal || bizToday(), setoran: res.setoran, qris: res.qris, selisih: res.selisih });
          S.master.shift = null; S.master.closedToday = new Date().toTimeString().slice(0, 5); LS.set('master', S.master); S.ktab = 'jual';
          renderKasir();
          if (!res.selisih && !res.selisihQris) setTimeout(fxConfetti, 250);
          S.prsShift = res.shiftId;   // v4.6: presensi pulang milik shift yang baru ditutup
          const pr = S.master.presensi; if (pr && !pr.pulang && (pr.status === 'Disetujui' || pr.status === 'Menunggu' || (S.master.fitur46 && pr.shiftId))) setTimeout(() => openPresensiCam('Pulang'), 900);
          openSheet('<h3>Shift ditutup ✓</h3><div class="card hero" style="padding:18px;margin-bottom:12px"><div class="label">Serahkan setoran ke owner</div><div class="big num">' + rp(res.setoran) + '</div><div class="label">Sisakan ' + rp(res.modal) + ' di laci untuk besok</div></div>' +
            '<div class="card"><div style="display:flex;justify-content:space-between"><span class="muted">Penjualan Cash</span><b class="num">' + rp(res.cash) + '</b></div><div style="display:flex;justify-content:space-between;margin-top:6px"><span class="muted">Penjualan QRIS</span><b class="num">' + rp(res.qris) + '</b></div>' +
            '<div style="display:flex;justify-content:space-between;margin-top:6px;padding-top:8px;border-top:1px dashed var(--line)"><b>Total penjualan</b><b class="num">' + rp(res.cash + res.qris) + '</b></div>' +
            (res.qrisMerchant != null ? '<div style="display:flex;justify-content:space-between;margin-top:6px"><span class="muted">Selisih QRIS</span><b class="num ' + (res.selisihQris < 0 ? 'down' : 'up') + '">' + (res.selisihQris ? rp(res.selisihQris) : 'Cocok') + '</b></div>' : '') +
            '<div style="display:flex;justify-content:space-between;margin-top:6px"><span class="muted">Selisih uang laci</span><b class="num ' + (res.selisih < 0 ? 'down' : 'up') + '">' + (res.selisih ? rp(res.selisih) : 'Pas') + '</b></div></div>');
        } catch (ex) { busy(btn, false); toast(ex.message, 'err', 4500); }
      }
    });
    if (qmode && r.qris) { $$('#tQc button', body).forEach((x) => x.classList.toggle('on', x.dataset.q === qmode)); $('#tQbox').classList.toggle('hidden', qmode !== 'beda'); }
    calc();
  }

  /* ============================================================
     OWNER
     ============================================================ */
  function renderOwner() {
    fxApply();
    app.innerHTML = '<div id="top"></div><div id="view"></div><nav class="nav"><div class="nav-inner">' +
      navBtn('home', I.home, 'Beranda') + navBtn('history', I.list, 'Riwayat') + '<div><button class="fab" id="fab" aria-label="Tambah Transaksi">' + I.plus + '</button></div>' +
      navBtn('report', I.chart, 'Laporan') + navBtn('more', I.more, 'Lainnya') + '</div></nav>';
    $('.nav-inner').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (!b) return; if (b.dataset.tab === 'history') histHariIni(); showTab(b.dataset.tab); });
    $('#fab').onclick = () => openAdd();
    const y = S.yAwal || 0; S.yAwal = 0;
    Promise.resolve(showTab(S.tab)).then(() => { if (y) window.scrollTo(0, y); });
  }
  const navBtn = (id, ic, label) => '<button class="nav-btn" data-tab="' + id + '">' + ic + '<span>' + label + '</span></button>';
  function topbar(title, sub, ikon) {
    $('#top').innerHTML = '<div class="topbar"><div class="tb-brand"><img class="tb-logo" src="icons/logo.png" alt=""><div><div class="sub">' + esc(sub || '') + '</div><h1>' + esc(title) + (ikon || '') + '</h1></div></div><button class="icon-btn" id="tSync">' + I.sync + '<span class="badge-dot q-badge hidden">0</span></button></div>';
    updateBadge();
putar(!!S.putar); $('#tSync').onclick = () => segarkan(() => showTab(S.tab, true));
  }
  function showTab(tab, keep) {
    S.tab = tab; destroyCharts(); S.fxFresh = !keep;
    $$('.nav-btn').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    if (!keep) window.scrollTo(0, 0);
    return ({ home: viewHome, history: viewHistory, report: viewReport, more: viewMore })[tab]();
  }

  /* ---------------- Periode & data ---------------- */
  const PERIODS = [['today', 'Hari ini'], ['week', 'Minggu ini'], ['month', 'Bulan ini'], ['custom', 'Custom']];
  function periodRange() {
    const t = parseYmd(bizToday());
    let from, to;
    if (S.period === 'today') { from = t; to = t; }
    else if (S.period === 'week') { from = addDays(t, -((t.getDay() + 6) % 7)); to = addDays(from, 6); }
    else if (S.period === 'month') { from = new Date(t.getFullYear(), t.getMonth(), 1); to = new Date(t.getFullYear(), t.getMonth() + 1, 0); }
    else { from = parseYmd(S.custom.from) || new Date(t.getFullYear(), t.getMonth(), 1); to = parseYmd(S.custom.to) || t; if (to < from) [from, to] = [to, from]; }
    return { from: ymd(from), to: ymd(to) };
  }
  function compareRange(r) {
    const today = bizToday(), effTo = r.to > today && r.from <= today ? today : r.to;
    const f = parseYmd(r.from), e = parseYmd(effTo);
    if (S.period === 'month') {
      const pf = new Date(f.getFullYear(), f.getMonth() - 1, 1), last = new Date(f.getFullYear(), f.getMonth(), 0).getDate();
      return { cur: { from: r.from, to: effTo }, prev: { from: ymd(pf), to: ymd(new Date(pf.getFullYear(), pf.getMonth(), Math.min(e.getDate(), last))) } };
    }
    const len = Math.round((e - f) / 864e5) + 1;
    return { cur: { from: r.from, to: effTo }, prev: { from: ymd(addDays(f, -len)), to: ymd(addDays(f, -1)) } };
  }
  function periodChips(onChange) {
    setTimeout(() => {
      const c = $('#pChips'); if (!c) return;
      c.onclick = (e) => { const b = e.target.closest('[data-p]'); if (!b) return; S.period = b.dataset.p; LS.set('period', S.period); if (S.period === 'custom' && !S.custom.from) { S.custom = periodRange(); LS.set('custom', S.custom); } onChange(); };
      const upd = () => { S.custom = { from: $('#pFrom').value, to: $('#pTo').value }; LS.set('custom', S.custom); onChange(); };
      $('#pFrom').onchange = upd; $('#pTo').onchange = upd;
    });
    return '<div class="chips" id="pChips">' + PERIODS.map(([k, l]) => '<button class="chip' + (S.period === k ? ' on' : '') + '" data-p="' + k + '">' + l + '</button>').join('') + '</div>' +
      '<div class="row2' + (S.period === 'custom' ? '' : ' hidden') + '" style="margin-top:6px"><input type="date" class="input" id="pFrom" value="' + esc(S.custom.from || periodRange().from) + '"><input type="date" class="input" id="pTo" value="' + esc(S.custom.to || periodRange().to) + '"></div>';
  }
  /* v3.6: data transaksi
     - masih segar (< 5 menit) -> langsung dari memori
     - ada data lama (memori / tersimpan di HP) dan view memberi opt.onFresh -> tampilkan yang lama dulu,
       ambil yang baru di belakang, lalu opt.onFresh() dipanggil bila ada perubahan
     - opt.persist -> hasil disimpan di HP agar pembukaan berikutnya langsung tampil */
  const FRESH_MS = 5 * 60000, pendingRows = {};
  const inRange = (rows, from, to) => rows.filter((r) => r.tanggal >= from && r.tanggal <= to);
  function findCached(from, to, freshOnly) {
    const now = Date.now(); let best = null;
    for (const k in S.cache) {
      const [f, t] = k.split('|'), c = S.cache[k];
      if (f <= from && t >= to && (!freshOnly || now - c.t < FRESH_MS) && (!best || c.t > best.t)) best = { rows: k === from + '|' + to ? c.rows : inRange(c.rows, from, to), t: c.t };
    }
    return best;
  }
  function fetchRows(from, to, persist) {
    const key = from + '|' + to;
    if (pendingRows[key]) return pendingRows[key];
    return (pendingRows[key] = api('list', { from, to }).then((r) => {
      S.cache[key] = { rows: r.rows, t: Date.now() }; if (S.master) { S.master.saldo = r.saldo; LS.set('master', S.master); }
      if (persist) { try { LS.set('snap', { from, to, rows: r.rows, saldo: r.saldo, t: Date.now() }); } catch (e) { LS.del('snap'); } }
      return r.rows;
    }).finally(() => { delete pendingRows[key]; }));
  }
  function refreshing(on) {
    let el = $('#refreshing');
    if (!on) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'refreshing'; el.innerHTML = '<span class="spin-dot"></span>Memperbarui…'; document.body.appendChild(el); }
  }
  const rowsSig = (rows) => rows.length + ':' + rows.reduce((a, r) => a + r.masuk * 3 + r.keluar + r.id.length, 0) + ':' + rows.map((r) => r.id).join(',').length;
  async function getRows(from, to, opt) {
    opt = opt || {};
    const fresh = findCached(from, to, true);
    if (fresh) return fresh.rows;
    let stale = findCached(from, to, false);
    if (!stale) { const sn = LS.get('snap', null); if (sn && sn.from <= from && sn.to >= to) { stale = { rows: inRange(sn.rows, from, to) }; if (sn.saldo && S.master) S.master.saldo = sn.saldo; } }
    if (stale && opt.onFresh) {
      const before = rowsSig(stale.rows), saldoBefore = JSON.stringify(S.master.saldo || null);
      refreshing(true);
      fetchRows(from, to, opt.persist).then((rows) => {
        refreshing(false);
        if (rowsSig(inRange(rows, from, to)) !== before || JSON.stringify(S.master.saldo || null) !== saldoBefore) opt.onFresh();
      }).catch((e) => { refreshing(false); if (!e.auth && Date.now() - (getRows.warned || 0) > 20000 && !(e.network && $('#toasts') && /offline/i.test($('#toasts').textContent))) { getRows.warned = Date.now(); toast(e.network ? 'Offline — menampilkan data tersimpan' : 'Gagal memperbarui: ' + e.message, 'warn'); } });
      return stale.rows;
    }
    return inRange(await fetchRows(from, to, opt.persist), from, to);
  }
  // muat ulang view yang sedang dibuka tanpa melompat ke atas
  const rerender = (tab, fn) => () => { if (S.tab !== tab) return; if ($('.sheet')) { S.perluGambar = true; return; } const y = window.scrollY; Promise.resolve(fn()).then(() => window.scrollTo(0, y)); };
  const isFlow = (r) => r.jenis !== 'Mutasi' && !['Modal', 'Setoran Owner', 'Take Profit'].includes(r.cc);
  function summarize(rows, from, to) {
    const s = { in: 0, out: 0, omset: 0, hpp: 0, inBy: { Cash: 0, QRIS: 0, Transfer: 0 }, byCC: {}, menuQty: {}, menuRp: {}, byDay: {}, jatah: 0, lain: 0, opex: {}, opexTotal: 0, bahanStok: 0 };
    const bahanSet = new Set(((S.master && S.master.bahan) || []).map((b) => String(b.nama).toLowerCase()));
    rows.forEach((r) => {
      if (r.tanggal < from || r.tanggal > to || !isFlow(r)) return;
      s.in += r.masuk; s.out += r.keluar;
      // komponen laba bersih — rumus sama dengan Laporan (server reportCalc_)
      if (r.jenis === 'Jatah Karyawan') s.jatah += r.hpp || 0;
      else if (r.jenis !== 'Penjualan' && r.masuk) s.lain += r.masuk;
      if (r.keluar) { if (r.cc === 'Bahan Baku' && bahanSet.has(String(r.nama).toLowerCase())) s.bahanStok += r.keluar; else { const k = r.cc === 'Bahan Baku' ? 'Bahan pendukung' : r.cc; s.opex[k] = (s.opex[k] || 0) + r.keluar; s.opexTotal += r.keluar; } }
      if (r.jenis === 'Penjualan') { s.omset += r.masuk; s.hpp += r.hpp; s.inBy[r.metode] = (s.inBy[r.metode] || 0) + r.masuk; s.menuQty[r.nama] = (s.menuQty[r.nama] || 0) + r.jumlah; s.menuRp[r.nama] = (s.menuRp[r.nama] || 0) + r.masuk; }
      if (r.keluar) s.byCC[r.cc] = (s.byCC[r.cc] || 0) + r.keluar;
      const d = s.byDay[r.tanggal] || (s.byDay[r.tanggal] = { in: 0, out: 0 }); d.in += r.masuk; d.out += r.keluar;
    });
    s.net = s.in - s.out;
    return s;
  }
  /* Laba bersih periode Beranda = rumus Laporan. Selisih stok opname (per bulan) ikut bila periode = satu bulan penuh dan laporannya tersimpan. */
  function labaBersih(cur, r) {
    const mon = r.from.slice(0, 7), last = ymd(new Date(+mon.slice(0, 4), +mon.slice(5, 7), 0));
    const penuh = r.from === mon + '-01' && r.to.slice(0, 7) === mon && (r.to === last || r.to >= bizToday());
    const rep = penuh ? (LS.get('reps', {}) || {})[mon] : null;
    const selisih = rep && rep.opnameAda ? rep.selisihStok || 0 : 0;
    const kotor = cur.omset - cur.hpp;
    return { kotor, selisih, opname: !!(rep && rep.opnameAda), penuh, bersih: kotor - cur.opexTotal - cur.jatah + cur.lain + selisih };
  }
  const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]);
  const sortTx = (a, b) => (b.tanggal + b.jam + b.id).localeCompare(a.tanggal + a.jam + a.id);
  // label akun yang dipakai transaksi: "dari Laci", "ke Kas kecil", dst.
  const akunNama = (r) => r.akun === 'Kedai' ? (r.metode === 'Cash' ? 'Laci' : 'QRIS/Bank') : r.akun === 'Kas Kecil' ? 'Kas kecil' : r.akun === 'Brankas Owner' ? 'Brankas' : r.akun;
  const pemesanOf = (r) => { const m = String(r.ket || '').match(/Pemesan: ([^·]+?)(?: ·|$)/), t = String(r.ket || '').match(/Meja: ([^·]+?)(?: ·|$)/); return { nama: m ? m[1].trim() : '', meja: t ? t[1].trim() : '' }; };
  const baseId = (id) => String(id || '').replace(/-\d+$/, '');
  const kasirOf = (r) => String(r.oleh || '').replace(/^Kasir\s*-\s*/i, '').trim() || '-';
  /* Daftar transaksi: item satu pesanan dikelompokkan (ada jarak antar pesanan) */
  // jumlah transaksi: satu nota penjualan dihitung satu
  const jmlTx = (rows) => new Set(rows.map((r) => (r.jenis === 'Penjualan' ? baseId(r.id) : r.id))).size;
  /* Satu nota satu baris; nota berisi beberapa menu diketuk untuk melihat isinya */
  function notaList(rows) {
    const g = [], idx = {};
    rows.forEach((r) => { const k = r.jenis === 'Penjualan' ? 'S:' + baseId(r.id) : 'R:' + r.id; if (!(k in idx)) { idx[k] = g.length; g.push([]); } g[idx[k]].push(r); });
    return g.map((x) => {
      if (x.length === 1) return txRow(x[0], true);
      const p = pemesanOf(x[0]), tot = x.reduce((a, r) => a + r.masuk, 0), qty = x.reduce((a, r) => a + (r.jumlah || 1), 0);
      return '<div class="nt"><button class="tx" data-nota="1" aria-expanded="false"><span class="ic in">' + num(qty) + '</span><span class="mid"><span class="t" style="display:block">' + (p.nama ? esc(p.nama) + ': ' : '') + esc(x.map((r) => r.nama).join(', ')) + '</span>' +
        '<span class="s">' + (p.meja ? 'Meja ' + esc(p.meja) + ' · ' : '') + esc(x[0].jam || '') + ' · ' + esc(kasirOf(x[0])) + '<span class="tag ' + (x[0].metode === 'QRIS' ? 'qris' : '') + '">' + esc(x[0].metode) + '</span></span></span><span class="amt num up">+' + rp(tot).replace('Rp ', 'Rp') + '</span></button><div class="nt-b">' + x.map((r) => txRow(r)).join('') + '</div></div>';
    }).join('');
  }
  function txList(rows, opt) {
    opt = opt || {};
    const groups = [], idx = {};
    rows.forEach((r) => {
      const k = r.jenis === 'Penjualan' ? 'S:' + baseId(r.id) : 'R:' + r.id;
      if (!(k in idx)) { idx[k] = groups.length; groups.push([]); }
      groups[idx[k]].push(r);
    });
    return groups.map((g) => {
      if (g[0].jenis !== 'Penjualan' || (g.length === 1 && !pemesanOf(g[0]).nama && !pemesanOf(g[0]).meja && !opt.alwaysGroup)) return g.map((x) => txRow(x, true)).join('');
      const p = pemesanOf(g[0]), tot = g.reduce((a, x) => a + x.masuk, 0), qty = g.reduce((a, x) => a + (x.jumlah || 1), 0);
      return '<div class="order"><div class="order-h"><span>🧾 <b>' + (p.nama ? esc(p.nama) : 'Pesanan') + '</b>' + (p.meja ? ' · Meja ' + esc(p.meja) : '') + ' <span class="faint">· ' + esc(g[0].jam || '') + ' · ' + qty + ' item · oleh ' + esc(kasirOf(g[0])) + '</span></span><b class="num">' + rp(tot) + '</b></div>' + g.map(txRow).join('') + '</div>';
    }).join('');
  }
  function txRow(r, showWho) {
    const isIn = r.masuk > 0, zero = !r.masuk && !r.keluar;
    const tag = (r.jenis === 'Penjualan' || r.jenis === 'Pemasukan' || r.jenis === 'Pengeluaran' || r.jenis === 'Kas Kecil' ? '' : '<span class="tag">' + esc(r.jenis) + '</span>') +
      (r.jenis !== 'Penjualan' && !zero && r.akun ? '<span class="tag akun">' + (r.keluar ? 'dari ' : 'ke ') + esc(akunNama(r)) + '</span>' : '');
    return '<button class="tx" data-id="' + esc(r.id) + '"><span class="ic ' + (isIn ? 'in' : 'out') + '">' + esc(initials(r.nama)) + '</span>' +
      '<span class="mid"><span class="t" style="display:block">' + esc(r.nama) + (r.jumlah > 1 && r.satuan !== 'Lot' ? ' <span class="faint">×' + num(r.jumlah) + '</span>' : '') + '</span>' +
      '<span class="s">' + esc(r.cc) + ' · ' + esc(r.jam || shortDate(r.tanggal)) + (showWho === true && r.oleh && r.jenis === 'Penjualan' ? ' · ' + esc(kasirOf(r)) : '') + '<span class="tag ' + (r.metode === 'QRIS' ? 'qris' : '') + '">' + esc(r.metode) + '</span>' + tag + '</span></span>' +
      '<span class="amt num ' + (zero ? 'faint' : isIn ? 'up' : 'down') + '">' + (zero ? 'Rp 0' : (isIn ? '+' : '−') + rp(isIn ? r.masuk : r.keluar).replace('Rp ', 'Rp')) + '</span></button>';
  }
  const insight = (ic, t, s, k) => (k ? '<button class="insight rk-tap" data-rk="' + esc(k) + '">' : '<div class="insight">') + '<div class="ii">' + ic + '</div><div style="flex:1"><b>' + t + '</b><span>' + s + '</span></div>' + (k ? '<span class="rk-chev">›</span></button>' : '</div>');
  const line = (k, v, cls) => '<div style="display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid var(--line)"><span class="muted">' + k + '</span><b class="num ' + (cls || '') + '" style="text-align:right">' + v + '</b></div>';

  /* ---------------- Beranda ---------------- */
  /* Rincian per tanggal: penjualan (cash/QRIS), pengeluaran, bersih, dan kasir yang bertransaksi */
  function perTanggalHTML(rows, r) {
    const by = {};
    rows.filter((x) => x.tanggal >= r.from && x.tanggal <= r.to).forEach((x) => {
      const d = by[x.tanggal] || (by[x.tanggal] = { cash: 0, qris: 0, keluar: 0, masukLain: 0, kasir: {}, pesanan: {} });
      if (x.jenis === 'Penjualan') { d[x.metode === 'QRIS' ? 'qris' : 'cash'] += x.masuk; const k = kasirOf(x); d.kasir[k] = 1; d.pesanan[baseId(x.id)] = 1; }
      else if (isFlow(x)) { d.keluar += x.keluar; d.masukLain += x.masuk; }
    });
    const days = Object.keys(by).sort().reverse();
    if (!days.length) return '';
    return '<div class="section-title"><h2>Rincian per tanggal</h2><span class="faint" style="font-size:12px">ketuk untuk detail</span></div><div class="card" style="padding:2px 14px">' +
      days.map((t) => { const d = by[t], jual = d.cash + d.qris, net = jual + d.masukLain - d.keluar;
        return '<button class="pt-row" data-tgl="' + t + '"><div class="pt-top"><b>' + esc(dayLabel(t)) + '</b><b class="num ' + (net < 0 ? 'down' : '') + '">' + rp(net) + '</b></div>' +
          '<div class="pt-sub"><span>Jual ' + rpShort(jual) + ' <span class="faint">(Cash ' + rpShort(d.cash) + ' · QRIS ' + rpShort(d.qris) + ')</span></span>' + (d.keluar ? '<span class="down">Keluar ' + rpShort(d.keluar) + '</span>' : '') + '</div>' +
          '<div class="pt-who">' + Object.keys(d.kasir).map((k) => '<span class="tag">👤 ' + esc(k) + '</span>').join('') + '<span class="faint" style="font-size:11.5px">' + Object.keys(d.pesanan).length + ' pesanan</span></div></button>'; }).join('') + '</div>';
  }
  /* Ringkasan per kasir dalam periode */
  function perKasirHTML(rows, r) {
    const by = {};
    rows.filter((x) => x.tanggal >= r.from && x.tanggal <= r.to).forEach((x) => {
      const k = kasirOf(x); if (!k || k === '-') return;
      const d = by[k] || (by[k] = { jual: 0, cash: 0, qris: 0, item: 0, pesanan: {}, hari: {}, selisih: 0, belanja: 0 });
      if (x.jenis === 'Penjualan') { d.jual += x.masuk; d[x.metode === 'QRIS' ? 'qris' : 'cash'] += x.masuk; d.item += x.jumlah || 1; d.pesanan[baseId(x.id)] = 1; d.hari[x.tanggal] = 1; }
      else if (x.jenis === 'Kas Kecil') d.belanja += x.keluar;
      else if (x.jenis === 'Selisih Shift') d.selisih += x.masuk - x.keluar;
    });
    const names = Object.keys(by).filter((k) => by[k].jual || by[k].belanja).sort((a, b) => by[b].jual - by[a].jual);
    if (!names.length) return '';
    return '<div class="section-title"><h2>Per kasir</h2></div><div class="card" style="padding:2px 14px">' +
      names.map((k) => { const d = by[k];
        return '<button class="pt-row" data-ksr="' + esc(k) + '"><div class="pt-top"><b>👤 ' + esc(k) + '</b><b class="num">' + rp(d.jual) + '</b></div>' +
          '<div class="pt-sub"><span>' + Object.keys(d.pesanan).length + ' pesanan · ' + num(d.item) + ' item · ' + Object.keys(d.hari).length + ' hari</span><span class="faint">Cash ' + rpShort(d.cash) + ' · QRIS ' + rpShort(d.qris) + '</span></div>' +
          ((d.belanja || d.selisih) ? '<div class="pt-sub"><span>' + (d.belanja ? 'Belanja kas kecil ' + rpShort(d.belanja) : '') + '</span>' + (d.selisih ? '<span class="' + (d.selisih < 0 ? 'down' : 'up') + '">Selisih ' + rp(d.selisih) + '</span>' : '') + '</div>' : '') + '</button>'; }).join('') + '</div>';
  }
  /* ===== v3.5: rincian angka beranda (ketuk kartu) ===== */
  const RK_TITLE = { net: 'Arus kas bersih', in: 'Pemasukan', out: 'Pengeluaran', omset: 'Omset', laba: 'Laba kotor', bersih: 'Laba bersih' };
  const pctTxt = (v, t) => t ? (v / t * 100).toFixed(1).replace('.', ',') + '%' : '';
  const rkBar = (v, t, cls) => '<div class="rk-bar"><i class="' + (cls || '') + '" style="width:' + (t ? Math.max(2, Math.min(100, Math.abs(v) / t * 100)) : 0).toFixed(1) + '%"></i></div>';
  // satu baris rincian; g = indeks filter riwayat (null = tidak bisa diketuk)
  const rkRow = (g, kiri, kanan, sub, bar, cls) => '<button class="pt-row rk-row"' + (g == null ? ' disabled' : ' data-g="' + g + '"') + '><div class="pt-top"><span>' + kiri + '</span><b class="num ' + (cls || '') + '">' + kanan + '</b></div>' + (sub ? '<div class="rk-sub faint">' + sub + '</div>' : '') + (bar || '') + '</button>';
  // laba bersih → arus kas: HPP & jatah tidak keluar uang (bahan dari stok); belanja bahan masuk stok keluar uang tetapi belum jadi biaya
  const penghubungHTML = (cur, lb) => '<div style="padding:6px 2px">' + line('Laba bersih', rp(lb.bersih)) + line('+ HPP & jatah <span class="faint">(bahan dari stok, bukan uang keluar)</span>', rp(cur.hpp + cur.jatah), 'up') +
    line('− Belanja bahan baku masuk stok', '− ' + rp(cur.bahanStok), 'down') + (lb.selisih ? line('− Selisih stok opname <span class="faint">(bukan uang)</span>', rp(-lb.selisih), lb.selisih > 0 ? 'down' : 'up') : '') +
    line('<b>Arus kas bersih</b>', rp(cur.net), cur.net < 0 ? 'down' : 'up') + '</div>';
  function openRincian(kind, rows, r) {
    const inP = rows.filter((x) => x.tanggal >= r.from && x.tanggal <= r.to);
    const flow = inP.filter(isFlow), jual = inP.filter((x) => x.jenis === 'Penjualan');
    const cur = summarize(rows, r.from, r.to), filters = [];
    const F = (o) => { filters.push(o); return filters.length - 1; };
    const sec = (t, body, note) => '<div class="section-title"><h2>' + t + '</h2>' + (note ? '<span class="faint" style="font-size:12px">' + note + '</span>' : '') + '</div><div class="card" style="padding:2px 14px">' + body + '</div>';
    const periodeTxt = r.from === r.to ? dayLabel(r.from) : shortDate(r.from) + ' – ' + shortDate(r.to);
    let html = '', all = null;
    if (kind === 'net') {
      html = '<div class="card" style="padding:6px 16px">' + line('⬆ Pemasukan', rp(cur.in), 'up') + line('⬇ Pengeluaran', '− ' + rp(cur.out), 'down') + line('<b>Arus kas bersih</b>', rp(cur.net), cur.net < 0 ? 'down' : 'up') + '</div>' +
        '<p class="faint" style="font-size:12.5px;margin:10px 2px">Uang usaha yang benar-benar masuk dikurangi yang keluar. Perpindahan uang antar akun dan uang owner tidak dihitung (lihat bagian bawah).</p>';
      const by = {}; flow.forEach((x) => { const d = by[x.tanggal] || (by[x.tanggal] = { in: 0, out: 0 }); d.in += x.masuk; d.out += x.keluar; });
      const days = Object.keys(by).sort().reverse(), mx = Math.max(1, ...days.map((d) => Math.max(by[d].in, by[d].out)));
      if (days.length) html += sec('Per tanggal', days.map((d) => { const v = by[d], n = v.in - v.out;
        return rkRow(F({ from: d, to: d, ex: { label: 'Dihitung di arus kas', flow: true } }), esc(dayLabel(d)), rp(n), '<span class="up">+' + rpShort(v.in) + '</span> · <span class="down">−' + rpShort(v.out) + '</span>',
          '<div class="rk-dual">' + rkBar(v.in, mx, 'in') + rkBar(v.out, mx, 'out') + '</div>', n < 0 ? 'down' : ''); }).join(''), 'ketuk untuk transaksinya');
      const non = {}; inP.filter((x) => !isFlow(x)).forEach((x) => {
        const k = x.jenis === 'Mutasi' ? 'Mutasi' : x.cc, g = non[k] || (non[k] = { n: 0, masuk: 0, keluar: 0 });
        g.n++; g.masuk += x.masuk; g.keluar += x.keluar; });
      const NON_KET = { Mutasi: ['🔁 Mutasi antar akun', 'Setoran laci ke brankas, isi ulang kas kecil. Uang hanya pindah tempat.'], Modal: ['🏦 Modal / saldo awal', 'Uang owner yang dimasukkan, bukan hasil usaha.'], 'Setoran Owner': ['➕ Setoran owner', 'Owner menutup kekurangan, bukan hasil usaha.'], 'Take Profit': ['💼 Take profit', 'Pengambilan laba oleh owner, bukan biaya usaha.'] };
      const nk = Object.keys(non);
      html += sec('Tidak dihitung', nk.length ? nk.map((k) => { const g = non[k], ket = NON_KET[k] || [k, ''];
        return rkRow(F(k === 'Mutasi' ? { jenis: 'Mutasi' } : { cc: k }), ket[0] + ' <span class="faint">×' + (k === 'Mutasi' ? g.n / 2 : g.n) + '</span>', rp(k === 'Mutasi' ? g.keluar : g.masuk || g.keluar), ket[1]); }).join('') : '<div class="empty" style="padding:14px">Tidak ada pada periode ini</div>');
      all = { ex: { label: 'Dihitung di arus kas', flow: true } };
      html += sec('Kenapa beda dengan laba bersih?', penghubungHTML(cur, labaBersih(cur, r)));
    } else if (kind === 'bersih') {
      const lb = labaBersih(cur, r);
      html = '<div class="card" style="padding:6px 16px">' + line('Omset', rp(cur.omset), 'up') + line('HPP bahan terpakai', '− ' + rp(cur.hpp), 'down') + line('<b>Laba kotor</b>', rp(lb.kotor)) +
        line('Biaya operasional', '− ' + rp(cur.opexTotal), 'down') + line('Jatah karyawan (HPP)', '− ' + rp(cur.jatah), 'down') + line('Pendapatan lain', rp(cur.lain), 'up') +
        line('Selisih stok opname' + (lb.opname ? '' : ' <span class="faint">(' + (lb.penuh ? 'belum diisi' : 'hanya per bulan') + ')</span>'), rp(lb.selisih), lb.selisih < 0 ? 'down' : '') +
        line('<b>Laba bersih</b>', rp(lb.bersih), lb.bersih < 0 ? 'down' : 'up') + '</div>' +
        '<p class="faint" style="font-size:12.5px;margin:10px 2px">Rumus sama dengan menu Laporan. Belanja bahan baku tidak langsung jadi biaya: masuk stok dulu, lalu jadi HPP saat terjual.' + (lb.penuh ? '' : ' Selisih stok opname dihitung per bulan, jadi hanya ikut bila periode satu bulan penuh.') + '</p>';
      const ok = top(cur.opex);
      if (ok.length) html += sec('Biaya operasional', ok.map(([k, v]) => rkRow(F({ cc: k === 'Bahan pendukung' ? 'Bahan Baku' : k }), esc(k), rp(v), pctTxt(v, cur.opexTotal), rkBar(v, cur.opexTotal, 'out'))).join(''), 'ketuk untuk transaksinya');
      html += sec('Kenapa beda dengan arus kas?', penghubungHTML(cur, lb));
    } else if (kind === 'in' || kind === 'out') {
      const isIn = kind === 'in', tot = isIn ? cur.in : cur.out, by = {};
      flow.filter((x) => isIn ? x.masuk : x.keluar).forEach((x) => {
        const k = isIn && x.jenis === 'Penjualan' ? 'Penjualan ' + x.metode : (x.cc || x.jenis);
        const g = by[k] || (by[k] = { v: 0, n: 0, akun: {}, x });
        g.v += isIn ? x.masuk : x.keluar; g.n++; const a = akunNama(x); g.akun[a] = (g.akun[a] || 0) + (isIn ? x.masuk : x.keluar); });
      const ks = Object.keys(by).sort((a, b) => by[b].v - by[a].v);
      html = '<div class="card hero" style="padding:16px"><div class="label">' + RK_TITLE[kind] + ' · ' + esc(periodeTxt) + '</div><div class="big num">' + rp(tot) + '</div></div>' +
        '<p class="faint" style="font-size:12.5px;margin:10px 2px">' + (isIn ? 'Semua uang usaha yang masuk: penjualan dan pemasukan lain. Modal & setoran owner tidak termasuk.' : 'Semua uang usaha yang keluar, dari akun mana pun. Mutasi & take profit tidak termasuk.') + '</p>' +
        sec(isIn ? 'Sumber' : 'Per kategori', ks.length ? ks.map((k) => { const g = by[k], x = g.x;
          const f = isIn && x.jenis === 'Penjualan' ? { jenis: 'Penjualan', ex: { label: 'Metode ' + x.metode, metode: x.metode } }
            : x.cc ? { cc: x.cc, ex: { label: isIn ? 'Uang masuk' : 'Uang keluar', arah: kind, flow: true } } : { jenis: x.jenis, ex: { label: isIn ? 'Uang masuk' : 'Uang keluar', arah: kind, flow: true } };
          const sub = g.n + ' transaksi · ' + pctTxt(g.v, tot) + ' · ' + Object.keys(g.akun).map((a) => (isIn ? 'ke ' : 'dari ') + esc(a) + ' ' + rpShort(g.akun[a])).join(', ');
          return rkRow(F(f), esc(k), rp(g.v), sub, rkBar(g.v, tot, isIn ? 'in' : 'out')); }).join('') : '<div class="empty" style="padding:14px">Belum ada</div>', 'ketuk untuk transaksinya');
      all = { ex: { label: isIn ? 'Uang masuk' : 'Uang keluar', arah: kind, flow: true } };
    } else if (kind === 'omset' || kind === 'laba') {
      const by = {}; jual.forEach((x) => { const g = by[x.nama] || (by[x.nama] = { qty: 0, rp: 0, hpp: 0 }); g.qty += x.jumlah || 1; g.rp += x.masuk; g.hpp += x.hpp || 0; });
      const target = S.master.settings.targetHpp, laba = cur.omset - cur.hpp;
      const ks = Object.keys(by).sort((a, b) => kind === 'laba' ? (by[b].rp - by[b].hpp) - (by[a].rp - by[a].hpp) : by[b].rp - by[a].rp);
      if (kind === 'omset') {
        html = '<div class="card" style="padding:6px 16px">' + ['Cash', 'QRIS', 'Transfer'].filter((m) => cur.inBy[m]).map((m) => line(m, rp(cur.inBy[m]) + ' <span class="faint" style="font-weight:500">' + pctTxt(cur.inBy[m], cur.omset) + '</span>')).join('') + line('<b>Omset</b>', rp(cur.omset)) + '</div>' +
          '<p class="faint" style="font-size:12.5px;margin:10px 2px">Total penjualan menu (harga × jumlah). Pemasukan lain tidak termasuk.</p>' +
          sec('Per menu', ks.length ? ks.map((k) => { const g = by[k]; return rkRow(F({ jenis: 'Penjualan', ex: { label: 'Menu ' + k, nama: k } }), esc(k), rp(g.rp), num(g.qty) + ' terjual · ' + pctTxt(g.rp, cur.omset), rkBar(g.rp, cur.omset, 'in')); }).join('') : '<div class="empty" style="padding:14px">Belum ada penjualan</div>', 'ketuk untuk transaksinya');
      } else {
        const hp = cur.omset ? cur.hpp / cur.omset * 100 : 0;
        html = '<div class="card" style="padding:6px 16px">' + line('Omset', rp(cur.omset)) + line('HPP (bahan terpakai)', '− ' + rp(cur.hpp) + ' <span class="faint" style="font-weight:500">' + hp.toFixed(0) + '%</span>', hp > target ? 'down' : '') + line('<b>Laba kotor</b>', rp(laba), laba < 0 ? 'down' : 'up') + '</div>' +
          '<p class="faint" style="font-size:12.5px;margin:10px 2px">HPP = biaya bahan menurut resep × jumlah terjual, dicatat saat transaksi. Belanja stok yang belum terpakai tidak mengurangi laba kotor. Target HPP ≤ ' + target + '%.</p>' +
          sec('Per menu', ks.length ? ks.map((k) => { const g = by[k], l = g.rp - g.hpp, p = g.rp ? g.hpp / g.rp * 100 : 0;
            const sub = num(g.qty) + ' terjual · omset ' + rpShort(g.rp) + ' · HPP ' + (g.hpp ? rpShort(g.hpp) + ' <span class="' + (p > target ? 'down' : 'up') + '">(' + p.toFixed(0) + '%)</span>' : '<span class="down">0 · resep belum ada</span>');
            return rkRow(F({ jenis: 'Penjualan', ex: { label: 'Menu ' + k, nama: k } }), (p > target ? '⚠️ ' : '') + esc(k), rp(l), sub, rkBar(l, Math.max(1, laba), p > target ? 'out' : 'in'), l < 0 ? 'down' : ''); }).join('') : '<div class="empty" style="padding:14px">Belum ada penjualan</div>', 'ketuk untuk transaksinya') +
          '<button class="btn btn-ghost btn-sm" id="rkHpp" style="margin-top:12px">🧪 Lihat HPP & resep</button>';
      }
      all = { jenis: 'Penjualan' };
    }
    const m = openSheet('<h3>' + RK_TITLE[kind] + '</h3><p class="faint" style="font-size:12.5px;margin-top:-6px">' + esc(periodeTxt) + '</p>' + html +
      '<button class="btn btn-primary" id="rkAll" style="margin-top:14px">Lihat semua transaksinya ›</button>');
    const go = (f) => { Object.assign(S.hist, { from: r.from, to: r.to, q: '', jenis: '', cc: '', kasir: '', limit: 120, ex: null, preset: 'bebas' }, f); m.close(); showTab('history'); };
    m.el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-g]'); if (b) return go(filters[+b.dataset.g]);
      if (e.target.closest('#rkAll')) return go(all);
      if (e.target.closest('#rkHpp')) { m.close(); openHpp(); }
    });
  }
  // filter tambahan riwayat yang dibuka dari rincian beranda
  const exMatch = (x, r) => !x || ((!x.metode || r.metode === x.metode) && (!x.nama || r.nama === x.nama) && (!x.flow || isFlow(r)) && (x.arah !== 'in' || r.masuk > 0) && (x.arah !== 'out' || r.keluar > 0));
  /* ---------- Cangkir kopi di sapaan: ketuk untuk info singkat bergantian ---------- */
  const kopiHTML = () => '<button id="kopi" aria-label="Info singkat hari ini"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 12h1.2a2.4 2.4 0 0 1 0 4.8H17"/></svg><i></i><i></i><i></i></button>';
  let kopiN = -1, kopiT = 0;
  const bukaTanggal = (t, jenis) => { Object.assign(S.hist, { from: t, to: t, kasir: '', q: '', jenis: jenis || '', cc: '', ex: null, buka: t, preset: 'bebas' }); showTab('history'); };
  function kopiDaftar() {
    const hari = bizToday(), kmrn = ymd(addDays(parseYmd(hari), -1)), out = [];
    const jual = (t) => { const c = findCached(t, t); return ((c && c.rows) || []).filter((x) => x.tanggal === t && x.jenis === 'Penjualan'); };
    let t = hari, nama = 'hari ini', rows = jual(hari);
    if (!rows.length) { const k = jual(kmrn); if (k.length) { t = kmrn; nama = 'kemarin'; rows = k; } }
    out.push({ ic: '💵', a: rows.length ? 'Penjualan ' + nama + ' ' + rp(rows.reduce((a, x) => a + x.masuk, 0)) : 'Belum ada penjualan hari ini', b: rows.length ? new Set(rows.map((x) => baseId(x.id))).size + ' pesanan' : '', go: rows.length ? () => bukaTanggal(t, 'Penjualan') : null });
    if (rows.length) {
      const q = {}; rows.forEach((x) => { q[x.nama] = (q[x.nama] || 0) + (x.jumlah || 1); });
      const top1 = Object.entries(q).sort((a, b) => b[1] - a[1])[0];
      out.push({ ic: '🏆', a: 'Terlaris: ' + top1[0], b: num(top1[1]) + ' terjual ' + nama, go: () => openRincian('omset', rows, { from: t, to: t }) });
    }
    const M = S.master;
    if (M.pendingDeposits) out.push({ ic: '💰', a: M.pendingDeposits + ' setoran menunggu kamu terima', b: '', go: () => openShifts('tunggu') });
    if (M.presensiMenunggu) out.push({ ic: '📷', a: M.presensiMenunggu + ' presensi menunggu verifikasi', b: '', go: () => openPresensi('tunggu') });
    out.push(M.shift ? { ic: '🟢', a: 'Shift sedang buka', b: String(M.shift.kasir || '').replace(/^Kasir\s*-\s*/i, '') + ', sejak ' + String(M.shift.dibuka || '').slice(11), go: () => openShifts('terima') } : { ic: '🌙', a: 'Tidak ada shift yang buka', b: '', go: null });
    return out;
  }
  function kopiInfo() {
    const list = kopiDaftar(); kopiN = (kopiN + 1) % list.length; const x = list[kopiN];
    let el = $('#kopiInfo');
    if (!el) { el = document.createElement('div'); el.id = 'kopiInfo'; el.setAttribute('aria-live', 'polite'); $('#top').append(el); }
    el.innerHTML = '<span class="ki">' + x.ic + '</span><span class="kt"><b>' + esc(x.a) + '</b>' + (x.b ? '<small>' + esc(x.b) + '</small>' : '') + '</span>' + (x.go ? '<button class="link">Lihat ›</button>' : '') +
      '<span class="kd">' + list.map((_, i) => '<i class="' + (i === kopiN ? 'on' : '') + '"></i>').join('') + '</span>';
    fxRestart($('#kopi'), 'fx-pop'); fxRestart(el, 'fx-masuk');
    const b = $('button', el); if (b) b.onclick = () => { el.remove(); x.go(); };
    clearTimeout(kopiT); kopiT = setTimeout(() => { const y = $('#kopiInfo'); if (y) y.remove(); kopiN = -1; }, 8000);
  }
  async function viewHome() {
    const hr = new Date().getHours();
    topbar((hr < 11 ? 'Selamat pagi' : hr < 15 ? 'Selamat siang' : hr < 18 ? 'Selamat sore' : 'Selamat malam'), 'Kas ' + cafe() + ' · ' + dayLabel(bizToday()), kopiHTML());
    $('#kopi').onclick = kopiInfo;
    $('#view').innerHTML = '<div class="screen">' + periodChips(viewHome) + '<div id="homeBody" style="margin-top:10px">' + skeleton(4) + '</div></div>';
    const r = periodRange(), cmp = compareRange(r);
    let rows;
    try { rows = await getRows(cmp.prev.from < r.from ? cmp.prev.from : r.from, r.to, { persist: true, onFresh: rerender('home', viewHome) }); } catch (e) { if ($('#homeBody')) $('#homeBody').innerHTML = errBox(e, viewHome); return; }
    if (S.tab !== 'home' || !$('#homeBody')) return;
    const cur = summarize(rows, r.from, r.to), curE = summarize(rows, cmp.cur.from, cmp.cur.to), prev = summarize(rows, cmp.prev.from, cmp.prev.to);
    const sal = S.master.saldo || { akun: {}, laci: 0, nonTunai: 0 };
    const days = Math.max(1, Math.round((parseYmd(cmp.cur.to) - parseYmd(cmp.cur.from)) / 864e5) + 1);
    const topOut = top(cur.byCC)[0], topMenu = top(cur.menuQty)[0];
    const hppPct = cur.omset ? cur.hpp / cur.omset * 100 : null, target = S.master.settings.targetHpp;
    const worst = (S.master.hpp || []).filter((h) => h.harga && h.adaResep).sort((a, b) => b.hpp / b.harga - a.hpp / a.harga)[0];
    const chg = (p, up) => p == null ? '<span class="faint">belum ada pembanding</span>' : '<span class="' + ((p >= 0) === up ? 'up' : 'down') + '">' + (p >= 0 ? '▲ ' : '▼ ') + Math.abs(p).toFixed(0) + '%</span>';
    const pend = S.master.pendingDeposits || 0;
    const shiftNow = S.master.shift;
    const recent = rows.filter((x) => x.tanggal >= r.from && x.tanggal <= r.to).sort(sortTx).slice(0, 6);
    $('#homeBody').innerHTML =
      ((S.master.presensiMenunggu || 0) ? '<button class="alert" id="goPrs">📷 <span style="flex:1"><b>' + S.master.presensiMenunggu + ' presensi</b> menunggu verifikasi</span><span class="link">Lihat ›</span></button>' : '') +
      (S.master.fitur46 && !((S.master.settings.shiftJadwal || []).some((x) => x.mulai && x.selesai)) ? '<button class="alert" id="goJadwal">🕒 <span style="flex:1"><b>Jam shift belum diatur.</b> Kasir buka shift tanpa memilih shift; terlambat, lembur & tutup otomatis belum berjalan.</span><span class="link">Atur ›</span></button>' : '') +
      (S.master.asetMasalah ? '<button class="alert" id="goAset">🪑 <span style="flex:1"><b>Aset & inventaris:</b> ' + asetMasalahTeks(S.master.asetMasalah) + '</span><span class="link">Lihat ›</span></button>' : '') +
      (pend ? '<button class="alert" id="goShift">💰 <span style="flex:1"><b>' + pend + ' setoran</b> menunggu kamu terima</span><span class="link">Lihat ›</span></button>' : '') +
      (shiftNow ? '<button class="alert green" id="goShift2">🟢 <span style="flex:1">Shift sedang buka sejak ' + esc((shiftNow.dibuka || '').slice(11)) + ' oleh ' + esc(shiftNow.kasir) + '</span><span class="rk-chev">›</span></button>' : '') +
      (shiftNow && shiftNow.modal != null && shiftNow.modal !== S.master.settings.modalLaci ? '<div class="alert red">⚠️ <span>Modal awal shift ' + rp(shiftNow.modal) + ' (' + (shiftNow.modal < S.master.settings.modalLaci ? 'kurang ' : 'lebih ') + rp(Math.abs(shiftNow.modal - S.master.settings.modalLaci)) + ')' + (shiftNow.catatan ? ': ' + esc(shiftNow.catatan.replace(/^Modal awal \d+: /, '')) : '') + '</span></div>' : '') +
      '<div class="card hero rk-tap" data-rk="net" role="button"><div class="label">Arus kas bersih · ' + esc(PERIODS.find((p) => p[0] === S.period)[1]) + ' <span class="rk-hint">rincian ›</span></div><div class="big num">' + rp(cur.net) + '</div>' +
      '<div class="row"><button class="pill rk-tap" data-rk="in"><small>⬆ Pemasukan ›</small><b class="num">' + rp(cur.in) + '</b></button><button class="pill rk-tap" data-rk="out"><small>⬇ Pengeluaran ›</small><b class="num">' + rp(cur.out) + '</b></button></div></div>' +
      '<div class="section-title"><h2>Posisi uang saat ini</h2></div><div class="grid2">' +
      '<button class="card stat tap" data-akun="laci"><div class="k">💵 Laci belum disetor</div><div class="v num">' + rp(sal.laci) + '</div><div class="d faint">di luar modal ' + rpShort(S.master.settings.modalLaci) + ' · rincian ›</div></button>' +
      '<button class="card stat tap" data-akun="Kedai"><div class="k">📱 QRIS / bank</div><div class="v num">' + rp(sal.nonTunai) + '</div><div class="d faint">rincian ›</div></button>' +
      '<button class="card stat tap" data-akun="Kas Kecil"><div class="k">👛 Kas kecil</div><div class="v num">' + rp(sal.akun['Kas Kecil'] || 0) + '</div><div class="d faint">rincian ›</div></button>' +
      '<button class="card stat tap" data-akun="Brankas Owner"><div class="k">🔐 Brankas owner</div><div class="v num' + ((sal.akun['Brankas Owner'] || 0) < 0 ? ' down' : '') + '">' + rp(sal.akun['Brankas Owner'] || 0) + '</div><div class="d faint">rincian ›</div></button></div>' +
      // susunan sama dengan Saldo akun di laporan PDF
      '<div class="card saldo-tot"><div class="st-r"><span>Kedai <span class="faint">(laci + QRIS/bank)</span></span><b class="num">' + rp(sal.akun.Kedai || 0) + '</b></div><div class="st-r tot"><span>Total semua akun</span><b class="num">' + rp(Object.values(sal.akun || {}).reduce((a, v) => a + (v || 0), 0)) + '</b></div></div>' +
      '<div class="section-title"><h2>Penjualan & laba</h2></div><div class="grid2">' +
      '<button class="card stat tap" data-rk="omset"><div class="k">Omset</div><div class="v num">' + rp(cur.omset) + '</div><div class="d faint">Cash ' + rpShort(cur.inBy.Cash) + ' · QRIS ' + rpShort(cur.inBy.QRIS) + ' ›</div></button>' +
      '<button class="card stat tap" data-rk="laba"><div class="k">Laba kotor</div><div class="v num">' + rp(cur.omset - cur.hpp) + '</div><div class="d faint">HPP ' + rp(cur.hpp) + ' ›</div></button></div>' +
      (() => { const lb = labaBersih(cur, r); return '<button class="card stat tap lb-card" data-rk="bersih"><div class="k">Laba bersih · ' + esc(PERIODS.find((p) => p[0] === S.period)[1]) + '</div><div class="v num' + (lb.bersih < 0 ? ' down' : '') + '">' + rp(lb.bersih) + '</div><div class="d faint">sama dengan Laporan' + (cur.omset ? ' · ' + Math.round(lb.bersih / cur.omset * 100) + '% dari omset' : '') + (lb.penuh && !lb.opname ? ' · belum termasuk selisih opname' : '') + ' ›</div></button>'; })() +
      (S.period !== 'today' ? perTanggalHTML(rows, r) + perKasirHTML(rows, r) : '') +
      '<div class="section-title"><h2>Insight</h2></div><div class="card" style="padding:4px 16px">' +
      insight('📊', 'Dibanding periode sebelumnya', 'Pemasukan ' + chg(pct(curE.in, prev.in), true) + ' · Pengeluaran ' + chg(pct(curE.out, prev.out), false), 'net') +
      insight(hppPct != null && hppPct > target ? '⚠️' : '🧪', 'Rasio HPP terhadap omset', hppPct == null ? 'Belum ada penjualan' : '<span class="' + (hppPct > target ? 'down' : 'up') + '">' + hppPct.toFixed(0) + '%</span> (target ≤ ' + target + '%)', hppPct == null ? '' : 'laba') +
      insight('🔥', 'Pengeluaran terbesar', topOut ? esc(topOut[0]) + ' — ' + rp(topOut[1]) + ' (' + Math.round(topOut[1] / cur.out * 100) + '%)' : 'Belum ada pengeluaran', topOut ? 'cc:' + topOut[0] : '') +
      insight('📅', 'Rata-rata pengeluaran harian', rp(curE.out / days) + ' / hari', 'net') +
      insight('☕', 'Menu terlaris', topMenu ? esc(topMenu[0]) + ' — ' + topMenu[1] + ' terjual' : 'Belum ada penjualan', topMenu ? 'omset' : '') +
      (worst ? insight('💸', 'HPP tertinggi', esc(worst.nama) + ' — ' + Math.round(worst.hpp / worst.harga * 100) + '% dari harga jual', 'hpp') : '') + '</div>' +
      '<div class="section-title"><h2>Transaksi terbaru</h2><a href="#" id="seeAll">Lihat semua</a></div><div class="card" style="padding:4px 12px" id="recent">' + (recent.length ? txList(recent) : '<div class="empty"><div class="e">🧾</div>Belum ada transaksi</div>') + '</div>';
    fxIn($('#homeBody'), true); fxSeason(); prefetchReport();
    $('#seeAll').onclick = (e) => { e.preventDefault(); showTab('history'); };
    $$('[data-tgl]', $('#homeBody')).forEach((b) => { b.onclick = () => { Object.assign(S.hist, { from: b.dataset.tgl, to: b.dataset.tgl, kasir: '', q: '', jenis: '', cc: '', ex: null, buka: b.dataset.tgl, preset: 'bebas' }); showTab('history'); }; });
    $$('[data-ksr]', $('#homeBody')).forEach((b) => { b.onclick = () => { Object.assign(S.hist, { from: r.from, to: r.to, kasir: b.dataset.ksr, q: '', jenis: '', cc: '', ex: null, preset: 'bebas' }); showTab('history'); }; });
    $('#recent').onclick = (e) => { const b = e.target.closest('[data-id]'); if (b) openDetail(rows.find((x) => x.id === b.dataset.id), rows); };
    $$('[data-akun]', $('#homeBody')).forEach((b) => { b.onclick = () => openAkun(b.dataset.akun); });
    const g = $('#goShift'); if (g) g.onclick = () => openShifts('tunggu');
    const gj = $('#goJadwal'); if (gj) gj.onclick = () => editSettings();
    const gp = $('#goPrs'); if (gp) gp.onclick = () => openPresensi('tunggu');
    const ga = $('#goAset'); if (ga) ga.onclick = () => openAset('kondisi');
    const g2 = $('#goShift2'); if (g2) g2.onclick = () => openShifts('terima');
    $$('[data-rk]', $('#homeBody')).forEach((b) => { b.onclick = (e) => { e.stopPropagation(); const k = b.dataset.rk;
      if (k === 'hpp') return openHpp();
      if (k.startsWith('cc:')) { Object.assign(S.hist, { from: r.from, to: r.to, kasir: '', q: '', jenis: '', cc: k.slice(3), limit: 120, ex: { label: 'Uang keluar', arah: 'out', flow: true }, preset: 'bebas' }); return showTab('history'); }
      openRincian(k, rows, r); }; });
  }

  /* ---------------- Riwayat ---------------- */
  const JENIS = ['Penjualan', 'Pemasukan', 'Pengeluaran', 'Kas Kecil', 'Jatah Karyawan', 'Selisih Shift', 'Mutasi'];
  const HP = [['hari', 'Hari ini'], ['7', '7 hari terakhir'], ['bulan', 'Bulan ini'], ['lalu', 'Bulan lalu'], ['bebas', 'Tanggal bebas']];
  function hpRange(k) {
    const t = parseYmd(bizToday());
    if (k === 'hari') return [ymd(t), ymd(t)];
    if (k === '7') return [ymd(addDays(t, -6)), ymd(t)];
    if (k === 'bulan') return [ymd(new Date(t.getFullYear(), t.getMonth(), 1)), ymd(t)];
    if (k === 'lalu') return [ymd(new Date(t.getFullYear(), t.getMonth() - 1, 1)), ymd(new Date(t.getFullYear(), t.getMonth(), 0))];
    return null;
  }
  /* Riwayat dibuka dari menu bawah: tanggal akhir = hari ini (periode pilihan dihitung ulang; tanggal awal manual tetap) */
  function histHariIni() {
    const h = S.hist, today = bizToday();
    h.buka = null;
    const g = h.preset && h.preset !== 'bebas' ? hpRange(h.preset) : null;
    if (g) { h.from = g[0]; h.to = g[1]; return; }
    if (!h.from) { const b = hpRange('bulan'); h.from = b[0]; h.to = b[1]; return; }
    h.to = today; if (h.from > today) h.from = today;
  }
  const hpCocok = (h) => { const x = HP.find((p) => { const g = hpRange(p[0]); return g && g[0] === h.from && g[1] === h.to; }); return x ? x[0] : 'bebas'; };
  async function viewHistory() {
    topbar('Riwayat', 'Cari & kelola transaksi');
    const h = S.hist; if (!h.from) { const b = hpRange('bulan'); h.from = b[0]; h.to = b[1]; h.preset = 'bulan'; }
    const ccs = (S.master.costCenters || []).map((c) => c.nama);
    const nFil = () => (h.cc ? 1 : 0) + (h.kasir ? 1 : 0) + (h.ex ? 1 : 0);
    let fil = !!(h.cc || h.kasir) || hpCocok(h) === 'bebas';
    $('#view').innerHTML = '<div class="screen"><div class="ld-top hal"><div style="display:flex;gap:8px"><input class="input sm" id="hQ" placeholder="Cari nama, keterangan, kasir…" value="' + esc(h.q) + '" autocomplete="off" style="flex:1;min-width:0"><button class="btn btn-ghost btn-sm" id="hFil" style="width:auto;padding:0 14px;height:40px;margin:0" aria-expanded="false">Filter</button></div>' +
      '<div class="row2" style="margin-top:8px"><select class="input sm" id="hP" aria-label="Periode">' + optHTML(HP, hpCocok(h)) + '</select><select class="input sm" id="hJ" aria-label="Jenis"><option value="">Semua jenis</option>' + JENIS.map((j) => '<option' + (j === h.jenis ? ' selected' : '') + '>' + j + '</option>').join('') + '</select></div>' +
      '<div id="hMore"><div class="row2" style="margin-top:8px"><input type="date" class="input sm" id="hFrom" aria-label="Dari tanggal" value="' + esc(h.from) + '"><input type="date" class="input sm" id="hTo" aria-label="Sampai tanggal" value="' + esc(h.to) + '"></div>' +
      '<div class="row2" style="margin-top:8px"><select class="input sm" id="hCC" aria-label="Kategori"><option value="">Semua kategori</option>' + ccs.map((c) => '<option' + (c === h.cc ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select><select class="input sm" id="hK" aria-label="Kasir"><option value="">Semua kasir & owner</option></select></div></div>' +
      (h.ex ? '<button class="chip on" id="hEx" style="margin-top:8px">' + esc(h.ex.label) + ' ✕</button>' : '') + '</div><div id="hSum"></div><div id="hList">' + skeleton(3) + '</div><div id="hEnd"></div></div>';
    let rows = [], byDay = {};
    const drawFil = () => { $('#hMore').classList.toggle('hidden', !fil); const b = $('#hFil'), n = nFil(); b.textContent = 'Filter' + (n ? ' (' + n + ')' : ''); b.setAttribute('aria-expanded', String(fil)); };
    drawFil();
    const isiHari = (day) => '<div class="card" style="padding:2px 12px">' + notaList(byDay[day] || []) + '</div>';
    const draw = () => {
      const host = $('#hList'); if (!host) return;
      const q = h.q.toLowerCase();
      const list = rows.filter((r) => (!h.cc || r.cc === h.cc) && (!h.jenis || r.jenis === h.jenis) && (!h.kasir || kasirOf(r) === h.kasir) && exMatch(h.ex, r) && (!q || (r.nama + ' ' + r.ket + ' ' + r.invoice + ' ' + r.oleh).toLowerCase().includes(q))).sort(sortTx);
      const lagi = h.from ? '<button class="btn btn-ghost" id="prevM" style="margin-top:14px">‹ Muat juga bulan sebelumnya</button>' : '';
      byDay = {}; const days = [];
      list.forEach((r) => { if (!byDay[r.tanggal]) { byDay[r.tanggal] = []; days.push(r.tanggal); } byDay[r.tanggal].push(r); });
      if (!list.length) { $('#hSum').innerHTML = ''; host.innerHTML = '<div class="empty"><div class="e">🔍</div>Tidak ada transaksi yang cocok</div>'; }
      else {
        const sIn = list.reduce((a, r) => a + r.masuk, 0), sOut = list.reduce((a, r) => a + r.keluar, 0);
        $('#hSum').innerHTML = '<div class="card" style="display:flex;justify-content:space-between;margin:4px 0 8px;padding:10px 16px;font-size:13px"><span>' + jmlTx(list) + ' transaksi · ' + days.length + ' hari</span><span class="num"><span class="up">+' + rpShort(sIn) + '</span> · <span class="down">−' + rpShort(sOut) + '</span></span></div>';
        if (!days.includes(h.buka)) h.buka = h.buka === '' ? '' : days[0];
        host.innerHTML = '<div class="card" style="padding:0 12px">' + days.map((d) => {
          const g = byDay[d], a = g.reduce((t, r) => t + (r.jenis === 'Mutasi' ? 0 : r.masuk), 0), b = g.reduce((t, r) => t + (r.jenis === 'Mutasi' ? 0 : r.keluar), 0);
          return lipatRow(d, esc(dayLabel(d)), jmlTx(g) + ' transaksi', (a ? '<span class="up">+' + rp(a) + '</span>' : '') + (b ? '<small class="down">−' + rp(b) + '</small>' : '') + (!a && !b ? '<span class="faint">Rp 0</span>' : ''), h.buka === d ? isiHari(d) : '');
        }).join('') + '</div>';
      }
      $('#hEnd').innerHTML = lagi; fxIn(host);
      const pm = $('#prevM'); if (pm) pm.onclick = () => { const f = parseYmd(h.from); h.from = ymd(new Date(f.getFullYear(), f.getMonth() - (f.getDate() === 1 ? 1 : 0), 1)); $('#hFrom').value = h.from; $('#hP').value = hpCocok(h); load(); };
    };
    const fillK = () => { const names = [...new Set(rows.map(kasirOf).filter((x) => x && x !== '-'))].sort(abjad); if (h.kasir && !names.includes(h.kasir)) names.unshift(h.kasir); $('#hK').innerHTML = '<option value="">Semua kasir & owner</option>' + names.map((n) => '<option' + (n === h.kasir ? ' selected' : '') + '>' + esc(n) + '</option>').join(''); };
    const load = async (quiet) => { if (!quiet) $('#hList').innerHTML = skeleton(3); try { rows = await getRows(h.from || '0000-00-00', h.to || '9999-12-31', { onFresh: () => { if (S.tab === 'history' && $('#hList')) return load(true); } }); if (!$('#hList')) return; fillK(); draw(); } catch (e) { if ($('#hList')) $('#hList').innerHTML = errBox(e, load); } };
    const hx = $('#hEx'); if (hx) hx.onclick = () => { h.ex = null; hx.remove(); drawFil(); draw(); };
    let t;
    $('#hFil').onclick = () => { fil = !fil; drawFil(); };
    $('#hQ').oninput = (e) => { clearTimeout(t); t = setTimeout(() => { h.q = e.target.value.trim(); draw(); }, 200); };
    $('#hK').onchange = (e) => { h.kasir = e.target.value; drawFil(); draw(); };
    $('#hCC').onchange = (e) => { h.cc = e.target.value; drawFil(); draw(); };
    $('#hJ').onchange = (e) => { h.jenis = e.target.value; draw(); };
    $('#hP').onchange = (e) => { const g = hpRange(e.target.value); if (!g) { fil = true; return drawFil(); } h.from = g[0]; h.to = g[1]; h.buka = null; h.preset = e.target.value; $('#hFrom').value = h.from; $('#hTo').value = h.to; load(); };
    const tgl = () => { h.from = $('#hFrom').value; h.to = $('#hTo').value; h.buka = null; h.preset = 'bebas'; $('#hP').value = hpCocok(h); load(); };
    $('#hFrom').onchange = tgl; $('#hTo').onchange = tgl;
    lipat($('#hList'), null, isiHari, (k) => { h.buka = k; });
    $('#hList').addEventListener('click', (e) => {
      const n = e.target.closest('[data-nota]'); if (n) { const on = n.parentElement.classList.toggle('on'); n.setAttribute('aria-expanded', String(on)); return; }
      const b = e.target.closest('[data-id]'); if (b) openDetail(rows.find((x) => x.id === b.dataset.id), rows);
    });
    return load();
  }
  function openDetail(r, list) {
    if (!r) return;
    const isIn = r.masuk > 0, editable = !['Mutasi', 'Selisih Shift', 'Jatah Karyawan'].includes(r.jenis);
    const L = (k, v) => v ? line(k, esc(v)) : '';
    const m = openSheet('<h3>' + esc(r.jenis) + '</h3><div class="num ' + (isIn ? 'up' : r.keluar ? 'down' : 'faint') + '" style="font-size:30px;font-weight:800;margin-bottom:10px">' + (isIn ? '+' + rp(r.masuk) : r.keluar ? '−' + rp(r.keluar) : 'Rp 0') + '</div>' +
      L('Nama', r.nama) + L('Kategori', r.cc) + L('Tanggal', dayLabel(r.tanggal) + (r.jam ? ' · ' + r.jam : '')) + L('Jumlah', r.jumlah ? num(r.jumlah) + ' ' + r.satuan : '') +
      (r.harga ? line('Harga satuan', rp(r.harga)) : '') + (r.hpp ? line('HPP', rp(r.hpp)) : '') + L('Metode', r.metode) + L('Akun', r.akun) + L('Shift', r.shift) + L('Kode invoice', r.invoice) + L('Keterangan', r.ket) + L('Diinput oleh', r.oleh) +
      (r.foto ? '<a class="btn btn-ghost btn-sm" style="margin-top:12px" href="' + esc(r.foto) + '" target="_blank" rel="noopener">📷 Lihat foto nota</a>' : '') +
      (r.jenis === 'Penjualan' ? '<button class="btn btn-ghost btn-sm" id="dPrint" style="margin-top:12px">🖨️ Cetak ulang nota</button>' : '') +
      (r.cc === 'R&D' ? '<button class="btn btn-ghost btn-sm" id="dRnd" style="margin-top:12px">☕ Jadikan menu baru</button>' : '') +
      '<div class="' + (editable ? 'row2' : '') + '" style="margin-top:18px"><button class="btn btn-ghost" id="dDel" style="color:var(--red)">Hapus' + (r.jenis === 'Mutasi' ? ' (beserta pasangannya)' : '') + '</button>' + (editable ? '<button class="btn btn-primary" id="dEdit">Edit</button>' : '') + '</div>' +
      (editable ? '' : '<p class="faint" style="font-size:12.5px;text-align:center">' + esc(r.jenis) + ' tidak bisa diedit. Hapus lalu catat ulang bila keliru.</p>'));
    const pr = $('#dPrint', m.el); if (pr) pr.onclick = (e) => reprint(list || [r], r, e.currentTarget);
    const rd = $('#dRnd', m.el); if (rd) rd.onclick = () => { m.close(); setTimeout(() => racikanJadiMenu(r), 240); };
    const e1 = $('#dEdit', m.el); if (e1) e1.onclick = () => { m.close(); setTimeout(() => openForm(isIn ? 'pemasukan' : 'pengeluaran', r), 240); };
    $('#dDel', m.el).onclick = async (e) => {
      if (!await confirmBox('Hapus transaksi?', r.nama + ' akan dipindah ke sheet Arsip Hapus.', 'Hapus', true)) return;
      busy(e.target, true);
      try { await api('delete', { id: r.id }); toast('Transaksi dihapus (tersimpan di Arsip Hapus)', 'ok'); m.close(); const pair = r.jenis === 'Mutasi' ? r.id.replace(/-[AB]$/, '') : null; dropCached((x) => x.id === r.id || (pair && x.jenis === 'Mutasi' && x.id.replace(/-[AB]$/, '') === pair)); invalidate(); reloadMaster(); refreshView(); }
      catch (ex) { busy(e.target, false); toast(ex.message, 'err', 4000); }
    };
  }

  /* ---------------- Tambah (owner) ---------------- */
  function openAdd(tab) {
    tab = tab || LS.get('addTab', 'jual'); LS.set('addTab', tab);
    if (tab !== 'jual') return openForm(tab === 'in' ? 'pemasukan' : 'pengeluaran', null);
    const m = openSheet(addSeg('jual') + posHTML('o', true) + '<div class="hidden" id="oCart" style="position:sticky;bottom:calc(-22px - var(--safe-b));margin:14px -18px calc(-22px - var(--safe-b));padding:0 0 calc(12px + var(--safe-b));background:linear-gradient(rgba(251,249,232,0),var(--bg) 24px)"></div>');
    bindSeg(m);
    mountPOS(m.el, { cart: S.cart, cartHost: $('#oCart', m.el), prefix: 'o', mode: 'sale', onSave: async (items, total, d, ex) => {
      const data = { id: newId(), items, metode: S.metode }; if (d && d !== todayStr()) data.tanggal = d;
      const r = await submit('addSale', data);
      toast(r.queued ? 'Disimpan di HP, dikirim otomatis nanti.' : 'Tersimpan ' + rp(total) + ' (' + S.metode + ')', r.queued ? 'warn' : 'ok');
      if (!data.tanggal && S.master.settings.notaOtomatis !== false && window.KasPrinter && KasPrinter.status().nama) autoPrint({ id: data.id, waktu: new Date(), kasir: 'Owner', items: ex.priced, metode: data.metode, tunai: ex.tunai });
      invalidate(); refreshView();
    } });
  }
  const addSeg = (on) => '<div class="seg" style="margin-bottom:14px" id="addSeg"><button data-s="jual" class="' + (on === 'jual' ? 'on in' : '') + '">Penjualan</button><button data-s="in" class="' + (on === 'in' ? 'on in' : '') + '">Pemasukan</button><button data-s="out" class="' + (on === 'out' ? 'on out' : '') + '">Pengeluaran</button></div>';
  function bindSeg(m) { $('#addSeg', m.el).onclick = (e) => { const b = e.target.closest('[data-s]'); if (!b || b.classList.contains('on')) return; m.close(); setTimeout(() => openAdd(b.dataset.s), 230); }; }

  function openForm(jenis, edit) {
    const M = S.master, isOut = jenis === 'pengeluaran';
    const ccs = (M.costCenters || []).filter((c) => c.jenis === jenis);
    const bahanBy = Object.fromEntries((M.bahan || []).map((b) => [b.nama.toLowerCase(), b]));
    let sugg = isOut ? itemBelanja() : (M.menu || []).map((x) => ({ nama: x.nama, cc: x.cc, satuan: x.satuan })).concat([{ nama: 'Bagi hasil snack titipan', cc: 'Bagi Hasil Titipan', satuan: 'Lot' }, { nama: 'Setoran owner (tutup minus)', cc: 'Setoran Owner', satuan: 'Lot' }, { nama: 'Saldo awal', cc: 'Modal', satuan: 'Lot' }]);
    let met = edit ? edit.metode : (isOut ? 'Cash' : 'Cash');
    const isKK = edit && edit.jenis === 'Kas Kecil', isSale = edit && edit.jenis === 'Penjualan';
    const akun = isKK ? ['Kas Kecil'] : (M.akun || ['Kedai']).filter((a) => a !== 'Kas Kecil' || !isOut);
    const defAkun = edit ? edit.akun : (isOut ? 'Brankas Owner' : 'Kedai');
    const m = openSheet((edit ? '<h3>Edit ' + esc(edit.jenis.toLowerCase()) + '</h3>' : addSeg(isOut ? 'out' : 'in')) +
      '<div class="field"><label>Nominal</label><div class="money" id="fMoneyBox"><span>Rp</span><input id="fNom" inputmode="numeric" autocomplete="off" placeholder="0" value="' + esc(fmtDigits(edit ? (edit.masuk || edit.keluar) : '')) + '"></div><div class="err-msg hidden" id="eNom"></div></div>' +
      '<div class="field"><label>' + (isOut ? 'Item / keperluan' : 'Sumber pemasukan') + '</label><input class="input" id="fNama" list="fSugg" autocomplete="off" placeholder="' + (isOut ? 'Contoh: Kopi Robusta, Gaji Karyawan' : 'Contoh: Bagi hasil snack titipan') + '" value="' + esc(edit ? edit.nama : '') + '"><datalist id="fSugg">' + optItem(sugg) + '</datalist><div class="err-msg hidden" id="eNama"></div></div>' +
      '<div class="field"><label>Kategori (cost center)</label><select class="input" id="fCC"><option value="">— pilih —</option>' + ccs.map((c) => '<option' + (edit && edit.cc === c.nama ? ' selected' : '') + '>' + esc(c.nama) + '</option>').join('') + (edit && edit.cc && !ccs.some((c) => c.nama === edit.cc) ? '<option selected>' + esc(edit.cc) + '</option>' : '') + '</select><div class="err-msg hidden" id="eCC"></div></div>' +
      '<div class="row2"><div class="field"><label>Jumlah</label><input class="input" id="fJml" inputmode="decimal" value="' + esc(edit ? edit.jumlah || 1 : 1) + '"></div><div class="field"><label>Satuan</label><input class="input" id="fSat" value="' + esc(edit ? edit.satuan : '') + '" placeholder="Pcs, Gram, Lot"></div></div>' +
      '<div class="km hidden" id="fKm"></div><div class="err-msg hidden" id="eJml" style="margin:-8px 2px 10px"></div>' +
      (isOut && !edit && S.master.fitur45 ? '<label class="resep-chk" id="fAsetBox"><input type="checkbox" id="fAset"><span><b>Masukkan ke Aset & inventaris</b><br><span class="faint">Barang ikut terdaftar & dihitung saat opname aset (mis. kursi, kertas printer, tisu). Belanja tetap dihitung sebagai pengeluaran.</span></span></label>' : '') +
      (isOut && !edit ? '<label class="resep-chk hidden" id="fResepBox"><input type="checkbox" id="fResep"><span><b>Jadikan bahan resep</b><br><span class="faint">Masuk stok bahan baku & bisa dipilih di resep. Isi jumlah dalam satuan resep (gram / ml / pcs). Biarkan kosong untuk bahan pendukung seperti es batu atau galon.</span></span></label>' : '') +
      '<div class="field"><label>Metode</label><div class="pay" id="fMet" style="grid-template-columns:repeat(3,1fr)">' + ['Cash', 'QRIS', 'Transfer'].map((x) => '<button data-m="' + x + '" class="' + (x === met ? 'on' : '') + '">' + x + '</button>').join('') + '</div></div>' +
      '<div class="row2"><div class="field"><label>Tanggal</label><input type="date" class="input" id="fTgl" value="' + esc(edit ? edit.tanggal : bizToday()) + '"></div><div class="field"><label>' + (isOut ? 'Dibayar dari akun' : 'Masuk ke akun') + '</label><select class="input" id="fAkun">' + akun.map((a) => '<option' + (defAkun === a ? ' selected' : '') + '>' + esc(a) + '</option>').join('') + '</select></div></div>' +
      '<details class="more"' + (edit && (edit.ket || edit.invoice) ? ' open' : '') + '><summary>+ Invoice, catatan, foto nota</summary><div class="field"><label>Kode invoice</label><input class="input" id="fInv" value="' + esc(edit ? edit.invoice : '') + '"></div>' +
      '<div class="field"><label>Catatan</label><textarea class="input" id="fKet" maxlength="300">' + esc(edit ? edit.ket : '') + '</textarea></div>' +
      (edit ? '' : '<div class="field"><label>Foto nota</label><div style="display:flex;gap:12px;align-items:center"><label class="btn btn-ghost btn-sm" style="width:auto;padding:0 16px">📷 Pilih foto<input type="file" accept="image/*" id="fFoto" hidden></label><img class="photo-prev hidden" id="fPrev" alt=""></div></div>') + '</details>' +
      '<button class="btn btn-primary" id="fSave">' + (edit ? 'Simpan perubahan' : 'Simpan ' + jenis) + '</button>', { guard: true });
    if (!edit) bindSeg(m);
    const el = m.el, nom = $('#fNom', el);
    let foto = '';
    const errOn = (k, msg) => { const e = $('#e' + k, el); e.textContent = msg; e.classList.remove('hidden'); };
    const errOff = (k) => { const e = $('#e' + k, el); if (e) e.classList.add('hidden'); };
    nom.oninput = () => { nom.value = fmtDigits(nom.value); errOff('Nom'); };
    if (isKK) { $('#fAkun', el).disabled = true; }
    // Edit penjualan: nominal = harga per item × jumlah (tidak diketik)
    let unit = isSale ? (edit.harga || (edit.masuk / (edit.jumlah || 1))) : 0;
    const saleCalc = () => { if (!isSale) return; const q = Number(String($('#fJml', el).value).replace(',', '.')) || 0; nom.value = fmtDigits(Math.round(unit * q)); };
    if (isSale) { nom.readOnly = true; $('#fMoneyBox', el).insertAdjacentHTML('afterend', '<div class="faint" id="fUnit" style="font-size:12.5px;margin-top:6px">Dihitung otomatis: ' + rp(unit) + ' × jumlah</div>'); $('#fJml', el).addEventListener('input', saleCalc); }
    // Item terdaftar: kategori & satuan otomatis dan terkunci; item baru: bebas
    const norm = (x) => String(x || '').trim().replace(/\s+/g, ' ').toLowerCase();
    const ccMatch = (cc) => { const c = ccs.find((x) => norm(x.nama) === norm(cc)); return c ? c.nama : ''; };
    const km = isOut ? pasangKemasan($('#fKm', el), { jml: $('#fJml', el), sat: $('#fSat', el), nom }) : null;
    const lockItem = (pilih) => {
      if (isSale) return;
      const it = sugg.find((x) => norm(x.nama) === norm($('#fNama', el).value)), cc = $('#fCC', el), sat = $('#fSat', el);
      const b = isOut ? bahanBy[norm($('#fNama', el).value)] : null;
      if (it && ccMatch(it.cc)) { if (!it.bahan || pilih === true || !cc.value) cc.value = ccMatch(it.cc); cc.disabled = !it.bahan; } else cc.disabled = false;
      if (it && it.satuan && !b) { sat.value = it.satuan; sat.readOnly = true; } else if (!b) sat.readOnly = false;
      const hint = $('#fItemHint', el); if (hint) hint.classList.toggle('hidden', !it || !!it.bahan);
    };
    $('#fCC', el).insertAdjacentHTML('afterend', '<div class="faint hidden" id="fItemHint" style="font-size:12px;margin-top:4px">Kategori & satuan mengikuti daftar item. Ubah lewat Lainnya → Daftar item belanja.</div>');
    // muat ulang daftar item terbaru (mis. baru ditambah di sheet)
    if (isOut && !edit) reloadMaster().then(() => { if (!document.body.contains(el)) return; sugg = itemBelanja(); (S.master.bahan || []).forEach((b) => { if (!bahanBy[b.nama.toLowerCase()]) bahanBy[b.nama.toLowerCase()] = b; }); const dl = $('#fSugg', el); if (dl) dl.innerHTML = optItem(sugg); lockItem(); });
    const resepBox = () => {
      const bx = $('#fResepBox', el); if (!bx) return;
      const nm = $('#fNama', el).value.trim(), show = !!nm && !bahanBy[nm.toLowerCase()] && norm($('#fCC', el).value) === 'bahan baku';
      bx.classList.toggle('hidden', !show); if (!show) $('#fResep', el).checked = false;
    };
    $('#fCC', el).addEventListener('change', resepBox);
    const applyBahan = () => {
      setTimeout(resepBox, 0);
      const b = isOut ? bahanBy[$('#fNama', el).value.trim().toLowerCase()] : null, sat = $('#fSat', el);
      if (km) km.bahan(b, !edit || $('#fNama', el).value.trim().toLowerCase() !== String(edit.nama).trim().toLowerCase());
      const ab = $('#fAsetBox', el); if (ab) { ab.classList.toggle('hidden', !!b); if (b) $('#fAset', el).checked = false; }
      if (!b) sat.readOnly = false;
      return b;
    };
    applyBahan();
    setTimeout(lockItem, 0);
    if (km) { $('#fKm', el).addEventListener('input', () => errOff('Jml')); $('#fKm', el).addEventListener('click', () => errOff('Jml')); $('#fJml', el).addEventListener('input', () => errOff('Jml')); }
    $('#fNama', el).oninput = (e) => {
      errOff('Nama');
      if (isSale) { const mm = (M.menu || []).find((x) => norm(x.nama) === norm(e.target.value)); if (mm) { unit = norm(mm.nama) === norm(edit.nama) ? (edit.harga || edit.masuk / (edit.jumlah || 1)) : mm.harga; $('#fUnit', el).textContent = 'Dihitung otomatis: ' + rp(unit) + ' × jumlah'; saleCalc(); } return; }
      const lama = $('#fJml', el).value;
      if (applyBahan()) $('#fJml', el).value = '';
      lockItem(true); if (!lama && !$('#fJml', el).value && !bahanBy[norm(e.target.value)]) $('#fJml', el).value = 1;
    };
    $('#fMet', el).onclick = (e) => { const b = e.target.closest('[data-m]'); if (!b) return; met = b.dataset.m; $$('#fMet button', el).forEach((x) => x.classList.toggle('on', x === b)); };
    const ff = $('#fFoto', el); if (ff) ff.onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { foto = await compressPhoto(f); const p = $('#fPrev', el); p.src = foto; p.classList.remove('hidden'); } catch (ex) { toast(ex.message, 'err'); } };
    $('#fSave', el).onclick = async (e) => {
      const btn = e.currentTarget, n = Number(digits(nom.value)), b = applyBahan(), kx = km ? km.baca() : {};
      const data = { jenis, nominal: n, nama: $('#fNama', el).value.trim(), costCenter: $('#fCC', el).value, metode: met, tanggal: $('#fTgl', el).value || bizToday(),
        akun: $('#fAkun', el).value, jumlah: (km ? kx.jumlah : Number(String($('#fJml', el).value).replace(',', '.'))) || (b ? 0 : 1), satuan: kx.satuan || $('#fSat', el).value.trim(),
        invoice: ($('#fInv', el) || {}).value || '', keterangan: [($('#fKet', el) || {}).value || '', kx.ket].filter(Boolean).join(' · ').slice(0, 300) };
      if (kx.satuanBeli) data.satuanBeli = kx.satuanBeli;
      let resep = !!($('#fResep', el) && $('#fResep', el).checked && !$('#fResepBox', el).classList.contains('hidden'));
      const terdaftar = (S.master.bahan || []).some((x) => x.nama.toLowerCase() === data.nama.toLowerCase());
      if (resep || (isOut && !edit && data.nama && String(data.costCenter).trim().toLowerCase() === 'bahan baku' && !terdaftar)) {
        const mp = bahanMirip(data.nama)[0];
        if (mp && await confirmBox('Apakah maksud Anda "' + mp.nama + '"?', '"' + data.nama + '" mirip dengan bahan yang sudah terdaftar. Pilih "Ya" supaya belanja ini dihitung sebagai ' + mp.nama + ' dan tidak terjadi input 2 kali.', 'Ya, pakai ' + mp.nama)) {
          // jumlah yang diketik memakai satuan lama → minta diisi ulang dalam satuan bahan yang benar
          const ni = $('#fNama', el); ni.value = mp.nama; ni.dispatchEvent(new Event('input', { bubbles: true })); comboHide(); $('#fJml', el).focus();
          return toast('Isi jumlah ' + mp.nama + ' dalam ' + (mp.beli ? mp.beli.sat : mp.satuan) + ', lalu simpan', 'warn', 4000);
        }
      }
      if (resep) data.bahanResep = true;
      let bad = false;
      if (!n) { errOn('Nom', 'Nominal wajib diisi dan lebih dari 0'); bad = true; }
      if (!data.nama) { errOn('Nama', 'Wajib diisi'); bad = true; }
      if (!data.costCenter) { errOn('CC', 'Pilih kategori'); bad = true; }
      if (kx.salah) { errOn('Jml', kx.salah); bad = true; }
      else if (b && !(data.jumlah > 0)) { errOn('Jml', 'Jumlah wajib diisi (dalam ' + b.satuan + ')'); bad = true; }
      if (resep && (!(Number(String($('#fJml', el).value).replace(',', '.')) > 0) || !data.satuan)) { errOn('Jml', 'Bahan resep: isi jumlah & satuan resep (mis. 750 ml)'); bad = true; }
      if (bad) return toast('Lengkapi data yang ditandai merah', 'err');
      if (isOut && b && !await tanyaHarga(b, n, data.jumlah)) return;
      const ak = $('#fAset', el);
      if (ak && ak.checked && !b) {   // v4.5: pilih barang aset (yang sudah ada / baru) sebelum disimpan
        let items;
        try { items = (await apiCached('asetList', {}, () => {})).items || []; } catch (ex) { return toast('Daftar aset belum bisa dimuat. Cek koneksi.', 'err'); }
        data.aset = await new Promise((res) => pilihAset({ nama: data.nama, jumlah: data.jumlah || 1, satuan: data.satuan }, items, async (x) => res(x)));
      }
      busy(btn, true, 'Menyimpan…');
      try {
        if (edit) { data.id = edit.id; await api('update', data); toast('Perubahan tersimpan', 'ok'); }
        else { data.id = newId(); if (foto) data.foto = foto; const r = await submit('addTransaction', data); toast(r.queued ? 'Disimpan di HP, dikirim otomatis nanti.' : (isOut ? 'Pengeluaran ' : 'Pemasukan ') + rp(n) + ' tersimpan' + (r.aset ? ' · ' + r.aset.nama + ' +' + num(r.aset.jumlah) + ' masuk aset' : ''), r.queued ? 'warn' : 'ok', 3500); if (data.aset) swrClear(); }
        ingatSatBeli(data.nama, data.satuanBeli);
        m.close(); invalidate(); if (b || resep || (edit && isOut)) reloadMaster(); if (resep) toast(data.nama + ' sekarang bahan resep — bisa dipilih di resep', 'ok', 4000); refreshView();
      } catch (ex) { busy(btn, false); toast(ex.message, 'err', 4500); }
    };
    if (!edit) setTimeout(() => nom.focus(), 320);
  }

  /* ---------------- Laporan ---------------- */
  const PALETTE = ['#06413D', '#9BC53D', '#E0533A', '#E8A21F', '#13695E', '#C27C4E', '#5E8C61', '#D6F35B', '#7A6F9B', '#8E9C95'];
  function destroyCharts() { S.charts.forEach((c) => { try { c.destroy(); } catch (e) { /* */ } }); S.charts = []; }
  async function viewReport() {
    topbar('Laporan', 'Laba rugi, HPP & stok');
    S.month = S.month || todayStr().slice(0, 7);
    $('#view').innerHTML = '<div class="screen"><div class="row2" style="align-items:end"><div class="field" style="margin:0"><label>Bulan</label><input type="month" class="input" id="rMonth" value="' + S.month + '" max="' + todayStr().slice(0, 7) + '"></div><button class="btn btn-ghost" id="rRekap" style="height:50px">Rekap tahunan</button></div><div id="rBody" style="margin-top:14px">' + skeleton(4) + '</div></div>';
    $('#rMonth').onchange = (e) => { S.month = e.target.value || S.month; destroyCharts(); viewReport(); };
    $('#rRekap').onclick = () => openRekap(S.month.slice(0, 4));
    if ($('#rBody')) { const pb = document.createElement('button'); pb.className = 'btn btn-primary'; pb.style.marginTop = '12px'; pb.innerHTML = '📄 Unduh laporan PDF (A4)'; pb.onclick = () => openReportPdf(S.month); $('#rBody').before(pb); }
    // v4.0.2: laporan terakhir disimpan di HP → langsung tampil, lalu diperbarui diam-diam di belakang
    const mon = S.month;
    let rep = repCache(mon), rows, drawn = '';
    const repP = fetchReport(mon);
    try {
      [rows, rep] = await Promise.all([
        getRows(mon + '-01', mon + '-31', { onFresh: () => { if (S.tab === 'report' && S.month === mon) getRows(mon + '-01', mon + '-31').then((x) => { rows = x; drawn = ''; render(); }).catch(() => {}); } }),
        rep ? Promise.resolve(rep) : repP]);
    } catch (e) { if ($('#rBody')) $('#rBody').innerHTML = errBox(e, viewReport); return; }
    const siapRekap = () => { if (S.tab === 'report') ambilRekap(mon.slice(0, 4)).catch(() => {}); };
    repP.then(siapRekap, siapRekap);   // setelah laporan selesai, supaya tidak memperlambatnya
    repP.then((nr) => { if (S.tab === 'report' && S.month === mon && JSON.stringify(nr) !== JSON.stringify(rep)) { rep = nr; render(); } }).catch(() => {});
    const render = () => {
    if (S.tab !== 'report' || !$('#rBody') || S.month !== mon) return;
    const sig = JSON.stringify(rep) + rows.length; if (sig === drawn) return; drawn = sig; destroyCharts();
    const p = (v) => rep.omset ? ' <span class="faint" style="font-weight:500">' + (v / rep.omset * 100).toFixed(1) + '%</span>' : '';
    const opex = top(rep.opex), lain = top(rep.lain);
    const target = S.master.settings.targetHpp;
    const hppPct = rep.omset ? rep.hpp / rep.omset * 100 : 0;
    const menuRows = rep.menu.slice().sort((a, b) => b.laba - a.laba);
    const std = Object.fromEntries((rep.hppMenu || []).map((h) => [h.nama, h]));
    $('#rBody').innerHTML =
      '<div class="card hero"><div class="label">Laba bersih · ' + esc(monthLabel(rep.month)) + '</div><div class="big num">' + rp(rep.labaBersih) + '</div><div class="row"><div class="pill"><small>Omset</small><b class="num">' + rp(rep.omset) + '</b></div><div class="pill"><small>Laba kotor</small><b class="num">' + rp(rep.labaKotor) + '</b></div></div></div>' +
      (!rep.opnameAda ? '<div class="alert" style="margin-top:12px">📦 Stok opname bulan ini belum diisi, jadi selisih stok belum masuk laba. Isi di Lainnya → Stok Opname.</div>' : '') +
      '<div class="section-title"><h2>Laba rugi</h2></div><div class="card"><table class="tbl"><tbody>' +
      '<tr><td>Omset penjualan</td><td class="r num">' + rp(rep.omset) + '</td></tr>' +
      '<tr><td>HPP (bahan terpakai)' + p(rep.hpp) + '</td><td class="r num down">−' + rp(rep.hpp) + '</td></tr>' +
      '<tr class="sub"><td>Laba kotor</td><td class="r num">' + rp(rep.labaKotor) + '</td></tr>' +
      opex.map(([k, v]) => '<tr><td>' + esc(k) + p(v) + '</td><td class="r num down">−' + rp(v) + '</td></tr>').join('') +
      (rep.jatahHpp ? '<tr><td>Jatah karyawan (HPP)</td><td class="r num down">−' + rp(rep.jatahHpp) + '</td></tr>' : '') +
      (rep.selisihStok ? '<tr><td>Selisih stok opname</td><td class="r num ' + (rep.selisihStok < 0 ? 'down' : 'up') + '">' + rp(rep.selisihStok) + '</td></tr>' : '') +
      lain.map(([k, v]) => '<tr><td>' + esc(k) + '</td><td class="r num up">+' + rp(v) + '</td></tr>').join('') +
      '<tr class="total"><td>Laba bersih</td><td class="r num">' + rp(rep.labaBersih) + '</td></tr></tbody></table>' +
      '<div class="faint" style="font-size:12px;margin-top:10px">Di luar laba: belanja bahan stok ' + rp(rep.bahanBeli) + ' · modal/setoran owner ' + rp(rep.modalMasuk) + ' · take profit ' + rp(rep.takeProfit) + ' · arus kas bersih ' + rp(rep.labaKas) + '</div></div>' +
      '<div class="section-title"><h2>HPP & laba per menu</h2><span class="pill ' + (hppPct > target ? 'bad' : 'ok') + '">HPP ' + hppPct.toFixed(0) + '%</span></div><div class="card scroll-x"><table class="tbl"><thead><tr><th>Menu</th><th class="r">Qty</th><th class="r">HPP/cup</th><th class="r">Laba</th></tr></thead><tbody>' +
      (menuRows.length ? menuRows.map((m) => { const s = std[m.nama], hp = s && s.harga ? s.hpp / s.harga * 100 : 0; return '<tr><td>' + esc(m.nama) + '</td><td class="r num">' + m.qty + '</td><td class="r num">' + (s ? rp(s.hpp) + ' <span class="pill ' + (hp > target ? 'bad' : hp > target - 5 ? 'warn' : 'ok') + '">' + hp.toFixed(0) + '%</span>' : '-') + '</td><td class="r num">' + rp(m.laba) + '</td></tr>'; }).join('') : '<tr><td colspan="4" class="faint">Belum ada penjualan</td></tr>') + '</tbody></table></div>' +
      '<div class="section-title"><h2>Grafik</h2></div><div class="card"><b>Pemasukan vs pengeluaran per hari</b><div class="chart-box" style="margin-top:8px"><canvas id="cTrend"></canvas></div></div>' +
      '<div class="card" style="margin-top:14px"><b>Biaya per kategori</b><div class="chart-box" style="height:210px;margin-top:8px"><canvas id="cPie"></canvas></div><div class="legend" id="cLeg"></div></div>' +
      '<div class="section-title"><h2>Budget vs realisasi</h2></div><div class="card">' + (rep.budget.length ? rep.budget.map((c) => { const pc = c.real / c.budget * 100, warn = c.jenis === 'pengeluaran' && pc > 100; return '<div style="margin-bottom:12px"><div style="display:flex;justify-content:space-between;font-size:13.5px"><span>' + esc(c.nama) + (c.jenis === 'pemasukan' ? ' <span class="tag">target</span>' : '') + '</span><span class="num ' + (warn ? 'down' : '') + '">' + rpShort(c.real) + ' / ' + rpShort(c.budget) + ' · ' + Math.round(pc) + '%</span></div><div class="bar' + (warn ? ' warn' : '') + '"><i style="width:' + Math.min(100, pc) + '%"></i></div></div>'; }).join('') : '<div class="faint">Belum ada budget di sheet Master Cost Center</div>') + '</div>' +
      '<div class="section-title"><h2>Saldo per akun</h2><span class="faint" style="font-size:12px">semua waktu</span></div><div class="card" style="padding:4px 16px">' + Object.entries(rep.saldo.akun).map(([k, v]) => line(esc(k), rp(v))).join('') + '</div>';
    drawReportCharts(rows, opex.concat(rep.jatahHpp ? [['Jatah karyawan', rep.jatahHpp]] : []), rep.month);
    fxIn($('#rBody'), true);
    };
    render();
  }
  /* v4.0.2 — simpanan laporan di HP (4 bulan terakhir yang dibuka) */
  function repCache(mon) { const c = LS.get('reps', {}); return c[mon] || null; }
  const repLoading = {};
  function fetchReport(mon) {
    if (repLoading[mon]) return repLoading[mon];
    repLoading[mon] = api('report', { month: mon }).then((x) => {
      const r = x.report, c = LS.get('reps', {});
      c[mon] = r; const ks = Object.keys(c).sort(); while (ks.length > 4) delete c[ks.shift()];
      LS.set('reps', c); return r;
    }).finally(() => { setTimeout(() => { delete repLoading[mon]; }, 3000); });
    return repLoading[mon];
  }
  // Disiapkan saat Beranda dibuka (sekali per 5 menit), supaya menu Laporan langsung siap
  function prefetchReport() {
    if (S.role !== 'owner' || Date.now() - (prefetchReport.t || 0) < 300000) return;
    prefetchReport.t = Date.now();
    setTimeout(() => { if (navigator.onLine !== false) fetchReport(S.month || todayStr().slice(0, 7)).catch(() => {}); }, 2500);
  }
  function drawReportCharts(rows, opex, month) {
    const leg = $('#cLeg');
    if (leg) leg.innerHTML = opex.map(([k, v], i) => '<span><i class="dot" style="background:' + PALETTE[i % PALETTE.length] + '"></i>' + esc(k) + ' ' + rpShort(v) + '</span>').join('');
    if (!window.Chart) { $$('.chart-box').forEach((b) => { b.innerHTML = '<div class="empty">Grafik butuh koneksi internet saat pertama dibuka.</div>'; }); return; }
    const C = window.Chart; C.defaults.font.family = getComputedStyle(document.body).fontFamily; C.defaults.color = '#8E9C95';
    const last = new Date(+month.slice(0, 4), +month.slice(5, 7), 0).getDate();
    const keys = Array.from({ length: last }, (_, i) => month + '-' + pad(i + 1));
    const s = summarize(rows, month + '-01', month + '-' + pad(last));
    S.charts.push(new C($('#cTrend'), { type: 'bar', data: { labels: keys.map((k) => String(+k.slice(8))), datasets: [
      { label: 'Pemasukan', data: keys.map((k) => (s.byDay[k] || {}).in || 0), backgroundColor: '#06413D', borderRadius: 5, maxBarThickness: 14 },
      { label: 'Pengeluaran', data: keys.map((k) => (s.byDay[k] || {}).out || 0), backgroundColor: '#E0533A', borderRadius: 5, maxBarThickness: 14 }] },
      options: { maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ' ' + c.dataset.label + ': ' + rp(c.parsed.y) } } }, scales: { x: { grid: { display: false } }, y: { ticks: { callback: (v) => rpShort(v) }, grid: { color: '#f1f5f9' } } } } }));
    if (opex.length) S.charts.push(new C($('#cPie'), { type: 'doughnut', data: { labels: opex.map((x) => x[0]), datasets: [{ data: opex.map((x) => x[1]), backgroundColor: opex.map((_, i) => PALETTE[i % PALETTE.length]), borderWidth: 3, borderColor: '#FFFFFB' }] },
      options: { maintainAspectRatio: false, cutout: '66%', plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ' ' + c.label + ': ' + rp(c.parsed) } } } } }));
  }
  /* Rekap tahunan: hasil terakhir langsung tampil lalu diperbarui di belakang; sudah diambil sejak tab Laporan dibuka */
  const rekJalan = {};
  function ambilRekap(year, onFresh) {
    if (rekJalan[year]) return rekJalan[year];
    const p = apiCached('rekap', { year }, onFresh), lepas = () => { if (rekJalan[year] === p) delete rekJalan[year]; };
    rekJalan[year] = p; p.then(lepas, lepas);
    return p;
  }
  async function openRekap(year) {
    const m = openSheet('<h3>Rekap tahunan ' + esc(year) + '</h3><div id="rkBody">' + skeleton(2) + '</div>');
    const mon = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const draw = (r) => {
      const host = $('#rkBody', m.el); if (!host || !document.body.contains(m.el)) return;
      const lama = $('.scroll-x', host), x0 = lama ? lama.scrollLeft : 0;
      host.innerHTML = '<p class="faint" style="font-size:12.5px;margin-top:-6px">Seperti sheet Resume 2024: cost center × bulan, dalam ribuan rupiah. % = terhadap omset setahun.</p><div class="scroll-x"><table class="tbl" style="min-width:900px"><thead><tr><th>Cost center</th>' + mon.map((x) => '<th class="r">' + x + '</th>').join('') + '<th class="r">Total</th><th class="r">%</th></tr></thead><tbody>' +
        r.rows.map((x) => '<tr><td><b>' + esc(x.cc) + '</b> <span class="faint" style="font-size:11px">' + (x.jenis === 'pemasukan' ? 'masuk' : 'keluar') + '</span></td>' + x.bulan.map((v) => '<td class="r num">' + (v ? Math.round(v / 1000).toLocaleString('id-ID') : '') + '</td>').join('') + '<td class="r num"><b>' + Math.round(x.total / 1000).toLocaleString('id-ID') + '</b></td><td class="r num">' + (x.pct * 100).toFixed(1) + '</td></tr>').join('') + '</tbody></table></div>';
      if (x0) $('.scroll-x', host).scrollLeft = x0;
    };
    try { draw(await ambilRekap(year, draw)); }
    catch (e) { $('#rkBody', m.el).innerHTML = errBox(e, () => { m.close(); openRekap(year); }); }
  }

  /* ---------------- Lainnya ---------------- */
  function viewMore() {
    topbar('Lainnya', 'Kas ' + cafe());
    const q = getQueue().length, set = S.master.settings;
    const row = (k, t, s) => '<button class="set-row" data-set="' + k + '"><span><b style="font-weight:600">' + t + '</b>' + (s ? '<br><span class="faint" style="font-size:12.5px">' + esc(s) + '</span>' : '') + '</span><span class="faint">›</span></button>';
    $('#view').innerHTML = '<div class="screen">' +
      '<div class="section-title" style="margin-top:6px"><h2>Operasional</h2></div><div class="card" style="padding:2px 16px">' +
      row('shift', '💰 Shift & setoran', (S.master.pendingDeposits || 0) + ' setoran menunggu diterima') +
      row('presensi', '🧑‍🍳 Presensi karyawan', (S.master.presensiMenunggu || 0) + ' menunggu verifikasi · rekap bulanan & PDF') +
      row('kas', '👛 Kas kecil', 'Saldo ' + rp((S.master.saldo && S.master.saldo.akun['Kas Kecil']) || 0) + ' dari ' + rp(set.saldoKasKecil)) +
      row('stokbb', '🧺 Stok bahan baku', 'Sisa saat ini = masuk − terpakai resep') +
      row('stok', '📦 Stok opname bahan', 'Per kategori · bisa diisi owner atau kasir') +
      row('aset', '🪑 Aset & inventaris', S.master.asetMasalah ? asetMasalahTeks(S.master.asetMasalah) : 'Aset & perlengkapan habis pakai, hitung kondisi / sisa') + '</div>' +
      '<div class="section-title"><h2>Data master</h2></div><div class="card" style="padding:2px 16px">' +
      row('menu', '☕ Menu & harga', (S.master.menu || []).length + ' menu') + row('hpp', '🧪 HPP & resep', 'Lihat HPP & ubah takaran resep') +
      row('beli', '🧾 Riwayat pembelian', 'Per kategori · harga awal, akhir & rata-rata') +
      row('items', '📋 Daftar item belanja', 'Kategori & satuan otomatis di form belanja') +
      row('pdf', '📄 Laporan bulanan (PDF)', 'Rekap 2 halaman kertas A4') +
      row('printer', '🖨️ Printer nota', 'Sambungkan printer Bluetooth 58 mm') +
      row('usaha', '⚙️ Pengaturan usaha', 'Modal laci, kas kecil, jatah, foto nota, target HPP') + '</div>' +
      '<div class="section-title"><h2>Keamanan & data</h2></div><div class="card" style="padding:2px 16px">' +
      row('backup', '🗂️ Cadangan data', 'Salinan harian otomatis + Excel bulanan ke email') +
      row('sync', '📤 Kirim transaksi tertunda', q ? q + ' menunggu' : 'Semua terkirim') +
      row('pinOwner', '🔐 Ganti PIN owner', '') + row('users', '👥 User kasir', 'Nama & PIN masing-masing kasir') + row('logout', '🚪 Keluar dari HP ini', '') + '</div>' +
      '<div class="section-title"><h2>Tentang</h2></div><div class="card" style="padding:2px 16px">' + row('versi', 'ℹ️ Riwayat versi', 'Versi ' + VERSI[0].v) + '</div></div>';
    $('#view').onclick = async (e) => {
      const b = e.target.closest('[data-set]'); if (!b) return;
      const k = b.dataset.set;
      if (k === 'shift') return openShifts();
      if (k === 'aset') return openAset();
      if (k === 'presensi') return openPresensi();
      if (k === 'kas') return openKasKecil();
      if (k === 'stokbb') return openStokBahan();
      if (k === 'stok') return openStock();
      if (k === 'versi') return openVersi();
      if (k === 'menu') return editMenu();
      if (k === 'hpp') return openHpp();
      if (k === 'beli') return openPurchases();
      if (k === 'usaha') return editSettings();
      if (k === 'backup') return openBackup();
      if (k === 'sync') { if (!getQueue().length) return toast('Tidak ada transaksi tertunda', 'ok'); await flush(); return viewMore(); }
      if (k === 'pinOwner') return changePin('owner');
      if (k === 'pinKasir') return changePin('kasir');
      if (k === 'users') return openUsers();
      if (k === 'printer') return openPrinter();
      if (k === 'items') return openItems();
      if (k === 'pdf') return openReportPdf(S.month || bizToday().slice(0, 7));
      if (k === 'logout') return logout();
    };
  }

  /* Setoran yang masih harus diterima; shift kosong tanpa setoran tidak perlu diterima */
  const setorTunggu = (x) => x.status === 'Ditutup' && !(!x.setoran && !x.cash && !x.qris);
  async function openShifts(awal) {
    let mode = awal === 'terima' ? 'terima' : awal === 'tunggu' || S.master.pendingDeposits ? 'tunggu' : 'terima', data = null;
    const m = openSheet('<h3>Shift & setoran</h3>' + (!S.master.shift ? '<button class="btn btn-ghost btn-sm" id="shExtra" style="margin-bottom:12px">+ Buka shift tambahan hari ini</button>' : '') +
      '<div class="ld-top"><div class="seg" id="shMode" style="margin:0"><button data-sh="tunggu">Menunggu</button><button data-sh="terima">Sudah diterima</button></div></div><div id="shBody">' + skeleton(3) + '</div>');
    const ex = $('#shExtra', m.el), body = $('#shBody', m.el);
    if (ex) ex.onclick = async () => {
      if (!await confirmBox('Buka shift tambahan?', 'Kasir bisa berjualan lagi setelah menekan tombol sinkron di aplikasinya. Gunakan hanya bila memang perlu.', 'Buka shift')) return;
      busy(ex, true);
      try { const r = await api('openShift', { force: true }); S.master.shift = r.shift; LS.set('master', S.master); ex.remove(); toast('Shift tambahan dibuka', 'ok'); mode = 'terima'; load(); }
      catch (e2) { busy(ex, false); toast(e2.message, 'err'); }
    };
    const kasirNm = (x) => esc(String(x.kasir || '').replace(/^Kasir\s*-\s*/i, ''));
    const jam = (x) => esc((x.dibuka || '').slice(11)) + (x.ditutup ? '–' + esc(x.ditutup.slice(11)) : '');
    const rinci = (x) => line('Penjualan Cash / QRIS', rp(x.cash) + ' / ' + rp(x.qris)) + line('Total penjualan', rp(x.cash + x.qris)) + (x.status !== 'Buka' ? (x.qrisMerchant != null ? line('QRIS merchant · selisih', rp(x.qrisMerchant) + ' · ' + (x.selisihQris ? rp(x.selisihQris) : 'cocok'), x.selisihQris < 0 ? 'down' : x.selisihQris > 0 ? 'up' : '') : '') + (x.modal && x.modal !== S.master.settings.modalLaci ? line('Modal awal', rp(x.modal), 'down') : '') + line('Uang seharusnya → dihitung', rp(x.seharusnya) + ' → ' + rp(x.dihitung)) + line('Selisih laci', x.selisih ? rp(x.selisih) : 'Pas', x.selisih < 0 ? 'down' : x.selisih > 0 ? 'up' : '') + line('Setoran', rp(x.setoran)) : '') +
      (x.catatan ? '<div class="faint" style="font-size:12.5px;margin-top:8px">📝 ' + esc(x.catatan) + '</div>' : '') +
      (x.batal ? '<details style="margin-top:8px"><summary class="down" style="font-size:12.5px;font-weight:700;cursor:pointer">' + x.batal.n + ' pembatalan · ' + rp(x.batal.nominal) + '</summary><div class="faint" style="font-size:12px;margin-top:4px">' + x.batal.detail.map(esc).join('<br>') + '</div></details>' : '') + (x.pecahan ? '<div class="faint" style="font-size:11.5px;margin-top:4px">Pecahan: ' + esc(x.pecahan) + '</div>' : '') +
      (x.setoranDiterima != null ? line('Setoran diterima', rp(x.setoranDiterima) + (x.selisihSetoran ? ' (' + (x.selisihSetoran > 0 ? '+' : '') + rp(x.selisihSetoran) + ')' : ''), x.selisihSetoran < 0 ? 'down' : '') : '');
    const kartu = (x, pill) => '<div class="card" style="margin-bottom:10px"><div style="display:flex;justify-content:space-between;align-items:center"><b>' + esc(dayLabel(x.tanggal)) + '</b>' + pill + '</div><div class="faint" style="font-size:12.5px;margin:4px 0 8px">' + kasirNm(x) + ' · ' + jam(x) + '</div>' + rinci(x) +
      (setorTunggu(x) ? '<button class="btn btn-primary btn-sm" style="margin-top:12px" data-terima="' + esc(x.id) + '" data-n="' + x.setoran + '">Terima setoran ' + rp(x.setoran) + '</button>' : '') + '</div>';
    const draw = () => {
      if (!data || !document.body.contains(m.el)) return;
      const W = data.filter(setorTunggu), B = data.filter((x) => x.status === 'Buka'), T = data.filter((x) => x.status !== 'Buka' && !setorTunggu(x));
      $$('#shMode button', m.el).forEach((b) => { b.classList.toggle('on', b.dataset.sh === mode); b.textContent = b.dataset.sh === 'tunggu' ? 'Menunggu (' + W.length + ')' : 'Sudah diterima (' + T.length + ')'; });
      if (mode === 'tunggu') body.innerHTML = W.length ? W.map((x) => kartu(x, '<span class="pill warn">Belum diterima</span>')).join('') : '<div class="empty"><div class="e">✅</div><b>Tidak ada setoran yang menunggu</b></div>';
      else body.innerHTML = B.map((x) => kartu(x, '<span class="pill ok">Sedang buka</span>')).join('') + (T.length ? '<div class="card" style="padding:0 12px">' + T.map((x) => lipatRow(x.id, esc(dayLabel(x.tanggal)), kasirNm(x) + ' · ' + jam(x) + (x.selisihSetoran ? ' · <span class="' + (x.selisihSetoran < 0 ? 'down' : 'up') + '">' + (x.selisihSetoran < 0 ? 'kurang ' : 'lebih ') + rp(Math.abs(x.selisihSetoran)) + '</span>' : ''), x.status === 'Diterima' ? rp(x.setoranDiterima != null ? x.setoranDiterima : x.setoran) : x.status === 'Dilanjutkan' ? '<span class="faint">dilanjutkan (lembur)</span>' : '<span class="faint">tanpa setoran</span>')).join('') + '</div>' : B.length ? '' : '<div class="empty">Belum ada shift</div>');
    };
    const load = async () => { try { data = (await apiCached('shifts', { limit: 40 }, (v) => { data = v.shifts; draw(); }, m.el)).shifts; draw(); } catch (e) { body.innerHTML = errBox(e, load); } };
    lipat(body, m.el, (k) => { const x = data.find((y) => y.id === k); return x ? '<div style="padding:0 4px 12px">' + rinci(x) + '</div>' : ''; });
    m.el.addEventListener('click', (e) => {
      const sg = e.target.closest('[data-sh]'); if (sg) { mode = sg.dataset.sh; m.el.scrollTop = 0; return draw(); }
      const b = e.target.closest('[data-terima]'); if (!b) return;
      terimaSetoran(b.dataset.terima, +b.dataset.n, () => {
        // langsung pindah ke "Sudah diterima" & angka notifikasi berkurang, tanpa menunggu server
        const x = data.find((y) => y.id === b.dataset.terima); if (x) x.status = 'Diterima';
        S.master.pendingDeposits = Math.max(0, (S.master.pendingDeposits || 0) - 1); LS.set('master', S.master);
        draw(); S.perluGambar = true; invalidate(); reloadMaster(); load();
      });
    });
    draw(); load();
  }
  /* Kas kecil: saldo & riwayat terakhir langsung tampil; tombol isi ulang menunggu saldo terbaru supaya tidak melebihi batas */
  function openKasKecil() {
    const from = ymd(addDays(new Date(), -30));
    const m = openSheet('<h3>Kas kecil</h3><div id="kkBody"></div>', { guard: true });
    const ada = () => document.body.contains(m.el), maks = () => S.master.settings.saldoKasKecil;
    const saldo = () => (S.master.saldo && S.master.saldo.akun['Kas Kecil']) || 0;
    let rows = null, siap = false, gagal = false, proses = false;
    $('#kkBody', m.el).innerHTML = '<div class="card hero" style="padding:18px"><div class="label">Saldo dompet</div><div class="big num" id="kkSaldo"></div><div class="label" id="kkMaks"></div></div>' +
      '<div class="field" style="margin-top:14px"><label>Isi ulang dari</label><select class="input" id="kkFrom"></select></div>' +
      '<div class="field"><label>Nominal isi ulang</label><div class="money"><span>Rp</span><input id="kkNom" inputmode="numeric" placeholder="0" autocomplete="off"></div>' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px"><span class="faint" style="font-size:12.5px" id="kkHint"></span><button class="link" id="kkFull" style="background:none;border:0;font-weight:700">Isi penuh</button></div></div>' +
      '<div class="field"><label>Tanggal</label><input type="date" class="input" id="kkTgl" value="' + esc(bizToday()) + '" max="' + esc(bizToday()) + '"><div class="faint" style="font-size:12px;margin-top:4px">Ubah bila mencatat isi ulang hari sebelumnya.</div></div>' +
      '<button class="btn btn-primary" id="kkRefill" disabled>Isi ulang</button>' +
      '<div class="section-title"><h2>Riwayat 30 hari</h2></div><div id="kkList">' + skeleton(2) + '</div>';
    const nomEl = $('#kkNom', m.el), btnR = $('#kkRefill', m.el), hint = $('#kkHint', m.el), dari = $('#kkFrom', m.el), full = $('#kkFull', m.el);
    const updR = () => {
      if (proses) return;
      const kurang = maks() - saldo(), n = Number(digits(nomEl.value)), over = n > kurang;
      btnR.disabled = !siap || !(n > 0) || over;
      btnR.textContent = n > 0 ? 'Isi ulang ' + rp(n) : 'Isi ulang';
      hint.className = over || gagal ? 'down' : 'faint'; hint.style.fontSize = '12.5px';
      hint.textContent = gagal ? 'Saldo terbaru belum bisa diambil. Cek koneksi internet.' : !siap ? 'Memeriksa saldo terbaru…' : over ? 'Melebihi batas maksimal. Maksimal ' + rp(Math.max(0, kurang)) : kurang > 0 ? 'Maksimal bisa diisi ' + rp(kurang) : 'Saldo sudah mencapai batas maksimal';
      full.classList.toggle('hidden', !gagal && (!siap || kurang <= 0)); full.textContent = gagal ? 'Coba lagi' : 'Isi penuh';
    };
    // hanya angka & pilihan yang diperbarui; nominal yang sedang diketik tidak disentuh
    const segar = () => {
      if (!ada()) return;
      const pilih = dari.value || 'Brankas Owner', sd = S.master.saldo || { akun: {} };
      $('#kkSaldo', m.el).textContent = rp(saldo()); $('#kkMaks', m.el).textContent = 'Batas maksimal ' + rp(maks());
      const opt = (S.master.akun || []).filter((a) => a !== 'Kas Kecil').map((a) => [a, (a === 'Kedai' ? 'Kedai (uang laci belum disetor)' : a) + ' · saldo ' + rp(a === 'Kedai' ? (sd.laci || 0) : (sd.akun[a] || 0))]).concat([['Uang pribadi owner', 'Uang pribadi owner (tambahan modal)']]);
      if (document.activeElement !== dari) dari.innerHTML = optHTML(opt, pilih);
      if (rows) { const list = rows.filter((r) => r.akun === 'Kas Kecil').sort(sortTx); $('#kkList', m.el).innerHTML = '<div class="card" style="padding:4px 12px">' + (list.length ? list.map(txRow).join('') : '<div class="empty">Belum ada</div>') + '</div>'; }
      updR();
    };
    const load = () => {
      siap = false; gagal = false; segar();
      const ambil = () => getRows(from, todayStr(), { onFresh: ambil }).then((x) => { rows = x; segar(); });
      ambil().catch((e) => { if (ada() && !rows) $('#kkList', m.el).innerHTML = errBox(e, load); });
      reloadMaster().then((ok) => { siap = ok; gagal = !ok; segar(); });
    };
    nomEl.oninput = () => { nomEl.value = fmtDigits(nomEl.value); updR(); };
    full.onclick = () => { if (gagal) return load(); nomEl.value = fmtDigits(maks() - saldo()); m.kotor(); updR(); };
    btnR.onclick = async () => {
      const n = Number(digits(nomEl.value)); if (!siap || !(n > 0) || n > maks() - saldo()) return;
      const src = dari.value, tg = $('#kkTgl', m.el).value;
      if (!await confirmBox('Isi ulang kas kecil?', rp(n) + (src === 'Uang pribadi owner' ? ' dari uang pribadi owner (dicatat sebagai tambahan modal)' : ' diambil dari ' + src) + ' ke dompet kas kecil' + (tg !== bizToday() ? ', tanggal ' + dayLabel(tg) : '') + '.', 'Isi ulang')) return;
      proses = true; busy(btnR, true);
      try { await api('refillPettyCash', { id: newId(), dari: src, nominal: n, tanggal: tg }); toast('Kas kecil diisi ' + rp(n), 'ok'); busy(btnR, false); proses = false; nomEl.value = ''; m.bersih(); invalidate(); S.perluGambar = true; load(); }
      catch (ex) { busy(btnR, false); proses = false; updR(); toast(ex.message, 'err'); }
    };
    load();
  }

  /* ===== Versi 2: stok bahan baku saat ini ===== */
  const katBahan = () => Object.fromEntries((S.master.bahan || []).map((b) => [b.nama.toLowerCase(), b.kategori || 'Lainnya']));
  const bisaHapus = () => S.role === 'owner' && !!(S.master.fitur && S.master.fitur.hapusBahan);
  async function openStokBahan() {
    const m = openSheet('<h3>Stok bahan baku</h3><div id="sbBody">' + skeleton(2) + '</div>');
    const st = { q: '', kat: '', urut: urutGet('stok', urutBeli()) };
    let data = null;
    const drawList = () => {
      const kt = katBahan(), kb = (b) => kt[b.bahan.toLowerCase()] || 'Lainnya';
      const L = data.items.filter((b) => (!st.kat || kb(b) === st.kat) && (!st.q || b.bahan.toLowerCase().includes(st.q))).sort(cmpBeli(st.urut, (b) => b.bahan, (b) => beliTgl(b.bahan)));
      $('#sbList', m.el).innerHTML = L.length ? '<div class="scroll-x"><table class="tbl stk"><thead><tr><th>Bahan</th><th class="r">Stok</th><th class="r">Awal</th><th class="r">Masuk</th><th class="r">Terpakai</th></tr></thead><tbody>' +
        L.map((b) => { const tb = st.urut !== 'az' && beliTgl(b.bahan);
          return '<tr><td><div class="sb-n"><span><b>' + esc(b.bahan) + '</b><br><span class="faint" style="font-size:11px">' + esc(b.satuan) + (st.urut !== 'az' ? ' · ' + (tb ? (st.urut === 'baru' ? 'dibeli ' + shortDate(tb[1]) : 'pertama ' + shortDate(tb[0])) : 'belum pernah dibeli') : b.sejak ? (b.sejak.indexOf('awal ') === 0 ? ' · stok awal ' + esc(b.sejak.slice(5)) : ' · opname ' + esc(b.sejak)) : '') + '</span></span>' +
            (bisaHapus() ? '<button class="hps" data-hps="' + esc(b.bahan) + '" aria-label="Hapus ' + esc(b.bahan) + '">🗑</button>' : '') + '</div></td>' +
          '<td class="r num"><b class="' + (b.stok < 0 ? 'down' : '') + '">' + num(b.stok) + '</b><br><span class="faint" style="font-size:11px">' + rp(Math.max(b.stok, 0) * b.harga) + '</span></td>' +
          '<td class="r num">' + num(b.awal) + '</td><td class="r num">' + num(b.masuk) + '</td><td class="r num">' + num(b.jual + b.jatah) + (b.jatah ? '<br><span class="faint" style="font-size:11px">jatah ' + num(b.jatah) + '</span>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="empty">Bahan tidak ditemukan</div>';
    };
    const show = (r) => {
      data = r;
      const minus = r.items.filter((b) => b.stok < 0), kosong = r.items.filter((b) => b.stok === 0 && (b.masuk || b.jual || b.jatah)), kt = katBahan();
      const kats = [...new Set(r.items.map((b) => kt[b.bahan.toLowerCase()] || 'Lainnya'))].sort(abjad), ars = S.master.bahanArsip || [];
      if (st.kat && !kats.includes(st.kat)) st.kat = '';
      $('#sbBody', m.el).innerHTML = '<p class="faint" style="font-size:12.5px;margin-top:-4px">Stok = stok awal + bahan baku masuk − terpakai (resep × penjualan & jatah karyawan). Stok awal diambil dari hasil stok opname terakhir; bila belum pernah opname, dihitung dari 0. Data per ' + esc(r.waktu) + '.</p>' +
        '<div class="card" style="display:flex;justify-content:space-between;margin-bottom:12px"><b>Nilai stok (harga terakhir)</b><b class="num">' + rp(r.nilai) + '</b></div>' +
        '<div id="sbBelum"></div>' +
        (minus.length ? '<div class="alert red" style="margin-bottom:12px">⚠️ ' + minus.length + ' bahan stoknya minus. Periksa apakah belanja sudah dicatat dengan nama & satuan yang sama dengan Master Bahan, atau takaran di Master Resep.</div>' : '') +
        (kosong.length ? '<div class="alert" style="margin-bottom:12px">📭 Habis: ' + kosong.map((b) => esc(b.bahan)).join(', ') + '</div>' : '') +
        (r.items.length ? barDaftar({ q: st.q, ph: 'Cari bahan…', kat: st.kat, kats, urut: st.urut, opsi: urutBeli() }) + '<div id="sbList"></div>' : '<p class="faint">Belum ada bahan di sheet Master Bahan.</p>') +
        (bisaGabung() && r.items.length > 1 ? '<button class="btn btn-ghost" id="sbGabung" style="margin-top:12px">Gabungkan bahan dobel</button>' : '') +
        (bisaHapus() && ars.length ? '<button class="btn btn-ghost" id="sbArsip" style="margin-top:12px">Bahan diarsipkan (' + ars.length + ')</button>' : '');
      if (r.items.length) { drawList(); pasangBar(m.el, st, 'stok', drawList); }
      const ab = $('#sbArsip', m.el); if (ab) ab.onclick = () => openArsipBahan(load);
      const gb = $('#sbGabung', m.el); if (gb) gb.onclick = () => openGabung(data.items, load);
      gbBelum();
    };
    const gbBelum = () => {
      const h = $('#sbBelum', m.el), L = belumList(); if (!h) return;
      h.innerHTML = L.length ? '<button class="alert" style="margin-bottom:12px"><span style="flex:1;text-align:left">📋 <b>' + L.length + ' bahan</b> sudah dicatat tetapi belum terdaftar: ' + L.slice(0, 3).map((x) => esc(x.nama)).join(', ') + (L.length > 3 ? ', …' : '') + '</span><span class="link">Tinjau ›</span></button>' : '';
      const b = $('button', h); if (b) b.onclick = () => openBelum(belumList(), load);
    };
    if (bisaGabung()) reloadMaster().then((ok) => { if (ok) gbBelum(); });
    const load = async () => { try { show(await apiCached('stokBahan', {}, (v) => { if (document.body.contains(m.el)) show(v); }, m.el)); } catch (e) { $('#sbBody', m.el).innerHTML = errBox(e, load); } };
    m.el.addEventListener('click', (e) => { const h = e.target.closest('[data-hps]'); if (h) hapusBahan(h.dataset.hps, h, load); });
    load();
  }
  function terapBahan(r) { S.master.bahan = r.bahan; S.master.bahanArsip = r.bahanArsip; if (r.hpp) S.master.hpp = r.hpp; LS.set('master', S.master); }
  /* Hapus / arsipkan bahan: selalu tampilkan dulu pemakaiannya supaya tidak terhapus tidak sengaja */
  async function hapusBahan(nama, btn, done) {
    let i; busy(btn, true);
    try { i = await api('infoBahan', { nama }); } catch (e) { busy(btn, false); return toast(e.message, 'err', 4500); }
    busy(btn, false);
    const m = openSheet('<h3>Hapus ' + esc(i.nama) + '?</h3>' + (i.resep.length ? '<div class="alert red"><span>⚠️ <b>Dipakai di ' + i.resep.length + ' resep:</b> ' + i.resep.map(esc).join(', ') + '</span></div>' : '') +
      '<div class="card" style="padding:4px 16px">' + line('Sisa stok', num(i.stok) + ' ' + esc(i.satuan), i.stok < 0 ? 'down' : '') + line('Transaksi belanja', i.beli ? i.beli + '× · ' + rp(i.nominal) : 'Tidak ada') + line('Catatan opname', i.opname ? i.opname + ' baris' : 'Tidak ada') + '</div>' +
      (i.dipakai ? '<p class="muted" style="font-size:13.5px">' + esc(i.nama) + ' pernah dipakai, jadi hanya bisa <b>diarsipkan</b>.' + (i.resep.length ? ' Bahan ini dikeluarkan dari resep di atas dan HPP menu tersebut berubah.' : '') + '</p>' :
        '<p class="muted" style="font-size:13.5px"><b>Hapus permanen</b> untuk salah input: bahan' + (i.beli ? ', ' + i.beli + ' transaksi belanjanya (' + rp(i.nominal) + ' kembali ke saldo)' : '') + (i.opname ? ' dan catatan opnamenya' : '') + ' ikut dihapus.</p><button class="btn btn-danger" data-md="permanen">Hapus permanen</button>') +
      '<button class="btn btn-ghost" data-md="arsip" style="margin-top:10px">Arsipkan</button><p class="faint" style="font-size:12.5px;margin:8px 2px 0">Arsip: hilang dari stok, opname & resep. Laporan lama tidak berubah dan bahan bisa dipulihkan.</p><button class="btn btn-ghost" data-md="" style="margin-top:14px">Batal</button>');
    m.el.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-md]'); if (!b) return;
      const mode = b.dataset.md; if (!mode) return m.close();
      if (mode === 'permanen' && i.beli > 1 && !await confirmBox('Hapus ' + i.beli + ' transaksi belanja?', 'Semua belanja ' + i.nama + ' senilai ' + rp(i.nominal) + ' ikut dihapus dari laporan. Lanjutkan hanya bila semuanya salah input.', 'Ya, hapus semua', true)) return;
      busy(b, true, mode === 'arsip' ? 'Mengarsipkan…' : 'Menghapus…');
      try {
        const r = await api('hapusBahan', { nama: i.nama, mode });
        terapBahan(r); invalidate(); if (mode === 'permanen') { const k = i.nama.toLowerCase(); dropCached((x) => (x.jenis === 'Pengeluaran' || x.jenis === 'Kas Kecil') && x.nama.trim().toLowerCase() === k); }
        S.perluGambar = true; reloadMaster();
        toast(i.nama + (mode === 'arsip' ? ' diarsipkan' : ' dihapus'), 'ok'); m.close(); if (done) done();
      } catch (ex) { busy(b, false); toast(ex.message, 'err', 4500); }
    });
  }
  function openArsipBahan(done) {
    const m = openSheet('<h3>Bahan diarsipkan</h3><p class="faint" style="font-size:12.5px;margin-top:-6px">Bahan yang dipulihkan kembali ke stok & pilihan resep. Resepnya perlu diisi ulang, dan sebaiknya lakukan stok opname.</p><div id="arB"></div>');
    const draw = () => { const L = (S.master.bahanArsip || []).slice().sort((a, b) => abjad(a.nama, b.nama)); $('#arB', m.el).innerHTML = L.length ? '<div class="card" style="padding:4px 14px">' + L.map((b) => '<div class="bk-row"><span><b>' + esc(b.nama) + '</b><br><span class="faint" style="font-size:11.5px">' + esc(b.satuan) + ' · diarsipkan ' + esc(shortDate(b.arsip)) + '</span></span><button class="btn btn-ghost btn-sm" data-pl="' + esc(b.nama) + '" style="width:auto;padding:0 14px">Pulihkan</button></div>').join('') + '</div>' : '<div class="empty">Tidak ada bahan yang diarsipkan</div>'; };
    draw();
    m.el.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-pl]'); if (!b) return; busy(b, true);
      try { const r = await api('pulihkanBahan', { nama: b.dataset.pl }); terapBahan(r); toast(b.dataset.pl + ' dipulihkan', 'ok'); draw(); if (done) done(); }
      catch (ex) { busy(b, false); toast(ex.message, 'err', 4500); }
    });
  }
  /* ===== Riwayat versi (terbaru di atas) ===== */
  const VERSI = [
    { v: '4.6', tgl: 'Desember 2026', judul: 'Sistem 3 shift, lembur dengan persetujuan, hitung ulang HPP', isi: [
      'Jadwal 3 shift diatur owner (Pengaturan usaha → Jadwal shift). Kasir memilih shift saat buka shift; bawaannya hanya shift yang sedang berjalan, boleh dibuka sebelum jam mulai',
      'Presensi datang & pulang terikat ke shift, termasuk shift yang lewat tengah malam. Terlambat dihitung dari jam mulai shift',
      'Kasir yang sama bisa "Lanjut shift berikutnya": laci dihitung saat benar-benar selesai, jam setelah shift dihitung lembur',
      'Lembur perlu persetujuan owner di menu Presensi (menit boleh diubah); hanya lembur yang disetujui masuk rekap',
      'Tutup shift otomatis mengikuti jam selesai shift + toleransi, bisa dimatikan owner; kasir bisa menghitung laci susulan untuk shift yang tertutup otomatis',
      'HPP penjualan sebelumnya bisa dihitung ulang dengan resep & harga bahan sekarang: saat resep disimpan, atau lewat tombol di HPP & resep (bisa mulai bulan lalu)'] },
    { v: '4.5', tgl: 'Desember 2026', judul: 'Ganti metode bayar, aset & perlengkapan, opname buta', isi: [
      'Pembeli berganti QRIS ↔ Cash setelah transaksi tersimpan: tekan "Ganti ke Cash/QRIS" di pemberitahuan, atau dari Penjualan shift ini. Tanpa hapus transaksi; potongan QRIS menyesuaikan & tercatat di keterangan',
      'Aset & inventaris dua jenis: aset (kondisi baik / rusak / hilang) dan perlengkapan habis pakai seperti kertas printer, tisu & sabun (sisa, pemakaian per bulan, peringatan hampir habis)',
      'Belanja bisa langsung dimasukkan ke Aset & inventaris dengan cek nama mirip; belanja kas kecil kasir menunggu konfirmasi owner. Belanja tetap dihitung sebagai pengeluaran',
      'Opname buta untuk kasir: kasir hanya mengisi hasil hitung tanpa melihat angka stok aplikasi; isian ulang terlihat oleh owner',
      'Nama kasir lama di riwayat bisa disatukan ke nama sekarang (mis. Kasir1 → Ari); saat mengganti nama kasir ada pilihan ikut mengganti riwayat'] },
    { v: '4.4', tgl: 'Desember 2026', judul: 'Daftarkan & gabungkan bahan', isi: [
      'Bahan yang sudah dibeli atau ada di Stok Opname tetapi belum terdaftar muncul di Stok bahan baku, dan bisa didaftarkan sekaligus',
      'Konversi satuan saat mendaftarkan, misalnya 1 Kg = 1000 Gram, supaya stok & HPP tepat',
      'Gabungkan bahan dobel: belanja, stok opname & resep disatukan',
      'Peringatan nama mirip lebih lengkap, misalnya Gula dengan Gula Pasir atau Creamer dengan Krimer',
      'Belanja bisa dicatat per kemasan, misalnya 1 Krat = 4.680 ml; isi per kemasan cukup diatur sekali',
      'Peringatan bila harga per gram / ml / pcs jauh dari biasanya, dan harga bahan ikut diperbaiki saat belanja diedit atau dihapus'] },
    { v: '4.3', tgl: 'Desember 2026', judul: 'Hapus & arsip bahan, urutan daftar, setoran lebih ringkas', isi: [
      'Bahan salah input bisa dihapus permanen; bahan yang pernah dipakai di resep diarsipkan dan bisa dipulihkan. Selalu ada pemberitahuan resep, stok & belanja sebelum dihapus',
      'Hapus aset memakai konfirmasi; riwayat hitungnya tetap tersimpan',
      'Daftar urut abjad, dengan pilihan terakhir dibeli atau pertama dibeli; HPP & resep bisa diurutkan dari HPP tertinggi atau yang belum ada resep',
      'Notifikasi setoran hanya membuka setoran yang menunggu; yang sudah diterima dipisah dan ringkas per shift',
      'Cangkir kopi di sapaan Beranda: ketuk untuk info singkat penjualan, menu terlaris, setoran, presensi & shift'] },
    { v: '4.2', tgl: 'Desember 2026', judul: 'Stok opname per kategori & daftar aset', isi: [
      'Daftar aset baru: nama, kategori (Furnitur, Peralatan, Elektronik, dll.), jumlah, dan nilai; daftar & jumlah awal diisi owner',
      'Bahan baku bisa dikelompokkan per kategori (Kopi, Susu, Sirup, Kemasan, dll.)',
      'Stok opname bisa dipilih per kategori dan bisa diisi owner atau kasir',
      'Opname aset mencatat kondisi Baik / Rusak / Hilang',
      'Stok awal hanya bisa diubah owner',
      'Owner melihat siapa yang mengisi opname, kapan, dan selisihnya; aset rusak atau hilang tampil sebagai peringatan di Beranda'] },
    { v: '4.1', tgl: 'Desember 2026', judul: 'Presensi pulang & jadwal kerja', isi: [
      'Owner mengatur jam masuk, jam pulang, toleransi terlambat & batas lembur; bawaan sama untuk semua karyawan, bisa dibedakan per karyawan',
      'Presensi pulang dengan selfie: kasir diminta setelah tutup shift, karyawan lain lewat tombol "Presensi pulang"; tidak perlu disetujui, cukup tercatat',
      'Owner melihat selisih waktu: datang terlambat atau lebih awal, pulang awal atau lembur, atau tidak presensi pulang',
      'Rekap bulan & PDF ditambah total menit terlambat, total lembur & jumlah pulang awal; sheet bulanan Presensi SK mencatat jam datang & pulang'] },
    { v: '4.0.1', tgl: 'Desember 2026', judul: 'Perbaikan stok opname & bahan baku baru', isi: [
      'Stok opname yang diketik langsung di spreadsheet terbaca, walau kolom Periode berubah jadi tanggal',
      'Stok Awal yang diisi manual di sheet ikut dipakai',
      'Bahan yang hasil opnamenya dikosongkan tidak lagi dianggap stok 0 bulan berikutnya',
      'Bulan tanpa opname: stok awal otomatis dari opname terakhir + transaksi sesudahnya',
      'Belanja Bahan Baku baru bisa dijadikan bahan resep (masuk stok & pilihan resep), juga dari Daftar item belanja'] },
    { v: '4.0', tgl: 'Desember 2026', judul: 'Presensi karyawan dengan foto selfie', isi: [
      'Karyawan wajib foto selfie saat masuk pertama setiap hari kerja; foto diberi watermark nama, tanggal & jam',
      'Jam di foto memakai jam server (bukan jam HP) dan dicatat saat foto diambil',
      'Tidak ada sinyal: foto tersimpan di HP dan terkirim otomatis saat sinyal kembali (owner melihat tanda "terkirim terlambat")',
      'Owner: menu Presensi karyawan — Setujui / Tolak, lihat semua foto per bulan; peringatan di Beranda bila ada yang menunggu',
      'Data di spreadsheet terpisah "Presensi SK": log presensi + 1 sheet per bulan (nama × tanggal, 1 = hadir, a = tidak hadir; owner boleh mengetik i / s)',
      'Rekap bulan per karyawan + PDF A4 untuk dikirim ke karyawan',
      'Foto presensi dihapus otomatis setelah 3 bulan; angka kehadiran tetap tersimpan'] },
    { v: '3.6', tgl: 'Desember 2026', judul: 'Posisi uang lengkap per bulan & aplikasi lebih cepat', isi: [
      'Rincian Laci, QRIS/bank, Kas kecil & Brankas kini menampilkan SEMUA transaksi, dipilih per bulan (‹ ›)',
      'Ringkasan bulan: saldo awal + masuk − keluar = saldo akhir; per tanggal tampil saldo akhir hari',
      'Penjualan per hari digabung per metode (ketuk untuk rinciannya); filter Semua / Masuk / Keluar',
      'Perbaikan: jumlah transaksi QRIS sebelumnya ikut menghitung transaksi cash',
      'Beranda & Riwayat langsung tampil dari data tersimpan di HP, lalu diperbarui di belakang (tanda "Memperbarui…")',
      'Data pembuka & data beranda diambil bersamaan; data dianggap segar 5 menit (sebelumnya 1 menit)',
      'Riwayat: tombol "Muat juga bulan sebelumnya"; hapus transaksi tidak lagi menunggu muat ulang data master'] },
    { v: '3.5.2', tgl: 'Desember 2026', judul: 'Pesan jelas saat printer gagal disambungkan', isi: [
      'Tombol Sambungkan printer tidak lagi diam tanpa kabar: penyebab & solusinya ditampilkan (browser tidak mendukung, Bluetooth/Lokasi mati, izin ditolak, printer tersambung ke HP lain)',
      'Batas waktu 20 detik saat menyambung ke printer'] },
    { v: '3.5.1', tgl: 'Desember 2026', judul: 'Perbaikan cetak nota di HP lama', isi: [
      'Data ke printer Bluetooth dikirim per 20 byte supaya nota tidak rusak/terpotong di HP lama (mis. Samsung keluaran 2015)'] },
    { v: '3.5', tgl: 'Desember 2026', judul: 'Semua angka beranda bisa diketuk', isi: [
      'Arus kas bersih: rumus, rincian per tanggal, dan daftar yang tidak dihitung (mutasi, modal, take profit)',
      'Pemasukan & Pengeluaran: rincian per sumber / per kategori dengan persentase dan akun yang dipakai',
      'Omset: pembagian Cash / QRIS dan penjualan per menu',
      'Laba kotor: omset − HPP = laba per menu; menu dengan HPP di atas target atau resep belum ada ditandai',
      'Banner shift dan kartu insight bisa diketuk',
      'Dari setiap rincian bisa langsung membuka transaksinya di Riwayat (filter tambahan tampil sebagai tombol ✕)'] },
    { v: '3.4', tgl: 'Desember 2026', judul: 'Keranjang ringkas & transaksi per kasir', isi: [
      'Keranjang kasir diringkas jadi satu baris (ketuk untuk bayar), dan disembunyikan saat mencari menu, supaya daftar menu tidak tertutup',
      'Setelah memilih menu dari pencarian, kotak cari dikosongkan otomatis untuk menu berikutnya',
      'Beranda owner (minggu, bulan, custom): rincian per tanggal & ringkasan per kasir',
      'Nama kasir tampil di setiap pesanan; filter per kasir di Riwayat',
      'Kasir bisa melihat penjualan hari ini dari semua shift & semua kasir (Semua / Saya / kasir lain)'] },
    { v: '3.3', tgl: 'Desember 2026', judul: 'Perbaikan temuan owner & pesanan per pelanggan', isi: [
      'Nama pemesan & nomor meja di kasir, ikut tercetak di nota; di riwayat, item satu pesanan dikelompokkan dan diberi jarak',
      'Buka shift: kasir mengisi modal laci yang sebenarnya; selisih modal dicatat dan tampil di beranda owner',
      'Terima setoran: owner mengisi uang yang benar-benar diterima; selisih dicatat atas nama kasir shift',
      'Cek QRIS saat tutup shift memakai tombol Cocok / Berbeda / Tidak bisa dicek',
      'Jatah karyawan: Racikan R&D dari bahan & gramasi, bisa dijadikan menu baru oleh owner',
      'Item belanja baru otomatis masuk daftar item; menu Daftar item belanja; kategori & satuan terisi otomatis dan terkunci untuk item terdaftar',
      'Isi ulang kas kecil & terima setoran bisa diberi tanggal (catat mundur); semua form owner memakai tanggal shift berjalan',
      'Kartu Laci, Kas kecil, Brankas bisa diketuk untuk melihat rincian; label akun di riwayat ("dari Kas kecil", "dari Laci")',
      'Perbaikan: edit transaksi kas kecil tidak lagi memindahkan uangnya ke laci (data lama diperbaiki otomatis); edit penjualan menghitung nominal otomatis dari harga × jumlah; isi ulang dicek saldo sumbernya, ada pilihan uang pribadi owner'] },
    { v: '3.2.1', tgl: 'Desember 2026', judul: 'Perbaikan kecepatan & info versi', isi: ['Simpan menu & data lain jauh lebih cepat (sebelumnya bisa berputar lama)', 'Versi aplikasi tampil di layar kasir, dan aplikasi memperbarui diri otomatis saat ada versi baru', 'Daftar menu kasir diperbarui otomatis saat aplikasi dibuka kembali', 'Menu yang dimatikan diberi keterangan "tidak tampil di kasir"'] },
    { v: '3.2', tgl: 'Desember 2026', judul: 'Cetak nota printer Bluetooth', isi: ['Nota tercetak otomatis setiap transaksi ke printer thermal Bluetooth 58 mm (model nota lengkap dengan logo)', 'Cetak ulang nota dari daftar penjualan kasir dan dari riwayat transaksi owner', 'Isian uang diterima & kembalian untuk pembayaran Cash, ikut tercetak di nota', 'Owner mengatur alamat, Instagram/WhatsApp, teks penutup, logo, dan cetak otomatis di Pengaturan usaha'] },
    { v: '3.1', tgl: 'Desember 2026', judul: 'Backend terpisah milik owner', isi: ['Aplikasi kini memakai script terpisah (Kas-SK Backend) milik owner, sehingga pengembang merawat aplikasi tanpa akses ke data keuangan', 'Semua pengguna perlu masuk ulang; user kasir dibuat ulang oleh owner'] },
    { v: '3.0', tgl: 'Desember 2026', judul: 'Pindah ke data owner', isi: ['Aplikasi kini tersambung ke spreadsheet milik owner (Database SK); data uji coba tidak dipakai lagi'] },
    { v: '2.4.1', tgl: 'Desember 2026', judul: 'Hapus akun kasir', isi: ['Owner bisa menghapus akun kasir (Lainnya → User kasir → Ubah → Hapus kasir), khusus kasir yang belum pernah bertransaksi atau membuka shift', 'Kasir yang sudah punya riwayat tetap cukup dinonaktifkan supaya riwayatnya utuh'] },
    { v: '2.4', tgl: 'Desember 2026', judul: 'User kasir & laporan bulanan PDF', isi: ['Owner bisa menambah dan mengubah user kasir (Lainnya → User kasir): tiap kasir punya nama & PIN sendiri, dan namanya tercatat otomatis di transaksi & shift', 'Kasir bisa dinonaktifkan; HP kasir tersebut langsung keluar', 'Laporan bulanan PDF kertas A4 (tab Laporan → Unduh laporan PDF, atau Lainnya → Laporan bulanan): ringkasan laba, grafik penjualan, menu terlaris, biaya, kas & shift, harga bahan, dan stok'] },
    { v: '2.3', tgl: 'Desember 2026', judul: 'Harga rata-rata tertimbang & riwayat pembelian', isi: ['Harga bahan baku diperbarui dengan rata-rata tertimbang: sisa stok harga lama digabung dengan pembelian baru, jadi HPP tidak langsung melonjak ke harga terbaru', 'Riwayat pembelian per kategori (Lainnya → Riwayat pembelian): total per kategori, dan tiap barang menampilkan harga awal, harga akhir, terendah, tertinggi, serta rata-rata', 'Perbaikan: daftar pilihan (item belanja, karyawan, bahan resep) sekarang muncul di semua HP'] },
    { v: '2.2', tgl: 'Desember 2026', judul: 'Resep bertingkat & isi ulang kas kecil fleksibel', isi: ['Produk jadi (mis. espresso) bisa dipakai sebagai bahan resep menu lain; HPP dan stok bahan baku dihitung berantai', 'Isi ulang kas kecil dengan nominal bebas sampai batas maksimal yang diatur owner, dengan tombol Isi penuh', 'Perbaikan: menu baru langsung tersimpan saat ditambahkan, dan ada peringatan bila menutup layar menu dengan perubahan belum disimpan'] },
    { v: '2.1', tgl: 'Desember 2026', judul: 'Tanggal shift, cek QRIS & ubah resep', isi: ['Penjualan setelah jam 12 malam tetap masuk tanggal buka shift, sehingga daftar penjualan kasir tidak hilang sampai shift ditutup', 'Tutup shift menampilkan penjualan Cash, QRIS, dan total, plus isian QRIS menurut aplikasi merchant untuk mengecek selisih QRIS', 'Owner bisa mengubah takaran resep langsung dari aplikasi (Lainnya → HPP & resep); HPP transaksi lama tidak ikut berubah'] },
    { v: '2.0', tgl: 'Desember 2026', judul: 'Stok bahan baku', isi: ['Menu baru Lainnya → Stok bahan baku untuk melihat sisa stok setiap bahan secara langsung', 'Rumus stok: bahan baku masuk dikurangi pemakaian dari penjualan menu sesuai resep (termasuk jatah karyawan)', 'Stok awal mengikuti hasil stok opname terakhir, dilengkapi nilai stok, pencarian bahan, serta peringatan stok minus dan bahan habis'] },
    { v: '1.0', tgl: '', judul: 'Pencatatan kas cafe', isi: ['Penjualan Cash & QRIS per menu, kas kecil, jatah karyawan, serta buka/tutup shift kasir', 'Laporan laba rugi, HPP per menu, rekap cost center, dan stok opname bulanan', 'Peran owner dan kasir dengan PIN, cadangan data harian otomatis'] }
  ];
  function openVersi() {
    openSheet('<h3>Riwayat versi</h3><p class="faint" style="font-size:12.5px;margin-top:-4px">Kas ' + esc(cafe()) + ' · versi saat ini ' + VERSI[0].v + '</p>' +
      VERSI.map((x, i) => '<div class="card" style="margin-bottom:10px' + (i ? '' : ';border-color:var(--green)') + '"><b>Versi ' + esc(x.v) + '</b> · ' + esc(x.judul) + (x.tgl ? ' <span class="faint">(' + esc(x.tgl) + ')</span>' : '') +
        '<ul style="margin:6px 0 0;padding-left:18px;font-size:13px">' + x.isi.map((t) => '<li>' + esc(t) + '</li>').join('') + '</ul></div>').join(''));
  }

  async function openStock(periode, kat) {
    const kasir = S.role === 'kasir', blnIni = bizToday().slice(0, 7);
    periode = periode || blnIni; kat = kat || '';
    const minP = kasir ? ymd(new Date(+blnIni.slice(0, 4), +blnIni.slice(5, 7) - 2, 1)).slice(0, 7) : '';
    const m = openSheet('<h3>Stok opname bahan</h3><div class="field"><label>Periode</label><input type="month" class="input nog" id="soP" value="' + periode + '" max="' + blnIni + '"' + (minP ? ' min="' + minP + '"' : '') + '></div><div id="soBody">' + skeleton(2) + '</div>', { guard: true });
    $('#soP', m.el).onchange = (e) => { m.close(); setTimeout(() => openStock(e.target.value, kat), 240); };
    // v4.5 opname buta (kasir): hanya nama, satuan & kolom isian — tanpa angka stok aplikasi
    const showButa = (r) => {
      const kb = (b) => b.kategori || 'Lainnya', kats = [...new Set(r.items.map(kb))].sort(abjad);
      if (kat && !kats.includes(kat)) kat = '';
      const st = { q: '', kat }, items = r.items.slice().sort((a, b) => abjad(a.bahan, b.bahan));
      $('#soBody', m.el).innerHTML = '<p class="faint" style="font-size:12.5px;margin-top:0">Hitung fisik lalu isi jumlahnya. Yang belum dihitung biarkan kosong. Hasil langsung dikirim ke owner.</p>' +
        barDaftar({ ph: 'Cari bahan…', kat, kats }) +
        '<div class="card" style="padding:2px 14px">' + items.map((b) => '<div class="bt-row" data-b="' + esc(b.bahan) + '" data-kt="' + esc(kb(b)) + '"><span><b>' + esc(b.bahan) + '</b><br><span class="faint" style="font-size:11.5px">' + esc(kb(b)) + (b.terisi ? ' · ✓ sudah dihitung' : '') + '</span></span>' +
          '<span class="bt-in"><input inputmode="decimal" data-op placeholder="—" aria-label="Hasil hitung ' + esc(b.bahan) + '"><span>' + esc(b.satuan) + '</span></span></div>').join('') + '<div class="empty hidden" id="soKosong">Bahan tidak ditemukan</div></div>' +
        '<div class="ld-bot"><button class="btn btn-primary" id="soSave">Simpan hasil hitung</button></div>';
      const rows = $$('.bt-row', m.el);
      const saring = () => { let n = 0; rows.forEach((x) => { const ok = (!st.kat || x.dataset.kt === st.kat) && (!st.q || x.dataset.b.toLowerCase().includes(st.q)); x.classList.toggle('hidden', !ok); if (ok) n++; }); $('#soKosong', m.el).classList.toggle('hidden', !!n); kat = st.kat; };
      pasangBar(m.el, st, 'opname', saring); saring();
      $('#soSave', m.el).onclick = async (e) => {
        const values = {}, kt = new Set();
        rows.forEach((x) => { const v = $('[data-op]', x).value.trim(); if (v === '') return; values[x.dataset.b] = Number(v.replace(',', '.')); kt.add(x.dataset.kt); });
        const salah = Object.keys(values).find((k) => !(values[k] >= 0));
        if (salah) return toast('Isian ' + salah + ' tidak valid', 'err');
        if (!Object.keys(values).length) return toast('Isi minimal satu hasil hitung', 'err');
        busy(e.currentTarget, true, 'Menyimpan…');
        try {
          const x = await api('saveOpname', { periode, values, kategori: kt.size === 1 ? [...kt][0] : '' });
          m.bersih(); m.close(); toast('Hasil hitung tersimpan (' + (x.jumlah || Object.keys(values).length) + ' bahan)', 'ok', 3500);
        } catch (ex) { busy(e.currentTarget, false); toast(ex.message, 'err', 4500); }
      };
    };
    try {
      const show = (r) => {
      if (r.buta) return showButa(r);
      const kb = (b) => b.kategori || 'Lainnya', kats = [...new Set(r.items.map(kb))].sort(abjad);
      if (kat && !kats.includes(kat)) kat = '';
      const st = { q: '', kat }, items = r.items.slice().sort((a, b) => abjad(a.bahan, b.bahan));
      const anyFirst = !kasir && items.some((b) => !b.adaAwalLalu);
      $('#soBody', m.el).innerHTML =
        (r.belum && r.belum.length ? '<button class="alert" id="soBelum" style="margin-bottom:12px">⚠️ <span style="flex:1;text-align:left"><b>' + r.belum.length + ' bahan</b> di sheet Stok Opname belum terdaftar di Master Bahan' + (r.belum.some((b) => b.mirip && b.mirip.length) ? ', sebagian mirip nama yang sudah ada' : '') + '</span><span class="link">Tinjau ›</span></button>' : '') +
        '<p class="faint" style="font-size:12.5px;margin-top:0">Isi kolom <b>Opname</b> dengan hasil hitung fisik. Yang dikosongkan tetap memakai stok hitungan aplikasi.' + (anyFirst ? ' Bahan tanpa data bulan lalu: isi juga <b>Awal</b>.' : '') + (kasir ? ' Stok awal hanya bisa diubah owner.' : '') + '</p>' +
        barDaftar({ ph: 'Cari bahan…', kat, kats }) + '<div id="soDi" class="faint" style="font-size:12.5px;margin:0 2px 8px"></div>' +
        '<div class="scroll-x"><table class="tbl opn" style="min-width:' + (kasir ? 460 : 560) + 'px"><thead><tr><th>Bahan</th><th class="r">Awal</th><th class="r">Masuk</th><th class="r">Terpakai</th><th class="r">Teoretis</th><th class="r">Opname</th><th class="r">Selisih</th></tr></thead><tbody>' +
        items.map((b) => '<tr data-b="' + esc(b.bahan) + '" data-kt="' + esc(kb(b)) + '" data-h="' + (b.harga || 0) + '" data-m="' + b.masuk + '" data-u="' + (b.jual + b.jatah) + '"><td><b>' + esc(b.bahan) + '</b><br><span class="faint" style="font-size:11px">' + esc(b.satuan) + '</span>' + ulangHTML((r.ulang || {})[b.bahan]) + '</td>' +
          '<td class="r">' + (b.adaAwalLalu || kasir ? '<span class="num">' + num(b.awal) + '</span>' : '<input inputmode="decimal" data-awal value="' + (b.awal || '') + '" placeholder="0">') + '</td><td class="r num">' + num(b.masuk) + '</td><td class="r num">' + num(b.jual + b.jatah) + '</td><td class="r num" data-teor>' + num(b.teoretis) + '</td>' +
          '<td class="r"><input inputmode="decimal" data-op value="' + (b.opname == null ? '' : b.opname) + '"></td><td class="r num" data-sel></td></tr>').join('') + '</tbody></table></div><div class="empty hidden" id="soKosong">Bahan tidak ditemukan</div>' +
        (kasir ? '' : '<div class="card" style="margin-top:12px;display:flex;justify-content:space-between"><b id="soNL">Nilai selisih</b><b class="num" id="soNilai">—</b></div><button class="btn btn-ghost" id="soKatEdit" style="margin-top:10px">🏷️ Atur kategori bahan</button>') +
        '<div class="ld-bot"><button class="btn btn-primary" id="soSave">Simpan opname</button></div>';
      const sb = $('#soBelum', m.el); if (sb) sb.onclick = () => { const B = belumList(), L = B.concat(r.belum.filter((x) => !B.some((y) => y.nama.toLowerCase() === x.nama.toLowerCase()))); m.close(); setTimeout(() => openBelum(L, () => openStock(periode, st.kat)), 240); };
      const ke = $('#soKatEdit', m.el); if (ke) ke.onclick = () => { if (diketik()) return toast('Simpan opname dulu', 'warn'); m.close(); setTimeout(() => openBahanKat(() => openStock(periode, st.kat)), 240); };
      const trs = $$('tr[data-b]', m.el), byB = Object.fromEntries(r.items.map((x) => [x.bahan, x]));
      const calc = () => {
        let total = 0;
        trs.forEach((tr) => {
          const aIn = $('[data-awal]', tr), a = aIn ? Number(String(aIn.value).replace(',', '.')) || 0 : byB[tr.dataset.b].awal;
          const teor = a + Number(tr.dataset.m) - Number(tr.dataset.u);
          $('[data-teor]', tr).textContent = num(teor);
          const v = $('[data-op]', tr).value;
          if (v === '') { $('[data-sel]', tr).textContent = ''; return; }
          const sel = Number(String(v).replace(',', '.')) - teor, nv = sel * Number(tr.dataset.h); if (!st.kat || tr.dataset.kt === st.kat) total += nv;
          $('[data-sel]', tr).innerHTML = '<span class="' + (sel < 0 ? 'down' : 'up') + '">' + num(sel) + '</span>' + (kasir ? '' : '<br><span class="faint" style="font-size:11px">' + rp(nv) + '</span>');
        });
        const nl = $('#soNilai', m.el); if (nl) nl.innerHTML = '<span class="' + (total < 0 ? 'down' : 'up') + '">' + rp(total) + '</span>';
      };
      const saring = () => {
        let n = 0; trs.forEach((tr) => { const ok = (!st.kat || tr.dataset.kt === st.kat) && (!st.q || tr.dataset.b.toLowerCase().includes(st.q)); tr.classList.toggle('hidden', !ok); if (ok) n++; });
        $('#soKosong', m.el).classList.toggle('hidden', !!n);
        const dii = r.diisi || {}, di = st.kat ? dii[st.kat] : null;
        $('#soDi', m.el).innerHTML = di ? 'Terakhir diisi <b>' + esc(di.oleh) + '</b> · ' + esc(di.waktu.slice(8, 10) + '/' + di.waktu.slice(5, 7) + ' ' + di.waktu.slice(11)) : !st.kat && Object.keys(dii).length ? 'Sudah diisi: ' + Object.entries(dii).map(([k, v]) => esc(k) + ' (' + esc(v.oleh) + ')').join(', ') : '';
        const nl = $('#soNL', m.el); if (nl) nl.textContent = 'Nilai selisih' + (st.kat ? ' ' + st.kat : '');
        kat = st.kat; calc();
      };
      $('#soBody', m.el).oninput = (e) => { if (e.target.matches('[data-op],[data-awal]')) calc(); };
      pasangBar(m.el, st, 'opname', saring); saring();
      $('#soSave', m.el).onclick = async (e) => {
        const btn = e.currentTarget, angka = (x) => Number(String(x.value).replace(',', '.'));
        // kategori yang disimpan = kategori yang angkanya diubah; tanpa perubahan = kategori yang sedang dipilih
        const ubah = [...new Set(trs.filter((tr) => $$('[data-op],[data-awal]', tr).some((x) => x.value !== x.defaultValue)).map((tr) => tr.dataset.kt))];
        const target = ubah.length ? (ubah.length > 3 ? [''] : ubah) : [st.kat];
        const paket = target.map((k) => {
          const values = {}, awal = {};
          trs.filter((tr) => !k || tr.dataset.kt === k).forEach((tr) => { const v = $('[data-op]', tr); if (v.value !== '') values[tr.dataset.b] = angka(v); const a = $('[data-awal]', tr); if (a && a.value !== '') awal[tr.dataset.b] = angka(a); });
          return { periode, values, awal, kategori: k };
        });
        if (!paket.some((x) => Object.keys(x.values).length)) return toast('Isi minimal satu hasil opname', 'err');
        busy(btn, true, 'Menyimpan…');
        try {
          let nilai = 0, ada = false;
          for (const pk of paket) { const x = await api('saveOpname', pk); if (x.nilaiSelisih != null) { ada = true; nilai += x.nilaiSelisih; } }
          toast('Opname' + (target.length === 1 && target[0] ? ' ' + target[0] : '') + ' tersimpan' + (ada ? ' · nilai selisih ' + rp(nilai) : ''), 'ok', 4000); m.close();
        } catch (ex) { busy(btn, false); toast(ex.message, 'err', 4500); }
      };
      };
      // data baru dari server hanya ditampilkan bila belum ada angka yang diketik
      const diketik = () => $$('[data-op],[data-awal]', m.el).some((x) => x.value !== x.defaultValue);
      show(await apiCached('stock', { periode }, (v) => { if (document.body.contains(m.el) && !diketik()) show(v); }, m.el));
    } catch (e) { $('#soBody', m.el).innerHTML = errBox(e, () => { m.close(); openStock(periode, kat); }); }
  }
  /* v4.5: isian opname yang diisi ulang (terlihat owner) */
  const ulangHTML = (l) => l && l.length > 1 ? '<div class="ulang">✎ diisi ' + l.length + '×: ' + l.map((x) => esc(x.isian) + ' <span class="faint">(' + esc(namaPendek(x.oleh)) + ' ' + esc(String(x.waktu).slice(8, 10) + '/' + String(x.waktu).slice(5, 7) + ' ' + String(x.waktu).slice(11)) + ')</span>').join(' → ') + '</div>' : '';
  const namaPendek = (o) => String(o || '').replace(/^Kasir - /, '');
  /* Nama mirip ("Sirup karamel" ≈ "Sirup Caramel") — aturan sama dengan server */
  const namaKunci = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '').replace(/ph/g, 'f').replace(/ck/g, 'k').replace(/c/g, 'k').replace(/q/g, 'k').replace(/x/g, 'ks').replace(/y/g, 'i').replace(/oe/g, 'u').replace(/dj/g, 'j').replace(/(.)\1+/g, '$1');
  function jarakNama(a, b) { if (a === b) return 0; let p = Array.from({ length: b.length + 1 }, (_, j) => j); for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[b.length]; }
  // sama dengan server: sinonim disamakan, kata umum dibuang ("Creamer" = "Krimer", "Hazelnut" = "Sirup Hazelnut", "Gula" ⊂ "Gula Pasir")
  const SINONIM = { creamer: 'krimer', kreamer: 'krimer', krimmer: 'krimer', cokelat: 'coklat', chocolate: 'coklat', choco: 'coklat', vanilla: 'vanila', karamel: 'caramel', milk: 'susu', tea: 'teh', sugar: 'gula', lemonade: 'lemon', strawberry: 'stroberi', straw: 'sedotan' };
  const KATA_UMUM = { sirup: 1, syrup: 1, sirop: 1, syrop: 1, bubuk: 1, powder: 1, saus: 1, sauce: 1, bahan: 1, gram: 1, ml: 1, kg: 1, liter: 1, pcs: 1 };
  function kataBahan(t) {
    const w = String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter((x) => x && !/^\d+(g|gr|gram|ml|kg|l|liter|pcs)?$/.test(x)), inti = w.filter((x) => !KATA_UMUM[x]);
    return (inti.length ? inti : w).map((x) => SINONIM[x] || x);
  }
  function kataMirip(a, b) {
    const x = kataBahan(a), y = kataBahan(b), p = x.length <= y.length ? x : y, q = p === x ? y : x;
    return p.length > 0 && q.length - p.length <= 2 && p.join('').length >= 3 && q[0] === p[0] && p.every((k) => q.includes(k));
  }
  function namaMirip(a, b) {
    const x = namaKunci(a), y = namaKunci(b); if (!x || !y) return false; if (x === y || kataMirip(a, b)) return true;
    const L = Math.max(x.length, y.length); if (L >= 5 && jarakNama(x, y) <= Math.max(1, Math.floor(L * 0.15))) return true;
    const p = x.length < y.length ? x : y, q = p === x ? y : x; return p.length >= 6 && q.indexOf(p) >= 0 && q.length - p.length <= 4;
  }
  const bahanMirip = (nama) => (S.master.bahan || []).filter((b) => b.nama.toLowerCase() !== String(nama).trim().toLowerCase() && namaMirip(nama, b.nama));

  /* v4.4 — bahan yang sudah dibeli atau ada di Stok Opname tetapi belum terdaftar di Master Bahan */
  const bisaGabung = () => S.role === 'owner' && !!(S.master.fitur && S.master.fitur.gabung);
  const belumList = () => (bisaGabung() && S.master.bahanBelum) || [];
  const belumCari = (nama) => { const k = String(nama).trim().toLowerCase(); return belumList().find((b) => b.nama.toLowerCase() === k); };
  const samaSat = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
  const satKecil = (u) => { const k = String(u || '').trim().toLowerCase(); return /^(kg|kilo|kilogram)$/.test(k) ? 'Gram' : /^(l|lt|ltr|liter)$/.test(k) ? 'ML' : /^(gr|g)$/.test(k) ? 'Gram' : String(u || '').trim(); };
  function faktorUmum(dari, ke) {   // konversi yang sudah pasti, supaya tidak perlu diketik
    const jenis = (u) => { const k = String(u || '').trim().toLowerCase(); return /^(kg|kilo|kilogram)$/.test(k) ? ['b', 1000] : /^(g|gr|gram)$/.test(k) ? ['b', 1] : /^(l|lt|ltr|liter)$/.test(k) ? ['v', 1000] : /^(ml|mili|mililiter)$/.test(k) ? ['v', 1] : /^(pcs|pc|buah|biji|unit)$/.test(k) ? ['p', 1] : null; };
    const a = jenis(dari), b = jenis(ke); return a && b && a[0] === b[0] ? String(a[1] / b[1]).replace('.', ',') : '';
  }
  const angkaKoma = (v) => Number(String(v == null ? '' : v).replace(',', '.')) || 0;
  function openBelum(list, done) {
    const baruSrv = bisaGabung();
    // bahan dari opname tanpa nama mirip langsung bertanda "Tambahkan"; yang berasal dari belanja menunggu dipilih (bisa saja galon, gas, dsb.)
    const st = list.map((b) => ({ mode: (b.mirip && b.mirip.length) || (b.beli && list.length > 1) ? '' : 'baru', satuan: satKecil(b.satuan), kategori: '', harga: '', ke: '', konv: {} }));
    const katList = [...new Set(['Kopi', 'Susu', 'Sirup', 'Pemanis', 'Bubuk', 'Kemasan', 'Lainnya'].concat((S.master.bahan || []).map((b) => b.kategori).filter(Boolean)))];
    const adaBeli = list.some((b) => b.beli);
    const m = openSheet('<h3>Bahan belum terdaftar</h3><p class="faint" style="font-size:12.5px;margin-top:-6px">Bahan ini ada di ' + (adaBeli ? 'catatan belanja atau ' : '') + 'sheet Stok Opname tetapi belum terdaftar, jadi belum muncul di stok & resep. Pilih yang ingin didaftarkan; yang tidak dipilih tidak berubah.' + (adaBeli ? ' Belanja bahan yang didaftarkan pindah dari biaya langsung ke stok, jadi laba bulan itu bisa berubah.' : '') + '</p>' +
      '<datalist id="blKat">' + katList.map((k) => '<option value="' + esc(k) + '">').join('') + '</datalist><datalist id="blSat">' + ['Gram', 'ML', 'Pcs'].map((k) => '<option value="' + k + '">').join('') + '</datalist><div id="blBody"></div>' +
      '<div class="ld-bot"><button class="btn btn-primary" id="blSave">Simpan</button></div>', { guard: true });
    const body = $('#blBody', m.el);
    const sync = () => $$('.bl-item', body).forEach((c) => { const x = st[+c.dataset.i]; $$('[data-f]', c).forEach((f) => { x[f.dataset.f] = f.value; }); $$('[data-kv]', c).forEach((f) => { x.konv[f.dataset.kv] = f.value; }); });
    const satTujuan = (i) => {
      const x = st[i]; if (x.mode === 'baru') return String(x.satuan).trim();
      const ke = x.mode === 'lain' ? x.ke : x.mode.slice(7), b = (S.master.bahan || []).find((y) => y.nama === ke), t = list.findIndex((y) => y.nama === ke);
      return b ? b.satuan : t >= 0 ? String(st[t].satuan).trim() : '';
    };
    const konvRows = (i) => {
      const b = list[i], x = st[i], ke = satTujuan(i); if (!baruSrv || !ke) return '';
      return (b.satuanBeli || []).filter((u) => !samaSat(u, ke)).map((u) => { if (x.konv[u] == null || x.konv[u] === '') x.konv[u] = faktorUmum(u, ke); return '<div class="bl-kv"><span>1 ' + esc(u || 'satuan') + ' =</span><input class="input sm num" data-kv="' + esc(u) + '" inputmode="decimal" value="' + esc(x.konv[u]) + '" placeholder="berapa"><span>' + esc(ke) + '</span></div>'; }).join('');
    };
    const draw = () => {
      body.innerHTML = list.map((b, i) => {
        const x = st[i], pilih = (v, l, cls) => '<button class="bl-opt' + (x.mode === v ? ' on' : '') + (cls ? ' ' + cls : '') + '" data-i="' + i + '" data-mode="' + esc(v) + '">' + l + '</button>', tk = b.terakhir;
        const asal = [b.beli ? 'dibeli ' + b.beli + '× · ' + rp(b.nominal) : '', b.periode ? 'opname ' + esc(b.periode) : ''].filter(Boolean).join(' · ');
        return '<div class="card bl-item' + (x.mode === '' && (b.mirip || []).length ? ' need' : '') + '" data-i="' + i + '"><b>' + esc(b.nama) + '</b><div class="faint" style="font-size:12px">' + asal + (tk ? '<br>terakhir ' + num(tk.jumlah) + ' ' + esc(tk.satuan) + ' seharga ' + rp(tk.keluar) : b.satuan ? ' · ' + esc(b.satuan) : '') + '</div>' +
          ((b.mirip || []).length ? '<div class="bl-q">🤔 Apakah maksud Anda ' + b.mirip.map((mm) => '<b>' + esc(mm.nama) + '</b>' + (mm.terdaftar ? '' : ' <span class="faint">(juga belum terdaftar)</span>')).join(' atau ') + '?</div>' : '') +
          '<div class="bl-opts">' + (b.mirip || []).map((mm) => pilih('gabung:' + mm.nama, 'Ya, sama dengan ' + esc(mm.nama))).join('') + pilih('baru', (b.mirip || []).length ? 'Bukan, bahan baru' : 'Tambahkan') + (baruSrv ? pilih('lain', 'Sama dengan bahan lain…') + pilih('bukan', 'Bukan bahan resep', 'skip') : '') + '</div>' +
          (x.mode === 'lain' ? '<select class="input sm" data-f="ke" style="margin-top:8px" aria-label="Sama dengan">' + optHTML([['', 'Pilih bahan…']].concat((S.master.bahan || []).map((y) => y.nama).sort(abjad).map((y) => [y, y])), x.ke) + '</select>' : '') +
          (x.mode === 'baru' ? '<div class="row2" style="margin-top:8px"><input class="input sm" data-f="satuan" data-list="blSat" value="' + esc(x.satuan) + '" placeholder="Satuan (Gram/ML/Pcs)" autocomplete="off"><input class="input sm" data-f="kategori" data-list="blKat" value="' + esc(x.kategori) + '" placeholder="Kategori" autocomplete="off"></div>' + (b.beli && baruSrv ? '<div class="faint" style="font-size:12px;margin-top:6px">Harga diambil otomatis dari belanja terakhir.</div>' : '<input class="input sm" data-f="harga" inputmode="numeric" value="' + esc(x.harga) + '" placeholder="Harga per satuan (Rp, boleh diisi nanti)" style="margin-top:6px">') : '') +
          (x.mode && x.mode !== 'bukan' ? '<div data-kvs>' + konvRows(i) + '</div>' : '') +
          (x.mode === 'bukan' ? '<div class="faint" style="font-size:12px;margin-top:6px">Tetap dicatat sebagai biaya dan tidak ditanyakan lagi.</div>' : '') +
          (x.mode.indexOf('gabung:') === 0 ? '<div class="faint" style="font-size:12px;margin-top:6px">Baris opname & riwayat belanja bernama "' + esc(b.nama) + '" akan diganti menjadi "' + esc(x.mode.slice(7)) + '".</div>' : '') + '</div>';
      }).join('');
      const n = st.filter((x) => x.mode).length; $('#blSave', m.el).textContent = n ? 'Simpan ' + n + ' bahan' : 'Simpan';
    };
    body.onclick = (e) => { const o = e.target.closest('[data-mode]'); if (!o) return; sync(); const x = st[+o.dataset.i]; x.mode = x.mode === o.dataset.mode ? '' : o.dataset.mode; m.kotor(); draw(); };
    const ubahSat = (e) => { if (!['satuan', 'ke'].includes(e.target.dataset.f)) return; const c = e.target.closest('.bl-item'), k = $('[data-kvs]', c), i = +c.dataset.i, dulu = satTujuan(i); sync(); if (satTujuan(i) === dulu) return; st[i].konv = {}; if (k) k.innerHTML = konvRows(i); };
    body.addEventListener('change', ubahSat); body.addEventListener('input', ubahSat);
    draw();
    $('#blSave', m.el).onclick = async (e) => {
      sync();
      const tolak = (i, msg) => { const c = $$('.bl-item', body)[i]; c.scrollIntoView({ block: 'center' }); fxRestart(c, 'shake'); toast(msg, 'err', 4500); };
      const items = [];
      for (let i = 0; i < list.length; i++) {
        const x = st[i], nm = list[i].nama; if (!x.mode) continue;
        if (x.mode === 'bukan') { items.push({ nama: nm, bukan: true }); continue; }
        const it = { nama: nm, konversi: {} };
        if (x.mode === 'baru') { if (!String(x.satuan).trim()) return tolak(i, 'Isi satuan untuk ' + nm); Object.assign(it, { satuan: x.satuan.trim(), kategori: x.kategori.trim(), harga: +digits(x.harga) }); }
        else {
          const ke = x.mode === 'lain' ? x.ke : x.mode.slice(7); if (!ke) return tolak(i, 'Pilih bahan yang sama dengan ' + nm);
          const tj = list.findIndex((b) => b.nama === ke);
          if (tj >= 0 && st[tj].mode !== 'baru') return tolak(tj, '"' + ke + '" belum ditambahkan. Pilih "Tambahkan" untuk ' + ke + ' dulu.');
          it.gabungKe = ke;
        }
        const ke = satTujuan(i);
        for (const u of (baruSrv ? list[i].satuanBeli || [] : [])) if (!samaSat(u, ke)) { const f = angkaKoma(x.konv[u]); if (!(f > 0)) return tolak(i, 'Isi konversi ' + (u || 'satuan') + ' ke ' + ke + ' untuk ' + nm); it.konversi[u] = f; }
        items.push(it);
      }
      if (!items.length) return toast('Pilih minimal satu bahan', 'err');
      busy(e.currentTarget, true, 'Menyimpan…');
      try {
        const r = await api('tambahBahan', { items });
        S.master.bahan = r.bahan; if (r.bahanBelum) S.master.bahanBelum = r.bahanBelum; LS.set('master', S.master); invalidate(); S.cache = {}; S.perluGambar = true; reloadMaster();
        toast([r.tambah ? r.tambah + ' bahan ditambahkan' : '', r.gabung ? r.gabung + ' nama digabung' : '', r.bukan ? r.bukan + ' ditandai bukan bahan resep' : ''].filter(Boolean).join(' · '), 'ok', 4000);
        m.close(); if (done) setTimeout(done, 240);
      } catch (ex) { busy(e.currentTarget, false); toast(ex.message, 'err', 4500); }
    };
  }
  /* v4.4 — gabungkan dua bahan yang sama-sama sudah terdaftar */
  function openGabung(stok, done) {
    const B = (S.master.bahan || []).slice().sort((a, b) => abjad(a.nama, b.nama)), by = Object.fromEntries(B.map((b) => [b.nama, b])), sk = Object.fromEntries((stok || []).map((x) => [x.bahan, x.stok]));
    const pas = []; B.forEach((a, i) => B.slice(i + 1).forEach((b) => { const n1 = a.nama.replace(/\D/g, ''), n2 = b.nama.replace(/\D/g, ''); if (namaMirip(a.nama, b.nama) && !(n1 && n2 && n1 !== n2)) pas.push([a.nama, b.nama]); }));
    const opsi = (v) => optHTML([['', 'Pilih bahan…']].concat(B.map((b) => [b.nama, b.nama])), v);
    const m = openSheet('<h3>Gabungkan bahan dobel</h3><p class="faint" style="font-size:12.5px;margin-top:-6px">Untuk bahan yang sama tetapi terdaftar dengan dua nama. Belanja, stok, opname & resepnya disatukan, lalu nama pertama hilang.</p>' +
      (pas.length ? '<div class="alert" style="display:block;margin-bottom:12px"><b>Namanya mirip:</b><div class="bl-opts">' + pas.slice(0, 8).map((x) => '<button class="bl-opt" data-a="' + esc(x[0]) + '" data-b="' + esc(x[1]) + '">' + esc(x[0]) + ' / ' + esc(x[1]) + '</button>').join('') + '</div><div class="faint" style="font-size:12px;margin-top:8px">Belum tentu dobel. Bila memang barang berbeda, biarkan.</div></div>' : '') +
      '<div class="field"><label>Nama yang dihilangkan</label><select class="input" id="gbA">' + opsi('') + '</select></div><div class="field"><label>Digabung ke</label><select class="input" id="gbB">' + opsi('') + '</select></div><div id="gbI"></div>' +
      '<div class="ld-bot"><button class="btn btn-primary" id="gbOk">Gabungkan</button></div>');
    const A = $('#gbA', m.el), C2 = $('#gbB', m.el);
    const draw = () => {
      const a = by[A.value], b = by[C2.value], kv = a && b && !samaSat(a.satuan, b.satuan);
      $('#gbI', m.el).innerHTML = (kv ? '<div class="bl-kv" style="margin-bottom:12px"><span>1 ' + esc(a.satuan) + ' =</span><input class="input sm num" id="gbF" inputmode="decimal" placeholder="berapa" value="' + faktorUmum(a.satuan, b.satuan) + '"><span>' + esc(b.satuan) + '</span></div>' : '') +
        (a || b ? '<div class="card" style="padding:4px 16px">' + [a, b].filter(Boolean).map((x) => line(esc(x.nama), 'stok ' + num(sk[x.nama] || 0) + ' ' + esc(x.satuan) + ' · ' + rp(x.harga))).join('') + '</div>' : '');
    };
    A.onchange = draw; C2.onchange = draw;
    m.el.addEventListener('click', async (e) => {
      const p = e.target.closest('[data-a]'); if (p) { A.value = p.dataset.a; C2.value = p.dataset.b; return draw(); }
      const ok = e.target.closest('#gbOk'); if (!ok) return;
      const a = by[A.value], b = by[C2.value]; if (!a || !b) return toast('Pilih dua bahan', 'err'); if (a === b) return toast('Pilih dua bahan yang berbeda', 'err');
      const F = $('#gbF', m.el), f = F ? angkaKoma(F.value) : 1; if (!(f > 0)) return toast('Isi konversi satuannya', 'err');
      if (!await confirmBox('Gabungkan ' + a.nama + ' ke ' + b.nama + '?', 'Semua belanja, opname & resep ' + a.nama + ' menjadi ' + b.nama + '. Tidak bisa dipisahkan lagi.', 'Ya, gabungkan', true)) return;
      busy(ok, true, 'Menggabungkan…');
      try { const r = await api('gabungBahan', { dari: a.nama, ke: b.nama, faktor: f }); S.master.bahanBelum = r.bahanBelum; terapBahan(r); invalidate(); S.cache = {}; S.perluGambar = true; reloadMaster(); toast('Digabung. Stok ' + r.ke + ' sekarang ' + num(r.stok) + ' ' + r.satuan, 'ok', 4500); m.close(); if (done) done(); }
      catch (ex) { busy(ok, false); toast(ex.message, 'err', 4500); }
    });
  }

  /* v4.2 — kategori bahan baku (untuk opname per kategori) */
  function openBahanKat(done) {
    const bahan = (S.master.bahan || []).slice().sort((a, b) => abjad(a.nama, b.nama)), st = { q: '', kat: '' };
    const saran = [...new Set(['Kopi', 'Susu', 'Sirup', 'Pemanis', 'Bubuk', 'Kemasan', 'Lainnya'].concat(bahan.map((b) => b.kategori).filter(Boolean)))];
    const m = openSheet('<h3>Kategori bahan baku</h3><p class="faint" style="font-size:12.5px;margin-top:-6px">Dipakai untuk stok opname per kategori. Ketik kategori baru atau pilih yang sudah ada.</p>' +
      '<datalist id="bkList">' + saran.map((k) => '<option value="' + esc(k) + '">').join('') + '</datalist>' +
      barDaftar({ ph: 'Cari bahan…', kats: [...new Set(bahan.map((b) => b.kategori || 'Lainnya'))].sort(abjad) }) +
      '<div class="card" style="padding:4px 14px">' + bahan.map((b, i) => '<div class="bk-row" data-r="' + i + '"><span><b>' + esc(b.nama) + '</b><br><span class="faint" style="font-size:11.5px">' + esc(b.satuan) + '</span></span><input class="input sm" data-i="' + i + '" data-list="bkList" value="' + esc(b.kategori || '') + '" placeholder="Lainnya" autocomplete="off"></div>').join('') + '</div>' +
      '<div class="ld-bot"><button class="btn btn-primary" id="bkSave">Simpan kategori</button></div>', { guard: true });
    pasangBar(m.el, st, 'kat', () => $$('[data-r]', m.el).forEach((x) => { const b = bahan[+x.dataset.r]; x.classList.toggle('hidden', !((!st.kat || (b.kategori || 'Lainnya') === st.kat) && (!st.q || b.nama.toLowerCase().includes(st.q)))); }));
    $('#bkSave', m.el).onclick = async (e) => {
      const map = {}; $$('[data-i]', m.el).forEach((x) => { const b = bahan[+x.dataset.i]; if ((b.kategori || '') !== x.value.trim()) map[b.nama] = x.value.trim(); });
      if (!Object.keys(map).length) { m.close(); return done && done(); }
      busy(e.currentTarget, true);
      try { const r = await api('saveBahanKat', { map }); S.master.bahan = r.bahan; LS.set('master', S.master); toast('Kategori tersimpan', 'ok'); m.close(); if (done) setTimeout(done, 240); }
      catch (ex) { busy(e.currentTarget, false); toast(ex.message, 'err', 4500); }
    };
  }

  /* v4.2 — Aset & inventaris: daftar (owner), hitung per kategori (owner/kasir), kondisi & riwayat */
  async function openAset(tab) {
    const kasir = S.role === 'kasir';
    let mode = tab || (kasir ? 'hitung' : 'kondisi'), data = null; const st = { q: '', kat: '' };
    if (kasir && mode === 'kondisi') mode = 'hitung';
    // v4.5: kasir hanya menghitung (opname buta); owner punya tab Belanja baru bila server mendukung
    const tabs = kasir ? [['hitung', 'Hitung aset']] : [['kondisi', 'Kondisi'], ['hitung', 'Hitung']].concat(S.master.fitur45 ? [['belanja', 'Belanja']] : []).concat([['daftar', 'Daftar'], ['riwayat', 'Riwayat']]);
    const m = openSheet('<h3>Aset & inventaris</h3>' + (tabs.length > 1 ? '<div class="seg" id="asTab" style="margin-bottom:12px">' + tabs.map(([k, l]) => '<button data-at="' + k + '">' + l + '</button>').join('') + '</div>' : '') + '<div id="asBody">' + skeleton(2) + '</div>', { guard: true });
    const body = $('#asBody', m.el);
    const bar = () => barDaftar({ q: st.q, ph: 'Cari aset…', kat: st.kat, kats: data.kategori });
    const list = () => data.items.slice().sort((a, b) => abjad(a.nama, b.nama));
    const lolos = (a) => (!st.kat || a.kategori === st.kat) && (!st.q || a.nama.toLowerCase().includes(st.q));
    const saring = () => { let n = 0; $$('[data-ai]', body).forEach((x) => { const ok = x.dataset.ai === '' || lolos(data.items.find((a) => a.id === x.dataset.ai) || { nama: '', kategori: st.kat }); x.classList.toggle('hidden', !ok); if (ok) n++; }); const k = $('#asKosong', body); if (k) k.classList.toggle('hidden', !!n); const t = $('#asNilai', body); if (t) t.textContent = rp(data.items.filter(lolos).reduce((s0, a) => s0 + a.baik * (a.nilai || 0), 0)); };
    const siap = () => { pasangBar(body, st, 'aset', saring); saring(); };
    const draw = () => {
      $$('#asTab button', m.el).forEach((b) => { b.classList.toggle('on', b.dataset.at === mode); if (b.dataset.at === 'belanja' && data && data.belum) b.textContent = 'Belanja' + (data.belum.length ? ' (' + data.belum.length + ')' : ''); });
      if (!data) return;
      if (mode === 'belanja') return drawBelanja();
      if (!data.items.length && mode !== 'daftar') { body.innerHTML = '<div class="empty"><div class="e">🪑</div><b>Belum ada daftar aset</b><br>' + (kasir ? 'Owner perlu mengisi daftar aset dulu.' : 'Isi dulu di tab Daftar aset: nama, kategori & jumlah awal.') + '</div>'; return; }
      if (mode === 'kondisi') {
        body.innerHTML = bar() + '<div class="card" style="padding:2px 14px">' + list().map((a) => '<div class="as-row" data-ai="' + esc(a.id) + '"><span><b>' + esc(a.nama) + '</b>' + (a.habis ? ' <span class="pill habis">hampir habis</span>' : '') + '<br><span class="faint" style="font-size:11.5px">' + esc(a.kategori) + (a.jenis === 'Perlengkapan' ? ' · habis pakai' : '') + (a.terakhir ? ' · dihitung ' + esc(namaPendek(a.terakhir.oleh)) + ', ' + esc(dayLabel(a.terakhir.tanggal)) : ' · belum pernah dihitung') + (a.dibeli ? ' · +' + a.dibeli + ' dibeli sesudahnya' : '') + '</span>' + ulangHTML((data.ulang || {})[a.nama]) + '</span>' +
          (a.jenis === 'Perlengkapan' ? '<span class="as-k"><b class="' + (a.habis ? 'down' : 'up') + '">' + num(a.baik) + '</b> ' + esc(a.satuan) + (a.minimum ? '<br><span class="faint">min. ' + num(a.minimum) + '</span>' : '') + (a.bulan && a.bulan.pakai != null ? '<br><span class="faint">terpakai bulan ini ' + num(a.bulan.pakai) + (a.nilai ? ' · ' + rp(a.bulan.pakai * a.nilai) : '') + '</span>' : '') + '</span>'
            : '<span class="as-k"><b class="up">' + a.baik + '</b> baik' + (a.rusak ? ' · <b class="down">' + a.rusak + '</b> rusak' : '') + (a.hilang ? ' · <b class="down">' + a.hilang + '</b> hilang' : '') + '</span>') + '</div>').join('') + '<div class="empty hidden" id="asKosong">Aset tidak ditemukan</div></div>' +
          (!kasir ? '<div class="card" style="margin-top:12px;display:flex;justify-content:space-between"><span>Nilai aset (kondisi baik)</span><b class="num" id="asNilai"></b></div>' : '');
        siap();
      } else if (mode === 'hitung') {
        const buta = !!data.buta, v = (x) => (buta || x == null ? '' : x);
        body.innerHTML = bar() + '<p class="faint" style="font-size:12.5px;margin:0 2px 8px">' + (buta ? 'Hitung fisik lalu isi jumlahnya. Barang yang belum dihitung biarkan kosong.' : 'Hitung fisik lalu isi jumlah per kondisi. Angka awal = hasil hitung terakhir.') + '</p>' +
          list().map((a) => '<div class="card as-h" data-ai="' + esc(a.id) + '" data-id="' + esc(a.id) + '" data-j="' + esc(a.jenis || 'Aset') + '"><div style="display:flex;justify-content:space-between;gap:8px"><b>' + esc(a.nama) + '</b><span class="faint" style="font-size:12px">' + (buta ? (a.dihitung ? '✓ dihitung ' + esc(dayLabel(a.dihitung)) : esc(a.satuan)) : 'tercatat ' + a.jumlah + ' ' + esc(a.satuan)) + '</span></div>' +
            (a.jenis === 'Perlengkapan' ? '<div class="as-in one"><label>Sisa (' + esc(a.satuan) + ')<input inputmode="decimal" data-f="baik" value="' + v(a.baik) + '" placeholder="' + (buta ? '—' : '') + '"></label></div>'
              : '<div class="as-in"><label>Baik<input inputmode="numeric" data-f="baik" value="' + v(a.baik) + '" placeholder="' + (buta ? '—' : '') + '"></label><label>Rusak<input inputmode="numeric" data-f="rusak" value="' + v(a.rusak) + '" placeholder="' + (buta ? '—' : '') + '"></label><label>Hilang<input inputmode="numeric" data-f="hilang" value="' + v(a.hilang) + '" placeholder="' + (buta ? '—' : '') + '"></label></div>') +
            '<input class="input sm" data-f="catatan" placeholder="Catatan (mis. kaki patah)" maxlength="120"></div>').join('') +
          '<div class="empty hidden" id="asKosong">Aset tidak ditemukan</div><div class="ld-bot"><button class="btn btn-primary" id="asSave">Simpan hasil hitung</button></div>';
        siap();
        $('#asSave', body).onclick = async (e) => {
          const diubah = (c) => $$('[data-f]', c).some((x) => x.value !== x.defaultValue), ktB = Object.fromEntries(data.items.map((a) => [a.id, a.kategori]));
          const isi = (c, f) => { const x = $('[data-f=' + f + ']', c); return x && x.value.trim() !== '' ? Number(x.value.replace(',', '.')) || 0 : ''; };
          const items = $$('.as-h', body).filter((c) => (buta ? ['baik', 'rusak', 'hilang'].some((f) => isi(c, f) !== '') : !st.kat || ktB[c.dataset.id] === st.kat || diubah(c)))
            .map((c) => { const o = { id: c.dataset.id, baik: isi(c, 'baik'), rusak: isi(c, 'rusak'), hilang: isi(c, 'hilang'), catatan: $('[data-f=catatan]', c).value.trim() }; if (!buta) ['baik', 'rusak', 'hilang'].forEach((f) => { if (o[f] === '') o[f] = 0; }); return o; });
          if (!items.length) return toast('Isi minimal satu hasil hitung', 'err');
          busy(e.currentTarget, true, 'Menyimpan…');
          try {
            const r = await api('opnameAset', { items });
            if (!kasir) { S.master.asetMasalah = r.masalah; LS.set('master', S.master); }
            m.bersih(); toast('Hasil hitung ' + r.jumlah + ' barang tersimpan', 'ok');
            if (kasir) return m.close();
            await load(); mode = 'kondisi'; draw();
          } catch (ex) { busy(e.currentTarget, false); toast(ex.message, 'err', 4500); }
        };
      } else if (mode === 'daftar') {
        const rows = list().map((a) => Object.assign({}, a));
        const drawD = () => {
          body.innerHTML = '<datalist id="asKatList">' + [...new Set(['Furnitur', 'Peralatan', 'Elektronik', 'ATK', 'Kebersihan', 'Perlengkapan saji'].concat(data.kategori))].map((k) => '<option value="' + esc(k) + '">').join('') + '</datalist>' + bar() +
            rows.map((a, i) => '<div class="card as-d" data-ai="' + esc(a.id || '') + '" data-i="' + i + '"><div class="row2"><input class="input sm" data-f="nama" value="' + esc(a.nama || '') + '" placeholder="Nama aset (mis. Kursi)"><input class="input sm" data-f="kategori" data-list="asKatList" value="' + esc(a.kategori || '') + '" placeholder="Kategori" autocomplete="off"></div>' +
              '<div class="row2" style="margin-top:6px"><input class="input sm" data-f="awal" inputmode="numeric" value="' + (a.awal != null ? a.awal : '') + '" placeholder="Jumlah awal"><input class="input sm" data-f="nilai" inputmode="numeric" value="' + (a.nilai ? fmtDigits(a.nilai) : '') + '" placeholder="Nilai per unit (Rp)"></div>' +
              (S.master.fitur45 ? '<div class="row2" style="margin-top:6px"><select class="input sm" data-f="jenis"><option value="Aset"' + (a.jenis !== 'Perlengkapan' ? ' selected' : '') + '>Aset (kondisi)</option><option value="Perlengkapan"' + (a.jenis === 'Perlengkapan' ? ' selected' : '') + '>Habis pakai (sisa)</option></select>' +
                '<input class="input sm" data-f="minimum" inputmode="numeric" value="' + (a.minimum || '') + '" placeholder="Batas minimum"' + (a.jenis === 'Perlengkapan' ? '' : ' disabled') + '></div><div class="row2" style="margin-top:6px"><input class="input sm" data-f="satuan" value="' + esc(a.satuan || '') + '" placeholder="Satuan (Unit, Rim, Roll, Pack)"><span></span></div>' : '') +
              '<button class="link" data-del="' + i + '" style="color:var(--red);margin-top:6px;background:none;border:0;padding:4px 0">Hapus dari daftar</button></div>').join('') +
            '<button class="btn btn-ghost" id="asAdd">+ Tambah aset</button><div class="ld-bot"><button class="btn btn-primary" id="asSaveD">Simpan daftar aset</button></div>';
          siap();
          body.onchange = (e) => { if (e.target.dataset.f === 'jenis') { const mn = $('[data-f=minimum]', e.target.closest('.as-d')); mn.disabled = e.target.value !== 'Perlengkapan'; if (mn.disabled) mn.value = ''; } };
          $('#asAdd', body).onclick = () => { sync(); rows.push({ nama: '', kategori: st.kat || '', awal: '', nilai: 0 }); m.kotor(); drawD(); const c = $$('.as-d', body).pop(); if (c) { c.scrollIntoView({ block: 'center' }); $('input', c).focus(); } };
          $$('[data-del]', body).forEach((b) => { b.onclick = async () => {
            sync(); const i = +b.dataset.del, a = rows[i];
            if (a.id) {
              if (!await confirmBox('Hapus ' + a.nama + '?', a.nama + ' (' + a.jumlah + ' ' + (a.satuan || 'unit') + ') hilang dari daftar aset. Riwayat hitungnya tetap tersimpan.', 'Ya, hapus', true)) return;
              busy(b, true);
              // langsung dihapus di server; perubahan lain yang belum disimpan tetap ada di layar
              try { data = await api('saveAset', { items: data.items.filter((x) => x.id !== a.id).map((x) => ({ id: x.id, nama: x.nama, kategori: x.kategori, awal: x.awal, satuan: x.satuan, nilai: x.nilai, jenis: x.jenis, minimum: x.minimum })) }); if (!data.kategori) data.kategori = []; toast(a.nama + ' dihapus', 'ok'); }
              catch (ex) { busy(b, false); return toast(ex.message, 'err', 4500); }
            }
            rows.splice(rows.indexOf(a), 1); drawD();
          }; });
          $('#asSaveD', body).onclick = async (e) => {
            sync();
            const items = rows.filter((a) => a.nama.trim()).map((a) => Object.assign({ id: a.id, nama: a.nama.trim(), kategori: a.kategori.trim(), awal: +digits(String(a.awal)), satuan: String(a.satuan || '').trim() || 'Unit', nilai: +digits(String(a.nilai || 0)) },
              S.master.fitur45 ? { jenis: a.jenis || 'Aset', minimum: a.jenis === 'Perlengkapan' ? +digits(String(a.minimum || 0)) : 0 } : {}));
            busy(e.currentTarget, true, 'Menyimpan…');
            try { data = await api('saveAset', { items }); if (!data.kategori) data.kategori = []; m.bersih(); toast('Daftar aset tersimpan', 'ok'); mode = 'kondisi'; draw(); }
            catch (ex) { busy(e.currentTarget, false); toast(ex.message, 'err', 4500); }
          };
        };
        const sync = () => $$('.as-d', body).forEach((c) => { const a = rows[+c.dataset.i]; $$('[data-f]', c).forEach((x) => { a[x.dataset.f] = x.value; }); });
        if (!rows.length) rows.push({ nama: '', kategori: '', awal: '', nilai: 0 });
        drawD();
      } else {
        const rw = data.riwayat || [];
        body.innerHTML = rw.length ? '<div class="card" style="padding:2px 14px">' + rw.map((o) => '<div class="as-row"><span><b>' + esc(o.nama) + '</b><br><span class="faint" style="font-size:11.5px">' + esc(o.oleh) + ' · ' + esc(o.waktu.slice(8, 10) + '/' + o.waktu.slice(5, 7) + ' ' + o.waktu.slice(11)) + (o.catatan ? ' · ' + esc(o.catatan) : '') + '</span></span>' +
          '<span class="as-k">' + o.baik + ' baik' + (o.rusak ? ' · <b class="down">' + o.rusak + ' rusak</b>' : '') + (o.hilang ? ' · <b class="down">' + o.hilang + ' hilang</b>' : '') + (o.baik + o.rusak !== o.sebelum ? '<br><span class="faint">sebelumnya ' + o.sebelum + '</span>' : '') + '</span></div>').join('') + '</div>' : '<div class="empty">Belum ada riwayat hitung aset</div>';
        const mk = data.masuk || [];
        if (mk.length) body.insertAdjacentHTML('beforeend', '<div class="section-title"><h2>Masuk dari belanja</h2></div><div class="card" style="padding:2px 14px">' + mk.map((x) => '<div class="as-row"><span><b>' + esc(x.nama) + '</b><br><span class="faint" style="font-size:11.5px">' + esc(shortDate(x.tanggal)) + ' · ' + esc(x.item) + ' · ' + esc(namaPendek(x.oleh)) + '</span></span><span class="as-k up">+' + num(x.jumlah) + (x.nilai ? '<br><span class="faint">' + rp(x.nilai) + '/unit</span>' : '') + '</span></div>').join('') + '</div>');
      }
    };
    // v4.5: belanja (kas kecil kasir & pengeluaran lain) yang belum dimasukkan ke aset
    let blMode = 'kk';
    const drawBelanja = () => {
      const L = (data.belum || []).filter((b) => blMode === 'semua' || b.kasKecil);
      body.innerHTML = '<p class="faint" style="font-size:12.5px;margin:0 2px 8px">Belanja 60 hari terakhir yang belum masuk Aset & inventaris (selain bahan baku). Masukkan bila barangnya perlu dihitung, abaikan bila tidak.</p>' +
        '<div class="chips" style="margin-bottom:10px"><button class="chip' + (blMode === 'kk' ? ' on' : '') + '" data-bm="kk">Kas kecil kasir</button><button class="chip' + (blMode === 'semua' ? ' on' : '') + '" data-bm="semua">Semua belanja</button></div>' +
        (L.length ? '<div class="card" style="padding:2px 14px">' + L.map((b) => '<div class="as-row"><span style="min-width:0"><b>' + esc(b.nama) + '</b><br><span class="faint" style="font-size:11.5px">' + esc(shortDate(b.tanggal)) + ' · ' + num(b.jumlah || 1) + ' ' + esc(b.satuan || '') + ' · ' + rp(b.nominal) + ' · ' + esc(b.cc) + (b.kasKecil ? ' · ' + esc(namaPendek(b.oleh)) : '') + '</span></span>' +
          '<span style="display:flex;gap:6px;flex:none"><button class="btn btn-sm btn-primary" data-bin="' + esc(b.id) + '" style="width:auto;padding:0 12px">Masukkan</button><button class="btn btn-sm btn-ghost" data-bab="' + esc(b.id) + '" style="width:auto;padding:0 10px" aria-label="Abaikan">✕</button></span></div>').join('') + '</div>' : '<div class="empty">Tidak ada belanja yang menunggu</div>');
      body.onclick = async (e) => {
        const bm = e.target.closest('[data-bm]'); if (bm) { blMode = bm.dataset.bm; return drawBelanja(); }
        const ab = e.target.closest('[data-bab]');
        if (ab) { busy(ab, true); try { await api('asetAbaikan', { trxId: ab.dataset.bab }); data.belum = data.belum.filter((x) => x.id !== ab.dataset.bab); swrClear(); draw(); } catch (ex) { busy(ab, false); toast(ex.message, 'err'); } return; }
        const bi = e.target.closest('[data-bin]'); if (!bi) return;
        const b = data.belum.find((x) => x.id === bi.dataset.bin);
        pilihAset({ nama: b.nama, jumlah: b.jumlah || 1, satuan: b.satuan }, data.items, async (x) => {
          const r = await api('asetMasuk', Object.assign({ trxId: b.id }, x));
          data = r; if (!data.kategori) data.kategori = []; swrClear(); S.master.asetMasalah = asetMasalahDari(data); LS.set('master', S.master);
          toast(r.masukkan.nama + ' +' + num(r.masukkan.jumlah) + ' masuk aset', 'ok'); draw();
        });
      };
    };
    const load = async (cepat) => {
      data = await (cepat ? apiCached('asetList', {}, (v, basi) => { data = v; if (!data.kategori) data.kategori = []; if (document.body.contains(m.el) && (basi || mode === 'kondisi' || mode === 'riwayat')) draw(); }, m.el) : api('asetList', {}));
      if (!data.kategori) data.kategori = [];
    };
    m.el.addEventListener('click', (e) => {
      const t = e.target.closest('[data-at]'); if (t) { mode = t.dataset.at; m.el.scrollTop = 0; return draw(); }
    });
    draw();
    try { await load(true); draw(); } catch (e) { body.innerHTML = errBox(e, () => { m.close(); openAset(mode); }); }
  }

  const asetMasalahDari = (d) => { let r = 0, h = 0, x = 0; (d.items || []).forEach((a) => { r += a.rusak || 0; h += a.hilang || 0; if (a.habis) x++; }); return r || h || x ? { rusak: r, hilang: h, habis: x } : null; };
  const asetMasalahTeks = (a) => [a.rusak ? a.rusak + ' rusak' : '', a.hilang ? a.hilang + ' hilang' : '', a.habis ? a.habis + ' hampir habis' : ''].filter(Boolean).join(' · ');
  /* v4.5: pilih barang aset untuk belanja — barang yang sudah ada (cek nama mirip) atau barang baru */
  function pilihAset(o, items, simpan) {
    const mirip = items.filter((a) => a.nama.toLowerCase() === String(o.nama).trim().toLowerCase() || namaMirip(o.nama, a.nama));
    const m = openSheet('<h3>Masukkan ke aset</h3><p class="faint" style="font-size:12.5px;margin-top:-6px">' + esc(o.nama) + ' · ' + num(o.jumlah) + ' ' + esc(o.satuan || '') + '</p>' +
      '<div class="field"><label>Barang</label><select class="input" id="paId"><option value="">+ Barang baru</option>' + items.slice().sort((a, b) => abjad(a.nama, b.nama)).map((a) => '<option value="' + esc(a.id) + '"' + (mirip[0] && mirip[0].id === a.id ? ' selected' : '') + '>' + esc(a.nama) + ' (' + esc(a.jenis === 'Perlengkapan' ? 'habis pakai' : 'aset') + ')</option>').join('') + '</select>' +
      (mirip[0] ? '<div class="faint" style="font-size:12px;margin-top:4px">Apakah maksud Anda <b>' + esc(mirip[0].nama) + '</b>? Sudah dipilih supaya tidak tercatat 2 kali.</div>' : '') + '</div>' +
      '<div id="paBaru"><div class="field"><label>Nama barang</label><input class="input" id="paNama" maxlength="60" value="' + esc(o.nama) + '"></div>' +
      '<div class="field"><label>Jenis</label><div class="seg" id="paJenis"><button data-j="Aset" class="on">Aset (kondisi)</button><button data-j="Perlengkapan">Habis pakai (sisa)</button></div></div>' +
      '<div class="row2"><div class="field"><label>Kategori</label><input class="input" id="paKat" list="paKatL" placeholder="Furnitur, ATK…"><datalist id="paKatL">' + [...new Set(['Furnitur', 'Peralatan', 'Elektronik', 'ATK', 'Kebersihan', 'Perlengkapan saji'].concat(items.map((a) => a.kategori)))].map((k) => '<option value="' + esc(k) + '">').join('') + '</datalist></div><div class="field"><label>Satuan</label><input class="input" id="paSat" value="' + esc(o.satuan || 'Unit') + '"></div></div></div>' +
      '<div class="field"><label>Jumlah masuk</label><input class="input" id="paJml" inputmode="decimal" value="' + esc(o.jumlah || 1) + '"></div><button class="btn btn-primary" id="paGo">Masukkan</button>');
    const el = m.el; let jenis = 'Aset';
    const baru = () => $('#paBaru', el).classList.toggle('hidden', !!$('#paId', el).value); baru();
    $('#paId', el).onchange = baru;
    $('#paJenis', el).onclick = (e) => { const b = e.target.closest('[data-j]'); if (!b) return; jenis = b.dataset.j; $$('#paJenis button', el).forEach((x) => x.classList.toggle('on', x === b)); };
    $('#paGo', el).onclick = async (e) => {
      const id = $('#paId', el).value, jml = Number(String($('#paJml', el).value).replace(',', '.'));
      if (!(jml > 0)) return toast('Isi jumlah masuk', 'err');
      const x = id ? { idAset: id, jumlah: jml } : { nama: $('#paNama', el).value.trim(), jenis, kategori: $('#paKat', el).value.trim(), satuan: $('#paSat', el).value.trim(), jumlah: jml };
      if (!id && !x.nama) return toast('Isi nama barang', 'err');
      busy(e.currentTarget, true, 'Menyimpan…');
      try { await simpan(x); m.close(); } catch (ex) { busy(e.currentTarget, false); toast(ex.message, 'err', 4500); }
    };
  }
  /* v4.6: HPP penjualan sebelumnya dihitung ulang dengan resep & harga bahan sekarang */
  function hitungUlangHpp(menu, judul) {
    const t = bizToday(), awal = t.slice(0, 7) + '-01';
    const m = openSheet('<h3>' + esc(judul) + '</h3><p class="faint" style="font-size:12.5px;margin-top:-6px">' + (menu ? 'Penjualan ' + esc(menu.join(', ')) + ' sebelumnya masih memakai HPP lama.' : 'HPP penjualan sebelumnya dihitung ulang memakai resep & harga bahan saat ini.') + '</p>' +
      (menu ? '<button class="btn btn-ghost" id="huNo" style="margin-bottom:10px">Hanya penjualan berikutnya</button>' : '') +
      '<div class="card" style="padding:12px 14px"><b>Hitung ulang penjualan' + (menu ? ' menu ini' : ' semua menu') + '</b><div class="field" style="margin:10px 0 0"><label>Mulai tanggal</label><input class="input" type="date" id="huDari" value="' + awal + '" max="' + t + '"></div>' +
      '<p class="faint" style="font-size:12px;margin:6px 0 10px">Bawaan tanggal 1 bulan ini. Memilih bulan lalu ikut mengubah laba di laporan bulan lalu.' + (menu ? ' Menu lain yang memakai resep ini ikut dihitung ulang.' : '') + '</p>' +
      '<button class="btn btn-primary" id="huGo">Hitung ulang</button></div><div id="huHasil"></div>');
    const no = $('#huNo', m.el); if (no) no.onclick = () => m.close();
    $('#huGo', m.el).onclick = async (e) => {
      const dari = $('#huDari', m.el).value; if (!dari) return toast('Pilih tanggal mulai', 'err');
      if (dari.slice(0, 7) < t.slice(0, 7) && !await confirmBox('Ubah laporan bulan lalu?', 'Laba di laporan sejak ' + dayLabel(dari) + ' ikut berubah. Laporan PDF yang sudah dicetak tidak sama lagi.', 'Ya, hitung ulang')) return;
      busy(e.currentTarget, true, 'Menghitung…');
      try {
        const r = await api('hitungUlangHpp', { dari, menu: menu || [] });
        swrClear(); LS.del('reps');
        $('#huGo', m.el).remove(); if (no) no.remove();
        $('#huHasil', m.el).innerHTML = '<div class="section-title"><h2>Hasil</h2></div>' + (r.menu.length ? '<div class="card" style="padding:4px 14px">' + r.menu.map((x) => '<div class="as-row"><span><b>' + esc(x.nama) + '</b><br><span class="faint" style="font-size:11.5px">' + x.transaksi + ' transaksi · HPP per unit ' + rp(x.hppLama) + ' → ' + rp(x.hppBaru) + '</span></span><span class="as-k ' + (x.baru > x.lama ? 'down' : 'up') + '">' + (x.baru > x.lama ? '+' : '') + rp(x.baru - x.lama) + '</span></div>').join('') + '</div>' +
          '<p class="faint" style="font-size:12.5px;margin:8px 2px">' + r.diubah + ' baris penjualan sejak ' + esc(dayLabel(r.dari)) + ' diperbarui. Total HPP ' + (r.selisih >= 0 ? 'naik ' : 'turun ') + rp(Math.abs(r.selisih)) + ', laba ' + (r.selisih >= 0 ? 'turun' : 'naik') + ' sebesar itu. Tercatat di sheet Log Hitung HPP.</p>'
          : '<div class="empty">Semua penjualan sejak ' + esc(dayLabel(r.dari)) + ' sudah memakai HPP terbaru.</div>') + '<button class="btn btn-ghost" id="huTutup" style="margin-top:8px">Selesai</button>';
        $('#huTutup', m.el).onclick = () => m.close();
      } catch (ex) { busy(e.currentTarget, false); toast(ex.message, 'err', 4500); }
    };
  }
  function openHpp() {
    const target = S.master.settings.targetHpp, opsi = [['az', 'Abjad'], ['tinggi', 'HPP tertinggi'], ['tanpa', 'Belum ada resep']];
    const st = { q: '', kat: '', urut: urutGet('hpp', opsi) }, buka = {};
    const pcOf = (h) => (h.harga ? h.hpp / h.harga * 100 : 0);
    const m = openSheet('<h3>HPP & resep</h3><p class="faint" style="font-size:12.5px;margin-top:-6px">HPP = takaran × harga per satuan bahan (diperbarui otomatis dari belanja). Ketuk menu untuk melihat rincian dan <b>mengubah resep</b>.</p>' +
      (S.master.fitur46 ? '<button class="btn btn-ghost btn-sm" id="hpUlang" style="margin-bottom:10px">🔄 Hitung ulang HPP penjualan</button>' : '') +
      barDaftar({ ph: 'Cari menu…', urut: st.urut, opsi }) + '<div id="hpL"></div>');
    const hu = $('#hpUlang', m.el); if (hu) hu.onclick = () => hitungUlangHpp(null, 'Hitung ulang HPP');
    const draw = () => {
      const list = (S.master.hpp || []).filter((h) => !st.q || h.nama.toLowerCase().includes(st.q)).sort((a, b) => (st.urut === 'tinggi' ? pcOf(b) - pcOf(a) : st.urut === 'tanpa' ? (a.adaResep ? 1 : 0) - (b.adaResep ? 1 : 0) : 0) || abjad(a.nama, b.nama));
      $('#hpL', m.el).innerHTML = list.map((h) => { const pc = pcOf(h); return '<details class="card" data-hp="' + esc(h.nama) + '"' + (buka[h.nama] ? ' open' : '') + ' style="margin-bottom:10px;padding:12px 14px"><summary style="list-style:none;display:flex;justify-content:space-between;align-items:center;gap:8px;cursor:pointer"><span><b>' + esc(h.nama) + '</b><br><span class="faint" style="font-size:12px">Harga ' + rp(h.harga) + ' · HPP ' + rp(h.hpp) + ' · laba ' + rp(h.harga - h.hpp) + '</span></span><span class="pill ' + (!h.adaResep ? '' : pc > target ? 'bad' : pc > target - 5 ? 'warn' : 'ok') + '">' + (h.adaResep ? pc.toFixed(0) + '%' : 'belum ada resep') + '</span></summary>' +
        (h.detail.length ? '<table class="tbl" style="margin-top:8px"><tbody>' + h.detail.map((d) => '<tr><td>' + esc(d.bahan) + '</td><td class="r num">' + num(d.takaran) + ' ' + esc(d.satuan) + '</td><td class="r num">' + rp(d.biaya) + '</td></tr>').join('') + '</tbody></table>' : '') +
        (h.missing.length ? '<div class="down" style="font-size:12px;margin-top:6px">Harga belum ada: ' + esc(h.missing.join(', ')) + '</div>' : '') +
        '<button class="btn btn-ghost btn-sm" data-resep="' + esc(h.nama) + '" style="margin-top:10px">✏️ ' + (h.adaResep ? 'Ubah resep' : 'Buat resep') + '</button></details>'; }).join('') || '<div class="empty">Menu tidak ditemukan</div>';
    };
    draw(); pasangBar(m.el, st, 'hpp', draw); m.gambar = draw;
    m.el.addEventListener('toggle', (e) => { const d = e.target.closest('[data-hp]'); if (d) buka[d.dataset.hp] = d.open; }, true);
    m.el.addEventListener('click', (e) => { const b = e.target.closest('[data-resep]'); if (b) editResep(b.dataset.resep, m); });
    return m;
  }
  function openPurchases() {
    const now = new Date(), y = now.getFullYear();
    const per = [['bulan', 'Bulan ini', ymd(new Date(y, now.getMonth(), 1))], ['3bln', '3 bulan', ymd(new Date(y, now.getMonth() - 2, 1))], ['tahun', 'Tahun ini', y + '-01-01'], ['semua', 'Semua', '']];
    let cur = 'bulan';
    const m = openSheet('<h3>Riwayat pembelian</h3><p class="faint" style="font-size:12.5px;margin-top:-6px">Semua pengeluaran uang per kategori. Tiap barang menampilkan harga awal, harga akhir, dan rata-rata tertimbang (total bayar ÷ total jumlah).</p>' +
      '<div class="chips" id="pbPer">' + per.map((p) => '<button class="chip' + (p[0] === cur ? ' on' : '') + '" data-p="' + p[0] + '">' + p[1] + '</button>').join('') + '</div><div id="pbBody" style="margin-top:12px">' + skeleton(3) + '</div>');
    const st = { q: '', kat: '', urut: urutGet('beli', URUT_BELI) };
    const el = m.el, body = $('#pbBody', el);
    const fmtU = (n) => rp(Math.round(n));
    const load = async () => {
      body.innerHTML = skeleton(3);
      const p = per.find((x) => x[0] === cur);
      try {
        const r = await apiCached('purchases', { from: p[2], to: '' }, () => { if (document.body.contains(m.el) && per.find((x) => x[0] === cur) === p) load(); }, m.el);
        if (!r.kategori.length) { body.innerHTML = '<div class="empty">Belum ada pembelian pada periode ini</div>'; return; }
        body.innerHTML = '<div class="card hero" style="padding:16px"><div class="label">Total pembelian</div><div class="big num">' + rp(r.total) + '</div><div class="label">' + r.kategori.length + ' kategori</div></div>' + '<div style="height:10px"></div>' + barDaftar({ q: st.q, ph: 'Cari barang…', kat: st.kat, kats: r.kategori.map((c) => c.kategori).sort(abjad), urut: st.urut, opsi: URUT_BELI }) + '<div id="pbL"></div>';
        const gambar = () => {
          const K = r.kategori.filter((c) => !st.kat || c.kategori === st.kat).map((c) => Object.assign({}, c, { items: c.items.filter((it) => !st.q || it.nama.toLowerCase().includes(st.q)).sort(cmpBeli(st.urut, (it) => it.nama, (it) => [it.tglAwal, it.tglAkhir])) })).filter((c) => c.items.length);
          $('#pbL', el).innerHTML = K.map((c) => '<details class="card"' + (st.q || st.kat ? ' open' : '') + ' style="margin-bottom:10px;padding:12px 14px"><summary style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span><b>' + esc(c.kategori) + '</b><div class="faint" style="font-size:12px">' + c.items.length + ' barang · ' + c.kali + '× beli</div></span><b class="num">' + rp(c.total) + '</b></summary>' +
            c.items.map((it, i) => { const naik = it.ubah > 0, turun = it.ubah < 0;
              return '<div class="pb-item" style="border-top:1px dashed var(--line);padding:10px 0 4px;margin-top:8px">' +
                '<div style="display:flex;justify-content:space-between;gap:8px"><b style="font-size:14px">' + esc(it.nama) + '</b><b class="num" style="font-size:14px">' + rp(it.total) + '</b></div>' +
                '<div class="faint" style="font-size:12px">' + it.kali + '× beli · ' + String(it.qty).replace('.', ',') + ' ' + esc(it.satuan || '') + '</div>' +
                '<div class="pb-grid"><div><span>Awal</span><b class="num">' + fmtU(it.awal) + '</b><small>' + esc(shortDate(it.tglAwal)) + '</small></div>' +
                '<div><span>Akhir</span><b class="num">' + fmtU(it.akhir) + '</b><small>' + esc(shortDate(it.tglAkhir)) + (it.kali > 1 && it.ubah ? ' · <span class="' + (naik ? 'down' : 'up') + '">' + (naik ? '▲' : '▼') + Math.abs(Math.round(it.ubah)) + '%</span>' : '') + '</small></div>' +
                '<div><span>Rata-rata</span><b class="num">' + fmtU(it.rata) + '</b><small>per ' + esc(it.satuan || 'item') + '</small></div></div>' +
                (it.kali > 1 ? '<div class="faint" style="font-size:11.5px;margin-top:4px">Terendah ' + fmtU(it.min) + ' · tertinggi ' + fmtU(it.max) + '</div>' : '') +
                '<details style="margin-top:4px"><summary class="faint" style="font-size:12px">Lihat ' + it.riwayat.length + ' pembelian</summary>' +
                it.riwayat.map((h) => '<div style="display:flex;justify-content:space-between;font-size:12.5px;padding:4px 0"><span class="muted">' + esc(shortDate(h.tanggal)) + ' · ' + String(h.qty).replace('.', ',') + ' × ' + fmtU(h.harga) + '</span><b class="num">' + rp(h.total) + '</b></div>').join('') + '</details></div>'; }).join('') + '</details>').join('') || '<div class="empty">Barang tidak ditemukan</div>';
        };
        if (st.kat && !r.kategori.some((c) => c.kategori === st.kat)) st.kat = '';
        gambar(); pasangBar(body, st, 'beli', gambar);
      } catch (e) { body.innerHTML = errBox(e, load); }
    };
    $('#pbPer', el).onclick = (e) => { const b = e.target.closest('[data-p]'); if (!b || b.dataset.p === cur) return; cur = b.dataset.p; $$('#pbPer .chip', el).forEach((x) => x.classList.toggle('on', x === b)); load(); };
    load();
  }
  function editResep(nama, parent) {
    const h = (S.master.hpp || []).find((x) => x.nama === nama); if (!h) return;
    const bahanBy = () => Object.fromEntries((S.master.bahan || []).map((b) => [b.nama.toLowerCase(), b]));
    const produkBy = () => Object.fromEntries((S.master.hpp || []).filter((x) => x.nama !== nama && !bahanBy()[x.nama.toLowerCase()]).map((x) => [x.nama.toLowerCase(), x]));
    const toNum = (v) => Number(String(v == null ? '' : v).replace(',', '.')) || 0;
    const lines = h.detail.map((d) => ({ bahan: d.bahan, takaran: String(d.takaran).replace('.', ','), satuan: '', harga: '' }));
    const pilihan = () => (S.master.bahan || []).slice().sort((a, b) => abjad(a.nama, b.nama)).map((b) => '<option value="' + esc(b.nama) + '" label="Bahan baku · ' + esc(b.satuan) + '">').join('') + Object.values(produkBy()).sort((a, b) => abjad(a.nama, b.nama)).map((x) => '<option value="' + esc(x.nama) + '" label="Produk jadi · porsi">').join('') + belumList().slice().sort((a, b) => abjad(a.nama, b.nama)).map((b) => '<option value="' + esc(b.nama) + '" label="Belum terdaftar">').join('');
    const m = openSheet('<h3>Resep ' + esc(nama) + '</h3><p class="faint" style="font-size:12.5px;margin-top:-6px">Takaran untuk 1 porsi: bahan baku dalam satuannya (gram, ml, pcs), produk jadi dalam porsi (mis. 1 porsi espresso). Bahan yang belum ada di daftar akan ditambahkan otomatis: isi satuan & harga per satuannya.</p>' +
      '<datalist id="rbL">' + pilihan() + '</datalist>' +
      '<div id="rbList"></div><button class="btn btn-ghost btn-sm" id="rbAdd" style="margin-top:4px">+ Tambah bahan</button>' +
      '<div class="card" style="margin-top:14px"><div style="display:flex;justify-content:space-between"><span class="muted">Harga jual</span><b class="num">' + rp(h.harga) + '</b></div><div style="display:flex;justify-content:space-between;margin-top:6px"><span class="muted">Perkiraan HPP baru</span><b class="num" id="rbHpp">—</b></div><div style="display:flex;justify-content:space-between;margin-top:6px"><span class="muted">Laba per porsi</span><b class="num" id="rbLaba">—</b></div></div>' +
      '<p class="faint" style="font-size:12px;margin:10px 2px 0">Resep baru berlaku untuk penjualan berikutnya. HPP transaksi yang sudah tercatat tidak berubah.</p>' +
      '<div class="ld-bot"><button class="btn btn-primary" id="rbSave">Simpan resep</button></div>', { guard: true });
    const el = m.el;
    // daftar bahan diperbarui setiap jendela resep dibuka, supaya bahan yang baru dibeli langsung bisa dipilih
    reloadMaster().then((ok) => { const dl = $('#rbL', el); if (!dl) return; if (!ok) return toast('Daftar bahan belum diperbarui. Cek koneksi internet.', 'warn'); dl.innerHTML = pilihan(); $$('[data-row]', el).forEach((row) => { const l = lines[+row.dataset.row], k = String(l.bahan).trim().toLowerCase(); if (bahanBy()[k] || produkBy()[k]) $('[data-info]', row).innerHTML = info(l); }); calc(); });
    const info = (l) => {
      const key = String(l.bahan).trim().toLowerCase(), b = bahanBy()[key], pj = !b && produkBy()[key];
      if (pj) return '<div class="faint" style="font-size:11.5px;margin:4px 2px 0">Produk jadi · porsi · HPP ' + rp(pj.hpp) + '/porsi · biaya ' + rp(toNum(l.takaran) * pj.hpp) + (pj.adaResep ? '' : ' · <span class="down">belum ada resep</span>') + '</div>';
      if (b) return '<div class="faint" style="font-size:11.5px;margin:4px 2px 0">' + esc(b.satuan) + ' · ' + rp(b.harga) + '/' + esc(b.satuan) + ' · biaya ' + rp(toNum(l.takaran) * b.harga) + '</div>';
      if (!String(l.bahan).trim()) return '';
      if (belumCari(l.bahan)) return '<div class="bl-q" style="display:flex;align-items:center;gap:8px"><span style="flex:1">Sudah pernah dicatat tetapi belum terdaftar sebagai bahan resep.</span><button class="link" data-daftar="' + esc(l.bahan) + '">Daftarkan ›</button></div>';
      return '<div class="row2" style="margin-top:8px"><input class="input" data-f="satuan" placeholder="Satuan (gram/ml/pcs)" value="' + esc(l.satuan) + '"><input class="input num" data-f="harga" inputmode="decimal" placeholder="Harga per satuan" value="' + esc(l.harga) + '"></div><div class="faint" style="font-size:11.5px;margin:4px 2px 0">Bahan baru — akan ditambahkan ke daftar bahan</div>';
    };
    const draw = () => {
      $('#rbList', el).innerHTML = lines.map((l, i) => '<div class="card" data-row="' + i + '" style="padding:10px 12px;margin-bottom:8px"><div style="display:flex;gap:8px;align-items:center"><input class="input" list="rbL" data-f="bahan" placeholder="Nama bahan" value="' + esc(l.bahan) + '" style="flex:2;min-width:0"><input class="input num" data-f="takaran" inputmode="decimal" placeholder="Takaran" value="' + esc(l.takaran) + '" style="flex:1;min-width:0"><button class="qbtn" data-del="' + i + '" aria-label="Hapus">✕</button></div><div data-info>' + info(l) + '</div></div>').join('') || '<div class="empty">Belum ada bahan</div>';
      calc();
    };
    const calc = () => {
      const bb = bahanBy(), pb = produkBy(); let hpp = 0;
      lines.forEach((l) => { const k = String(l.bahan).trim().toLowerCase(), b = bb[k], pj = pb[k]; hpp += toNum(l.takaran) * (b ? b.harga : pj ? pj.hpp : toNum(String(l.harga).replace(/\./g, ''))); });
      $('#rbHpp', el).textContent = rp(hpp) + (h.harga ? ' (' + Math.round(hpp / h.harga * 100) + '%)' : '');
      $('#rbLaba', el).textContent = rp(h.harga - hpp);
    };
    el.addEventListener('input', (e) => {
      const t = e.target, row = t.closest('[data-row]'); if (!row || !t.dataset.f) return;
      const l = lines[+row.dataset.row]; l[t.dataset.f] = t.value;
      if (t.dataset.f === 'bahan' || t.dataset.f === 'takaran') { const box = $('[data-info]', row); const lk = String(l.bahan).trim().toLowerCase(), keepNew = t.dataset.f === 'takaran' && !bahanBy()[lk] && !produkBy()[lk]; if (!keepNew) box.innerHTML = info(l); }
      calc();
    });
    el.addEventListener('click', async (e) => {
      const d = e.target.closest('[data-del]'); if (d) { lines.splice(+d.dataset.del, 1); m.kotor(); return draw(); }
      const df = e.target.closest('[data-daftar]'); if (df) { const bb = belumCari(df.dataset.daftar); if (bb) openBelum([bb], () => { $('#rbL', el).innerHTML = pilihan(); draw(); }); return; }
      if (e.target.closest('#rbAdd')) { lines.push({ bahan: '', takaran: '', satuan: '', harga: '' }); draw(); const ins = $$('[data-f="bahan"]', el); if (ins.length) ins[ins.length - 1].focus(); return; }
      const btn = e.target.closest('#rbSave'); if (!btn) return;
      const bb = bahanBy(), pb = produkBy(), out = [];
      for (const l of lines) {
        const nm = String(l.bahan).trim(); if (!nm) continue;
        const tk = toNum(l.takaran);
        if (!(tk > 0)) return toast('Isi takaran untuk ' + nm, 'err');
        const row = { bahan: nm, takaran: tk };
        if (nm.toLowerCase() === nama.toLowerCase()) return toast('Menu tidak bisa memakai dirinya sendiri', 'err');
        if (!bb[nm.toLowerCase()] && !pb[nm.toLowerCase()]) {
          if (belumCari(nm)) return toast('Tekan Daftarkan dulu untuk ' + nm, 'err', 4000);
          if (!String(l.satuan).trim()) return toast('Isi satuan bahan baru: ' + nm, 'err');
          row.satuan = String(l.satuan).trim(); row.harga = toNum(String(l.harga).replace(/\./g, ''));
        }
        out.push(row);
      }
      if (!out.length && !await confirmBox('Kosongkan resep?', 'HPP ' + nama + ' akan menjadi Rp 0.', 'Ya, kosongkan', true)) return;
      busy(btn, true, 'Menyimpan…');
      try {
        const r = await api('saveResep', { menu: nama, lines: out });
        S.master.hpp = r.hpp; S.master.bahan = r.bahan; LS.set('master', S.master);
        toast('Resep ' + nama + ' tersimpan', 'ok'); m.close();
        if (parent && parent.gambar) parent.gambar();
        if (S.master.fitur46) setTimeout(() => hitungUlangHpp([nama], 'Resep ' + nama + ' tersimpan'), 350);
      } catch (ex) { busy(btn, false); toast(ex.message, 'err', 4500); }
    });
    draw();
  }

  function editSettings() {
    const s = S.master.settings;
    const m = openSheet('<h3>Pengaturan usaha</h3>' +
      '<div class="field"><label>Modal tetap laci per shift</label><input class="input" id="sModal" inputmode="numeric" value="' + fmtDigits(s.modalLaci) + '"></div>' +
      '<div class="field"><label>Batas maksimal kas kecil</label><input class="input" id="sKK" inputmode="numeric" value="' + fmtDigits(s.saldoKasKecil) + '"></div>' +
      '<div class="field"><label>Maksimal jatah per karyawan per shift (0 = bebas)</label><input class="input" id="sJatah" inputmode="numeric" value="' + s.jatahMaks + '"></div>' +
      '<div class="field"><label>Target maksimal HPP (%)</label><input class="input" id="sHpp" inputmode="numeric" value="' + s.targetHpp + '"></div>' +
      '<div class="field"><label>Email penerima arsip Excel bulanan</label><input class="input" id="sEmail" type="email" value="' + esc(s.emailBackup) + '" placeholder="Kosong = email pemilik script"></div>' +
      '<button class="set-row" id="sFoto" style="margin-bottom:12px"><span><b style="font-weight:600">Foto nota kas kecil wajib</b><br><span class="faint" style="font-size:12.5px">Kasir harus memotret nota setiap belanja</span></span><span class="toggle' + (s.fotoWajib ? ' on' : '') + '"></span></button>' +
      '<div class="section-title"><h2>Nota (printer)</h2></div>' +
      '<div class="field"><label>Tulisan di bawah nama (opsional)</label><input class="input" id="sNTag" maxlength="32" value="' + esc(s.notaTagline || '') + '" placeholder="Contoh: Kopi & Teh"></div>' +
      '<div class="field"><label>Alamat</label><input class="input" id="sNAl" maxlength="96" value="' + esc(s.notaAlamat || '') + '" placeholder="Kosongkan bila tidak dicetak"></div>' +
      '<div class="field"><label>Instagram / WhatsApp</label><input class="input" id="sNKo" maxlength="64" value="' + esc(s.notaKontak || '') + '" placeholder="Contoh: IG @namacafe · WA 0812xxxx"></div>' +
      '<div class="field"><label>Teks penutup</label><input class="input" id="sNPe" maxlength="96" value="' + esc(s.notaPenutup || '') + '" placeholder="Terima kasih sudah mampir!"></div>' +
      '<button class="set-row" id="sNOto" style="margin-bottom:8px"><span><b style="font-weight:600">Cetak nota otomatis</b><br><span class="faint" style="font-size:12.5px">Nota tercetak setiap transaksi disimpan</span></span><span class="toggle' + (s.notaOtomatis !== false ? ' on' : '') + '"></span></button>' +
      '<button class="set-row" id="sNLogo" style="margin-bottom:12px"><span><b style="font-weight:600">Cetak logo di nota</b><br><span class="faint" style="font-size:12.5px">Matikan agar nota lebih pendek</span></span><span class="toggle' + (s.notaLogo !== false ? ' on' : '') + '"></span></button>' +
      (S.master.fitur46 ? '<div class="section-title"><h2>Jadwal shift</h2></div>' +
        '<p class="faint" style="font-size:12px;margin:-4px 2px 10px">Kosongkan jam bila shift itu tidak dipakai. Selama semua jam kosong, kasir buka shift tanpa memilih shift, tidak ada hitungan terlambat/lembur, dan shift tidak ditutup otomatis.</p>' +
        (s.shiftJadwal || [1, 2, 3].map((n) => ({ no: n, nama: 'Shift ' + n }))).map((x, i) => '<div class="sj-row" data-sj="' + i + '"><input class="input sm" data-f="nama" maxlength="20" value="' + esc(x.nama || 'Shift ' + (i + 1)) + '" aria-label="Nama shift"><input class="input sm" type="time" data-f="mulai" value="' + esc(x.mulai || '') + '" aria-label="Jam mulai"><span>–</span><input class="input sm" type="time" data-f="selesai" value="' + esc(x.selesai || '') + '" aria-label="Jam selesai"></div>').join('') +
        '<div class="field" style="margin-top:10px"><label>Pilihan shift saat kasir buka shift</label><select class="input" id="sShP"><option value="berjalan"' + (s.shiftPilih !== 'bebas' ? ' selected' : '') + '>Hanya shift yang sedang berjalan</option><option value="bebas"' + (s.shiftPilih === 'bebas' ? ' selected' : '') + '>Bebas dipilih (disarankan sesuai jam)</option></select></div>' +
        '<div class="row2" style="align-items:end"><div class="field"><label>Boleh buka sebelum jam mulai (menit)</label><input class="input" id="sShA" inputmode="numeric" value="' + (s.shiftBukaAwal != null ? s.shiftBukaAwal : 30) + '"></div><div class="field"><label>Toleransi tutup otomatis (menit)</label><input class="input" id="sShT" inputmode="numeric" value="' + (s.tutupToleransi != null ? s.tutupToleransi : 60) + '"></div></div>' +
        '<button class="set-row" id="sShO" style="margin-bottom:12px"><span><b style="font-weight:600">Tutup shift otomatis</b><br><span class="faint" style="font-size:12.5px">Shift yang lupa ditutup ditutup sistem pada jam selesai shift + toleransi</span></span><span class="toggle' + (s.tutupOtomatis !== false ? ' on' : '') + '"></span></button>' : '') +
      '<div class="section-title"><h2>' + (S.master.fitur46 ? 'Presensi' : 'Jadwal kerja (presensi)') + '</h2></div>' +
      '<div class="row2' + (S.master.fitur46 ? ' hidden' : '') + '"><div class="field"><label>Jam masuk</label><input class="input" type="time" id="sJM" value="' + esc(s.jamMasuk || '') + '"></div><div class="field"><label>Jam pulang</label><input class="input" type="time" id="sJP" value="' + esc(s.jamPulang || '') + '"></div></div>' +
      '<div class="row2" style="align-items:end"><div class="field"><label>Toleransi terlambat (menit)</label><input class="input" id="sTol" inputmode="numeric" value="' + (s.toleransiTelat != null ? s.toleransiTelat : 10) + '"></div><div class="field"><label>Lembur setelah (menit)</label><input class="input" id="sLem" inputmode="numeric" value="' + (s.batasLembur != null ? s.batasLembur : 15) + '"></div></div>' +
      '<p class="faint" style="font-size:12px;margin:-4px 2px 12px">' + (S.master.fitur46 ? 'Terlambat dihitung dari jam mulai shift. Lembur = jam keluar setelah jam selesai shift (atau lanjut shift), dan masuk rekap setelah disetujui owner.' : 'Berlaku untuk semua karyawan. Jadwal khusus per karyawan bisa diatur di Lainnya → User kasir.') + '</p>' +
      '<div class="section-title"><h2>Efek tampilan</h2></div>' +
      '<button class="set-row" id="sFxO" style="margin-bottom:8px"><span><b style="font-weight:600">Efek di HP owner</b><br><span class="faint" style="font-size:12.5px">Kartu muncul berurutan, angka menghitung naik, grafik tumbuh</span></span><span class="toggle' + (s.efekOwner !== false ? ' on' : '') + '"></span></button>' +
      '<div class="field" style="margin-bottom:8px"><label>Efek di HP kasir (berlaku untuk semua HP kasir)</label><div class="seg-pick" id="sFxK">' + [['mati', 'Mati'], ['ringan', 'Ringan'], ['lengkap', 'Lengkap']].map(([v, l]) => '<button data-fxk="' + v + '" class="' + ((s.efekKasir || 'ringan') === v ? 'on' : '') + '">' + l + '</button>').join('') + '</div>' +
      '<div class="faint" style="font-size:12px;margin-top:6px" id="sFxKInfo"></div></div>' +
      '<button class="set-row" id="sFxM" style="margin-bottom:8px"><span><b style="font-weight:600">Efek musiman</b><br><span class="faint" style="font-size:12.5px">Salju saat Natal & kembang api Tahun Baru di Beranda owner</span></span><span class="toggle' + (s.efekMusim !== false ? ' on' : '') + '"></span></button>' +
      '<button class="set-row" id="sFxG" style="margin-bottom:12px"><span><b style="font-weight:600">Getar saat transaksi tersimpan</b><br><span class="faint" style="font-size:12.5px">Getar singkat di HP Android</span></span><span class="toggle' + (s.efekGetar !== false ? ' on' : '') + '"></span></button>' +
      '<p class="faint" style="font-size:12.5px">Efek otomatis mati bila HP diatur "Kurangi animasi", dan turun satu tingkat di HP yang lambat. Daftar karyawan, akun, item, dan kategori kas kecil diubah di sheet Master Karyawan / Pengaturan.</p><button class="btn btn-primary" id="sSave">Simpan</button>');
    let fxO = s.efekOwner !== false, fxK = s.efekKasir || 'ringan', fxM = s.efekMusim !== false, fxG = s.efekGetar !== false;
    const fxInfo = () => { $('#sFxKInfo', m.el).textContent = { mati: 'Tanpa efek.', ringan: 'Tombol tertekan, +1 melayang, keranjang memantul, kembalian berganti halus, centang saat tersimpan, kilat kamera presensi.', lengkap: 'Ringan + struk kecil saat mencetak + konfeti saat tutup shift tanpa selisih.' }[fxK]; };
    fxInfo();
    $('#sFxK', m.el).onclick = (e) => { const b = e.target.closest('[data-fxk]'); if (!b) return; fxK = b.dataset.fxk; $$('#sFxK button', m.el).forEach((x) => x.classList.toggle('on', x === b)); fxInfo(); };
    [['sFxO', () => (fxO = !fxO)], ['sFxM', () => (fxM = !fxM)], ['sFxG', () => (fxG = !fxG)]].forEach(([id, f]) => { $('#' + id, m.el).onclick = (e) => { $('.toggle', e.currentTarget).classList.toggle('on', f()); }; });
    let foto = s.fotoWajib, nOto = s.notaOtomatis !== false, nLogo = s.notaLogo !== false;
    $('#sNOto', m.el).onclick = (e) => { nOto = !nOto; $('.toggle', e.currentTarget).classList.toggle('on', nOto); };
    $('#sNLogo', m.el).onclick = (e) => { nLogo = !nLogo; $('.toggle', e.currentTarget).classList.toggle('on', nLogo); };
    ['sModal', 'sKK'].forEach((id) => { $('#' + id, m.el).oninput = (e) => { e.target.value = fmtDigits(e.target.value); }; });
    $('#sFoto', m.el).onclick = (e) => { foto = !foto; $('.toggle', e.currentTarget).classList.toggle('on', foto); };
    let tOto = s.tutupOtomatis !== false;
    const so = $('#sShO', m.el); if (so) so.onclick = (e) => { tOto = !tOto; $('.toggle', e.currentTarget).classList.toggle('on', tOto); };
    $('#sSave', m.el).onclick = async (e) => {
      busy(e.currentTarget, true);
      try {
        const r = await api('saveSettings', { modalLaci: +digits($('#sModal', m.el).value), saldoKasKecil: +digits($('#sKK', m.el).value), jatahMaks: +digits($('#sJatah', m.el).value), targetHpp: +digits($('#sHpp', m.el).value), emailBackup: $('#sEmail', m.el).value.trim(), fotoWajib: foto,
          notaTagline: $('#sNTag', m.el).value.trim(), notaAlamat: $('#sNAl', m.el).value.trim(), notaKontak: $('#sNKo', m.el).value.trim(), notaPenutup: $('#sNPe', m.el).value.trim(), notaOtomatis: nOto, notaLogo: nLogo,
          efekOwner: fxO, efekKasir: fxK, efekMusim: fxM, efekGetar: fxG,
          jamMasuk: $('#sJM', m.el).value, jamPulang: $('#sJP', m.el).value, toleransiTelat: +digits($('#sTol', m.el).value), batasLembur: +digits($('#sLem', m.el).value),
          ...(S.master.fitur46 ? { shiftJadwal: $$('.sj-row', m.el).map((rw) => ({ nama: $('[data-f=nama]', rw).value.trim(), mulai: $('[data-f=mulai]', rw).value, selesai: $('[data-f=selesai]', rw).value, aktif: true })),
            shiftPilih: $('#sShP', m.el).value, shiftBukaAwal: +digits($('#sShA', m.el).value), tutupToleransi: +digits($('#sShT', m.el).value), tutupOtomatis: tOto } : {}) });
        S.master.settings = r.settings; LS.set('master', S.master); fxApply(); toast('Pengaturan tersimpan', 'ok'); m.close(); viewMore();
      } catch (ex) { busy(e.currentTarget, false); toast(ex.message, 'err', 4500); }
    };
  }

  function openBackup() {
    const m = openSheet('<h3>Cadangan data</h3>' + line('Riwayat versi Google Sheets', 'Otomatis') + line('Salinan harian ke Drive', 'Pukul 23.30') + line('Excel bulanan ke email', 'Tanggal 1') + line('Transaksi terhapus', 'Sheet Arsip Hapus') +
      '<p class="faint" style="font-size:12.5px;margin-top:12px">Salinan disimpan di folder Google Drive "Backup Kas Cafe" (30 salinan terakhir). Foto nota di folder "Nota Kas Cafe".</p><button class="btn btn-primary" id="bkNow">Buat salinan sekarang</button>');
    $('#bkNow', m.el).onclick = async (e) => {
      busy(e.currentTarget, true, 'Menyalin…');
      try { const r = await api('backupNow', {}, 90000); toast('Tersimpan: ' + r.file, 'ok', 4000); m.close(); } catch (ex) { busy(e.currentTarget, false); toast(ex.message, 'err', 4500); }
    };
  }

  /* ---------- Rincian saldo akun ---------- */
  /* v3.6: rincian akun per bulan, dikelompokkan per tanggal; penjualan harian digabung jadi satu baris */
  const AKUN_KET = {
    laci: 'Penjualan cash yang belum disetor ke owner, dikurangi pengeluaran yang dibayar dari laci, ± selisih shift. Modal laci tidak dihitung.',
    'Kas Kecil': 'Isi ulang dikurangi belanja kas kecil. Seharusnya sama dengan uang di dompet kas kecil.',
    'Brankas Owner': 'Setoran yang sudah diterima + modal, dikurangi isi ulang kas kecil & pengeluaran owner dari brankas.',
    Kedai: 'Penjualan QRIS & transfer.'
  };
  function openAkun(k) {
    const laci = k === 'laci', title = laci ? 'Laci belum disetor' : k === 'Kedai' ? 'QRIS / bank' : esc(k);
    const milik = laci ? (x) => x.akun === 'Kedai' && x.metode === 'Cash' : k === 'Kedai' ? (x) => x.akun === 'Kedai' && x.metode !== 'Cash' : (x) => x.akun === k;
    const saldoNow = () => { const sl = S.master.saldo || { akun: {} }; return laci ? sl.laci : k === 'Kedai' ? sl.nonTunai : (sl.akun[k] || 0); };
    const thisMonth = bizToday().slice(0, 7);
    let month = thisMonth, filt = 'all', rows = [];
    const m = openSheet('<h3>' + title + '</h3><div class="ak-nav"><button class="icon-btn" id="akPrev" aria-label="Bulan sebelumnya">‹</button><b id="akMonth"></b><button class="icon-btn" id="akNext" aria-label="Bulan berikutnya">›</button></div><div id="akBody">' + skeleton(3) + '</div>');
    const body = () => $('#akBody', m.el);
    const draw = () => {
      const from = month + '-01', to = ymd(new Date(+month.slice(0, 4), +month.slice(5, 7), 0));
      const mine = rows.filter((x) => milik(x) && (x.masuk || x.keluar));
      const after = mine.filter((x) => x.tanggal >= from), inM = after.filter((x) => x.tanggal <= to);
      const awal = saldoNow() - after.reduce((a, x) => a + x.masuk - x.keluar, 0);
      const sIn = inM.reduce((a, x) => a + x.masuk, 0), sOut = inM.reduce((a, x) => a + x.keluar, 0), akhir = awal + sIn - sOut;
      // asal saldo bulan ini
      const byCat = {};
      inM.forEach((x) => { const c = x.jenis === 'Penjualan' ? 'Penjualan' : x.jenis === 'Mutasi' ? x.nama.replace(/\s*\d{4}-\d{2}-\d{2}$/, '') : x.cc || x.jenis; const g = byCat[c] || (byCat[c] = { n: 0, v: 0 }); g.n++; g.v += x.masuk - x.keluar; });
      const cats = Object.keys(byCat).sort((a, b) => Math.abs(byCat[b].v) - Math.abs(byCat[a].v));
      // per tanggal (lama -> baru untuk saldo berjalan, ditampilkan baru -> lama)
      const days = {}; inM.forEach((x) => (days[x.tanggal] = days[x.tanggal] || []).push(x));
      const keys = Object.keys(days).sort(); let run = awal; const endOf = {};
      keys.forEach((d) => { run += days[d].reduce((a, x) => a + x.masuk - x.keluar, 0); endOf[d] = run; });
      const ok = (x) => filt === 'all' || (filt === 'in' ? x.masuk > 0 : x.keluar > 0);
      let list = '';
      keys.slice().reverse().forEach((d) => {
        const all = days[d], vis = all.filter(ok); if (!vis.length) return;
        const dIn = all.reduce((a, x) => a + x.masuk, 0), dOut = all.reduce((a, x) => a + x.keluar, 0);
        const jual = {}, lain = [];
        vis.sort(sortTx).forEach((x) => { if (x.jenis === 'Penjualan') (jual[x.metode] = jual[x.metode] || []).push(x); else lain.push(x); });
        list += '<div class="ak-day"><div class="ak-dh"><div><b>' + esc(dayLabel(d)) + '</b><span class="num"><span class="up">+' + rpShort(dIn) + '</span> · <span class="down">−' + rpShort(dOut) + '</span></span></div><div class="ak-sal"><small>saldo akhir</small><b class="num' + (endOf[d] < 0 ? ' down' : '') + '">' + rp(endOf[d]) + '</b></div></div><div class="card" style="padding:2px 12px">' +
          Object.keys(jual).map((mt) => { const g = jual[mt], tot = g.reduce((a, x) => a + x.masuk - x.keluar, 0), nota = new Set(g.map((x) => baseId(x.id))).size;
            return '<details class="ak-sales"><summary class="tx"><span class="ic in">🧾</span><span class="mid"><span class="t">Penjualan ' + esc(mt) + '</span><span class="s">' + nota + ' nota · ' + g.length + ' item · ketuk untuk rincian</span></span><span class="amt num up">+' + rp(tot).replace('Rp ', 'Rp') + '</span></summary><div class="ak-sub">' + txList(g) + '</div></details>'; }).join('') +
          lain.map((x) => txRow(x, true)).join('') + '</div></div>';
      });
      $('#akMonth', m.el).textContent = monthLabel(month);
      $('#akNext', m.el).disabled = month >= thisMonth;
      body().innerHTML = '<div class="card" style="padding:6px 16px">' + line('Saldo awal ' + shortDate(from), rp(awal)) + line('⬆ Masuk', '+' + rp(sIn), 'up') + line('⬇ Keluar', '−' + rp(sOut), 'down') + line('<b>Saldo akhir ' + (month === thisMonth ? '(sekarang)' : shortDate(to)) + '</b>', rp(akhir), akhir < 0 ? 'down' : '') + '</div>' +
        '<p class="faint" style="font-size:12.5px;margin:10px 2px">' + AKUN_KET[k] + (laci ? ' Modal ' + rp(S.master.settings.modalLaci) + ' tidak termasuk.' : '') + '</p>' +
        (cats.length ? '<details class="more"><summary>Asal saldo bulan ini (' + cats.length + ' kelompok) ›</summary><div class="card" style="padding:6px 14px;margin-bottom:10px">' + cats.map((c) => '<div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px dashed var(--line);font-size:13.5px"><span>' + esc(c) + ' <span class="faint">×' + byCat[c].n + '</span></span><b class="num ' + (byCat[c].v < 0 ? 'down' : 'up') + '">' + (byCat[c].v > 0 ? '+' : '') + rp(byCat[c].v) + '</b></div>').join('') + '</div></details>' : '') +
        '<div class="chips" id="akF" style="margin:4px 0 8px">' + [['all', 'Semua'], ['in', 'Masuk'], ['out', 'Keluar']].map(([v, l]) => '<button class="chip' + (filt === v ? ' on' : '') + '" data-f="' + v + '">' + l + '</button>').join('') + '<span class="faint" style="font-size:12px;align-self:center;margin-left:auto">' + inM.length + ' transaksi</span></div>' +
        (list || '<div class="empty">Tidak ada transaksi ' + (filt === 'all' ? '' : filt === 'in' ? 'masuk ' : 'keluar ') + 'di bulan ini</div>');
    };
    const load = async () => {
      body().innerHTML = skeleton(3); $('#akMonth', m.el).textContent = monthLabel(month); $('#akNext', m.el).disabled = month >= thisMonth;
      try { rows = await getRows(month + '-01', '9999-12-31', { onFresh: async () => { if (!document.body.contains(m.el)) return; rows = await getRows(month + '-01', '9999-12-31'); draw(); } }); draw(); }
      catch (e) { body().innerHTML = errBox(e, load); }
    };
    const shift = (n) => { const d = new Date(+month.slice(0, 4), +month.slice(5, 7) - 1 + n, 1); month = ymd(d).slice(0, 7); load(); };
    $('#akPrev', m.el).onclick = () => shift(-1);
    $('#akNext', m.el).onclick = () => { if (month < thisMonth) shift(1); };
    m.el.addEventListener('click', (e) => {
      const f = e.target.closest('[data-f]'); if (f) { filt = f.dataset.f; return draw(); }
      const b = e.target.closest('[data-id]'); if (b) openDetail(rows.find((x) => x.id === b.dataset.id), rows);
    });
    load();
  }

  /* ---------- Daftar item belanja (Master Item) ---------- */
  function openItems() {
    const ccs = (S.master.costCenters || []).filter((c) => c.jenis === 'pengeluaran').map((c) => c.nama);
    const nz = (x) => String(x || '').trim().replace(/\s+/g, ' ').toLowerCase();
    // penulisan kategori yang sedikit berbeda (huruf besar-kecil/spasi) disamakan dengan Master Cost Center
    let list = (S.master.items || []).map((x) => Object.assign({}, x, { cc: ccs.find((c) => nz(c) === nz(x.cc)) || String(x.cc || '').trim() })), dirty = list.some((x, i) => x.cc !== (S.master.items[i] || {}).cc);
    const st = { q: '', kat: '', urut: urutGet('item', urutBeli()) };
    const m = openSheet('<h3>Daftar item belanja</h3><p class="faint" style="font-size:12.5px;margin-top:-6px">Item di sini muncul sebagai pilihan di form belanja, dengan kategori & satuan terisi otomatis. Item baru yang diketik di form juga otomatis masuk ke sini.</p>' +
      barDaftar({ ph: 'Cari item…', kats: [...new Set(list.map((x) => x.cc).filter(Boolean))].sort(abjad), urut: st.urut, opsi: urutBeli() }) + '<div id="iList"></div>' +
      '<div class="card" style="margin-top:12px"><b style="font-size:13.5px">Tambah item</b><input class="input" id="iNama" placeholder="Nama item" style="margin-top:8px"><div class="row2" style="margin-top:8px"><select class="input" id="iCC">' + ccs.map((c) => '<option>' + esc(c) + '</option>').join('') + '</select><input class="input" id="iSat" placeholder="Satuan"></div><button class="btn btn-ghost btn-sm" id="iAdd" style="margin-top:8px">+ Tambahkan</button></div>' +
      '<div class="ld-bot"><button class="btn btn-primary" id="iSave">Simpan daftar item</button></div>',
      { beforeClose: () => !dirty || confirmBox('Ada perubahan belum disimpan', 'Perubahan daftar item akan hilang. Tetap keluar?', 'Keluar', true) });
    const el = m.el;
    const draw = () => {
      const f = list.map((x, i) => [x, i]).filter(([x]) => (!st.kat || x.cc === st.kat) && (!st.q || x.nama.toLowerCase().includes(st.q))).sort((a, b) => cmpBeli(st.urut, (x) => x[0].nama, (x) => beliTgl(x[0].nama))(a, b));
      $('#iList', el).innerHTML = '<div class="card" style="padding:4px 12px">' + (f.length ? f.map(([x, i]) => '<div class="item-row"><div style="flex:1;min-width:0"><input class="input sm" data-i="' + i + '" data-f="nama" value="' + esc(x.nama) + '"><div class="row2" style="margin-top:6px"><select class="input sm" data-i="' + i + '" data-f="cc">' + (ccs.includes(x.cc) ? '' : '<option selected>' + esc(x.cc) + '</option>') + ccs.map((c) => '<option' + (c === x.cc ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select><input class="input sm" data-i="' + i + '" data-f="satuan" value="' + esc(x.satuan) + '" placeholder="Satuan"></div>' + (nz(x.cc) === 'bahan baku' ? '<button class="link resep-link" data-res="' + i + '">→ Jadikan bahan resep</button>' : '') + '</div><button class="qbtn" data-del="' + i + '" aria-label="Hapus">✕</button></div>').join('') : '<div class="empty">Tidak ada item</div>') + '</div>';
    };
    draw();
    pasangBar(el, st, 'item', draw);
    el.addEventListener('input', (e) => { const t = e.target; if (t.dataset.i == null) return; list[+t.dataset.i][t.dataset.f] = t.value; dirty = true; });
    el.addEventListener('change', (e) => { const t = e.target; if (t.dataset.i == null) return; list[+t.dataset.i][t.dataset.f] = t.value; dirty = true; });
    el.addEventListener('click', async (e) => {
      const d = e.target.closest('[data-del]'); if (d) { list.splice(+d.dataset.del, 1); dirty = true; return draw(); }
      const rs = e.target.closest('[data-res]');
      if (rs) {
        const it = list[+rs.dataset.res];
        if (dirty) return toast('Simpan daftar item dulu', 'warn');
        const bl = belumCari(it.nama); if (bl) return openBelum([bl], () => reloadMaster().then(() => { if (!document.body.contains(el)) return; list = (S.master.items || []).slice(); draw(); }));
        if (!it.satuan) return toast('Isi satuan resep dulu (mis. ml / gram), lalu simpan daftar', 'err', 4000);
        const mp = bahanMirip(it.nama)[0];
        if (mp && await confirmBox('Apakah maksud Anda "' + mp.nama + '"?', '"' + it.nama + '" mirip dengan bahan resep yang sudah ada. Pilih "Ya" untuk menggabungkan: riwayat belanja "' + it.nama + '" dihitung sebagai ' + mp.nama + '.', 'Ya, gabungkan')) {
          busy(rs, true);
          try { const r = await api('tambahBahan', { items: [{ nama: it.nama, gabungKe: mp.nama }] }); S.master.bahan = r.bahan; S.master.items = (S.master.items || []).filter((x) => x.nama !== it.nama); LS.set('master', S.master); list = S.master.items.slice(); draw(); toast(it.nama + ' digabung ke ' + mp.nama, 'ok'); }
          catch (ex) { busy(rs, false); toast(ex.message, 'err', 4500); }
          return;
        }
        if (!await confirmBox('Jadikan bahan resep?', it.nama + ' akan masuk stok bahan baku (satuan ' + it.satuan + ') dan bisa dipilih di resep. Pembelian sebelumnya ikut dihitung sebagai stok masuk, harga awal dari pembelian terakhir. Pastikan satuannya sama dengan satuan di resep.', 'Jadikan bahan resep')) return;
        busy(rs, true);
        try { const r = await api('jadikanBahan', { nama: it.nama, satuan: it.satuan }); S.master.bahan = r.bahan; S.master.items = r.items; LS.set('master', S.master); list = r.items.slice(); draw(); toast(it.nama + ' sekarang bahan resep', 'ok'); }
        catch (ex) { busy(rs, false); toast(ex.message, 'err', 4500); }
        return;
      }
      if (e.target.closest('#iAdd')) {
        const nama = $('#iNama', el).value.trim(); if (!nama) return toast('Isi nama item', 'err');
        if (list.some((x) => x.nama.toLowerCase() === nama.toLowerCase())) return toast('Item sudah ada', 'err');
        list.unshift({ nama, cc: $('#iCC', el).value, satuan: $('#iSat', el).value.trim() }); dirty = true; $('#iNama', el).value = ''; $('#iSat', el).value = ''; draw(); toast(nama + ' ditambahkan. Tekan Simpan daftar item.', 'ok'); return;
      }
      const sv = e.target.closest('#iSave'); if (!sv) return;
      busy(sv, true, 'Menyimpan…');
      try { const r = await api('saveItems', { items: list }); S.master.items = r.items; LS.set('master', S.master); dirty = false; toast('Daftar item tersimpan', 'ok'); m.close(); }
      catch (ex) { busy(sv, false); toast(ex.message, 'err', 4500); }
    });
  }

  /* ---------- Racikan R&D → menu baru (owner) ---------- */
  async function racikanJadiMenu(r) {
    let d; try { d = await api('racikan', { id: r.id }); } catch (e) { return toast(e.message, 'err'); }
    const biaya = d.lines.reduce((a, x) => a + x.biaya, 0);
    const m = openSheet('<h3>Jadikan menu baru</h3><div class="card"><b>' + esc(d.nama) + '</b><div class="faint" style="font-size:12.5px;margin-top:4px">Racikan ' + esc(d.karyawan) + ' · per 1 porsi</div>' +
      d.lines.map((x) => '<div style="display:flex;justify-content:space-between;font-size:13px;padding:5px 0;border-bottom:1px dashed var(--line)"><span>' + esc(x.bahan) + '</span><span class="num">' + String(x.takaran).replace('.', ',') + ' ' + esc(x.satuan) + ' · ' + rp(x.biaya) + '</span></div>').join('') +
      '<div style="display:flex;justify-content:space-between;margin-top:8px"><b>Perkiraan HPP</b><b class="num">' + rp(biaya) + '</b></div></div>' +
      '<div class="field" style="margin-top:14px"><label>Nama menu</label><input class="input" id="rmNama" maxlength="80" value="' + esc(d.nama) + '"></div>' +
      '<div class="field"><label>Harga jual</label><div class="money"><span>Rp</span><input id="rmHarga" inputmode="numeric" placeholder="0"></div><div class="faint" id="rmPct" style="font-size:12.5px;margin-top:6px"></div></div>' +
      '<button class="btn btn-primary" id="rmOk">Simpan sebagai menu (belum tampil di kasir)</button><p class="faint" style="font-size:12px;margin:8px 2px 0">Menu dibuat nonaktif lengkap dengan resepnya. Aktifkan di Menu & harga bila sudah siap dijual.</p>');
    const el = m.el;
    $('#rmHarga', el).oninput = (e) => { e.target.value = fmtDigits(e.target.value); const h = Number(digits(e.target.value)) || 0; $('#rmPct', el).textContent = h ? 'HPP ' + Math.round(biaya / h * 100) + '% · laba ' + rp(h - biaya) + ' per porsi' : ''; };
    $('#rmOk', el).onclick = async (e) => {
      const nama = $('#rmNama', el).value.trim(), harga = Number(digits($('#rmHarga', el).value)) || 0;
      if (!nama) return toast('Isi nama menu', 'err'); if (!harga) return toast('Isi harga jual', 'err');
      busy(e.currentTarget, true);
      try { const x = await api('racikanToMenu', { id: r.id, nama, harga }); applyMenu(x); toast('Menu ' + x.nama + ' dibuat (nonaktif)', 'ok', 3500); m.close(); }
      catch (ex) { busy(e.currentTarget, false); toast(ex.message, 'err', 4500); }
    };
  }

  /* ---------- Terima setoran (owner) ---------- */
  function terimaSetoran(shiftId, setoran, done) {
    const m = openSheet('<h3>Terima setoran</h3><div class="card"><div style="display:flex;justify-content:space-between"><span class="muted">Setoran seharusnya</span><b class="num">' + rp(setoran) + '</b></div></div>' +
      '<div class="field" style="margin-top:14px"><label>Uang yang benar-benar diterima</label><div class="money"><span>Rp</span><input id="tdNom" inputmode="numeric" autocomplete="off" value="' + fmtDigits(Math.max(0, setoran)) + '"></div><div class="faint" id="tdSel" style="font-size:12.5px;margin-top:6px"><span class="up">Pas</span></div></div>' +
      '<div class="field"><label>Tanggal diterima</label><input type="date" class="input" id="tdTgl" value="' + esc(bizToday()) + '" max="' + esc(bizToday()) + '"></div>' +
      '<div class="field"><label>Catatan (wajib bila tidak sesuai)</label><textarea class="input" id="tdKet" maxlength="200" placeholder="Contoh: kurang 5.000, kasir lupa catat kembalian"></textarea></div>' +
      '<button class="btn btn-primary" id="tdOk">Terima setoran</button><p class="faint" style="font-size:12px;margin:8px 2px 0">Uang yang diterima masuk ke Brankas Owner. Bila kurang/lebih, selisihnya dicatat atas nama kasir shift itu.</p>');
    const el = m.el, nom = $('#tdNom', el);
    nom.oninput = () => { nom.value = fmtDigits(nom.value); const d = (Number(digits(nom.value)) || 0) - setoran; $('#tdSel', el).innerHTML = d === 0 ? '<span class="up">Pas</span>' : '<span class="' + (d > 0 ? 'up' : 'down') + '">' + (d > 0 ? 'Lebih ' : 'Kurang ') + rp(Math.abs(d)) + '</span>'; };
    $('#tdOk', el).onclick = async (e) => {
      const n = Number(digits(nom.value)) || 0, ket = $('#tdKet', el).value.trim();
      if (nom.value === '') return toast('Isi uang yang diterima', 'err');
      if (n !== setoran && !ket) { $('#tdKet', el).classList.add('err'); return toast('Isi catatan penyebab selisih setoran', 'err'); }
      busy(e.currentTarget, true);
      try { const r = await api('confirmDeposit', { shiftId, diterima: n, catatan: ket, tanggal: $('#tdTgl', el).value }); toast(r.selisih ? 'Setoran diterima, selisih ' + rp(r.selisih) + ' dicatat' : 'Setoran diterima', 'ok', 3500); m.close(); done && done(); }
      catch (ex) { busy(e.currentTarget, false); toast(ex.message, 'err', 4500); }
    };
  }

  /* ---------- Printer nota ---------- */
  const notaSet = () => { const s = S.master.settings || {}; return { nama: cafe(), tagline: s.notaTagline, alamat: s.notaAlamat, kontak: s.notaKontak, penutup: s.notaPenutup, logo: s.notaLogo !== false, logoSrc: 'icons/logo.png' }; };
  async function doPrint(n) {
    if (!window.KasPrinter) throw new Error('Modul printer belum termuat. Tutup lalu buka lagi aplikasinya.');
    await KasPrinter.printNota(n, notaSet());
    fxStruk(n);
  }
  async function autoPrint(n) {
    try { await doPrint(n); }
    catch (e) {
      if (await confirmBox('Nota gagal dicetak', (e.code === 'NOCONN' ? 'Printer belum tersambung. ' : e.message + ' ') + 'Transaksi tetap tersimpan.', e.code === 'NOCONN' ? 'Sambungkan' : 'Coba lagi')) {
        if (e.code === 'NOCONN') openPrinter(() => autoPrint(n)); else autoPrint(n);
      }
    }
  }
  function notaFromRows(rows, base) {
    const items = rows.filter((x) => x.jenis === 'Penjualan' && x.id.replace(/-\d+$/, '') === base).sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
    if (!items.length) return null;
    const f = items[0], w = new Date(f.tanggal + 'T' + (f.jam || '00:00') + ':00');
    const oleh = String(f.oleh || '').replace(/^Kasir\s*-\s*/i, '');
    const pm = pemesanOf(f);
    return { id: base, waktu: w, kasir: oleh, metode: f.metode, pemesan: pm.nama, meja: pm.meja, items: items.map((x) => ({ nama: x.nama, qty: x.jumlah || 1, harga: x.harga || (x.masuk / (x.jumlah || 1)) })), ulang: true };
  }
  async function reprint(rows, r, btn) {
    const n = notaFromRows(rows, r.id.replace(/-\d+$/, '')); if (!n) return toast('Data nota tidak ditemukan', 'err');
    busy(btn, true, 'Mencetak…');
    try { await doPrint(n); toast('Nota dicetak ulang', 'ok'); }
    catch (e) { if (e.code === 'NOCONN') openPrinter(() => doPrint(n).then(() => toast('Nota dicetak ulang', 'ok')).catch((x) => toast(x.message, 'err'))); else toast(e.message, 'err', 4500); }
    busy(btn, false);
  }
  function openPrinter(onReady) {
    if (!window.KasPrinter) return toast('Modul printer belum termuat', 'err');
    const m = openSheet('<h3>Printer nota</h3><div id="prBody"></div>');
    const draw = () => {
      const st = KasPrinter.status();
      $('#prBody', m.el).innerHTML =
        '<div class="card" style="display:flex;gap:12px;align-items:center"><div style="font-size:26px">🖨️</div><div style="flex:1"><b>' + (st.cara === 'rawbt' ? 'Lewat aplikasi RawBT' : st.tersambung ? esc(st.nama) : st.nama ? esc(st.nama) + ' (terputus)' : 'Belum ada printer') + '</b><div class="faint" style="font-size:12.5px">' +
        (st.cara === 'rawbt' ? 'Nota dikirim ke aplikasi RawBT' : st.tersambung ? 'Tersambung · kertas 58 mm' : 'Nyalakan printer, lalu tekan Sambungkan') + '</div></div><span class="dot-st' + (st.tersambung || st.cara === 'rawbt' ? ' on' : '') + '"></span></div>' +
        '<div class="section-title"><h2>Cara menyambung</h2></div><div class="seg" id="prCara"><button data-c="bluetooth" class="' + (st.cara !== 'rawbt' ? 'on' : '') + '">Bluetooth langsung</button><button data-c="rawbt" class="' + (st.cara === 'rawbt' ? 'on' : '') + '">Lewat RawBT</button></div>' +
        (st.cara === 'rawbt'
          ? '<p class="faint" style="font-size:12.5px;margin:10px 2px">Pakai cara ini bila printer tidak muncul saat Sambungkan. Pasang aplikasi gratis <b>RawBT</b> dari Play Store, pasangkan printer di RawBT sekali, lalu nota dari aplikasi ini otomatis dikirim ke sana.</p>'
          : '<p class="faint" style="font-size:12.5px;margin:10px 2px">Nyalakan Bluetooth & lokasi HP, nyalakan printer, lalu pilih nama printer di daftar yang muncul. ' + (st.supported ? '' : '<span class="down">Browser ini tidak mendukung Bluetooth langsung — buka aplikasi lewat Chrome, atau pakai cara RawBT.</span>') + '</p>' +
            '<button class="btn btn-primary" id="prCon">' + (st.tersambung ? 'Ganti printer' : 'Sambungkan printer') + '</button>') +
        '<div class="field" style="margin-top:14px"><label>Tinggi logo di nota</label><select class="input" id="prLogo">' + optHTML([['100', 'Normal'], ['110', '+10%'], ['120', '+20%'], ['130', '+30%'], ['140', '+40%']], String(st.logo || 100)) + '</select><div class="faint" style="font-size:12.5px;margin-top:6px">Bila lingkaran logo tercetak gepeng, naikkan sampai bulat lalu tes cetak lagi.</div></div>' +
        '<button class="btn btn-ghost" id="prTest" style="margin-top:10px">Tes cetak</button>' +
        (st.nama && st.cara !== 'rawbt' ? '<button class="btn btn-ghost btn-sm" id="prForget" style="margin-top:10px;color:var(--red)">Lupakan printer ini</button>' : '');
    };
    draw();
    m.el.addEventListener('change', (e) => { if (e.target.id === 'prLogo') { KasPrinter.setLogo(+e.target.value); toast('Tinggi logo disimpan di HP ini', 'ok'); } });
    m.el.addEventListener('click', async (e) => {
      const c = e.target.closest('[data-c]'); if (c) { KasPrinter.setCara(c.dataset.c); return draw(); }
      if (e.target.closest('#prForget')) { KasPrinter.forget(); return draw(); }
      const con = e.target.closest('#prCon');
      if (con) {
        busy(con, true, 'Mencari printer…');
        try { const n = await KasPrinter.connect(); toast(n + ' tersambung', 'ok'); draw(); if (onReady) { m.close(); onReady(); } }
        catch (ex) { busy(con, false); if (!ex.batal) confirmBox('Printer belum tersambung', ex.message || 'Gagal menyambung', 'OK', false, true); }
        return;
      }
      const t = e.target.closest('#prTest');
      if (t) { busy(t, true, 'Mencetak…'); try { await KasPrinter.testPrint(notaSet()); toast('Tes cetak dikirim', 'ok'); } catch (ex) { toast(ex.message, 'err', 4500); } busy(t, false); }
    });
    return m;
  }
  function printerChip() {
    if (!window.KasPrinter) return '';
    const st = KasPrinter.status(), ok = st.tersambung || st.cara === 'rawbt';
    return '<button class="pr-chip' + (ok ? ' on' : '') + '" id="prChip">🖨️ ' + (ok ? (st.cara === 'rawbt' ? 'Printer: RawBT' : 'Printer tersambung') : 'Sambungkan printer') + '</button>';
  }
  if (window.KasPrinter) {
    KasPrinter.onChange(() => { const c = $('#prChip'); if (c) c.outerHTML = printerChip(); bindChip(); });
    setTimeout(() => KasPrinter.reconnect(), 1500);
  }
  function bindChip() { const c = $('#prChip'); if (c) c.onclick = () => openPrinter(); }

  /* ---------- User kasir ---------- */
  function openUsers() {
    const m = openSheet('<h3>User kasir</h3><p class="faint" style="font-size:12.5px;margin-top:-6px">Tiap kasir masuk dengan PIN sendiri, dan namanya tercatat otomatis di setiap transaksi & shift. Kasir yang dinonaktifkan langsung keluar dari HP-nya.</p><div id="uBody">' + skeleton(2) + '</div>');
    const el = m.el;
    const draw = (users) => {
      const aktif = users.filter((u) => u.aktif).length;
      $('#uBody', el).innerHTML = (users.length ? '<div class="card" style="padding:4px 14px">' + users.map((u) =>
        '<div style="display:flex;align-items:center;gap:10px;padding:11px 0;border-bottom:1px solid var(--line)"><div style="flex:1;min-width:0"><b style="' + (u.aktif ? '' : 'opacity:.5') + '">' + esc(u.nama) + '</b><div class="faint" style="font-size:12px">' + (u.aktif ? 'Aktif' : 'Nonaktif') + ' · dibuat ' + esc(u.dibuat.slice(0, 10)) + '</div></div>' +
        '<button class="btn btn-ghost btn-sm" data-edit="' + esc(u.id) + '" style="width:auto;flex:none;padding:0 14px">Ubah</button><button class="toggle' + (u.aktif ? ' on' : '') + '" data-tog="' + esc(u.id) + '" aria-label="Aktif"></button></div>').join('') + '</div>' : '<div class="empty">Belum ada user kasir</div>') +
        '<button class="btn btn-primary" id="uAdd" style="margin-top:14px">+ Tambah kasir</button>' +
        (!aktif ? '<div class="alert" style="margin-top:12px">Selama belum ada user kasir aktif, PIN kasir lama masih bisa dipakai. Setelah kasir pertama ditambahkan, PIN lama otomatis tidak berlaku. <button class="link" id="uOld" style="background:none;border:0;padding:0">Ganti PIN kasir lama</button></div>' : '') +
        '<div id="uLama"></div>';
      $('#uAdd', el).onclick = () => editUser(null, users, draw);
      if (S.master.fitur45) namaLamaBox($('#uLama', el));
      const old = $('#uOld', el); if (old) old.onclick = () => changePin('kasir');
      $('#uBody', el).onclick = async (e) => {
        const ed = e.target.closest('[data-edit]'); if (ed) return editUser(users.find((u) => u.id === ed.dataset.edit), users, draw);
        const tg = e.target.closest('[data-tog]'); if (!tg) return;
        const u = users.find((x) => x.id === tg.dataset.tog);
        if (u.aktif && !await confirmBox('Nonaktifkan ' + u.nama + '?', u.nama + ' tidak bisa masuk lagi dan langsung keluar dari HP-nya. Riwayat transaksinya tetap tersimpan.', 'Nonaktifkan', true)) return;
        tg.disabled = true;
        try { const r = await api('saveKasirUser', { id: u.id, nama: u.nama, aktif: !u.aktif }); toast(u.nama + (u.aktif ? ' dinonaktifkan' : ' diaktifkan'), 'ok'); draw(r.users); } catch (ex) { tg.disabled = false; toast(ex.message, 'err'); }
      };
    };
    apiCached('kasirUsers', {}, (v) => { if (document.body.contains(m.el) && !$('.sheet:not(:last-child)')) draw(v.users); }, m.el).then((r) => draw(r.users)).catch((e) => { $('#uBody', el).innerHTML = errBox(e, () => { m.close(); openUsers(); }); });
  }
  /* v4.5: nama kasir lama di riwayat (mis. Kasir1 yang sudah diganti Ari) disatukan ke nama sekarang */
  async function namaLamaBox(host, data) {
    try { data = data || await api('namaLama', {}); } catch (e) { return; }
    if (!document.body.contains(host)) return;
    if (!data.list.length) { host.innerHTML = ''; return; }
    host.innerHTML = '<div class="section-title"><h2>Nama lama di riwayat</h2></div><p class="faint" style="font-size:12.5px;margin:-4px 2px 8px">Nama ini masih tercatat di transaksi, shift, presensi, atau opname, tetapi tidak dipakai user kasir mana pun. Satukan ke nama sekarang supaya laporan & presensi tidak terpisah.</p>' +
      data.list.map((x, i) => '<div class="card" style="padding:12px 14px;margin-bottom:8px"><b>' + esc(x.nama) + '</b><div class="faint" style="font-size:12px">' + [x.transaksi ? x.transaksi + ' transaksi' : '', x.shift ? x.shift + ' shift' : '', x.presensi ? x.presensi + ' presensi' : '', x.opname ? x.opname + ' opname' : ''].filter(Boolean).join(' · ') + '</div>' +
        '<div style="display:flex;gap:8px;margin-top:8px;align-items:center"><span style="font-size:13px">jadi</span><select class="input sm" data-nl="' + i + '" style="flex:1">' + '<option value="">— pilih kasir —</option>' + data.users.map((u) => '<option value="' + esc(u.id) + '"' + (u.id === x.saran ? ' selected' : '') + '>' + esc(u.nama) + '</option>').join('') + '</select>' +
        '<button class="btn btn-sm btn-primary" data-nlgo="' + i + '" style="width:auto;padding:0 14px">Satukan</button></div></div>').join('');
    host.onclick = async (e) => {
      const b = e.target.closest('[data-nlgo]'); if (!b) return;
      const x = data.list[+b.dataset.nlgo], id = $('[data-nl="' + b.dataset.nlgo + '"]', host).value, u = data.users.find((y) => y.id === id);
      if (!u) return toast('Pilih kasirnya dulu', 'err');
      if (!await confirmBox('Satukan ' + x.nama + ' ke ' + u.nama + '?', 'Semua catatan atas nama ' + x.nama + ' (transaksi, shift, presensi, opname) diganti menjadi ' + u.nama + '. Pastikan memang orang yang sama.', 'Ya, satukan')) return;
      busy(b, true, '…');
      try { const r = await api('satukanNama', { lama: x.nama, id }); toast(r.diganti + ' catatan ' + x.nama + ' sekarang atas nama ' + u.nama, 'ok', 4000); swrClear(); namaLamaBox(host, r); }
      catch (ex) { busy(b, false); toast(ex.message, 'err', 4500); }
    };
  }
  function editUser(u, users, done) {
    const m = openSheet('<h3>' + (u ? 'Ubah kasir' : 'Tambah kasir') + '</h3>' +
      '<div class="field"><label>Nama kasir</label><input class="input" id="uNama" maxlength="30" placeholder="Contoh: Deri" value="' + esc(u ? u.nama : '') + '" autocomplete="off"></div>' +
      '<div class="field"><label>' + (u ? 'PIN baru (kosongkan bila tidak diganti)' : 'PIN (6–12 angka)') + '</label><input class="input" id="uPin" type="password" inputmode="numeric" maxlength="12" autocomplete="new-password"></div>' +
      '<div class="field"><label>Ulangi PIN</label><input class="input" id="uPin2" type="password" inputmode="numeric" maxlength="12" autocomplete="new-password"></div>' +
      '<div class="row2' + (S.master.fitur46 ? ' hidden' : '') + '"><div class="field"><label>Jam masuk khusus</label><input class="input" type="time" id="uJM" value="' + esc(u && u.jamMasuk || '') + '"></div><div class="field"><label>Jam pulang khusus</label><input class="input" type="time" id="uJP" value="' + esc(u && u.jamPulang || '') + '"></div></div>' +
      '<p class="faint' + (S.master.fitur46 ? ' hidden' : '') + '" style="font-size:12px;margin:-8px 2px 12px">Kosongkan bila mengikuti jadwal umum' + (S.master.settings.jamMasuk ? ' (' + esc(S.master.settings.jamMasuk) + '–' + esc(S.master.settings.jamPulang || '?') + ')' : '') + '.</p>' +
      '<p class="faint" style="font-size:12px;margin:-4px 2px 12px">PIN tiap kasir harus berbeda, dan tidak boleh sama dengan PIN owner.' + (u ? ' Mengganti nama atau PIN membuat kasir ini keluar dari HP-nya dan perlu masuk lagi.' : '') + '</p>' +
      (u && S.master.fitur45 ? '<label class="resep-chk hidden" id="uRiwBox"><input type="checkbox" id="uRiw" checked><span><b>Ganti juga di riwayat lama</b><br><span class="faint">Transaksi, shift, presensi & opname atas nama ' + esc(u.nama) + ' ikut memakai nama baru. Matikan bila nama lama tetap ingin terlihat di riwayat.</span></span></label>' : '') +
      '<div class="err-msg hidden" id="uErr" style="margin-bottom:10px"></div><button class="btn btn-primary" id="uSave">Simpan</button>' +
      (u ? '<button class="btn btn-ghost" id="uDel" style="margin-top:10px;color:var(--red)">Hapus kasir</button><p class="faint" style="font-size:12px;margin:6px 2px 0;text-align:center">Hanya untuk kasir yang belum pernah bertransaksi atau membuka shift.</p>' : ''));
    const el = m.el, er = $('#uErr', el);
    const del = $('#uDel', el);
    if (del) del.onclick = async (e) => {
      if (!await confirmBox('Hapus ' + u.nama + '?', u.nama + ' akan dihapus permanen dari daftar kasir dan langsung keluar dari HP-nya.', 'Hapus', true)) return;
      busy(e.currentTarget, true);
      try { const r = await api('deleteKasirUser', { id: u.id }); toast(u.nama + ' dihapus', 'ok'); m.close(); done(r.users); }
      catch (ex) { busy(e.currentTarget, false); er.classList.remove('hidden'); er.textContent = ex.message; }
    };
    setTimeout(() => $('#uNama', el).focus(), 300);
    const rb = $('#uRiwBox', el); if (rb) $('#uNama', el).addEventListener('input', () => rb.classList.toggle('hidden', $('#uNama', el).value.trim() === u.nama));
    $('#uSave', el).onclick = async (e) => {
      const nama = $('#uNama', el).value.trim(), a = $('#uPin', el).value.trim(), b = $('#uPin2', el).value.trim();
      er.classList.remove('hidden');
      if (!nama) { er.textContent = 'Isi nama kasir'; return; }
      if (users.some((x) => (!u || x.id !== u.id) && x.nama.toLowerCase() === nama.toLowerCase())) { er.textContent = 'Nama sudah dipakai kasir lain'; return; }
      if (!u || a) { if (!/^\d{6,12}$/.test(a)) { er.textContent = 'PIN harus 6–12 angka'; return; } if (a !== b) { er.textContent = 'PIN tidak sama'; return; } }
      busy(e.currentTarget, true);
      try {
        const r = await api('saveKasirUser', { id: u ? u.id : '', nama, pin: a, jamMasuk: $('#uJM', el).value, jamPulang: $('#uJP', el).value, gantiRiwayat: !!(rb && !rb.classList.contains('hidden') && $('#uRiw', el).checked) });
        if (rb && !rb.classList.contains('hidden')) swrClear();
        toast(u ? 'Data ' + nama + ' tersimpan' : nama + ' ditambahkan. Masuk dengan PIN-nya di HP kasir.', 'ok', 3500); m.close(); done(r.users);
      } catch (ex) { busy(e.currentTarget, false); er.textContent = ex.message; }
    };
  }

  /* ---------- Laporan bulanan PDF (A4) ---------- */
  async function openReportPdf(month) {
    month = month || bizToday().slice(0, 7);
    const v = document.createElement('div'); v.id = 'rptView';
    v.innerHTML = '<div class="rpt-bar"><button class="rpt-back">← Kembali</button><b>Laporan ' + esc(window.KasLaporan ? KasLaporan.monthLabel(month) : month) + '</b><button class="rpt-print" disabled>Simpan PDF</button></div>' +
      '<div class="rpt-hint">Tekan <b>Simpan PDF</b>, lalu pilih <b>Simpan sebagai PDF</b> dengan ukuran kertas <b>A4</b>.</div><div class="rpt-wrap"><div class="rpt-scale"><div style="color:#fff;text-align:center;padding:40px">Menyiapkan laporan…</div></div></div>';
    document.body.append(v); document.body.style.overflow = 'hidden';
    const offL = layer(v, () => close());
    const close = () => { offL(); v.remove(); document.body.classList.remove('printing'); if (!$('.sheet')) document.body.style.overflow = ''; window.removeEventListener('resize', fit); };
    const fit = () => {
      const sc = $('.rpt-scale', v), pg = $('.rpt', v); if (!pg) return;
      const w = 210 * 3.7795, k = Math.min(1, (window.innerWidth - 16) / w);
      sc.style.transform = 'scale(' + k + ')'; sc.style.width = w + 'px'; sc.style.marginLeft = Math.max(8, (window.innerWidth - w * k) / 2) + 'px';
      sc.style.height = (pg.offsetHeight * k) + 'px';
    };
    $('.rpt-back', v).onclick = close;
    try {
      if (!window.KasLaporan) throw new Error('Modul laporan belum termuat. Tutup lalu buka lagi aplikasinya.');
      const d = await api('reportPdf', { month });
      if (!document.body.contains(v)) return;
      $('.rpt-scale', v).innerHTML = KasLaporan.build(d, { cafe: cafe(), logo: 'icons/logo.png' });
      fit(); window.addEventListener('resize', fit);
      const btn = $('.rpt-print', v); btn.disabled = false;
      btn.onclick = () => {
        const old = document.title; document.title = 'Laporan ' + cafe() + ' ' + KasLaporan.monthLabel(month);
        document.body.classList.add('printing');
        const after = () => { document.body.classList.remove('printing'); document.title = old; window.removeEventListener('afterprint', after); };
        window.addEventListener('afterprint', after);
        setTimeout(() => { window.print(); setTimeout(after, 1500); }, 60);
      };
    } catch (e) { $('.rpt-scale', v).innerHTML = '<div style="padding:30px 16px">' + errBox(e, () => { close(); openReportPdf(month); }) + '</div>'; $('.rpt-scale', v).style.transform = 'none'; }
  }

  function changePin(role) {
    const m = openSheet('<h3>Ganti PIN ' + role + '</h3><div class="field"><label>PIN baru (6–12 angka)</label><input class="input" id="p1" type="password" inputmode="numeric" maxlength="12" autocomplete="new-password"></div>' +
      '<div class="field"><label>Ulangi PIN baru</label><input class="input" id="p2" type="password" inputmode="numeric" maxlength="12" autocomplete="new-password"></div><div class="err-msg hidden" id="pErr" style="margin-bottom:10px"></div><button class="btn btn-primary" id="pSave">Simpan PIN</button>');
    $('#pSave', m.el).onclick = async (e) => {
      const a = $('#p1', m.el).value, b = $('#p2', m.el).value, er = $('#pErr', m.el); er.classList.remove('hidden');
      if (!/^\d{6,12}$/.test(a)) { er.textContent = 'PIN harus 6–12 angka'; return; }
      if (a !== b) { er.textContent = 'PIN tidak sama'; return; }
      busy(e.currentTarget, true);
      try { await api('changePin', { role, newPin: a }); toast('PIN ' + role + ' berhasil diganti', 'ok'); m.close(); } catch (ex) { busy(e.currentTarget, false); er.textContent = ex.message; }
    };
  }

  function editMenu() {
    const list = (S.master.menu || []).map((x) => Object.assign({}, x));
    const hpp = Object.fromEntries((S.master.hpp || []).map((h) => [h.nama, h]));
    let dirty = false;
    const m = openSheet('<h3>Menu & harga</h3><p class="faint" style="margin-top:-8px;font-size:13px">Matikan tombol untuk menyembunyikan menu dari kasir. Angka kecil = HPP dan % terhadap harga.</p>' + barDaftar({ ph: 'Cari menu…', kats: ['Tampil di kasir', 'Tidak tampil'], semua: 'Semua menu' }) + '<div id="mList"></div>' +
      '<div class="card" style="margin-top:14px;padding:12px;background:#fafbff"><b style="font-size:13.5px">Tambah menu baru</b><input class="input" id="nNama" placeholder="Nama menu" style="margin-top:8px;height:44px"><input class="input" id="nHarga" inputmode="numeric" placeholder="Harga" style="margin-top:8px;height:44px">' +
      '<button class="btn btn-ghost btn-sm" id="nAdd" style="margin-top:8px">+ Tambahkan & simpan</button><p class="faint" style="font-size:12px;margin:8px 0 0">Menu baru langsung tersimpan. Buat resepnya di Lainnya → HPP & resep agar HPP-nya terhitung.</p></div><div class="ld-bot"><button class="btn btn-primary" id="mSave">Simpan perubahan</button></div>',
      { beforeClose: () => !dirty || confirmBox('Ada perubahan belum disimpan', 'Perubahan nama, harga, atau status menu akan hilang. Tetap keluar?', 'Keluar', true) });
    const el = m.el;
    const st = { q: '', kat: '' };
    // hanya tampilannya yang urut abjad; urutan di layar kasir mengikuti Master Menu
    const draw = () => { $('#mList', el).innerHTML = list.map((x, i) => [x, i]).filter(([x]) => (!st.q || x.nama.toLowerCase().includes(st.q)) && (!st.kat || x.aktif === (st.kat === 'Tampil di kasir'))).sort((a, b) => abjad(a[0].nama, b[0].nama)).map(([x, i]) => { const h = hpp[x.nama]; return '<div class="menu-edit"><div><input class="input" data-i="' + i + '" data-f="nama" value="' + esc(x.nama) + '"><div class="faint" style="font-size:11.5px;margin:3px 2px 0">' + (h && h.adaResep ? 'HPP ' + rp(h.hpp) + ' · ' + (x.harga ? Math.round(h.hpp / x.harga * 100) : 0) + '%' : 'belum ada resep') + (x.aktif ? '' : ' · <span class="down">tidak tampil di kasir</span>') + '</div></div><input class="input num" data-i="' + i + '" data-f="harga" inputmode="numeric" value="' + esc(fmtDigits(x.harga)) + '"><button class="toggle' + (x.aktif ? ' on' : '') + '" data-t="' + i + '" aria-label="Aktif"></button></div>'; }).join('') || '<div class="empty">Menu tidak ditemukan</div>'; };
    draw(); pasangBar(el, st, 'menu', draw);
    $('#mList', el).addEventListener('input', (e) => { const f = e.target.dataset.f, i = +e.target.dataset.i; if (!f) return; dirty = true; if (f === 'harga') { e.target.value = fmtDigits(e.target.value); list[i].harga = Number(digits(e.target.value)); } else list[i].nama = e.target.value; });
    $('#mList', el).addEventListener('click', (e) => { const t = e.target.closest('[data-t]'); if (t) { list[+t.dataset.t].aktif = !list[+t.dataset.t].aktif; dirty = true; draw(); } });
    $('#nHarga', el).oninput = (e) => { e.target.value = fmtDigits(e.target.value); };
    $('#nAdd', el).onclick = async (e) => {
      const nama = $('#nNama', el).value.trim(), harga = Number(digits($('#nHarga', el).value));
      if (!nama) return toast('Isi nama menu', 'err');
      if (list.some((x) => x.nama.toLowerCase() === nama.toLowerCase())) return toast('Nama menu sudah ada', 'err');
      // simpan ke server memakai daftar menu yang sudah tersimpan + menu baru (perubahan lain yang belum disimpan tidak ikut)
      const saved = (S.master.menu || []).map((x) => Object.assign({}, x));
      const baru = { nama, harga, cc: 'Penjualan Minuman', satuan: 'Pcs', aktif: true };
      const btn = e.currentTarget; busy(btn, true, 'Menyimpan…');
      try {
        const sv = await api('saveMenu', { menu: saved.concat([baru]) }); applyMenu(sv);
        list.push(Object.assign({}, baru)); $('#nNama', el).value = ''; $('#nHarga', el).value = ''; draw();
        toast(nama + ' tersimpan', 'ok');
      } catch (ex) { toast(ex.message, 'err', 4500); }
      busy(btn, false);
    };
    $('#mSave', el).onclick = async (e) => {
      busy(e.currentTarget, true, 'Menyimpan…');
      try { const sv = await api('saveMenu', { menu: list }); applyMenu(sv); dirty = false; toast('Menu tersimpan', 'ok'); m.close(); viewMore(); } catch (ex) { busy(e.currentTarget, false); toast(ex.message, 'err', 4500); }
    };
  }

  /* ============================================================
     MULAI
     ============================================================ */
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    // Versi baru: service worker baru mengambil alih → muat ulang otomatis bila aman (tidak ada layar/keranjang terbuka)
    const hadCtrl = !!navigator.serviceWorker.controller; let reloading = false;
    const safe = () => !$('.sheet') && !$('#rptView') && !Object.keys(S.cart || {}).length && !document.querySelector('.btn.busy, [aria-busy="true"]');
    const doReload = () => { if (reloading) return; reloading = true; toast('Memperbarui aplikasi ke versi terbaru…'); setTimeout(() => location.reload(), 600); };
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadCtrl) return;
      if (safe()) doReload();
      else { S.updatePending = true; toast('Versi baru tersedia. Aplikasi diperbarui setelah transaksi ini.', 'warn', 4000); }
    });
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').then((reg) => {
      const check = () => reg.update().catch(() => { });
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
      setInterval(check, 30 * 60 * 1000);
      setInterval(() => { if (S.updatePending && safe()) doReload(); }, 5000);
    }).catch(() => { }));
  }
  // Kasir: perbarui daftar menu & pengaturan saat aplikasi dibuka kembali dari latar belakang
  let lastResume = Date.now();
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible' || !S.token || S.role !== 'kasir' || Date.now() - lastResume < 60000) return;
    lastResume = Date.now();
    const old = JSON.stringify([S.master && S.master.menu, S.master && S.master.settings, S.master && S.master.shift && S.master.shift.id]);
    await reloadMaster();
    const now = JSON.stringify([S.master.menu, S.master.settings, S.master.shift && S.master.shift.id]);
    if (old !== now && !$('.sheet')) renderKasir();
  });
  if (S.token && S.exp > Date.now()) start(); else renderLogin();
  navSoon();
})();
