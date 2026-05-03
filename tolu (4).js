// ── AUTH STATE ──
let authUser = null;
function getUsers() { return JSON.parse(localStorage.getItem('kai_users') || '[]') }
function saveUsers(u) { localStorage.setItem('kai_users', JSON.stringify(u)) }
function findUser(email) { return getUsers().find(u => u.email.toLowerCase() === email.toLowerCase()) }

// ── ORDER HISTORY ──
function getOrders() { return JSON.parse(localStorage.getItem('kai_orders') || '[]') }
function saveOrders(o) { localStorage.setItem('kai_orders', JSON.stringify(o)) }
function saveOrder(order) { const orders = getOrders(); orders.unshift(order); saveOrders(orders) }

// ════════════════════════════════════════════════
// ── SEAT STORAGE SYSTEM (DYNAMIC & PERSISTENT) ──
// ════════════════════════════════════════════════

/**
 * Membuat key unik untuk menyimpan data kursi per kereta, rute, dan tanggal.
 * Contoh: kai_seats_1_GMR_YK_2025-04-07
 */
function getSeatKey(trainId, from, to, date) {
    return `kai_seats_${trainId}_${from}_${to}_${date}`;
}

/**
 * Mengambil daftar kursi yang sudah terisi dari localStorage.
 * Jika belum ada data → semua kursi kosong (array kosong).
 */
function getTakenSeats(trainId, from, to, date) {
    const key = getSeatKey(trainId, from, to, date);
    try {
        return JSON.parse(localStorage.getItem(key) || '[]');
    } catch (e) {
        return [];
    }
}

/**
 * Menyimpan kursi yang baru dipesan ke localStorage.
 * Menggabungkan dengan kursi yang sudah ada sebelumnya (deduplicated).
 */
function addTakenSeats(trainId, from, to, date, seats) {
    const key = getSeatKey(trainId, from, to, date);
    const current = getTakenSeats(trainId, from, to, date);
    const merged = [...new Set([...current, ...seats])];
    localStorage.setItem(key, JSON.stringify(merged));
}

/**
 * Menghapus semua data kursi untuk semua kereta (untuk reset demo).
 */
function clearAllSeatData() {
    const keys = Object.keys(localStorage).filter(k => k.startsWith('kai_seats_'));
    keys.forEach(k => localStorage.removeItem(k));
}

// ── MODAL CONTROL ──
function openModal(tab = 'login') {
    document.getElementById('auth-modal').classList.add('active');
    document.body.style.overflow = 'hidden';
    switchTab(tab); showLoginPanel();
    setTimeout(() => { const i = tab === 'login' ? document.getElementById('login-email') : document.getElementById('reg-firstname'); i && i.focus() }, 350);
}
function closeModal() { document.getElementById('auth-modal').classList.remove('active'); document.body.style.overflow = ''; resetModalForms() }
function handleOverlayClick(e) { if (e.target === document.getElementById('auth-modal')) closeModal() }
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); closeProfilModal() } });
function switchTab(tab) {
    ['login', 'register'].forEach(t => { document.getElementById('tab-' + t).classList.toggle('active', t === tab); document.getElementById('panel-' + t).classList.toggle('active', t === tab) });
    document.getElementById('modal-strip-subtitle').textContent = tab === 'login' ? 'Selamat datang kembali' : 'Buat akun gratis sekarang';
    showLoginPanel();
}
function showForgot() { document.getElementById('panel-login').style.display = 'none'; document.getElementById('modal-tabs').style.display = 'none'; document.getElementById('panel-forgot').classList.add('active'); document.getElementById('modal-strip-subtitle').textContent = 'Reset kata sandi'; document.getElementById('forgot-success').style.display = 'none'; document.getElementById('forgot-email').value = document.getElementById('login-email').value }
function showLoginPanel() { document.getElementById('panel-login').style.display = ''; document.getElementById('modal-tabs').style.display = ''; document.getElementById('panel-forgot').classList.remove('active') }
function resetModalForms() {
    ['login-email', 'login-password', 'reg-firstname', 'reg-lastname', 'reg-email', 'reg-phone', 'reg-password', 'reg-confirm-pw', 'forgot-email'].forEach(id => { const el = document.getElementById(id); if (el) el.value = '' });
    document.querySelectorAll('.mform-error').forEach(e => e.classList.remove('show'));
    document.querySelectorAll('.mform-input').forEach(e => e.classList.remove('error', 'success'));
    document.getElementById('login-success').style.display = 'none';
    document.getElementById('reg-success').style.display = 'none';
    document.getElementById('pw-strength').classList.remove('show');
}
function showError(id, msg) { const el = document.getElementById(id); if (!el) return; if (msg) el.textContent = msg; el.classList.add('show') }
function clearError(id) { const el = document.getElementById(id); if (el) el.classList.remove('show') }
function setInputState(id, state) { const el = document.getElementById(id); if (!el) return; el.classList.remove('error', 'success'); if (state) el.classList.add(state) }
function isValidEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) }
function isValidPhone(p) { return /^0[0-9]{8,12}$/.test(p.replace(/\s|-/g, '')) }
function togglePw(id, btn) { const i = document.getElementById(id); i.type = i.type === 'password' ? 'text' : 'password'; btn.textContent = i.type === 'text' ? '🙈' : '👁' }
function checkPwStrength(pw) {
    const se = document.getElementById('pw-strength'); const bars = [1, 2, 3, 4].map(i => document.getElementById('bar' + i)); const label = document.getElementById('pw-label');
    if (!pw) { se.classList.remove('show'); return } se.classList.add('show');
    let s = 0; if (pw.length >= 8) s++; if (/[A-Z]/.test(pw)) s++; if (/[0-9]/.test(pw)) s++; if (/[^A-Za-z0-9]/.test(pw)) s++;
    const lvl = [{}, { cls: 'weak', text: 'Lemah' }, { cls: 'weak', text: 'Lemah' }, { cls: 'fair', text: 'Cukup' }, { cls: 'good', text: 'Kuat' }];
    bars.forEach((b, i) => { b.className = 'pw-bar'; if (i < s) b.classList.add(lvl[s].cls) });
    label.textContent = 'Kekuatan: ' + (lvl[s].text || '');
}
function setLoading(btnId, spId, txId, loading) { const btn = document.getElementById(btnId), sp = document.getElementById(spId), tx = document.getElementById(txId); if (!btn) return; btn.disabled = loading; sp.style.display = loading ? 'block' : 'none'; tx.style.display = loading ? 'none' : 'inline' }

function submitLogin() {
    let valid = true;
    const email = document.getElementById('login-email').value.trim();
    const pw = document.getElementById('login-password').value;
    if (!isValidEmail(email)) { showError('login-email-err', 'Masukkan email yang valid'); setInputState('login-email', 'error'); valid = false } else setInputState('login-email', 'success');
    if (!pw) { showError('login-pw-err', 'Kata sandi tidak boleh kosong'); setInputState('login-password', 'error'); valid = false }
    if (!valid) return;
    setLoading('btn-login', 'login-spinner', 'login-btn-text', true);
    setTimeout(() => {
        setLoading('btn-login', 'login-spinner', 'login-btn-text', false);
        const user = findUser(email);
        if (!user) { showError('login-email-err', 'Email tidak terdaftar'); setInputState('login-email', 'error'); return }
        if (user.password !== btoa(pw)) { showError('login-pw-err', 'Kata sandi salah'); setInputState('login-password', 'error'); return }
        authUser = user;
        const se = document.getElementById('login-success');
        document.getElementById('login-success-name').textContent = `Halo, ${user.firstName}! 👋`;
        se.style.display = 'block';
        document.getElementById('panel-login').querySelectorAll('.mform-group,.forgot-link,.btn-modal-submit,.modal-divider,.social-btns,div[style*="text-align:center"]').forEach(el => el.style.display = 'none');
        setTimeout(() => { closeModal(); updateHeaderAuth(); notify(`Selamat datang kembali, ${user.firstName}! 🎉`); resetModalForms(); document.getElementById('panel-login').querySelectorAll('.mform-group,.forgot-link,.btn-modal-submit,.modal-divider,.social-btns').forEach(el => el.style.display = '') }, 1500);
    }, 1200);
}

function submitRegister() {
    let valid = true;
    const fn = document.getElementById('reg-firstname').value.trim();
    const ln = document.getElementById('reg-lastname').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const phone = document.getElementById('reg-phone').value.trim();
    const pw = document.getElementById('reg-password').value;
    const cpw = document.getElementById('reg-confirm-pw').value;
    const agree = document.getElementById('reg-agree').checked;
    if (!fn) { showError('reg-name-err', 'Nama depan tidak boleh kosong'); setInputState('reg-firstname', 'error'); valid = false } else setInputState('reg-firstname', 'success');
    if (!isValidEmail(email)) { showError('reg-email-err', 'Format email tidak valid'); setInputState('reg-email', 'error'); valid = false }
    else if (findUser(email)) { showError('reg-email-err', 'Email sudah terdaftar'); setInputState('reg-email', 'error'); valid = false }
    else setInputState('reg-email', 'success');
    if (!isValidPhone(phone)) { showError('reg-phone-err', 'Nomor HP tidak valid'); setInputState('reg-phone', 'error'); valid = false } else setInputState('reg-phone', 'success');
    if (pw.length < 8) { showError('reg-pw-err', 'Kata sandi minimal 8 karakter'); setInputState('reg-password', 'error'); valid = false } else setInputState('reg-password', 'success');
    if (pw !== cpw) { showError('reg-confirm-err', 'Konfirmasi kata sandi tidak cocok'); setInputState('reg-confirm-pw', 'error'); valid = false } else if (cpw) setInputState('reg-confirm-pw', 'success');
    if (!agree) { notify('Harap setujui syarat & ketentuan', false); valid = false }
    if (!valid) return;
    setLoading('btn-register', 'reg-spinner', 'reg-btn-text', true);
    setTimeout(() => {
        setLoading('btn-register', 'reg-spinner', 'reg-btn-text', false);
        const nu = { firstName: fn, lastName: ln, email, phone, password: btoa(pw), createdAt: new Date().toISOString() };
        const users = getUsers(); users.push(nu); saveUsers(users); authUser = nu;
        document.getElementById('reg-success').style.display = 'block';
        document.getElementById('panel-register').querySelectorAll('.name-row,.mform-group,.mform-check,.btn-modal-submit,div[style*="text-align:center"]').forEach(el => el.style.display = 'none');
        setTimeout(() => { closeModal(); updateHeaderAuth(); notify(`Selamat datang, ${fn}! Akun berhasil dibuat 🎉`); resetModalForms() }, 1800);
    }, 1400);
}

function submitForgot() {
    const email = document.getElementById('forgot-email').value.trim();
    if (!isValidEmail(email)) { showError('forgot-err', 'Masukkan email yang valid'); setInputState('forgot-email', 'error'); return }
    setInputState('forgot-email', 'success'); setLoading('btn-forgot', 'forgot-spinner', 'forgot-btn-text', true);
    setTimeout(() => { setLoading('btn-forgot', 'forgot-spinner', 'forgot-btn-text', false); document.getElementById('forgot-success').style.display = 'block'; document.getElementById('btn-forgot').style.display = 'none'; document.getElementById('forgot-email').closest('.mform-group').style.display = 'none'; document.querySelector('.alert-info').style.display = 'none' }, 1200);
}

function socialLogin(provider) {
    notify(`Menghubungkan dengan ${provider}...`);
    setTimeout(() => {
        const mu = { firstName: 'Demo', lastName: 'User', email: `demo.${provider.toLowerCase()}@kai.id`, phone: '081234567890', password: btoa('demo123'), createdAt: new Date().toISOString() };
        const users = getUsers(); if (!findUser(mu.email)) { users.push(mu); saveUsers(users) }
        authUser = mu; closeModal(); updateHeaderAuth(); notify(`Masuk dengan ${provider} berhasil! 🎉`);
    }, 1000);
}

function updateHeaderAuth() {
    const ad = document.getElementById('header-auth'), up = document.getElementById('user-pill');
    if (authUser) {
        ad.style.display = 'none'; up.style.display = 'flex';
        const init = (authUser.firstName[0] + (authUser.lastName ? authUser.lastName[0] : '')).toUpperCase();
        document.getElementById('user-avatar-initial').textContent = init;
        document.getElementById('user-pill-name').textContent = authUser.firstName;
        document.getElementById('dd-name').textContent = `${authUser.firstName} ${authUser.lastName || ''}`.trim();
        document.getElementById('dd-email').textContent = authUser.email;
    } else { ad.style.display = 'flex'; up.style.display = 'none' }
}

function toggleDropdown(e) { document.getElementById('user-pill').classList.toggle('open'); e.stopPropagation() }
document.addEventListener('click', () => { document.getElementById('user-pill').classList.remove('open') });
function logout() { authUser = null; updateHeaderAuth(); notify('Anda telah keluar dari akun 👋'); showSection('home') }

// ── PROFIL MODAL ──
function openProfilModal(tab = 'profil') {
    if (!authUser) { openModal('login'); return }
    fillProfilData();
    document.getElementById('profil-modal').classList.add('active');
    document.body.style.overflow = 'hidden';
    switchProfilTab(tab);
}
function closeProfilModal() { document.getElementById('profil-modal').classList.remove('active'); document.body.style.overflow = '' }
function switchProfilTab(tab) {
    ['profil', 'riwayat', 'loyalty'].forEach(t => {
        document.getElementById('ptab-' + t).classList.toggle('active', t === tab);
        document.getElementById('ppanel-' + t).style.display = t === tab ? 'block' : 'none';
    });
    if (tab === 'riwayat') renderRiwayatList();
    if (tab === 'loyalty') {
        document.getElementById('loyalty-points').textContent = (5000).toLocaleString('id-ID');
    }
}
function fillProfilData() {
    if (!authUser) return;
    document.getElementById('profil-avatar-big').textContent = (authUser.firstName[0] + (authUser.lastName ? authUser.lastName[0] : '')).toUpperCase();
    document.getElementById('profil-fullname').textContent = `${authUser.firstName} ${authUser.lastName || ''}`.trim();
    document.getElementById('profil-email-disp').textContent = authUser.email;
    document.getElementById('pv-firstname').textContent = authUser.firstName || '—';
    document.getElementById('pv-lastname').textContent = authUser.lastName || '—';
    document.getElementById('pv-email').textContent = authUser.email || '—';
    document.getElementById('pv-phone').textContent = authUser.phone || '—';
}
function showEditMode() {
    document.getElementById('profil-view-mode').style.display = 'none';
    document.getElementById('profil-edit-mode').style.display = 'block';
    document.getElementById('edit-firstname').value = authUser.firstName || '';
    document.getElementById('edit-lastname').value = authUser.lastName || '';
    document.getElementById('edit-email').value = authUser.email || '';
    document.getElementById('edit-phone').value = authUser.phone || '';
}
function hideEditMode() { document.getElementById('profil-view-mode').style.display = 'block'; document.getElementById('profil-edit-mode').style.display = 'none' }
function saveProfile() {
    if (!authUser) return;
    authUser.firstName = document.getElementById('edit-firstname').value.trim() || authUser.firstName;
    authUser.lastName = document.getElementById('edit-lastname').value.trim();
    authUser.email = document.getElementById('edit-email').value.trim() || authUser.email;
    authUser.phone = document.getElementById('edit-phone').value.trim();
    const users = getUsers();
    const idx = users.findIndex(u => u.email === authUser.email || u.createdAt === authUser.createdAt);
    if (idx > -1) { users[idx] = authUser; saveUsers(users) }
    fillProfilData(); hideEditMode(); updateHeaderAuth(); notify('Profil berhasil diperbarui! ✅');
}
function renderRiwayatList() {
    const container = document.getElementById('riwayat-list');
    const orders = getOrders().filter(o => authUser && o.userEmail === authUser.email);
    if (!orders.length) { container.innerHTML = '<div style="text-align:center;padding:2rem;color:var(--gray)">📭 Belum ada riwayat pembelian</div>'; return }
    container.innerHTML = orders.map(o => `
        <div class="history-order-card" onclick="viewOrderDetail('${o.orderId}')">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.5rem">
            <div style="font-family:'DM Mono',monospace;font-size:.8rem;color:var(--maroon);font-weight:600">${o.orderId}</div>
            <span class="order-status order-confirmed" style="padding:3px 10px;border-radius:20px;font-size:.7rem;font-weight:700;background:#e8f5e9;color:#2e7d32">✓ Terkonfirmasi</span>
          </div>
          <div style="font-weight:600;margin-bottom:4px">${o.trainName} — ${o.fromName} → ${o.toName}</div>
          <div style="display:flex;justify-content:space-between;font-size:.82rem;color:var(--gray)">
            <span>📅 ${o.dateLabel} • 👤 ${o.pax} penumpang • 💺 ${o.seats}</span>
            <span style="font-family:'Playfair Display',serif;font-weight:700;color:var(--maroon)">${fmtRupiah(o.totalAmount)}</span>
          </div>
        </div>`).join('');
}
function viewOrderDetail(orderId) {
    const order = getOrders().find(o => o.orderId === orderId);
    if (!order) return;
    closeProfilModal();
    state.selectedTrain = trains.find(t => t.id === order.trainId) || trains[0];
    state.selectedClass = order.kelas; state.selectedSeats = order.seats.split(', ');
    state.pax = order.pax; state.from = order.from; state.to = order.to;
    state.fromName = order.fromName; state.toName = order.toName;
    state.date = order.date; state.promoDiscount = order.promoDiscount || 0;
    state.passengers = order.passengers || [];
    state.contactEmail = order.contactEmail || ''; state.contactPhone = order.contactPhone || '';
    state.paymentMethod = order.paymentMethod || '—'; state.orderId = order.orderId;
    renderTicket(); showSection('ticket');
}

// ── MAIN APP ──
const state = { from: '', to: '', fromName: '', toName: '', date: '', pax: 1, tripType: 'sekali', selectedTrain: null, selectedClass: '', selectedSeats: [], promoDiscount: 0, promoCode: '', passengers: [], contactEmail: '', contactPhone: '', paymentMethod: 'BCA Virtual Account', orderId: '' };

const trains = [
    { id: 1, name: 'Argo Bromo Anggrek', number: 'KA 1', depart: '07:00', arrive: '14:05', duration: '7j 05m', classes: ['Eksekutif', 'Bisnis'], prices: { Eksekutif: 450000, Bisnis: 280000 }, available: { Eksekutif: 80, Bisnis: 80 } },
    { id: 2, name: 'Gajayana', number: 'KA 47', depart: '09:30', arrive: '17:10', duration: '7j 40m', classes: ['Eksekutif'], prices: { Eksekutif: 380000 }, available: { Eksekutif: 80 } },
    { id: 3, name: 'Fajar Utama', number: 'KA 75', depart: '12:00', arrive: '19:30', duration: '7j 30m', classes: ['Bisnis', 'Ekonomi'], prices: { Bisnis: 210000, Ekonomi: 145000 }, available: { Bisnis: 80, Ekonomi: 80 } },
    { id: 4, name: 'Senja Utama', number: 'KA 121', depart: '19:00', arrive: '02:30+1', duration: '7j 30m', classes: ['Bisnis', 'Ekonomi'], prices: { Bisnis: 205000, Ekonomi: 140000 }, available: { Bisnis: 80, Ekonomi: 80 } },
    { id: 5, name: 'Lodaya', number: 'KA 89', depart: '22:00', arrive: '05:40+1', duration: '7j 40m', classes: ['Eksekutif', 'Bisnis'], prices: { Eksekutif: 350000, Bisnis: 220000 }, available: { Eksekutif: 80, Bisnis: 80 } },
];

// Total kursi per gerbong (4 kolom × 20 baris)
const TOTAL_SEATS = 80;

function fmtRupiah(n) { return 'Rp ' + n.toLocaleString('id-ID') }
function notify(msg, ok = true) {
    const el = document.getElementById('notif');
    el.innerHTML = (ok ? '✓ ' : '⚠️ ') + msg;
    el.style.background = ok ? 'var(--maroon)' : '#c06000';
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 3500)
}
function generateOrderId() { const d = new Date().toISOString().slice(0, 10).replace(/-/g, ''); const r = Math.random().toString(36).slice(2, 7).toUpperCase(); return `KAI-${d}-${r}` }

const allSections = ['home', 'results', 'seat', 'passenger', 'payment', 'ticket', 'jadwal', 'cek-pesanan', 'promo-page', 'bantuan'];
function showSection(name) {
    allSections.forEach(s => document.getElementById(s + '-section').style.display = 'none');
    document.getElementById(name + '-section').style.display = 'block';
    const bookingSections = ['results', 'seat', 'passenger', 'payment', 'ticket'];
    document.getElementById('steps-bar').style.display = bookingSections.includes(name) ? 'block' : 'none';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    updateSteps(name);
}

function navClick(name) {
    showSection(name);
    document.querySelectorAll('nav a').forEach(a => a.classList.remove('active'));
    const map = { home: 'nav-beranda', jadwal: 'nav-jadwal', 'cek-pesanan': 'nav-cek-pesanan', 'promo-page': 'nav-promo', bantuan: 'nav-bantuan' };
    if (map[name]) document.getElementById(map[name]).classList.add('active');
    if (name === 'jadwal') initJadwal();
    if (name === 'cek-pesanan') initCekPesanan();
    if (name === 'promo-page') initPromoPage();
    if (name === 'bantuan') initBantuan();
}

function updateSteps(name) {
    const map = { results: 2, seat: 3, passenger: 4, payment: 5, ticket: 6 };
    const cur = map[name] || 1;
    for (let i = 1; i <= 6; i++) { const el = document.getElementById('step' + i); if (!el) continue; el.className = 'step-item'; if (i < cur) el.classList.add('done'); else if (i === cur) el.classList.add('active'); el.querySelector('.step-num').textContent = i < cur ? '✓' : i }
}

document.getElementById('depart-date').min = new Date().toISOString().split('T')[0];
document.getElementById('depart-date').value = new Date().toISOString().split('T')[0];

function setTripType(btn, type) { document.querySelectorAll('.trip-tab').forEach(b => b.classList.remove('active')); btn.classList.add('active'); state.tripType = type }
function changePax(d) { state.pax = Math.max(1, Math.min(6, state.pax + d)); document.getElementById('pax-count').textContent = state.pax }
function swapStations() { const f = document.getElementById('from-station'), t = document.getElementById('to-station');[f.value, t.value] = [t.value, f.value]; notify('Stasiun ditukar!') }
function quickSearch(from, to, fn, tn) { document.getElementById('from-station').value = from; document.getElementById('to-station').value = to; searchTrains() }
function activateSort(btn) { document.querySelectorAll('.sort-btn').forEach(b => b.classList.remove('active')); btn.classList.add('active') }

function searchTrains() {
    const from = document.getElementById('from-station'), to = document.getElementById('to-station'), date = document.getElementById('depart-date').value;
    if (!from.value || !to.value) { notify('Pilih stasiun asal dan tujuan', false); return }
    if (from.value === to.value) { notify('Stasiun asal dan tujuan tidak boleh sama', false); return }
    state.from = from.value; state.to = to.value;
    state.fromName = from.options[from.selectedIndex].text.split(' (')[0];
    state.toName = to.options[to.selectedIndex].text.split(' (')[0];
    state.date = date; renderResults(); showSection('results');
}

function renderResults() {
    document.getElementById('results-title').textContent = `${state.fromName} → ${state.toName}`;
    const d = new Date(state.date);
    const dn = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const mn = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    document.getElementById('results-meta').textContent = `${dn[d.getDay()]}, ${d.getDate()} ${mn[d.getMonth()]} ${d.getFullYear()} • ${state.pax} Penumpang Dewasa`;
    const list = document.getElementById('train-list');
    list.innerHTML = trains.map(t => {
        const mp = Math.min(...Object.values(t.prices));
        // Hitung kursi yang sudah terisi untuk kereta ini
        const taken = getTakenSeats(t.id, state.from, state.to, state.date);
        const takenCount = taken.length;
        const availCount = TOTAL_SEATS - takenCount;
        const cb = t.classes.map(c => {
            const classTaken = taken.length;
            const classAvail = Math.max(0, t.available[c] - Math.floor(classTaken / t.classes.length));
            return `<span class="class-badge class-${c.toLowerCase()}">${c} (${classAvail} kursi)</span>`;
        }).join('');
        const availBadge = availCount < 10
            ? `<span style="font-size:.72rem;color:#c0392b;font-weight:700;background:#fef0ee;border:1px solid #e74c3c;padding:2px 8px;border-radius:10px;">🔴 Hampir Penuh (${availCount} sisa)</span>`
            : `<span style="font-size:.72rem;color:#2e7d32;font-weight:600;background:#f0fdf0;border:1px solid #4caf50;padding:2px 8px;border-radius:10px;">🟢 ${availCount} kursi tersedia</span>`;
        return `<div class="train-card animate-in" onclick="selectTrain(${t.id})">
<div class="train-card-inner">
  <div class="train-badge"><div class="train-name">${t.name}</div><div class="train-number">${t.number}</div></div>
  <div>
    <div class="train-time"><div class="time-block"><div class="time-big">${t.depart}</div><div class="time-station">${state.from}</div></div><div class="duration-block"><div class="duration-line"></div><div class="duration-text">${t.duration}</div></div><div class="time-block"><div class="time-big">${t.arrive}</div><div class="time-station">${state.to}</div></div></div>
    <div style="margin-top:8px">${availBadge}</div>
  </div>
  <div class="train-class-badges">${cb}</div>
  <div class="price-block"><div class="price-from">Mulai dari</div><div class="price-amount">${fmtRupiah(mp)}</div><div class="price-per">/ orang</div></div>
  <button class="btn-select" onclick="event.stopPropagation();selectTrain(${t.id})">Pilih →</button>
</div></div>`;
    }).join('');
}

function selectTrain(id) {
    state.selectedTrain = trains.find(t => t.id === id);
    state.selectedClass = state.selectedTrain.classes[0];
    state.selectedSeats = [];
    renderSeatSection();
    showSection('seat');
}

// ══════════════════════════════════════════════════════
// SEAT SECTION — DINAMIS: semua kosong, terisi saat pesan
// ══════════════════════════════════════════════════════
function renderSeatSection() {
    const t = state.selectedTrain, price = t.prices[state.selectedClass];

    // Update label kelas
    document.getElementById('seat-class-label').textContent = state.selectedClass;

    // Summary panel
    document.getElementById('sum-train').textContent = t.name;
    document.getElementById('sum-route').textContent = `${state.from} → ${state.to}`;
    document.getElementById('sum-depart').textContent = `${t.depart} → ${t.arrive}`;
    document.getElementById('sum-class').textContent = state.selectedClass;
    document.getElementById('sum-pax').textContent = `${state.pax} Dewasa`;
    document.getElementById('sum-price-base').textContent = fmtRupiah(price * state.pax);
    updateSeatSummary();

    buildSeatGrid();
}

/**
 * Membangun grid kursi berdasarkan data localStorage.
 * Kursi yang pernah dipesan → terisi (taken).
 * Kursi yang belum pernah dipesan → kosong (available).
 */
function buildSeatGrid() {
    const t = state.selectedTrain;

    // Ambil kursi terisi dari localStorage (persisten)
    const takenFromStorage = getTakenSeats(t.id, state.from, state.to, state.date);

    const totalSeats = TOTAL_SEATS;
    const takenCount = takenFromStorage.length;
    const availableCount = totalSeats - takenCount;

    // Update statistik
    document.getElementById('seat-stats').innerHTML = `
        <div class="stat-badge stat-capacity">🚃 Total: ${totalSeats} kursi</div>
        <div class="stat-badge stat-empty">✅ Tersedia: ${availableCount}</div>
        <div class="stat-badge stat-taken">🔴 Terisi: ${takenCount}</div>
      `;

    // Update occupancy bar
    const pct = Math.round((takenCount / totalSeats) * 100);
    document.getElementById('occupancy-pct').textContent = `${pct}% terisi`;
    document.getElementById('occupancy-fill').style.width = `${pct}%`;

    // Render grid kursi
    const grid = document.getElementById('seat-grid');
    const cols = ['A', 'B', 'C', 'D'];
    let html = '';
    for (let r = 1; r <= 20; r++) {
        html += `<div class="seat-row"><div class="seat-row-num">${r}</div>`;
        cols.forEach((c, ci) => {
            const sid = `${r}${c}`;
            const isTaken = takenFromStorage.includes(sid);
            const isSelected = state.selectedSeats.includes(sid);
            if (ci === 2) html += `<div class="seat-gap"></div>`;
            html += `<div class="seat ${isTaken ? 'taken' : ''} ${isSelected ? 'selected' : ''}"
            id="seat-${sid}"
            onclick="toggleSeat('${sid}',${isTaken})"
            title="${isTaken ? '❌ Sudah terisi' : `Kursi ${sid} — Klik untuk pilih`}"
          >${sid}</div>`;
        });
        html += '</div>';
    }
    grid.innerHTML = html;
}

function toggleSeat(sid, isTaken) {
    if (isTaken) {
        notify(`Kursi ${sid} sudah terisi oleh penumpang lain`, false);
        return;
    }
    const el = document.getElementById('seat-' + sid);
    const idx = state.selectedSeats.indexOf(sid);
    if (idx > -1) {
        state.selectedSeats.splice(idx, 1);
        el.classList.remove('selected');
    } else {
        if (state.selectedSeats.length >= state.pax) {
            notify(`Maksimal ${state.pax} kursi yang bisa dipilih`, false);
            return;
        }
        state.selectedSeats.push(sid);
        el.classList.add('selected');
    }
    updateSeatSummary();
}

function updateSeatSummary() {
    const t = state.selectedTrain, price = t ? t.prices[state.selectedClass] : 0;
    document.getElementById('sum-seats').textContent = state.selectedSeats.length ? state.selectedSeats.join(', ') : '—';
    document.getElementById('sum-total').textContent = fmtRupiah(price * state.pax + 7500);
    const btn = document.getElementById('btn-continue-seat');
    const ready = state.selectedSeats.length === state.pax;
    btn.disabled = !ready;
    btn.style.opacity = ready ? '1' : '.5';
}

/**
 * Simulasi: booking oleh penumpang lain (5 kursi random).
 * Digunakan untuk demo agar terlihat kursi berkurang.
 */
function simulateOtherBooking() {
    if (!state.selectedTrain) { notify('Pilih kereta terlebih dahulu', false); return }
    const t = state.selectedTrain;
    const taken = getTakenSeats(t.id, state.from, state.to, state.date);
    const cols = ['A', 'B', 'C', 'D'];
    const newSeats = [];
    let attempts = 0;
    while (newSeats.length < 5 && attempts < 100) {
        attempts++;
        const row = Math.floor(Math.random() * 20) + 1;
        const col = cols[Math.floor(Math.random() * 4)];
        const sid = `${row}${col}`;
        if (!taken.includes(sid) && !newSeats.includes(sid) && !state.selectedSeats.includes(sid)) {
            newSeats.push(sid);
        }
    }
    if (newSeats.length === 0) { notify('Semua kursi sudah penuh!', false); return }
    addTakenSeats(t.id, state.from, state.to, state.date, newSeats);
    buildSeatGrid(); // refresh tampilan kursi
    notify(`Simulasi: ${newSeats.length} kursi baru terisi (${newSeats.join(', ')})`);
}

/**
 * Reset semua data kursi untuk demo ulang.
 */
function resetSeatData() {
    clearAllSeatData();
    state.selectedSeats = [];
    if (state.selectedTrain) {
        buildSeatGrid();
        notify('Semua kursi telah direset ke kondisi kosong 🔄');
    } else {
        notify('Data kursi berhasil direset 🔄');
    }
}

function goToPassenger() {
    if (state.selectedSeats.length < state.pax) { notify(`Pilih ${state.pax} kursi terlebih dahulu`, false); return }
    const container = document.getElementById('passenger-forms'); let html = '';
    for (let i = 0; i < state.pax; i++) {
        const defName = (i === 0 && authUser) ? `${authUser.firstName} ${authUser.lastName || ''}`.trim() : '';
        const defNik = i === 0 ? '3201234567890001' : '';
        html += `<div class="passenger-form-card animate-in"><div class="passenger-card-title">👤 Penumpang ${i + 1}${i === 0 ? ' (Pemesan)' : ''} — Kursi ${state.selectedSeats[i] || '?'}</div>
<div class="form-grid-3" style="margin-bottom:1rem">
  <div class="form-group"><label class="form-label">Titel</label><select class="form-select" id="pax-title-${i}"><option>Tn.</option><option>Ny.</option><option>Nn.</option><option>Dr.</option></select></div>
  <div class="form-group" style="grid-column:span 2"><label class="form-label">Nama Lengkap (sesuai KTP)</label><input type="text" class="form-input" id="pax-name-${i}" placeholder="Nama sesuai identitas" value="${defName}"></div>
</div>
<div class="form-grid-2">
  <div class="form-group"><label class="form-label">NIK / No. Identitas</label><input type="text" class="form-input" id="pax-nik-${i}" placeholder="16 digit NIK" maxlength="16" value="${defNik}"></div>
  <div class="form-group"><label class="form-label">Tanggal Lahir</label><input type="date" class="form-input" id="pax-dob-${i}" value="${i === 0 ? '1990-05-15' : ''}"></div>
</div></div>`;
    }
    container.innerHTML = html;
    if (authUser) { document.getElementById('contact-email').value = authUser.email; document.getElementById('contact-phone').value = authUser.phone || '' }
    updatePassengerSummary(); showSection('passenger');
}

function updatePassengerSummary() {
    const t = state.selectedTrain, price = t.prices[state.selectedClass] * state.pax, disc = state.promoDiscount;
    document.getElementById('ps-train').textContent = t.name;
    document.getElementById('ps-route').textContent = `${state.fromName} → ${state.toName}`;
    const d = new Date(state.date), mn = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    document.getElementById('ps-date').textContent = `${d.getDate()} ${mn[d.getMonth()]} ${d.getFullYear()}`;
    document.getElementById('ps-seats').textContent = state.selectedSeats.join(', ');
    document.getElementById('ps-price').textContent = fmtRupiah(price);
    document.getElementById('ps-total').textContent = fmtRupiah(price + 7500 - disc);
    if (disc > 0) { document.getElementById('ps-discount-row').style.display = 'flex'; document.getElementById('ps-discount').textContent = '- ' + fmtRupiah(disc) }
}

function applyPromo() {
    const code = document.getElementById('promo-code').value.trim().toUpperCase();
    const promos = { 'MUDIK40': .4, 'WEEKEND25': .25, 'MEMBER15': .15 };
    const msg = document.getElementById('promo-msg');
    if (promos[code]) {
        const base = state.selectedTrain.prices[state.selectedClass] * state.pax;
        state.promoDiscount = Math.round(base * promos[code]); state.promoCode = code;
        msg.style.color = 'green'; msg.textContent = `✓ Kode berhasil! Hemat ${(promos[code] * 100).toFixed(0)}% = ${fmtRupiah(state.promoDiscount)}`;
        updatePassengerSummary(); notify('Kode promo berhasil digunakan!');
    } else if (code) { msg.style.color = 'red'; msg.textContent = '✗ Kode promo tidak valid atau sudah kadaluarsa'; notify('Kode promo tidak valid', false) }
}

function goToPayment() {
    state.passengers = [];
    for (let i = 0; i < state.pax; i++) {
        state.passengers.push({
            title: document.getElementById(`pax-title-${i}`)?.value || 'Tn.',
            name: document.getElementById(`pax-name-${i}`)?.value || 'Penumpang',
            nik: document.getElementById(`pax-nik-${i}`)?.value || '',
            dob: document.getElementById(`pax-dob-${i}`)?.value || ''
        })
    }
    state.contactEmail = document.getElementById('contact-email').value || '';
    state.contactPhone = document.getElementById('contact-phone').value || '';
    const t = state.selectedTrain, price = t.prices[state.selectedClass] * state.pax, disc = state.promoDiscount, total = price + 7500 - disc;
    state.orderId = generateOrderId();
    document.getElementById('pay-order-id').textContent = state.orderId;
    document.getElementById('pay-train').textContent = t.name;
    document.getElementById('pay-route').textContent = `${state.fromName} → ${state.toName}`;
    const d = new Date(state.date), mn = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    document.getElementById('pay-date').textContent = `${d.getDate()} ${mn[d.getMonth()]} ${d.getFullYear()}`;
    document.getElementById('pay-seats').textContent = state.selectedSeats.join(', ');
    document.getElementById('pay-pax-name').textContent = state.passengers[0]?.name || '—';
    document.getElementById('pay-price').textContent = fmtRupiah(price);
    document.getElementById('pay-total').textContent = fmtRupiah(total);
    if (disc > 0) { document.getElementById('pay-disc-row').style.display = 'flex'; document.getElementById('pay-disc').textContent = '- ' + fmtRupiah(disc) }
    startCountdown(); showSection('payment');
}

let countdownInterval;
function startCountdown() {
    clearInterval(countdownInterval); let seconds = 900;
    countdownInterval = setInterval(() => {
        seconds--;
        const m = Math.floor(seconds / 60).toString().padStart(2, '0'), s = (seconds % 60).toString().padStart(2, '0');
        const el = document.getElementById('countdown'); if (el) el.textContent = `${m}:${s}`;
        if (seconds <= 0) { clearInterval(countdownInterval); notify('Waktu habis! Pesanan dibatalkan.', false); showSection('home') }
    }, 1000);
}

function selectPayment(el) { document.querySelectorAll('.payment-option').forEach(o => o.classList.remove('selected')); el.classList.add('selected'); state.paymentMethod = el.querySelector('.payment-name').textContent }

function processPayment() {
    clearInterval(countdownInterval);
    notify('Memproses pembayaran...');
    setTimeout(() => {
        // ══════════════════════════════════════════════
        // SIMPAN KURSI YANG DIPESAN KE LOCALSTORAGE
        // Kursi ini akan langsung terisi di semua sesi berikutnya
        // ══════════════════════════════════════════════
        const t = state.selectedTrain;
        addTakenSeats(t.id, state.from, state.to, state.date, state.selectedSeats);

        renderTicket();
        const price = t.prices[state.selectedClass] * state.pax, disc = state.promoDiscount;
        const d = new Date(state.date), mn = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'], dn = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        const order = {
            orderId: state.orderId, trainId: t.id, trainName: t.name, trainNumber: t.number,
            from: state.from, to: state.to, fromName: state.fromName, toName: state.toName,
            date: state.date, dateLabel: `${dn[d.getDay()]}, ${d.getDate()} ${mn[d.getMonth()]} ${d.getFullYear()}`,
            kelas: state.selectedClass, seats: state.selectedSeats.join(', '), pax: state.pax,
            passengers: state.passengers, contactEmail: state.contactEmail, contactPhone: state.contactPhone,
            paymentMethod: state.paymentMethod, totalAmount: price + 7500 - disc,
            promoDiscount: disc, promoCode: state.promoCode,
            depart: t.depart, arrive: t.arrive, duration: t.duration,
            paidAt: new Date().toISOString(), userEmail: authUser ? authUser.email : ''
        };
        saveOrder(order);
        showSection('ticket');
        notify('Pembayaran berhasil! Kursi telah terkunci. 🎉');
    }, 1500);
}

function renderTicket() {
    const t = state.selectedTrain, price = t.prices[state.selectedClass] * state.pax, disc = state.promoDiscount, total = price + 7500 - disc;
    const pax0 = state.passengers[0] || { name: 'Penumpang', nik: '3201234567890001', title: 'Tn.' };
    const d = new Date(state.date), dn = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'], mn = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    document.getElementById('tk-order-id').textContent = state.orderId;
    document.getElementById('tk-barcode-num').textContent = state.orderId;
    document.getElementById('tk-from-code').textContent = state.from;
    document.getElementById('tk-from-full').textContent = state.fromName;
    document.getElementById('tk-to-code').textContent = state.to;
    document.getElementById('tk-to-full').textContent = state.toName;
    document.getElementById('tk-depart-time').textContent = t.depart;
    document.getElementById('tk-arrive-time').textContent = t.arrive;
    document.getElementById('tk-duration').textContent = t.duration;
    document.getElementById('tk-date').textContent = `${dn[d.getDay()]}, ${d.getDate()} ${mn[d.getMonth()]} ${d.getFullYear()}`;
    document.getElementById('tk-train-name').textContent = t.name;
    document.getElementById('tk-train-num').textContent = t.number;
    document.getElementById('tk-class').textContent = state.selectedClass;
    document.getElementById('tk-seat').textContent = `3 / ${state.selectedSeats.join(', ')}`;
    document.getElementById('tk-pax-name').textContent = `${pax0.title} ${pax0.name}`;
    document.getElementById('tk-nik').textContent = pax0.nik || '3201234567890001';
    document.getElementById('tk-pay-desc').textContent = `${t.name} — ${state.selectedClass} (${state.pax} pax)`;
    document.getElementById('tk-pay-base').textContent = fmtRupiah(price);
    document.getElementById('tk-total').textContent = fmtRupiah(total);
    document.getElementById('tk-payment-method').textContent = state.paymentMethod;
    document.getElementById('tk-paid-at').textContent = new Date().toLocaleString('id-ID');
    document.getElementById('tk-contact-phone').textContent = state.contactPhone;
    if (disc > 0) { document.getElementById('tk-disc-row').style.display = 'flex'; document.getElementById('tk-disc').textContent = '- ' + fmtRupiah(disc) }
    const qr = document.getElementById('qr-visual');
    const cells = [1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 1, 0];
    qr.innerHTML = cells.map(c => `<div class="${c ? 'qr-cell' : 'qr-blank'}"></div>`).join('');
}

function downloadTicket() { notify('Gunakan Cetak/Simpan PDF untuk menyimpan tiket'); window.print() }

// ── JADWAL PAGE ──
function initJadwal() {
    document.getElementById('jadwal-date').value = new Date().toISOString().split('T')[0];
    renderJadwal();
}
function renderJadwal() {
    const allJadwal = [
        { name: 'Argo Bromo Anggrek', no: 'KA 1', from: 'Gambir', to: 'Yogyakarta', dep: '07:00', arr: '14:05', dur: '7j 05m', kelas: 'Eksekutif', harga: 450000, status: 'tepat' },
        { name: 'Gajayana', no: 'KA 47', from: 'Gambir', to: 'Malang', dep: '09:30', arr: '19:00', dur: '9j 30m', kelas: 'Eksekutif', harga: 380000, status: 'tepat' },
        { name: 'Fajar Utama', no: 'KA 75', from: 'Gambir', to: 'Yogyakarta', dep: '12:00', arr: '19:30', dur: '7j 30m', kelas: 'Bisnis/Ekonomi', harga: 145000, status: 'tepat' },
        { name: 'Argo Wilis', no: 'KA 5', from: 'Bandung', to: 'Surabaya Gubeng', dep: '07:00', arr: '15:55', dur: '8j 55m', kelas: 'Eksekutif', harga: 400000, status: 'tepat' },
        { name: 'Senja Utama', no: 'KA 121', from: 'Gambir', to: 'Yogyakarta', dep: '19:00', arr: '02:30', dur: '7j 30m', kelas: 'Bisnis/Ekonomi', harga: 140000, status: 'tepat' },
        { name: 'Lodaya', no: 'KA 89', from: 'Bandung', to: 'Solo Balapan', dep: '07:30', arr: '14:20', dur: '6j 50m', kelas: 'Eksekutif/Bisnis', harga: 220000, status: 'terlambat' },
        { name: 'Sawunggalih', no: 'KA 133', from: 'Semarang Tawang', to: 'Gambir', dep: '06:00', arr: '12:10', dur: '6j 10m', kelas: 'Eksekutif', harga: 350000, status: 'tepat' },
        { name: 'Bangunkarta', no: 'KA 67', from: 'Surabaya Gubeng', to: 'Gambir', dep: '14:00', arr: '23:30', dur: '9j 30m', kelas: 'Eksekutif/Bisnis', harga: 300000, status: 'tepat' },
    ];
    const fromF = document.getElementById('jadwal-from').value;
    const toF = document.getElementById('jadwal-to').value;
    const filtered = allJadwal.filter(j => (!fromF || j.from.toLowerCase().includes(fromF.toLowerCase())) && (!toF || j.to.toLowerCase().includes(toF.toLowerCase())));
    const tbody = document.getElementById('jadwal-tbody');
    if (!filtered.length) { tbody.innerHTML = '<tr><td colspan="11" style="text-align:center;padding:2rem;color:var(--gray)">Tidak ada jadwal yang cocok</td></tr>'; return }
    tbody.innerHTML = filtered.map(j => `<tr>
        <td><strong>${j.name}</strong></td><td style="font-family:monospace;font-size:.8rem">${j.no}</td>
        <td>${j.from}</td><td>${j.to}</td>
        <td style="font-family:monospace;font-weight:600">${j.dep}</td>
        <td style="font-family:monospace;font-weight:600">${j.arr}</td>
        <td style="color:var(--gray)">${j.dur}</td>
        <td><span class="class-badge class-${j.kelas.split('/')[0].toLowerCase()}" style="font-size:.65rem">${j.kelas}</span></td>
        <td style="font-family:'Playfair Display',serif;color:var(--maroon);font-weight:700">${fmtRupiah(j.harga)}</td>
        <td><span class="badge-status status-${j.status}">${j.status === 'tepat' ? '✓ Tepat Waktu' : '⚠ Terlambat'}</span></td>
        <td><button class="btn-select" style="padding:6px 14px;font-size:.75rem" onclick="quickSearchJadwal('${j.from}','${j.to}')">Pesan</button></td>
      </tr>`).join('');
}
function quickSearchJadwal(from, to) {
    const fromMap = { 'Gambir': 'GMR', 'Bandung': 'BD', 'Semarang Tawang': 'SMT', 'Surabaya Gubeng': 'SGU', 'Yogyakarta': 'YK', 'Solo Balapan': 'SLO', 'Malang': 'ML' };
    const fv = fromMap[from] || 'GMR', tv = fromMap[to] || 'YK';
    document.getElementById('from-station').value = fv; document.getElementById('to-station').value = tv;
    state.fromName = from; state.toName = to; state.from = fv; state.to = tv; state.date = new Date().toISOString().split('T')[0];
    renderResults(); showSection('results');
    document.getElementById('nav-beranda').classList.add('active');
    document.getElementById('nav-jadwal').classList.remove('active');
}

// ── CEK PESANAN ──
function initCekPesanan() {
    const container = document.getElementById('all-orders-list');
    const orders = getOrders().filter(o => authUser ? o.userEmail === authUser.email : true);
    if (!orders.length) { container.innerHTML = '<div style="text-align:center;padding:2rem;color:var(--gray)">📭 Tidak ada pesanan tersimpan.<br><small>Lakukan pemesanan tiket untuk melihat riwayat di sini.</small></div>'; return }
    container.innerHTML = orders.map(o => `
        <div class="order-card" onclick="viewOrderFromCek('${o.orderId}')">
          <div class="order-card-header"><div class="order-id">${o.orderId}</div><span class="order-status order-confirmed">✓ Terkonfirmasi</span></div>
          <div style="font-weight:700;font-size:1rem;margin-bottom:.5rem">${o.trainName}</div>
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.5rem">
            <div><div style="font-size:.875rem;color:var(--text)">${o.fromName} → ${o.toName}</div><div style="font-size:.8rem;color:var(--gray);margin-top:2px">📅 ${o.dateLabel} • 💺 Kursi: ${o.seats} • 👤 ${o.pax} penumpang</div></div>
            <div style="text-align:right"><div style="font-family:'Playfair Display',serif;font-size:1.1rem;font-weight:700;color:var(--maroon)">${fmtRupiah(o.totalAmount)}</div><div style="font-size:.72rem;color:var(--gray)">${o.paymentMethod}</div></div>
          </div>
        </div>`).join('');
}
function cekPesanan() {
    const input = document.getElementById('cek-order-input').value.trim().toUpperCase();
    const result = document.getElementById('cek-pesanan-result');
    const riwayatDiv = document.getElementById('riwayat-semua');
    if (!input) { notify('Masukkan nomor pesanan', false); return }
    const order = getOrders().find(o => o.orderId === input);
    if (!order) { result.innerHTML = `<div style="background:#fef0ee;border:1.5px solid #e74c3c;border-radius:12px;padding:1.5rem;margin-bottom:1.5rem;text-align:center"><div style="font-size:2rem;margin-bottom:.5rem">❌</div><div style="font-weight:700;color:#c0392b">Pesanan Tidak Ditemukan</div><div style="font-size:.85rem;color:var(--gray);margin-top:4px">Nomor pesanan <strong>${input}</strong> tidak ada dalam sistem</div></div>`; riwayatDiv.style.display = 'none'; return }
    riwayatDiv.style.display = 'none';
    result.innerHTML = `<div style="background:var(--white);border-radius:16px;padding:1.75rem;box-shadow:var(--shadow);margin-bottom:1.5rem">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1.25rem;flex-wrap:wrap;gap:.5rem">
          <div><div style="font-family:'DM Mono',monospace;font-size:.9rem;color:var(--maroon);font-weight:700">${order.orderId}</div><div style="font-size:.75rem;color:var(--gray);margin-top:2px">Dibayar pada ${new Date(order.paidAt).toLocaleString('id-ID')}</div></div>
          <span class="ticket-status-badge">✓ TERKONFIRMASI</span>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-bottom:1.25rem">
          <div><div class="ticket-info-label">Kereta</div><div style="font-weight:700;margin-top:4px">${order.trainName} (${order.trainNumber})</div></div>
          <div><div class="ticket-info-label">Kelas</div><div style="font-weight:700;margin-top:4px">${order.kelas}</div></div>
          <div><div class="ticket-info-label">Rute</div><div style="font-weight:700;margin-top:4px">${order.fromName} → ${order.toName}</div></div>
          <div><div class="ticket-info-label">Tanggal</div><div style="font-weight:700;margin-top:4px">${order.dateLabel}</div></div>
          <div><div class="ticket-info-label">Jam Berangkat</div><div style="font-weight:700;margin-top:4px;font-family:monospace">${order.depart} → ${order.arrive}</div></div>
          <div><div class="ticket-info-label">Kursi</div><div style="font-weight:700;margin-top:4px">${order.seats}</div></div>
        </div>
        <div style="border-top:1px solid var(--gray-light);padding-top:1rem;display:flex;justify-content:space-between;align-items:center">
          <span>Total Pembayaran</span>
          <span style="font-family:'Playfair Display',serif;font-size:1.3rem;font-weight:700;color:var(--maroon)">${fmtRupiah(order.totalAmount)}</span>
        </div>
        <div style="margin-top:1rem;display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn-action btn-action-primary" onclick="viewOrderFromCek('${order.orderId}')">🎫 Lihat E-Tiket</button>
          <button class="btn-action btn-action-secondary" onclick="resetCekPesanan()">← Cari Lagi</button>
        </div>
      </div>`;
}
function resetCekPesanan() { document.getElementById('cek-pesanan-result').innerHTML = ''; document.getElementById('cek-order-input').value = ''; document.getElementById('riwayat-semua').style.display = 'block'; initCekPesanan() }
function viewOrderFromCek(orderId) {
    const order = getOrders().find(o => o.orderId === orderId); if (!order) return;
    state.selectedTrain = trains.find(t => t.id === order.trainId) || trains[0];
    state.selectedClass = order.kelas; state.selectedSeats = order.seats.split(', ');
    state.pax = order.pax; state.from = order.from; state.to = order.to;
    state.fromName = order.fromName; state.toName = order.toName;
    state.date = order.date; state.promoDiscount = order.promoDiscount || 0;
    state.passengers = order.passengers || [];
    state.contactEmail = order.contactEmail || ''; state.contactPhone = order.contactPhone || '';
    state.paymentMethod = order.paymentMethod || '—'; state.orderId = order.orderId;
    renderTicket(); showSection('ticket');
}

// ── PROMO PAGE ──
function initPromoPage() {
    const promoData = [
        { tag: 'Lebaran', tagStyle: '', title: 'Mudik Hemat 2025', desc: 'Diskon spesial untuk perjalanan pulang kampung. Berlaku untuk semua kelas.', disc: '40% OFF', code: 'MUDIK40', expire: '30 Apr 2025', bg: '' },
        { tag: 'Weekend', tagStyle: 'background:var(--maroon);color:#fff', title: 'Flash Sale Akhir Pekan', desc: 'Berlaku Sabtu–Minggu untuk semua rute. Kuota terbatas!', disc: '25% OFF', code: 'WEEKEND25', expire: 'Setiap akhir pekan', bg: 'background:linear-gradient(135deg,#8b6914 0%,#c9a84c 100%)' },
        { tag: 'Member', tagStyle: '', title: 'KAI Loyalty Member', desc: 'Daftar sebagai member loyalty KAI dan nikmati keuntungan eksklusif setiap transaksi.', disc: '15% OFF', code: 'MEMBER15', expire: '31 Des 2025', bg: 'background:linear-gradient(135deg,#1a3a5c 0%,#2d6a9f 100%)' },
        { tag: 'Pelajar', tagStyle: 'background:#27ae60;color:#fff', title: 'Diskon Pelajar & Mahasiswa', desc: 'Tunjukkan kartu pelajar/mahasiswa valid untuk mendapatkan diskon khusus.', disc: '20% OFF', code: 'PELAJAR20', expire: '31 Ags 2025', bg: 'background:linear-gradient(135deg,#145a32 0%,#27ae60 100%)' },
        { tag: 'Lansia', tagStyle: 'background:#7d3c98;color:#fff', title: 'Diskon Senior Citizen', desc: 'Khusus untuk penumpang usia 60 tahun ke atas. Cukup tunjukkan KTP.', disc: '30% OFF', code: 'LANSIA30', expire: '31 Des 2025', bg: 'background:linear-gradient(135deg,#4a235a 0%,#7d3c98 100%)' },
        { tag: 'Hari Kemerdekaan', tagStyle: 'background:#c0392b;color:#fff', title: 'Promo 17 Agustus', desc: 'Peringati Hari Kemerdekaan dengan perjalanan hemat ke seluruh Indonesia.', disc: '17% OFF', code: 'MERDEKA17', expire: '17 Ags 2025', bg: 'background:linear-gradient(135deg,#922b21 0%,#e74c3c 100%)' },
    ];
    document.getElementById('promo-full-list').innerHTML = promoData.map(p => `
        <div class="promo-card" style="${p.bg}" onclick="copyPromoCode('${p.code}')">
          <div class="promo-tag" style="${p.tagStyle}">${p.tag}</div>
          <div class="promo-title">${p.title}</div>
          <div class="promo-desc">${p.desc}</div>
          <div class="promo-discount">${p.disc}</div>
          <div class="promo-code">${p.code}</div>
          <div style="font-size:.7rem;opacity:.6;margin-top:.5rem">Berlaku s/d ${p.expire}</div>
          <div style="font-size:.72rem;background:rgba(255,255,255,.2);padding:4px 10px;border-radius:4px;margin-top:.5rem;display:inline-block">Klik untuk salin kode</div>
        </div>`).join('');
}
function copyPromoCode(code) {
    navigator.clipboard.writeText(code).then(() => notify(`Kode ${code} disalin! Gunakan saat checkout.`)).catch(() => notify(`Kode promo: ${code}`));
}

// ── BANTUAN / FAQ ──
function initBantuan() {
    const faqs = [
        { q: 'Bagaimana cara memesan tiket kereta api?', a: 'Pilih stasiun asal dan tujuan, tentukan tanggal berangkat, jumlah penumpang, lalu klik "Cari Kereta". Pilih kereta yang diinginkan, pilih kursi, isi data penumpang, dan selesaikan pembayaran. E-tiket akan dikirim ke email dan WhatsApp Anda.' },
        { q: 'Apakah saya bisa membatalkan atau reschedule tiket?', a: 'Ya, pembatalan dan reschedule dapat dilakukan maksimal 1 jam sebelum keberangkatan. Biaya pembatalan 25% dari harga tiket. Reschedule dikenakan biaya Rp 25.000 per tiket.' },
        { q: 'Kapan e-tiket saya dikirimkan?', a: 'E-tiket akan dikirim ke email dan WhatsApp Anda dalam 5 menit setelah pembayaran berhasil dikonfirmasi. Jika belum menerima, cek folder spam atau hubungi CS kami di 121.' },
        { q: 'Bagaimana cara menggunakan kode promo?', a: 'Pada halaman "Data Penumpang", masukkan kode promo di kolom yang tersedia dan klik "Gunakan". Diskon akan otomatis diterapkan ke total pembayaran Anda.' },
        { q: 'Apa saja metode pembayaran yang tersedia?', a: 'Kami menerima transfer bank (BCA, BNI, Mandiri, BRI), dompet digital (GoPay, OVO, Dana, ShopeePay), QRIS, serta kartu kredit/debit Visa dan Mastercard.' },
        { q: 'Berapa lama waktu untuk menyelesaikan pembayaran?', a: 'Anda memiliki waktu 15 menit untuk menyelesaikan pembayaran setelah memilih metode bayar. Jika melebihi batas waktu, pesanan akan otomatis dibatalkan.' },
        { q: 'Mengapa kursi yang sudah saya pesan tidak bisa dipilih lagi?', a: 'Sistem KAI Express menyimpan data kursi secara real-time. Setelah pembayaran berhasil, kursi Anda langsung dikunci dan tidak bisa dipesan oleh penumpang lain. Ini memastikan tidak ada double booking.' },
        { q: 'Apa yang terjadi jika kursi yang saya inginkan sudah penuh?', a: 'Jika kursi yang Anda inginkan sudah terisi, Anda bisa memilih kursi lain yang masih tersedia, atau mencoba kereta lain di rute yang sama dengan jadwal berbeda.' },
    ];
    document.getElementById('faq-container').innerHTML = faqs.map((f, i) => `
        <div class="faq-item" id="faq-${i}">
          <div class="faq-q" onclick="toggleFaq(${i})"><span>${f.q}</span><span id="faq-icon-${i}">▼</span></div>
          <div class="faq-a">${f.a}</div>
        </div>`).join('');
}
function toggleFaq(i) {
    const item = document.getElementById('faq-' + i); const icon = document.getElementById('faq-icon-' + i);
    item.classList.toggle('open'); icon.textContent = item.classList.contains('open') ? '▲' : '▼';
}

// Init
updateHeaderAuth();
initBantuan();