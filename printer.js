/* ============================================================
   Cetak nota — printer thermal Bluetooth 58 mm (ESC/POS)
   - Cara 1 "bluetooth": langsung dari Chrome Android (Web Bluetooth / BLE)
   - Cara 2 "rawbt": lewat aplikasi RawBT (untuk printer yang hanya Bluetooth klasik)
   window.KasPrinter
   ============================================================ */
(function () {
  'use strict';
  const COLS = 32; // kertas 57/58 mm, font A = 32 huruf per baris
  const LS_KEY = 'kc2_printer';
  // Service BLE yang umum dipakai printer thermal murah
  const SERVICES = [0x18f0, 0xff00, 0xffe0, 0xfee7, 0xae30, 0xff12, 0xffb0,
    'e7810a71-73ae-499d-8c15-faa9aef0c3f2', '49535343-fe7d-4ae5-8fa9-9fafd205e455', '0000ff00-0000-1000-8000-00805f9b34fb'];
  const st = { device: null, ch: null, busy: false };
  const cfg = () => { try { return JSON.parse(localStorage.getItem(LS_KEY) || '{}'); } catch (e) { return {}; } };
  const saveCfg = (c) => { try { localStorage.setItem(LS_KEY, JSON.stringify(Object.assign(cfg(), c))); } catch (e) { /* */ } };
  const supported = () => !!(navigator.bluetooth && navigator.bluetooth.requestDevice);

  /* ---------- teks ---------- */
  const ascii = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[–—]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[·•]/g, '-').replace(/[^\x20-\x7e\n]/g, '');
  const num = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const center = (s) => { s = ascii(s).slice(0, COLS); const p = Math.floor((COLS - s.length) / 2); return ' '.repeat(Math.max(0, p)) + s; };
  const lr = (a, b) => { a = ascii(a); b = ascii(b); const sp = COLS - a.length - b.length; return sp >= 1 ? a + ' '.repeat(sp) + b : a.slice(0, Math.max(0, COLS - b.length - 1)) + ' ' + b; };
  const wrap = (s) => { s = ascii(s); const out = []; let line = ''; s.split(/\s+/).forEach((w) => { if ((line + ' ' + w).trim().length > COLS) { if (line) out.push(line); line = w.slice(0, COLS); } else line = (line + ' ' + w).trim(); }); if (line) out.push(line); return out; };
  const pad2 = (n) => String(n).padStart(2, '0');

  /* ---------- ESC/POS ---------- */
  function Buf() { this.a = []; }
  Buf.prototype.raw = function (arr) { for (const b of arr) this.a.push(b); return this; };
  Buf.prototype.text = function (s) { for (const ch of ascii(s)) this.a.push(ch.charCodeAt(0)); return this; };
  Buf.prototype.ln = function (s) { return this.text(s || '').raw([0x0a]); };
  Buf.prototype.init = function () { return this.raw([0x1b, 0x40, 0x1b, 0x74, 0x00]); };
  Buf.prototype.align = function (n) { return this.raw([0x1b, 0x61, n]); };
  Buf.prototype.bold = function (on) { return this.raw([0x1b, 0x45, on ? 1 : 0]); };
  Buf.prototype.size = function (n) { return this.raw([0x1d, 0x21, n]); }; // 0x00 normal, 0x11 2x
  Buf.prototype.feed = function (n) { return this.raw([0x1b, 0x64, n]); };
  Buf.prototype.image = function (img) { // GS v 0 raster
    if (!img) return this;
    // dikirim per potongan 24 baris: gambar besar sekaligus membuat sebagian printer tersendat (logo jadi gepeng)
    for (let y = 0; y < img.h; y += 24) {
      const h = Math.min(24, img.h - y);
      this.raw([0x1d, 0x76, 0x30, 0x00, img.wb & 0xff, img.wb >> 8, h & 0xff, h >> 8]);
      for (let i = y * img.wb; i < (y + h) * img.wb; i++) this.a.push(img.data[i]);
    }
    return this;
  };
  Buf.prototype.bytes = function () { return new Uint8Array(this.a); };

  /* ---------- logo → raster hitam-putih ----------
     Hanya garis gelap yang dicetak (tanpa titik-titik untuk warna krem) + satu garis lingkaran di tepi.
     Tinggi bisa dinaikkan (setelan printer) bila hasil cetak printer tertentu gepeng. */
  let logoCache = null;
  function loadLogo(src, w) {
    const h = Math.round(w * (cfg().logo || 100) / 100);
    if (logoCache && logoCache.h === h) return Promise.resolve(logoCache);
    return new Promise((res) => {
      const im = new Image();
      im.onload = () => {
        try {
          const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
          const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h);
          cx.imageSmoothingQuality = 'high'; cx.drawImage(im, 0, 0, w, h);
          const px = cx.getImageData(0, 0, w, h).data, wb = Math.ceil(w / 8), data = new Uint8Array(wb * h);
          const rx = w / 2 - 1, ry = h / 2 - 1, tebal = 2.2 / Math.min(rx, ry);
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4, lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
            const j = Math.sqrt(Math.pow((x + 0.5 - w / 2) / rx, 2) + Math.pow((y + 0.5 - h / 2) / ry, 2));
            if (lum < 150 || (j <= 1 && j > 1 - tebal)) data[y * wb + (x >> 3)] |= 0x80 >> (x & 7);
          }
          logoCache = { wb, h, data };
        } catch (e) { logoCache = null; }
        res(logoCache);
      };
      im.onerror = () => res(null);
      im.src = src;
    });
  }

  /* ---------- nomor nota dari ID transaksi ---------- */
  function notaNo(id, when) {
    const base = String(id || '').replace(/-\d+$/, '');
    // ID transaksi = 'T' + waktu (base36) + acak → nomor nota sama persis saat dicetak ulang
    const ts = /^T[0-9A-Z]{8}/.test(base) ? parseInt(base.slice(1, 9), 36) : 0;
    const d = ts > 1.6e12 && ts < 4e12 ? new Date(ts) : (when || new Date());
    const tail = base.slice(-3).toUpperCase();
    return 'SK-' + String(d.getFullYear()).slice(2) + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes()) + tail;
  }

  /* ---------- susunan nota (Model A) ----------
     n = { id, waktu: Date, kasir, items:[{nama, qty, harga}], metode, tunai, ulang }
     s = { nama, alamat, kontak, penutup, logo } */
  async function buildNota(n, s) {
    const b = new Buf().init();
    const d = n.waktu instanceof Date ? n.waktu : new Date();
    const items = n.items || [], total = items.reduce((a, x) => a + x.qty * x.harga, 0), qty = items.reduce((a, x) => a + x.qty, 0);
    const line = '-'.repeat(COLS);
    b.align(1);
    if (s.logo !== false) { const img = await loadLogo(s.logoSrc || 'icons/logo.png', 168); if (img) b.image(img).ln(''); }
    b.bold(true).ln(ascii(s.nama || 'SETIA KAWAN').toUpperCase().slice(0, COLS)).bold(false);
    if (s.tagline) b.ln(ascii(s.tagline).slice(0, COLS));
    if (s.alamat) wrap(s.alamat).forEach((x) => b.ln(x));
    if (s.kontak) wrap(s.kontak).forEach((x) => b.ln(x));
    b.align(0).ln(line);
    b.ln(lr('No', notaNo(n.id, d)));
    b.ln(lr('Tanggal', pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes())));
    if (n.kasir) b.ln(lr('Kasir', String(n.kasir).slice(0, 20)));
    if (n.pemesan) b.bold(true).ln(lr('Atas nama', String(n.pemesan).slice(0, 20))).bold(false);
    if (n.meja) b.bold(true).ln(lr('Meja', String(n.meja).slice(0, 12))).bold(false);
    b.ln(line);
    items.forEach((x) => { wrap(x.nama).forEach((t) => b.ln(t)); b.ln(lr('  ' + x.qty + ' x ' + num(x.harga), num(x.qty * x.harga))); });
    b.ln(line);
    b.ln(lr('Subtotal (' + qty + ' item)', num(total)));
    b.bold(true).ln(lr('TOTAL', 'Rp ' + num(total))).bold(false);
    b.ln(line);
    const tunai = n.metode === 'Cash' && n.tunai >= total ? n.tunai : 0;
    b.ln(lr('Bayar (' + (n.metode || 'Cash') + ')', num(tunai || total)));
    if (tunai) b.ln(lr('Kembali', num(tunai - total)));
    b.ln('='.repeat(COLS));
    b.align(1);
    wrap(s.penutup || 'Terima kasih sudah mampir!').forEach((x) => b.ln(x));
    if (n.ulang) b.ln('(cetak ulang)');
    b.align(0).feed(4);
    return b.bytes();
  }

  /* ---------- Bluetooth langsung (BLE) ---------- */
  async function findWritable(server) {
    const services = await server.getPrimaryServices();
    for (const sv of services) {
      let chars = [];
      try { chars = await sv.getCharacteristics(); } catch (e) { continue; }
      const c = chars.find((x) => x.properties.writeWithoutResponse) || chars.find((x) => x.properties.write);
      if (c) return c;
    }
    throw new Error('Printer tersambung, tapi jalur cetaknya tidak ditemukan. Coba cara "Lewat aplikasi RawBT".');
  }
  async function attach(device) {
    st.device = device;
    device.addEventListener('gattserverdisconnected', () => { st.ch = null; emit(); });
    const server = await withTimeout(device.gatt.connect(), 20000);
    st.ch = await withTimeout(findWritable(server), 20000);
    saveCfg({ nama: device.name || 'Printer', id: device.id });
    emit();
    return device.name || 'Printer';
  }
  // Batas waktu supaya tombol tidak diam tanpa kabar (mis. HP lama yang macet saat menyambung)
  function withTimeout(p, ms) {
    let t; const to = new Promise((_, rej) => { t = setTimeout(() => { const e = new Error('TIMEOUT'); e.name = 'TimeoutError'; rej(e); }, ms); });
    return Promise.race([p, to]).finally(() => clearTimeout(t));
  }
  const SARAN = ' Atau pilih cara "Lewat RawBT".';
  // Ubah error Bluetooth jadi pesan yang dimengerti kasir. e.batal = kasir sendiri menutup daftar printer.
  function pesanError(e) {
    const m = String(e && e.message || ''), n = e && e.name;
    let out;
    if (n === 'NotFoundError' && /cancel/i.test(m)) { out = new Error('Batal memilih printer'); out.batal = true; return out; }
    if (n === 'TimeoutError') out = new Error('Printer tidak menjawab. Pastikan printer menyala, dekat dengan HP, dan tidak sedang tersambung ke HP lain, lalu coba lagi.' + SARAN);
    else if (/adapter|not available|unavailable/i.test(m)) out = new Error('Bluetooth HP mati atau tidak bisa dipakai browser. Nyalakan Bluetooth & Lokasi (GPS), lalu coba lagi.' + SARAN);
    else if (/disabled|not supported|NotSupported|globally/i.test(m + ' ' + n)) out = new Error('Browser ini tidak bisa menyambung ke printer. Buka Kas-SK lewat Chrome.' + SARAN);
    else if (n === 'SecurityError' || n === 'NotAllowedError') out = new Error('Izin Bluetooth/Lokasi untuk browser ditolak. Izinkan di Pengaturan HP, lalu coba lagi.' + SARAN);
    else if (n === 'NetworkError') out = new Error('Gagal tersambung ke printer. Matikan lalu nyalakan printer, pastikan tidak tersambung ke HP lain, lalu coba lagi.' + SARAN);
    else out = new Error('Printer tidak bisa disambungkan di HP/browser ini (' + (n || 'Error') + (m ? ': ' + m : '') + '). Coba buka lewat Chrome, nyalakan Bluetooth & Lokasi.' + SARAN);
    return out;
  }
  async function connect() {
    if (!supported()) throw new Error('Browser ini tidak mendukung Bluetooth langsung. Buka Kas-SK lewat Chrome.' + SARAN);
    try {
      if (navigator.bluetooth.getAvailability && !(await navigator.bluetooth.getAvailability())) {
        const e = new Error('Bluetooth adapter not available'); e.name = 'NotFoundError'; throw e;
      }
      const device = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: SERVICES });
      return await attach(device);
    } catch (e) { st.ch = null; emit(); throw pesanError(e); }
  }
  async function reconnect() {
    if (st.ch) return true;
    try {
      if (st.device) { await attach(st.device); return true; }
      if (navigator.bluetooth && navigator.bluetooth.getDevices) {
        const c = cfg(), list = await navigator.bluetooth.getDevices();
        const dev = list.find((x) => x.id === c.id) || list.find((x) => x.name === c.nama);
        if (dev) { await attach(dev); return true; }
      }
    } catch (e) { st.ch = null; }
    return false;
  }
  async function writeBle(bytes) {
    if (!st.ch && !await reconnect()) { const e = new Error('Printer belum tersambung.'); e.code = 'NOCONN'; throw e; }
    // 20 byte per kiriman: batas aman BLE (MTU 23) di semua HP. HP lama (mis. Samsung 2015)
    // tidak menaikkan MTU, jadi kiriman lebih besar terpotong dan nota jadi rusak/acak.
    const ch = st.ch, chunk = 20, noResp = !!ch.properties.writeWithoutResponse;
    for (let i = 0; i < bytes.length; i += chunk) {
      const part = bytes.slice(i, i + chunk);
      if (noResp && ch.writeValueWithoutResponse) await ch.writeValueWithoutResponse(part);
      else if (ch.writeValueWithResponse) await ch.writeValueWithResponse(part);
      else await ch.writeValue(part);
      await new Promise((r) => setTimeout(r, noResp ? 25 : 4));
    }
  }

  /* ---------- lewat aplikasi RawBT ---------- */
  function sendRawBT(bytes) {
    let bin = ''; for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    window.location.href = 'rawbt:base64,' + btoa(bin);
  }

  async function printBytes(bytes) {
    if (st.busy) throw new Error('Printer sedang mencetak. Tunggu sebentar.');
    st.busy = true;
    try { if ((cfg().cara || 'bluetooth') === 'rawbt') sendRawBT(bytes); else await writeBle(bytes); }
    finally { st.busy = false; }
  }
  async function printNota(n, s) { return printBytes(await buildNota(n, s)); }
  async function testPrint(s) {
    const b = new Buf().init().align(1);
    if (!s || s.logo !== false) { const img = await loadLogo((s && s.logoSrc) || 'icons/logo.png', 168); if (img) b.image(img).ln(''); }
    b.bold(true).ln('TES PRINTER').bold(false).ln(ascii(s && s.nama || '')).ln('-'.repeat(COLS)).align(0)
      .ln(lr('Kiri', 'Kanan')).ln('12345678901234567890123456789012').align(1).ln('Kalau baris angka di atas pas').ln('1 baris, ukuran kertas benar').feed(4);
    return printBytes(b.bytes());
  }

  const subs = [];
  function emit() { subs.forEach((f) => { try { f(status()); } catch (e) { /* */ } }); }
  function status() { const c = cfg(); return { cara: c.cara || 'bluetooth', nama: c.nama || '', tersambung: !!st.ch, supported: supported(), logo: c.logo || 100 }; }

  window.KasPrinter = {
    connect, reconnect, printNota, testPrint, buildNota, status, notaNo,
    setCara: (c) => { saveCfg({ cara: c === 'rawbt' ? 'rawbt' : 'bluetooth' }); emit(); },
    setLogo: (n) => { saveCfg({ logo: n }); logoCache = null; },
    forget: () => { try { if (st.device && st.device.gatt.connected) st.device.gatt.disconnect(); } catch (e) { /* */ } st.device = null; st.ch = null; saveCfg({ nama: '', id: '' }); emit(); },
    onChange: (f) => subs.push(f)
  };
})();
