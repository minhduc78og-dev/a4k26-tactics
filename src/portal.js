// A4K26 HUB PORTAL — Firebase Google Auth + Guest Browse + Live Leaderboard
const HUB_FIREBASE_CONFIG = {
  apiKey: "AIzaSyBDPPO9KhDqxKGk8qhr8dKEpGqgcwIPf1c",
  authDomain: "a4k26-tactics.firebaseapp.com",
  databaseURL: "https://a4k26-tactics-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "a4k26-tactics",
  storageBucket: "a4k26-tactics.firebasestorage.app",
  messagingSenderId: "302111734007",
  appId: "1:302111734007:web:cc6d4c3ddd32b8f0a77bf2",
  measurementId: "G-KMB1QTEL7Z"
};

let hubAuth = null;
let hubDb = null;
let currentUser = null;
let isGuest = localStorage.getItem('a4k26_guest') === '1';

function initFirebaseHub() {
  if (typeof firebase === 'undefined') return;
  try {
    if (!firebase.apps.length) firebase.initializeApp(HUB_FIREBASE_CONFIG);
    hubAuth = firebase.auth();
    hubDb = firebase.database();

    hubAuth.onAuthStateChanged(user => {
      currentUser = user;
      if (user) {
        isGuest = false;
        localStorage.removeItem('a4k26_guest');
        localStorage.setItem('squad_tactics_name', user.displayName || 'Thành viên A4K26');
        if (user.photoURL) localStorage.setItem('a4k26_user_photo', user.photoURL);
      }
      renderAuthUI();
    });

    loadLeaderboard();
  } catch (e) {
    console.warn('Hub Firebase init error:', e);
  }
}

function renderAuthUI() {
  const pill = document.getElementById('user-pill');
  const btnNavGuest = document.getElementById('btn-nav-guest');
  const btnNavGoogle = document.getElementById('btn-nav-google');
  const btnNavLogout = document.getElementById('btn-nav-logout');
  const btnHeroGuest = document.getElementById('btn-hero-guest');
  const btnHeroGoogle = document.getElementById('btn-hero-google');

  if (currentUser) {
    const safeName = (currentUser.displayName || 'Google User').replace(/</g, '&lt;');
    const photo = currentUser.photoURL || 'assets/duoc_gemini.png';
    pill.className = 'user-pill';
    pill.innerHTML = `<img src="${photo}" class="user-avatar" alt="avatar" /><span>${safeName}</span>`;
    btnNavGuest.classList.add('hidden');
    btnNavGoogle.classList.add('hidden');
    btnNavLogout.classList.remove('hidden');
    btnHeroGuest.classList.add('hidden');
    btnHeroGoogle.classList.add('hidden');
  } else if (isGuest) {
    pill.className = 'user-pill guest';
    pill.innerHTML = `👤 Khách (Chỉ xem)`;
    btnNavGuest.classList.add('hidden');
    btnNavGoogle.classList.remove('hidden');
    btnNavLogout.classList.add('hidden');
    btnHeroGuest.classList.add('hidden');
    btnHeroGoogle.classList.remove('hidden');
  } else {
    pill.className = 'user-pill hidden';
    pill.innerHTML = '';
    btnNavGuest.classList.remove('hidden');
    btnNavGoogle.classList.remove('hidden');
    btnNavLogout.classList.add('hidden');
    btnHeroGuest.classList.remove('hidden');
    btnHeroGoogle.classList.remove('hidden');
  }
}

function openAuthModal(title, desc) {
  document.getElementById('auth-modal-title').textContent = title || '🔑 Cần Đăng Nhập Google';
  document.getElementById('auth-modal-desc').innerHTML = desc || 'Vui lòng đăng nhập bằng tài khoản Google để tiếp tục.';
  document.getElementById('auth-error').classList.add('hidden');
  document.getElementById('auth-modal').classList.remove('hidden');
}

function closeAuthModal() {
  document.getElementById('auth-modal').classList.add('hidden');
}

function showAuthError(msg) {
  const errBox = document.getElementById('auth-error');
  errBox.textContent = msg;
  errBox.classList.remove('hidden');
}

async function signInGoogle() {
  if (!hubAuth) {
    openAuthModal('⚠️ Lỗi kết nối Firebase', 'Chưa tải được Firebase Auth. Vui lòng kiểm tra kết nối mạng và tải lại trang.');
    return;
  }
  try {
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await hubAuth.signInWithPopup(provider);
    closeAuthModal();
  } catch (err) {
    let msg = 'Không thể đăng nhập Google lúc này.';
    if (err.code === 'auth/operation-not-allowed') {
      msg = 'Chưa bật Google Sign-In trong Firebase Console! Vào Firebase → Authentication → Sign-in method → bật Google.';
    } else if (err.code === 'auth/unauthorized-domain') {
      msg = `Tên miền "${location.hostname}" chưa được phép! Vào Firebase → Authentication → Settings → Authorized domains → thêm "${location.hostname}".`;
    } else if (err.code === 'auth/popup-closed-by-user') {
      msg = 'Bạn đã đóng cửa sổ đăng nhập Google.';
    } else if (err.message) {
      msg = err.message;
    }
    openAuthModal('🔑 Đăng Nhập Google', 'Hoàn tất đăng nhập để chơi game & mua vật phẩm.');
    showAuthError(msg);
  }
}

function enterGuestMode() {
  isGuest = true;
  localStorage.setItem('a4k26_guest', '1');
  renderAuthUI();
  const gamesEl = document.getElementById('games');
  if (gamesEl) gamesEl.scrollIntoView({ behavior: 'smooth' });
}

async function signOutUser() {
  if (hubAuth) await hubAuth.signOut();
  currentUser = null;
  isGuest = false;
  localStorage.removeItem('a4k26_guest');
  renderAuthUI();
}

function loadLeaderboard() {
  const box = document.getElementById('hub-leaderboard');
  if (!hubDb || !box) return;
  hubDb.ref('leaderboard').once('value').then(snap => {
    const data = snap.val();
    if (!data) {
      box.innerHTML = `<p style="color:#94a3b8;font-size:13px;">Chưa có dữ liệu kỷ lục nào — hãy là người đầu tiên đạt Top 1!</p>`;
      return;
    }
    const rows = Object.values(data)
      .sort((a, b) => (b.wins || 0) - (a.wins || 0) || (b.games || 0) - (a.games || 0))
      .slice(0, 8);
    box.innerHTML = rows.map((r, i) => `
      <div class="lb-row">
        <span><strong>#${i + 1}</strong> ${r.avatar || '🐉'} ${String(r.name || 'Ẩn danh').replace(/</g, '&lt;')}</span>
        <span style="color:#fbbf24;font-weight:800;">🏆 ${r.wins || 0} Top 1 • ${r.games || 0} trận</span>
      </div>
    `).join('');
  }).catch(() => {
    box.innerHTML = `<p style="color:#94a3b8;font-size:13px;">Không tải được bảng xếp hạng online lúc này.</p>`;
  });
}

// Wire events
document.addEventListener('DOMContentLoaded', () => {
  initFirebaseHub();
  renderAuthUI();

  document.getElementById('btn-nav-google').onclick = signInGoogle;
  document.getElementById('btn-hero-google').onclick = signInGoogle;
  document.getElementById('btn-modal-google').onclick = signInGoogle;
  document.getElementById('btn-nav-guest').onclick = enterGuestMode;
  document.getElementById('btn-hero-guest').onclick = enterGuestMode;
  document.getElementById('btn-nav-logout').onclick = signOutUser;
  document.getElementById('btn-modal-close').onclick = closeAuthModal;

  document.getElementById('btn-play-tactics').onclick = () => {
    if (!currentUser) {
      openAuthModal(
        '🎮 Đăng nhập Google để vào game',
        'Tài khoản Khách chỉ có thể dạo xem web. Đăng nhập <strong>Google</strong> để vào chơi <strong>A4K26 Tactics</strong> online và lưu kỷ lục!'
      );
      return;
    }
    window.location.href = 'game.html';
  };

  document.querySelectorAll('.btn-buy-item').forEach(btn => {
    btn.onclick = () => {
      const itemName = btn.dataset.item || 'vật phẩm';
      if (!currentUser) {
        openAuthModal(
          '🛒 Đăng nhập Google để mua hàng',
          `Bạn cần đăng nhập <strong>Google</strong> để mua <strong>${itemName}</strong>!`
        );
        return;
      }
      openAuthModal(
        '✅ Đã ghi nhận quan tâm (Demo)',
        `Xin chào <strong>${(currentUser.displayName || 'bạn').replace(/</g, '&lt;')}</strong>! Mục thanh toán cho <strong>${itemName}</strong> sẽ sớm được mở bán chính thức.`
      );
    };
  });
});
