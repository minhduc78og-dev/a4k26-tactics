// MAIN GAME CONTROLLER — HỘI ANH EM TACTICS

const ROWS = 8;
const COLS = 7;
const HEX_R = 34;
const BOARD_OFFSET_X = 254;
const BOARD_OFFSET_Y = 30;

const PVE_ROUNDS = new Set([1, 2, 3]);
function isPveRound(r) {
  if (PVE_ROUNDS.has(r)) return true;
  if (r <= 7) return false;
  const sub = ((r - 1) % 7) + 1;
  return sub >= 5; // Every stage 2+ ends with 3 PvE monster rounds (X.5, X.6, X.7)!
}
function formatStage(r) {
  const stage = Math.min(7, Math.floor((r - 1) / 7) + 1);
  const sub = ((r - 1) % 7) + 1;
  return `${stage}.${sub}`;
}
// Lõi Bạc sau vòng đánh quái 1.3 (vào 1.4 = round 4), Lõi Vàng sau 2.5 (vào 2.6 = round 13), Lõi Kim Cương vào 3.5 (round 19)
const AUGMENT_ROUNDS = { 4: 'silver', 13: 'gold', 19: 'prismatic' };

const AVATARS = ['🐉', '🦊', '🐼', '🐱', '🦉', '🐸', '🐧', '🤖'];

const state = {
  inMenu: true,
  playerName: localStorage.getItem('squad_tactics_name') || 'Bạn (Chủ Phòng)',
  playerAvatar: localStorage.getItem('squad_tactics_avatar') || '🐉',
  fillBots: true,
  onlineMembers: [], // [{ peerId, name, avatar, isHost }]
  roomCode: 'HAE-' + (1000 + Math.floor(Math.random() * 9000)),
  initialPlayerCount: 8,
  top4Shown: false,
  round: 1,
  phase: 'prep', // 'prep' | 'combat' | 'post_combat' | 'ended'
  prepTimer: 30,
  postCombatTimer: 0,
  lastWinner: null,
  hp: 100,
  gold: 10,
  level: 2,
  xp: 0,
  bonusSlots: 0,
  pvpRoundsPlayed: 0,
  streak: 0,
  bench: Array(8).fill(null),
  board: [], // { uid, defId, stars, row, col, items: [] }
  itemBag: [], // No starting items — earn from PvE & augments!
  selectedItemIdx: null,
  augments: [],
  shop: [],
  shopLocked: false,
  selected: null, // { zone: 'bench'|'board', indexOrUid }
  lobby: [],
  currentTargetIdx: 0,
  isFightingGhost: false,
  pvpPairings: [],
  scoutingIdx: null,
  combat: null,
  lastTime: 0
};

let uidCounter = 1;
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// Preload champion sprites
const SPRITE_CACHE = {};
CHAMPIONS.forEach(c => {
  if (c.sprite) {
    const img = new Image();
    img.src = c.sprite;
    SPRITE_CACHE[c.id] = img;
  }
});

// Preload original fantasy item SVGs
const ITEM_IMG_CACHE = {};
Object.values(ITEMS).forEach(it => {
  if (it.img) {
    const img = new Image();
    img.src = it.img;
    ITEM_IMG_CACHE[it.id] = img;
  }
});

// 5-Gold 3-Star Signature Cutscene Themes (ALL 7 Five-Cost Legends — Unique Mechanics!)
const FIVE_STAR_THEMES = {
  duoc_gemini:   { c1: 'rgba(16, 185, 129, 0.92)', accent: '#6ee7b7', title: 'HỐ ĐEN NGỌC BÍCH — SIÊU TÂN TINH!', sub: 'THẦN GEMINI • HÚT TOÀN SÀN + VÙNG HỒI MÁU (8500 ST CHUẨN)' },
  dung_thang_lam:{ c1: 'rgba(217, 119, 6, 0.92)',  accent: '#fde047', title: 'HOÀNG ĐẾ BẤT TỬ — MƯA VÀNG!',       sub: 'THẮNG LẮM • ĐỘI BẤT TỬ 4s + MƯA THIÊN THẠCH (7500 ST)' },
  anime_12:      { c1: 'rgba(190, 18, 60, 0.94)',  accent: '#fda4af', title: 'PHỤC MA NGỰ TRÙ TỬ!',                sub: 'QUỶ VƯƠNG SUKUNA • 16 NHÁT TRẢM KÍCH + HÀNH QUYẾT 65% HP' },
  khac_3:        { c1: 'rgba(234, 88, 12, 0.94)',  accent: '#fef08a', title: 'THÁI DƯƠNG ĐẠI BỘC PHÁT!',           sub: 'CHÚA TỂ KHẠC ĐỜM • TIA MẶT TRỜI + 3 BIỂN LỬA (8000 ST)' },
  unlock_wibu:   { c1: 'rgba(219, 39, 119, 0.94)', accent: '#f9a8d4', title: 'SÂN KHẤU ISEKAI — WAIFU RAIN!',     sub: 'THẦN TƯỢNG ISEKAI • MÊ HOẶC 3s + BUFF ĐỘI +50% TĐ (8500 ST)' },
  ky_de_vuong:   { c1: 'rgba(153, 27, 27, 0.94)',  accent: '#fde047', title: 'VẠN TƯỢNG TRẤN ÁP — HOÀNG KIM!',    sub: 'TỨ HOÀNG KỶ YẾU • HẤT TUNG CẢ BÀN + PHÁ KHIÊN (8800 ST)' },
  cyber_duc:     { c1: 'rgba(14, 165, 233, 0.94)', accent: '#c084fc', title: 'LƯỚI THÁNH GIÁ — ZERO DAY!',        sub: 'CROSS-BLADE ĐỨC • LASER CHỮ THẬP + CÂM LẶNG 3s (9200 ST)' }
};

// 5-Gold 3-Star Cutscene player
window.playCutscene = (def) => {
  const ov = document.getElementById('cutscene-overlay');
  const img = document.getElementById('cutscene-img');
  const title = document.getElementById('cutscene-title');
  const sub = document.getElementById('cutscene-sub');
  if (!ov || !def) return;
  const theme = FIVE_STAR_THEMES[def.id] || {
    c1: 'rgba(168, 85, 247, 0.92)',
    accent: '#fde047',
    title: (def.skillName || def.name).toUpperCase() + '!',
    sub: `${def.name.toUpperCase()} • 5 VÀNG 3 SAO TỐI THƯỢNG`
  };
  ov.style.setProperty('--cut-color', theme.c1);
  ov.style.setProperty('--cut-accent', theme.accent);
  AudioSFX.cutscene();
  if (img) img.src = def.sprite || '';
  if (title) title.textContent = theme.title;
  if (sub) sub.textContent = theme.sub;
  // Restart CSS animation cleanly if triggered again
  ov.classList.remove('hidden', 'playing');
  void ov.offsetWidth;
  ov.classList.add('playing');
  clearTimeout(window._cutsceneTid);
  window._cutsceneTid = setTimeout(() => {
    ov.classList.add('hidden');
    ov.classList.remove('playing');
  }, 2250);
};

// Active Roblox-style chat bubbles on board: { uid, text, life }
const boardBubbles = [];
// Active bench chat bubble: { uid, text, expiresAt }
let benchBubbles = {};
// Active star-up light pillars on board: { uid, stars, life, maxLife }
const starPillars = [];
// Active star-up light pillars on bench: { uid: { stars, expiresAt } }
const benchPillars = {};

// === 2.5D PERSPECTIVE GEOMETRY ===
function getRowDepth(row) {
  const t = Math.max(0, Math.min(1, row / (ROWS - 1)));
  return { t, pScale: 0.84 + t * 0.28 };
}

function hexToPixel(row, col) {
  const { t, pScale } = getRowDepth(row);
  const w = Math.sqrt(3) * HEX_R * pScale;
  const offset = (row % 2 === 1) ? w / 2 : 0;
  // Center 7 columns around canvas midpoint (480px) with true 2.5D trapezoid narrowing!
  const relCol = col - 3.25;
  const x = 480 + relCol * w + offset;
  const y = 78 + row * 47 * (0.88 + t * 0.14);
  return { x, y, pScale };
}

function pixelToHex(px, py) {
  let best = null;
  let bestDist = HEX_R * 1.08;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const center = hexToPixel(r, c);
      const d = Math.hypot(px - center.x, (py - center.y) / 0.82);
      if (d < bestDist) {
        bestDist = d;
        best = { row: r, col: c };
      }
    }
  }
  return best;
}

// === INIT ===
function initGame(customMembers = null) {
  state.round = 1;
  state.phase = 'prep';
  state.prepTimer = 30;
  state.postCombatTimer = 0;
  state.lastWinner = null;
  state.top4Shown = false;
  state.hp = 100;
  state.gold = 8;
  state.level = 2;
  state.xp = 0;
  state.bonusSlots = 0;
  state.pvpRoundsPlayed = 0;
  state.wins = 0;
  state.unlockedChamps = [];
  state.unlockQueue = [];
  state.banhTeRolls = 0;
  state.streak = 0;
  state.bench = Array(8).fill(null);
  state.board = [];
  state.itemBag = [];
  state.selectedItemIdx = null;
  state.augments = [];
  state.shopLocked = false;
  state.selected = null;
  state.combat = null;

  const roster = Array.isArray(customMembers) && customMembers.length > 0
    ? customMembers
    : [{ peerId: 'local', name: state.playerName, avatar: state.playerAvatar, isMe: true }];
  state.lobby = roster.map((m, i) => ({
    peerId: m.peerId || ('p' + i),
    name: m.name,
    avatar: m.avatar || AVATARS[i % AVATARS.length],
    hp: 100,
    level: 2,
    isMe: Array.isArray(customMembers) && customMembers.length > 0 ? !!m.isMe : true,
    isBot: false,
    board: [],
    augments: [],
    matchStatus: null
  }));

  if (state.fillBots) {
    let bIdx = 0;
    while (state.lobby.length < 8 && bIdx < BOT_NAMES.length) {
      state.lobby.push({
        peerId: 'bot_' + bIdx,
        name: BOT_NAMES[bIdx],
        avatar: AVATARS[(bIdx + 1) % AVATARS.length],
        hp: 100,
        level: 2,
        isMe: false,
        isBot: true,
        board: [],
        augments: [],
        matchStatus: null
      });
      bIdx++;
    }
  }
  // CRITICAL 8-PLAYER FIX: Ensure local player (isMe) is ALWAYS at state.lobby[0] on every client!
  state.lobby.sort((a, b) => (a.isMe ? -1 : b.isMe ? 1 : 0));
  state.initialPlayerCount = state.lobby.length;
  state.scoutingIdx = null;
  refreshAllBotBoards();
  pickNextOpponent();

  // Random starter champion: 1★ only (either 1-gold or 2-gold — never 2★!)
  const starterCost = Math.random() < 0.7 ? 1 : 2;
  const starterPool = CHAMPIONS.filter(c => c.cost === starterCost && !c.unlockable);
  const starterDef = starterPool[Math.floor(Math.random() * starterPool.length)] || CHAMPIONS[0];
  const starter = { uid: 'u' + uidCounter++, defId: starterDef.id, stars: 1, row: 4, col: 3, items: [] };
  state.board.push(starter);

  rollShop(true);
  document.getElementById('end-modal').classList.add('hidden');
  renderAll();
}

function seededRand(seedStr) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6D2B79F5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickNextOpponent() {
  state.pvpPairings = [];
  state.isFightingGhost = false;
  // Canonical ordering by peerId + seeded shuffle so ALL 8 clients compute IDENTICAL pairings!
  const alive = state.lobby
    .map((p, idx) => ({ p, idx }))
    .filter(x => x.p.hp > 0)
    .sort((a, b) => String(a.p.peerId).localeCompare(String(b.p.peerId)))
    .map(x => x.idx);

  const isOnline = typeof NetSync !== 'undefined' && NetSync.isConnected() && NetSync.getRoomCode();
  const rng = isOnline
    ? seededRand(`${NetSync.getRoomCode()}_R${state.round}`)
    : Math.random;

  for (let i = alive.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [alive[i], alive[j]] = [alive[j], alive[i]];
  }

  for (let i = 0; i + 1 < alive.length; i += 2) {
    state.pvpPairings.push({ a: alive[i], b: alive[i + 1], isGhost: false });
  }
  if (alive.length % 2 === 1 && alive.length >= 3) {
    const oddIdx = alive[alive.length - 1];
    const others = alive.filter(idx => idx !== oddIdx);
    const ghostOwner = others[Math.floor(rng() * others.length)];
    state.pvpPairings.push({ a: oddIdx, b: ghostOwner, isGhost: true });
  }

  const myMatch = state.pvpPairings.find(m => m.a === 0 || (!m.isGhost && m.b === 0));
  if (myMatch) {
    state.currentTargetIdx = myMatch.a === 0 ? myMatch.b : myMatch.a;
    state.isFightingGhost = myMatch.isGhost && myMatch.a === 0;
  }
}

// === SHOP & LEVELING ===
function isChampUnlocked(c) {
  return !c.unlockable || (state.unlockedChamps || []).includes(c.id);
}

function showUnlockModal(def) {
  const modal = document.getElementById('unlock-modal');
  if (!modal) return;
  document.getElementById('unlock-img').src = def.sprite || '';
  document.getElementById('unlock-name').textContent = `${def.avatar} ${def.name} (${def.cost}🪙)`;
  document.getElementById('unlock-traits').innerHTML = def.traits
    .map(tid => `<span class="unlock-trait-pill">${TRAITS[tid]?.icon || ''} ${TRAITS[tid]?.name || tid}</span>`)
    .join('');
  document.getElementById('unlock-cond').textContent = `Điều kiện: ${def.unlockHint}`;
  modal.classList.remove('hidden');
}

function checkUnlocks() {
  if (!state.unlockedChamps) state.unlockedChamps = [];
  const traits = computeTraits(state.board, true);
  const has3Star = state.board.some(u => u.stars >= 3) || state.bench.some(u => u && u.stars >= 3);

  const checks = [
    { id: 'unlock_tihon', ok: (traits.ti_hon || 0) >= 3 && (state.wins || 0) >= 2 },
    { id: 'unlock_gangster', ok: state.gold >= 50 || ((traits.gangster || 0) >= 4 && (state.wins || 0) >= 2) },
    { id: 'unlock_wibu', ok: state.level >= 9 || ((traits.wibu || 0) >= 7 && (state.wins || 0) >= 3) },
    { id: 'doanh_nhan_banh_te', ok: (state.banhTeRolls || 0) >= 4 },
    { id: 'ky_de_vuong', ok: (traits.ky_yeu || 0) >= 4 && (state.wins || 0) >= 3 },
    { id: 'cyber_duc', ok: (traits.cyberpunk || 0) >= 4 && (state.wins || 0) >= 2 }
  ];

  checks.forEach(ch => {
    if (ch.ok && !state.unlockedChamps.includes(ch.id)) {
      state.unlockedChamps.push(ch.id);
      const def = CHAMPIONS.find(c => c.id === ch.id);
      if (!def) return;
      AudioSFX.cutscene();
      pushToast(`🔓 ĐÃ MỞ KHÓA: ${def.name}!`, 'star');
      announceEvent(`🔓 ${state.playerName} đã mở khóa tướng ẩn ${def.short}!`, 'star');
      // Place unlocked champion into first unbought shop slot so player sees it immediately!
      const slotIdx = state.shop.findIndex(s => s && !s.bought);
      if (slotIdx !== -1) state.shop[slotIdx] = { defId: def.id, bought: false };
      if (!state.unlockQueue) state.unlockQueue = [];
      state.unlockQueue.push(def);
    }
  });

  const modal = document.getElementById('unlock-modal');
  if (modal && modal.classList.contains('hidden') && state.unlockQueue && state.unlockQueue.length > 0) {
    showUnlockModal(state.unlockQueue.shift());
  }
}

let unlockProgTimer = null;
function showUnlockProgress(imgSrc, label, current, target) {
  const el = document.getElementById('unlock-progress-toast');
  if (!el) return;
  document.getElementById('upt-img').src = imgSrc;
  document.getElementById('upt-label').textContent = label;
  document.getElementById('upt-fill').style.width = `${Math.min(100, Math.round((current / target) * 100))}%`;
  el.classList.remove('hidden');
  if (unlockProgTimer) clearTimeout(unlockProgTimer);
  unlockProgTimer = setTimeout(() => el.classList.add('hidden'), 3500);
}

function rollShop(free = false) {
  if (state.phase === 'ended') return;
  if (!free) {
    if (state.gold < 2) return;
    state.gold -= 2;
    AudioSFX.roll();
    // Track Doanh Nhân Bánh Tẻ unlock progress during stages 2.1 – 2.3 (rounds 8–10)
    if (state.round >= 8 && state.round <= 10 && !(state.unlockedChamps || []).includes('doanh_nhan_banh_te')) {
      state.banhTeRolls = (state.banhTeRolls || 0) + 1;
      if (state.banhTeRolls >= 2 && state.banhTeRolls < 4) {
        showUnlockProgress(
          'assets/doanh_nhan_banh_te.png',
          `🥟 Sắp mở khóa Bánh Tẻ: ${state.banhTeRolls} / 4`,
          state.banhTeRolls,
          4
        );
      }
    }
  }
  const odds = SHOP_ODDS[state.level] || SHOP_ODDS[10];
  state.shop = [];
  for (let i = 0; i < 5; i++) {
    const cost = pickCostByOdds(odds);
    const pool = CHAMPIONS.filter(c => c.cost === cost && isChampUnlocked(c));
    const fallback = CHAMPIONS.filter(c => isChampUnlocked(c));
    const pick = pool[Math.floor(Math.random() * pool.length)] || fallback[0] || CHAMPIONS[0];
    state.shop.push({ defId: pick.id, bought: false });
  }
  renderAll();
}

function pickCostByOdds(odds) {
  const r = Math.random() * 100;
  let acc = 0;
  for (let i = 0; i < odds.length; i++) {
    acc += odds[i];
    if (r <= acc) return i + 1;
  }
  return 1;
}

function buyXp() {
  if (state.phase === 'ended' || state.gold < 4 || state.level >= 10) return;
  state.gold -= 4;
  state.xp += 4;
  AudioSFX.buy();
  while (state.level < 10 && state.xp >= XP_TO_LEVEL[state.level]) {
    state.xp -= XP_TO_LEVEL[state.level];
    state.level++;
    AudioSFX.levelUp();
    if (state.lobby[0]) state.lobby[0].level = state.level;
    announceEvent(`⬆️ ${state.playerName} đã lên Cấp ${state.level}!`, 'level');
    syncMyStateOnline();
  }
  renderAll();
}

function buyChampion(shopIdx) {
  if (state.phase === 'ended') return;
  const item = state.shop[shopIdx];
  if (!item || item.bought) return;
  const def = CHAMPIONS.find(c => c.id === item.defId);
  if (state.gold < def.cost) return;

  // Check if buying completes a 3-of-a-kind even if bench is full
  const emptyBenchIdx = state.bench.findIndex(x => x === null);
  const inFight = state.phase === 'combat' || state.phase === 'waiting_round';
  const benchCopies1 = state.bench.filter(u => u && u.defId === def.id && u.stars === 1).length;
  const canAutoMerge = inFight ? (benchCopies1 >= 2) : (countCopies(def.id, 1) >= 2);
  if (emptyBenchIdx === -1 && !canAutoMerge) return;

  state.gold -= def.cost;
  item.bought = true;
  AudioSFX.buy();

  const newUnit = { uid: 'u' + uidCounter++, defId: def.id, stars: 1, items: [] };
  if (emptyBenchIdx !== -1) {
    state.bench[emptyBenchIdx] = newUnit;
  } else {
    state.bench.push(newUnit);
  }

  checkStarUp(def.id);
  if (state.bench.length > 8) state.bench.length = 8;
  renderAll();
}

function countCopies(defId, stars) {
  const onBoard = state.board.filter(u => u.defId === defId && u.stars === stars).length;
  const onBench = state.bench.filter(u => u && u.defId === defId && u.stars === stars).length;
  return onBoard + onBench;
}

function dedupeUnits() {
  const seen = new Set();
  state.board = state.board.filter(u => {
    if (!u || seen.has(u.uid)) return false;
    seen.add(u.uid);
    return true;
  });
  for (let i = 0; i < state.bench.length; i++) {
    const u = state.bench[i];
    if (u && seen.has(u.uid)) {
      state.bench[i] = null;
    } else if (u) {
      seen.add(u.uid);
    }
  }
}

function checkAllStarUps() {
  dedupeUnits();
  const allIds = new Set([
    ...state.board.map(u => u.defId),
    ...state.bench.filter(Boolean).map(u => u.defId)
  ]);
  allIds.forEach(id => checkStarUp(id));
}

function checkStarUp(defId) {
  dedupeUnits();
  const inFight = state.phase === 'combat' || state.phase === 'waiting_round';
  for (let s = 1; s <= 2; s++) {
    while (true) {
      const seenUid = new Set();
      const matches = [];
      // During combat, NEVER remove/merge a unit currently fighting on the board!
      // Only merge 3 copies on the bench; board+bench merges happen automatically once combat ends!
      if (!inFight) {
        state.board.forEach(u => {
          if (u && u.defId === defId && u.stars === s && !seenUid.has(u.uid)) {
            seenUid.add(u.uid);
            matches.push({ zone: 'board', u });
          }
        });
      }
      state.bench.forEach((u, idx) => {
        if (u && u.defId === defId && u.stars === s && !seenUid.has(u.uid)) {
          seenUid.add(u.uid);
          matches.push({ zone: 'bench', u, idx });
        }
      });
      if (matches.length < 3) break;

      // Keep the first one (prefer board) and merge items!
      const keeper = matches[0];
      keeper.u.stars = s + 1;
      keeper.u.items = keeper.u.items || [];
      for (let i = 1; i < 3; i++) {
        const rem = matches[i];
        (rem.u.items || []).forEach(it => {
          if (keeper.u.items.length < 3) keeper.u.items.push(it);
          else state.itemBag.push(it);
        });
        if (rem.zone === 'board') {
          state.board = state.board.filter(x => x.uid !== rem.u.uid);
        } else {
          state.bench[rem.idx] = null;
          state.board = state.board.filter(x => x.uid !== rem.u.uid);
        }
      }
      AudioSFX.starUp();
      const def = CHAMPIONS.find(c => c.id === defId);
      const quote = def?.starUpQuote || 'Giờ đã biết lớn biết khôn';
      if (def) {
        if (def.cost === 5 && keeper.u.stars === 3 && typeof window.playCutscene === 'function') {
          window.playCutscene(def);
        }
        announceEvent(`⭐ ${state.playerName} lên ${def.short} ${'★'.repeat(keeper.u.stars)}!`, 'star');
        syncMyStateOnline();
      }
      if (keeper.zone === 'board') {
        boardBubbles.push({ uid: keeper.u.uid, text: quote, life: 2.8 });
        starPillars.push({ uid: keeper.u.uid, stars: keeper.u.stars, life: 1.0, maxLife: 1.0 });
      } else {
        benchBubbles[keeper.u.uid] = { text: quote, expiresAt: Date.now() + 2800 };
        benchPillars[keeper.u.uid] = { stars: keeper.u.stars, expiresAt: Date.now() + 1150 };
        setTimeout(() => renderBench(), 2850);
      }
    }
  }
}

function sellUnit(unit, zone, benchIdx) {
  if (state.phase === 'ended' || !unit) return;
  if (zone === 'board' && state.phase !== 'prep') return;

  // Always resolve the LIVE unit from state (prevents stale benchIdx / double-sell losing items!)
  let liveUnit = null;
  let liveZone = zone;
  let liveBenchIdx = benchIdx;
  if (zone === 'board') {
    liveUnit = state.board.find(u => u && u.uid === unit.uid) || null;
  } else {
    if (benchIdx !== null && benchIdx !== undefined && state.bench[benchIdx]?.uid === unit.uid) {
      liveUnit = state.bench[benchIdx];
      liveBenchIdx = benchIdx;
    } else {
      const foundIdx = state.bench.findIndex(u => u && u.uid === unit.uid);
      if (foundIdx !== -1) {
        liveUnit = state.bench[foundIdx];
        liveBenchIdx = foundIdx;
      }
    }
  }
  if (!liveUnit) return;

  const def = CHAMPIONS.find(c => c.id === liveUnit.defId);
  if (!def) return;
  const refund = def.cost * Math.pow(3, (liveUnit.stars || 1) - 1);
  state.gold += refund;

  // Refund ALL equipped items cleanly back to the item bag!
  const returned = Array.isArray(liveUnit.items) ? liveUnit.items.filter(id => ITEMS[id]) : [];
  if (returned.length > 0) {
    returned.forEach(it => state.itemBag.push(it));
    liveUnit.items = [];
    // Reset filter to 'all' so returned items are ALWAYS visible immediately!
    activeItemFilter = 'all';
    const panel = document.getElementById('panel-items-view');
    if (panel) {
      panel.querySelectorAll('.item-filter-btn').forEach(b => b.classList.toggle('active', b.dataset.filter === 'all'));
    }
    AudioSFX.pickup();
  }

  if (liveZone === 'board') {
    state.board = state.board.filter(u => u.uid !== liveUnit.uid);
  } else if (liveBenchIdx !== null && liveBenchIdx !== undefined) {
    state.bench[liveBenchIdx] = null;
  }
  state.selected = null;
  document.getElementById('inspector-card').classList.add('hidden');
  AudioSFX.buy();
  renderAll();
}

// === TRAITS CALCULATION ===
function computeTraits(units, isPlayer = false) {
  const uniqueDefs = new Set(units.map(u => u.defId));
  const counts = {};
  Object.keys(TRAITS).forEach(k => counts[k] = 0);
  uniqueDefs.forEach(defId => {
    const def = CHAMPIONS.find(c => c.id === defId);
    if (def) def.traits.forEach(t => counts[t]++);
  });
  // Item-granted traits (all Emblems!)
  units.forEach(u => {
    const def = CHAMPIONS.find(c => c.id === u.defId);
    const granted = new Set();
    (u.items || []).forEach(itId => {
      const itDef = ITEMS[itId];
      if (itDef && itDef.grantTrait) granted.add(itDef.grantTrait);
    });
    granted.forEach(tid => {
      if (def && !def.traits.includes(tid) && counts[tid] !== undefined) {
        counts[tid]++;
      }
    });
  });
  if (isPlayer && state.augments.includes('p_crown')) counts.wibu++;
  return counts;
}

function generatePveMonsters() {
  const stage = Math.min(7, Math.floor((state.round - 1) / 7) + 1);
  const sub = ((state.round - 1) % 7) + 1;
  if (state.round === 1) {
    return [
      { uid: 'm1', defId: 'mob_linh', stars: 1, row: 2, col: 2, pveScale: 1.0 },
      { uid: 'm2', defId: 'mob_linh', stars: 1, row: 2, col: 4, pveScale: 1.0 }
    ];
  }
  if (state.round === 2) {
    return [
      { uid: 'm1', defId: 'mob_linh', stars: 1, row: 2, col: 2, pveScale: 1.1 },
      { uid: 'm2', defId: 'mob_soi', stars: 1, row: 2, col: 3, pveScale: 1.05 },
      { uid: 'm3', defId: 'mob_linh', stars: 1, row: 2, col: 4, pveScale: 1.1 }
    ];
  }
  if (state.round === 3) {
    return [
      { uid: 'm1', defId: 'mob_soi', stars: 1, row: 2, col: 2, pveScale: 1.15 },
      { uid: 'm2', defId: 'mob_soi', stars: 1, row: 2, col: 4, pveScale: 1.15 },
      { uid: 'm3', defId: 'mob_linh', stars: 2, row: 1, col: 3, pveScale: 1.1 }
    ];
  }

  // Late-game TFT-style 3-wave PvE (X.5 scout pack -> X.6 elite wolves -> X.7 Elder Dragon Boss!)
  const sc = 1 + (stage - 2) * 0.42 + (sub - 5) * 0.16;
  if (sub === 5) {
    return [
      { uid: 'm1', defId: 'mob_linh', stars: stage >= 4 ? 3 : 2, row: 2, col: 1, pveScale: sc },
      { uid: 'm2', defId: 'mob_soi', stars: stage >= 5 ? 3 : 2, row: 2, col: 3, pveScale: sc },
      { uid: 'm3', defId: 'mob_linh', stars: stage >= 4 ? 3 : 2, row: 2, col: 5, pveScale: sc },
      { uid: 'm4', defId: 'mob_soi', stars: stage >= 4 ? 2 : 1, row: 1, col: 2, pveScale: sc }
    ];
  }
  if (sub === 6) {
    return [
      { uid: 'm1', defId: 'mob_soi', stars: stage >= 4 ? 3 : 2, row: 2, col: 1, pveScale: sc },
      { uid: 'm2', defId: 'mob_soi', stars: stage >= 4 ? 3 : 2, row: 2, col: 3, pveScale: sc },
      { uid: 'm3', defId: 'mob_soi', stars: stage >= 4 ? 3 : 2, row: 2, col: 5, pveScale: sc },
      { uid: 'm4', defId: 'mob_linh', stars: stage >= 3 ? 3 : 2, row: 1, col: 2, pveScale: sc },
      { uid: 'm5', defId: 'mob_linh', stars: stage >= 3 ? 3 : 2, row: 1, col: 4, pveScale: sc }
    ];
  }
  // sub === 7: Boss wave (Dragon + Elite Guard!)
  const list = [
    { uid: 'm1', defId: 'mob_rong', stars: stage >= 5 ? 3 : 2, row: 1, col: 3, pveScale: sc * 1.18 },
    { uid: 'm2', defId: 'mob_soi', stars: stage >= 4 ? 3 : 2, row: 2, col: 1, pveScale: sc },
    { uid: 'm3', defId: 'mob_soi', stars: stage >= 4 ? 3 : 2, row: 2, col: 5, pveScale: sc },
    { uid: 'm4', defId: 'mob_linh', stars: stage >= 3 ? 3 : 2, row: 2, col: 3, pveScale: sc }
  ];
  if (stage >= 4) {
    list.push({ uid: 'm5', defId: 'mob_rong', stars: 2, row: 0, col: 1, pveScale: sc * 0.92 });
  }
  return list;
}

const BOT_COMP_ARCHETYPES = ['wibu', 'cyberpunk', 'ky_yeu', 'phun_lua', 'gangster', 'doanh_nhan', 'cau_thu', 'ho_phap'];

function findFreeBotHex(board, isTank) {
  const used = new Set(board.map(u => `${u.row},${u.col}`));
  const rows = isTank ? [3, 2, 1, 0] : [0, 1, 2, 3];
  for (const r of rows) {
    const cols = [0, 1, 2, 3, 4, 5, 6].filter(c => !used.has(`${r},${c}`));
    if (cols.length > 0) {
      return { row: r, col: cols[Math.floor(Math.random() * cols.length)] };
    }
  }
  return { row: 0, col: 0 };
}

function pickSmartBotChamp(board, compTrait, maxCost) {
  const existingIds = new Set(board.map(u => u.defId));
  const pool = CHAMPIONS.filter(c => c.cost <= maxCost && !c.unlockable && !existingIds.has(c.id));
  if (pool.length === 0) {
    const fallback = CHAMPIONS.filter(c => c.cost <= maxCost && !c.unlockable);
    return fallback[Math.floor(Math.random() * fallback.length)] || CHAMPIONS[0];
  }
  // 1st priority: matches bot's signature comp trait!
  const onComp = pool.filter(c => c.traits.includes(compTrait));
  if (onComp.length > 0 && Math.random() < 0.78) {
    // Prefer higher cost units as rounds progress
    onComp.sort((a, b) => b.cost - a.cost);
    const slice = onComp.slice(0, Math.min(3, onComp.length));
    return slice[Math.floor(Math.random() * slice.length)];
  }
  // 2nd priority: shares any trait with current board for real synergies!
  const boardTraits = new Set();
  board.forEach(u => {
    const d = CHAMPIONS.find(c => c.id === u.defId);
    if (d) d.traits.forEach(t => boardTraits.add(t));
  });
  const synergy = pool.filter(c => c.traits.some(t => boardTraits.has(t)));
  if (synergy.length > 0 && Math.random() < 0.7) {
    return synergy[Math.floor(Math.random() * synergy.length)];
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

function refreshAllBotBoards() {
  const itemKeys = Object.keys(ITEMS).filter(k => !ITEMS[k].isRemover && !ITEMS[k].isComponent);
  state.lobby.forEach((p, idx) => {
    if (!p.isBot || p.hp <= 0) return;

    // Assign a persistent comp archetype once so each bot builds a real, consistent team!
    if (!p.compTrait) {
      p.compTrait = BOT_COMP_ARCHETYPES[idx % BOT_COMP_ARCHETYPES.length];
    }
    if (!Array.isArray(p.board)) p.board = [];

    // Fair level progression matching human players (Lv.2 on 1.1, Lv.3 on 1.2+)
    const targetLv = state.round === 1 ? 2 : state.round === 2 ? 3 : Math.min(10, Math.max(3, Math.floor(state.round / 3.4) + 3));
    if (targetLv > (p.level || 2)) {
      p.level = targetLv;
      if (state.round > 2) pushToast(`⬆️ ${p.name} đã lên Cấp ${p.level}!`, 'level');
    }

    // Bots pick Augments on the same rounds as players
    if (state.round === 4 && p.augments.length === 0) {
      const s = AUGMENTS.silver[Math.floor(Math.random() * AUGMENTS.silver.length)];
      p.augments.push(s.id);
    }
    if (state.round === 13 && p.augments.length <= 1) {
      const g = AUGMENTS.gold[Math.floor(Math.random() * AUGMENTS.gold.length)];
      p.augments.push(g.id);
    }
    if (state.round === 19 && p.augments.length <= 2) {
      const pr = AUGMENTS.prismatic[Math.floor(Math.random() * AUGMENTS.prismatic.length)];
      p.augments.push(pr.id);
    }

    const maxCost = state.round <= 3 ? 1 : state.round <= 6 ? 2 : state.round <= 11 ? 3 : state.round <= 17 ? 4 : 5;
    // Target board size follows level cleanly (1 unit on 1.1 -> grows with level!)
    const desiredUnits = state.round === 1 ? 1 : Math.min(p.level || 2, Math.max(2, p.level - (state.round <= 3 ? 1 : 0)));

    // 1. PERSISTENTLY add new units ONLY for open slots — NEVER wipe existing board!
    while (p.board.length < desiredUnits) {
      const pick = pickSmartBotChamp(p.board, p.compTrait, maxCost);
      const pos = findFreeBotHex(p.board, pick.range === 1);
      p.board.push({
        uid: `e_${idx}_${uidCounter++}`,
        defId: pick.id,
        stars: 1,
        row: pos.row,
        col: pos.col,
        items: []
      });
    }

    // 2. Smart late-game pivot: ONLY swap 1★ un-itemized off-comp fodder for a higher-cost carry!
    if (state.round >= 9 && p.board.length >= desiredUnits && Math.random() < 0.22) {
      const weakIdx = p.board.findIndex(u => {
        const d = CHAMPIONS.find(c => c.id === u.defId);
        return u.stars === 1 && (!u.items || u.items.length === 0) && d && d.cost <= 2 && !d.traits.includes(p.compTrait);
      });
      if (weakIdx !== -1) {
        const old = p.board[weakIdx];
        const up = pickSmartBotChamp(p.board, p.compTrait, maxCost);
        const upDef = CHAMPIONS.find(c => c.id === old.defId);
        if (up && upDef && up.cost > upDef.cost) {
          p.board[weakIdx] = {
            uid: `e_${idx}_${uidCounter++}`,
            defId: up.id,
            stars: 1,
            row: old.row,
            col: old.col,
            items: []
          };
        }
      }
    }

    // 3. Natural persistent star upgrades (NEVER downgrade or delete a 2★/3★ champion!)
    if (state.round >= 4) {
      p.board.forEach(u => {
        const def = CHAMPIONS.find(c => c.id === u.defId);
        if (!def) return;
        const r = Math.random();
        if (u.stars === 1) {
          const ch2 = def.cost <= 2 ? 0.20 : def.cost === 3 ? 0.14 : def.cost === 4 ? 0.10 : 0.06;
          if (r < ch2) {
            u.stars = 2;
            if (state.round >= 5) pushToast(`⭐ ${p.name} lên ${def.short} ★★!`, 'star');
          }
        } else if (u.stars === 2 && state.round >= 13) {
          const ch3 = def.cost <= 2 ? 0.08 : def.cost === 3 ? 0.055 : def.cost === 4 ? 0.025 : 0.008;
          if (r < ch3) {
            u.stars = 3;
            pushToast(`🌟 ${p.name} lên ${def.short} ★★★!`, 'star');
          }
        }
      });
    }

    // 4. Persistent fair itemization matching PvE stages (never strips existing items!)
    const targetItemsTotal = state.round <= 3 ? 0 : Math.min(9, Math.floor((state.round - 2) / 2.6));
    let curItemsTotal = p.board.reduce((s, u) => s + (u.items ? u.items.length : 0), 0);
    while (curItemsTotal < targetItemsTotal && p.board.length > 0) {
      // Equip strongest carry (highest cost/stars) with < 3 items
      const candidates = p.board.filter(u => (u.items ? u.items.length : 0) < 3)
        .sort((a, b) => {
          const da = CHAMPIONS.find(c => c.id === a.defId);
          const db = CHAMPIONS.find(c => c.id === b.defId);
          return ((db?.cost || 1) * b.stars) - ((da?.cost || 1) * a.stars);
        });
      if (candidates.length === 0) break;
      const carry = candidates[0];
      carry.items = carry.items || [];
      const carryDef = CHAMPIONS.find(c => c.id === carry.defId);
      const bestList = carryDef ? getBestItems(carryDef).filter(id => ITEMS[id] && !ITEMS[id].isComponent) : itemKeys;
      const pickItem = bestList[carry.items.length % bestList.length] || itemKeys[Math.floor(Math.random() * itemKeys.length)];
      carry.items.push(pickItem);
      curItemsTotal++;
    }
  });
}

// === COMBAT FLOW (FAIR BOT SCALING) ===
function generateEnemySquad(seedOffset = 0) {
  let count = 2;
  if (state.round === 1) count = 2;
  else if (state.round <= 4) count = 3;
  else if (state.round <= 7) count = 3 + (state.round >= 6 ? 1 : 0);
  else if (state.round <= 12) count = 4 + (state.round >= 10 ? 1 : 0);
  else if (state.round <= 17) count = 5 + (state.round >= 15 ? 1 : 0);
  else count = Math.min(7, 6 + (state.round >= 22 ? 1 : 0));

  const maxCost = state.round <= 3 ? 1 : state.round <= 6 ? 2 : state.round <= 10 ? 3 : state.round <= 15 ? 4 : 5;
  const pool = CHAMPIONS.filter(c => c.cost <= maxCost);
  const enemies = [];
  const used = new Set();

  for (let i = 0; i < count; i++) {
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const isTank = pick.range === 1;
    let r = isTank ? 3 : 1;
    let c = Math.floor(Math.random() * COLS);
    while (used.has(`${r},${c}`)) {
      r = Math.floor(Math.random() * 4);
      c = Math.floor(Math.random() * COLS);
    }
    used.add(`${r},${c}`);
    let stars = 1;
    const roll = Math.random();
    if (state.round >= 14 && roll < 0.08) stars = 3;
    else if (state.round >= 14 && roll < 0.45) stars = 2;
    else if (state.round >= 8 && roll < 0.25) stars = 2;
    else if (state.round >= 6 && roll < 0.15) stars = 2;
    enemies.push({ uid: `e_${seedOffset}_${i}`, defId: pick.id, stars, row: r, col: c });
  }
  return enemies;
}

function startCombat() {
  if (state.phase !== 'prep') return;
  state.scoutingIdx = null;

  // Auto-deploy from bench to fill up to maxSlots!
  const maxSlots = state.level + state.bonusSlots;
  while (state.board.length < maxSlots) {
    const bIdx = state.bench.findIndex(x => x !== null);
    if (bIdx === -1) break;
    const u = state.bench[bIdx];
    const def = CHAMPIONS.find(c => c.id === u.defId);
    const preferredRows = (def && def.range === 1) ? [4, 5, 6, 7] : [7, 6, 5, 4];
    let placed = false;
    for (const r of preferredRows) {
      const freeCols = [0, 1, 2, 3, 4, 5, 6].filter(c => !state.board.some(b => b.row === r && b.col === c));
      if (freeCols.length > 0) {
        const col = freeCols[Math.floor(Math.random() * freeCols.length)];
        state.bench[bIdx] = null;
        state.board.push({ ...u, row: r, col });
        placed = true;
        break;
      }
    }
    if (!placed) break;
  }

  if (state.board.length === 0) return;

  state.phase = 'combat';
  state.selected = null;
  state.selectedItemIdx = null;
  document.getElementById('inspector-card').classList.add('hidden');

  // Mark all living players as fighting!
  state.lobby.forEach(p => {
    p.matchStatus = p.hp > 0 ? 'fighting' : null;
  });

  const isPve = isPveRound(state.round);
  const opp = state.lobby[state.currentTargetIdx];
  const oppBoard = opp ? normalizeBoard(opp.board) : [];
  // Only fall back to generateEnemySquad() if opponent is a bot or has genuinely 0 synced units
  const enemyUnits = isPve ? generatePveMonsters() : (oppBoard.length > 0 ? oppBoard : generateEnemySquad());
  const pTraits = computeTraits(state.board, true);
  const eTraits = isPve ? {} : computeTraits(enemyUnits, false);
  const eAugs = (!isPve && opp && opp.augments) ? opp.augments : [];
  state.combat = new CombatEngine(state.board, enemyUnits, pTraits, eTraits, state.gold, hexToPixel, state.augments, eAugs);
  syncMyStateOnline();
  syncPhaseOnline('combat', 60);
  renderAll();
}

// Weighted component drop: slightly lower Spatula (xeng) chance (~8%) vs normal components (~18.4% each)!
function rollComponentKey() {
  if (Math.random() < 0.08) return 'xeng';
  const normal = COMPONENT_KEYS.filter(k => k !== 'xeng');
  return normal[Math.floor(Math.random() * normal.length)];
}

function finishCombat(winner) {
  const isPve = isPveRound(state.round);
  const opp = state.lobby[state.currentTargetIdx];

  if (winner === 'player') {
    AudioSFX.win();
    state.wins = (state.wins || 0) + 1;
    state.lobby[0].matchStatus = 'win';
    if (isPve) {
      AudioSFX.pickup();
      const sub = ((state.round - 1) % 7) + 1;
      if (state.round <= 3) {
        // Stage 1 (1.1–1.3): 2 small components each round!
        const c1 = rollComponentKey();
        const c2 = rollComponentKey();
        state.itemBag.push(c1, c2);
        pushToast(`🎁 Rớt 2 mảnh: ${ITEMS[c1].name} & ${ITEMS[c2].name}`, 'star');
      } else if (sub === 5) {
        // Late wave 1 (X.5): 2 components + bonus gold
        const c1 = rollComponentKey();
        const c2 = rollComponentKey();
        state.itemBag.push(c1, c2);
        state.gold += 2;
        pushToast(`🎁 Quái ${formatStage(state.round)} rớt 2 mảnh + 2🪙!`, 'star');
      } else if (sub === 6) {
        // Late wave 2 (X.6): 1 completed item + 35% champion drop
        const big = COMPLETED_KEYS[Math.floor(Math.random() * COMPLETED_KEYS.length)];
        state.itemBag.push(big);
        pushToast(`🎁 Rớt đồ lớn: ${ITEMS[big].name}!`, 'star');
        if (Math.random() < 0.35) {
          const emptyIdx = state.bench.findIndex(x => x === null);
          if (emptyIdx !== -1) {
            const availPool = CHAMPIONS.filter(c => isChampUnlocked(c));
            const champ = availPool[Math.floor(Math.random() * availPool.length)] || CHAMPIONS[0];
            state.bench[emptyIdx] = { uid: 'u' + uidCounter++, defId: champ.id, stars: 1, items: [] };
            pushToast(`🎉 Quái rơi tướng: ${champ.short}!`, 'level');
          }
        }
      } else {
        // Boss wave (X.7): 1 completed item + 45% Trait Emblem + 55% champion drop!
        const big = COMPLETED_KEYS[Math.floor(Math.random() * COMPLETED_KEYS.length)];
        state.itemBag.push(big);
        let msg = `🐉 Boss rớt: ${ITEMS[big].name}`;
        if (Math.random() < 0.45 && typeof EMBLEM_KEYS !== 'undefined') {
          const emb = EMBLEM_KEYS[Math.floor(Math.random() * EMBLEM_KEYS.length)];
          state.itemBag.push(emb);
          msg += ` + ${ITEMS[emb].name}!`;
        }
        pushToast(msg, 'star');
        if (Math.random() < 0.55) {
          const emptyIdx = state.bench.findIndex(x => x === null);
          if (emptyIdx !== -1) {
            const availPool = CHAMPIONS.filter(c => isChampUnlocked(c));
            const champ = availPool[Math.floor(Math.random() * availPool.length)] || CHAMPIONS[0];
            state.bench[emptyIdx] = { uid: 'u' + uidCounter++, defId: champ.id, stars: 1, items: [] };
            pushToast(`🎉 Boss rơi tướng: ${champ.short}!`, 'level');
          }
        }
      }
      state.gold += 1;
      AudioSFX.coin();
    } else {
      state.streak = state.streak >= 0 ? state.streak + 1 : 1;
      state.gold += 1;
      AudioSFX.coin();
      if (opp && !state.isFightingGhost) {
        const isOnlineHuman = !opp.isBot && typeof NetSync !== 'undefined' && NetSync.isConnected();
        if (!isOnlineHuman) {
          const oppDmg = Math.min(16, 4 + Math.floor(state.round / 4));
          opp.hp = Math.max(0, opp.hp - oppDmg);
        }
        opp.matchStatus = 'loss';
      }
    }
  } else {
    AudioSFX.hpLoss();
    state.lobby[0].matchStatus = 'loss';
    if (!isPve) state.streak = state.streak <= 0 ? state.streak - 1 : -1;
    const survivors = state.combat.entities.filter(e => e.alive && e.team === 'enemy').length;
    const dmg = Math.min(18, Math.round(2 + survivors * 1.5 + Math.floor(state.round / 5)));
    state.hp = Math.max(0, state.hp - dmg);
    state.lobby[0].hp = state.hp;
    if (!isPve && opp && !state.isFightingGhost) {
      const isOnlineHuman = !opp.isBot && typeof NetSync !== 'undefined' && NetSync.isConnected();
      if (winner === 'draw_loss') {
        if (!isOnlineHuman) {
          const drawDmg = Math.min(12, 2 + Math.floor(state.round / 5));
          opp.hp = Math.max(0, opp.hp - drawDmg);
        }
        opp.matchStatus = 'loss';
      } else {
        opp.matchStatus = 'win';
      }
    }
  }

  // Doanh Nhan Banh Te passive: Win round -> drop 1 random champion to bench (or gold if full!)
  if (winner === 'player' && state.board.some(u => u.defId === 'doanh_nhan_banh_te')) {
    const availPool = CHAMPIONS.filter(c => isChampUnlocked(c));
    const reward = availPool[Math.floor(Math.random() * availPool.length)] || CHAMPIONS[0];
    const emptyIdx = state.bench.findIndex(x => x === null);
    if (emptyIdx !== -1) {
      state.bench[emptyIdx] = { uid: 'u' + uidCounter++, defId: reward.id, stars: 1, items: [] };
      checkStarUp(reward.id);
      pushToast(`🥟 Bánh Tẻ tặng tướng: ${reward.short}!`, 'level');
    } else {
      state.gold += reward.cost;
      AudioSFX.coin();
      pushToast(`🥟 Hàng chờ đầy! Đổi ${reward.short} thành +${reward.cost}🪙`, 'star');
    }
  }

  // Free Găng Tháo Đồ every 3 PvP rounds!
  if (!isPve) {
    state.pvpRoundsPlayed++;
    if (state.pvpRoundsPlayed % 3 === 0) {
      state.itemBag.push('gang_thao_do');
      pushToast('🧤 Nhận 1 Găng Tháo Đồ (mốc 3 trận PvP)!', 'level');
    }
  }

  // Resolve bot matches & set ✅ / ❌ icons
  if (isPve) {
    state.lobby.forEach(p => {
      if (!p.isMe && p.hp > 0) p.matchStatus = Math.random() < 0.85 ? 'win' : 'loss';
    });
  } else {
    state.pvpPairings.forEach(m => {
      if (m.a === 0 || (!m.isGhost && m.b === 0)) return;
      const botA = state.lobby[m.a];
      const botB = state.lobby[m.b];
      if (!botA || !botB || botA.hp <= 0 || botB.hp <= 0) return;
      // NEVER simulate random outcomes or subtract HP from real online human players!
      if (typeof NetSync !== 'undefined' && NetSync.isConnected() && (!botA.isBot || (!m.isGhost && !botB.isBot))) return;

      const aWins = Math.random() < 0.5;
      const chip = 5 + Math.floor(Math.random() * 7);
      if (m.isGhost) {
        botA.matchStatus = aWins ? 'win' : 'loss';
        if (!aWins) botA.hp = Math.max(0, botA.hp - chip);
      } else {
        if (aWins) {
          botA.matchStatus = 'win';
          botB.matchStatus = 'loss';
          botB.hp = Math.max(0, botB.hp - chip);
        } else {
          botA.matchStatus = 'loss';
          botB.matchStatus = 'win';
          botA.hp = Math.max(0, botA.hp - chip);
        }
      }
    });
  }

  // Check Top 4 Finalists Banner (only when initial players > 6 and 4 remain)
  const aliveList = state.lobby.filter(p => p.hp > 0);
  if (state.initialPlayerCount > 6 && aliveList.length === 4 && !state.top4Shown) {
    state.top4Shown = true;
    showTop4Banner(aliveList);
  }

  // Check end game (or completed 7.7!)
  const aliveBots = state.lobby.filter(p => !p.isMe && p.hp > 0).length;
  if (state.hp <= 0 || aliveBots === 0 || state.round >= 49) {
    state.phase = 'ended';
    showEndModal(state.hp > 0);
    renderAll();
    return;
  }
  syncMyStateOnline();

  // Enter TFT lock-step wait barrier if playing online with multiple living human players!
  // Keep surviving units standing right where the fight finished during the 5s wait!
  state.postCombatEntities = state.combat
    ? state.combat.entities.filter(e => e.alive).map(e => ({
        x: e.x, y: e.y, def: e.def, stars: e.stars, team: e.team,
        hpPct: Math.max(0, e.hp / e.maxHp),
        manaPct: Math.max(0, e.mana / e.maxMana),
        shieldPct: Math.max(0, e.shield / e.maxHp),
        items: e.items || []
      }))
    : null;
  state.combat = null;
  state.lastWinner = winner;
  const aliveHumans = (typeof NetSync !== 'undefined' && NetSync.isConnected())
    ? state.lobby.filter(p => !p.isBot && p.hp > 0).length
    : 1;
  if (aliveHumans > 1 && typeof NetSync !== 'undefined') {
    if (NetSync.pushLiveFrame) NetSync.pushLiveFrame(serializeLiveFrame('waiting_round', state.postCombatEntities, true), true);
    state.phase = 'waiting_round';
    // Cover full 60s max combat duration + margin so faster finishers NEVER force slower fighters to skip combat!
    state.waitRoundTimer = 65;
    state.waitReadyDone = 1;
    state.waitReadyTotal = aliveHumans;
    const doneRound = state.round;
    NetSync.broadcast({ type: 'round_ready', round: doneRound });
    pushToast(`⏳ Đã đánh xong! Đang đợi nhà khác (${state.waitReadyDone}/${state.waitReadyTotal})...`, 'level');
    NetSync.listenRoundReady(
      doneRound,
      aliveHumans,
      () => {
        if (state.phase === 'waiting_round' && state.round === doneRound) {
          state.phase = 'post_combat';
          state.postCombatTimer = 5;
          if (NetSync.isHost && NetSync.isHost()) {
            syncPhaseOnline('post_combat', 5);
          }
          renderAll();
        }
      },
      (done, total) => {
        state.waitReadyDone = Math.min(total, done);
        state.waitReadyTotal = total;
        updateClockUI();
      }
    );
    renderAll();
  } else {
    state.phase = 'post_combat';
    state.postCombatTimer = 5;
    syncPhaseOnline('post_combat', 5);
    renderAll();
  }
}

function advanceToNextRound() {
  const pTraits = computeTraits(state.board, true);
  const interest = Math.min(5, Math.floor(state.gold / 10));
  const streakBonus = Math.abs(state.streak) >= 4 ? 2 : Math.abs(state.streak) >= 2 ? 1 : 0;
  const doanhNhanBonus = pTraits.doanh_nhan >= 7 ? 6 : pTraits.doanh_nhan >= 4 ? 3 : pTraits.doanh_nhan >= 2 ? 1 : 0;
  const augGoldBonus = (state.augments.includes('g_econ_interest') ? 3 : 0) + (state.augments.includes('p_golden_egg') ? 4 : 0);
  state.gold += 4 + interest + streakBonus + doanhNhanBonus + augGoldBonus;

  if (state.level < 10) {
    let xpGain = 2;
    if (state.augments.includes('g_xp_rush')) xpGain += 4;
    if (state.augments.includes('p_xp_king')) xpGain += 6;
    state.xp += xpGain;
    while (state.level < 10 && state.xp >= XP_TO_LEVEL[state.level]) {
      state.xp -= XP_TO_LEVEL[state.level];
      state.level++;
      if (state.lobby[0]) state.lobby[0].level = state.level;
      announceEvent(`⬆️ ${state.playerName} đã lên Cấp ${state.level}!`, 'level');
    }
  }

  state.round++;
  state.phase = 'prep';
  state.prepTimer = 30;
  state.combat = null;
  state.postCombatEntities = null;
  if (typeof NetSync !== 'undefined') {
    if (NetSync.clearRoundReadyListener) NetSync.clearRoundReadyListener();
    if (NetSync.clearMyLiveFrame) NetSync.clearMyLiveFrame();
    if (NetSync.clearLiveFrameListener) NetSync.clearLiveFrameListener();
  }
  scoutLiveFrame = null;
  scoutLiveSmooth = {};
  state.scoutCombat = null;
  if (typeof AudioSFX !== 'undefined' && AudioSFX.stopCombatSfx) AudioSFX.stopCombatSfx();
  state.lobby.forEach(p => { p.matchStatus = null; });
  refreshAllBotBoards();
  pickNextOpponent();
  syncMyStateOnline();
  syncPhaseOnline('prep', 30);
  if (state.shopLocked) {
    state.shopLocked = false;
  } else {
    rollShop(true);
  }
  renderAll();

  if (AUGMENT_ROUNDS[state.round]) {
    openAugmentModal(AUGMENT_ROUNDS[state.round]);
  }
}

let augTimer = 20;
let augChoicesState = [];
let augRerollUsed = [false, false, false];
let augCurrentTier = 'silver';

function openAugmentModal(tier) {
  augCurrentTier = tier;
  augTimer = 20;
  augRerollUsed = [false, false, false];
  const pool = [...AUGMENTS[tier]];
  // Pick 3 random distinct augments
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  augChoicesState = pool.slice(0, 3);
  renderAugmentModal();
  document.getElementById('augment-modal').classList.remove('hidden');
}

function updateAugTimerUI() {
  const timerEl = document.getElementById('aug-timer');
  const barEl = document.getElementById('aug-timer-bar-fill');
  const clamped = Math.max(0, augTimer);
  if (timerEl) timerEl.textContent = `${Math.ceil(clamped)}s`;
  if (barEl) {
    const pct = Math.max(0, Math.min(100, (clamped / 20) * 100));
    barEl.style.width = `${pct.toFixed(1)}%`;
    barEl.classList.toggle('urgent', clamped <= 5);
    barEl.classList.toggle('warn', clamped > 5 && clamped <= 10);
  }
}

function renderAugmentModal() {
  const modal = document.getElementById('augment-modal');
  const pill = document.getElementById('aug-tier-pill');
  const titleEl = document.getElementById('aug-title');
  const peekBtn = document.getElementById('btn-aug-peek');
  const titleMap = { silver: 'LÕI BẠC', gold: 'LÕI VÀNG', prismatic: 'LÕI KIM CƯƠNG' };
  const curTraits = computeTraits(state.board, true);
  const activeCount = Object.keys(TRAITS).reduce((n, tid) => n + ((curTraits[tid] || 0) >= TRAITS[tid].milestones[0] ? 1 : 0), 0);
  if (pill) {
    pill.className = `aug-tier-pill ${augCurrentTier}`;
    pill.textContent = `${titleMap[augCurrentTier]} • ĐANG KÍCH ${activeCount} HỆ`;
  }
  if (titleEl) titleEl.textContent = 'Chọn một Nâng cấp';
  if (peekBtn && !peekBtn.dataset.bound) {
    peekBtn.dataset.bound = '1';
    peekBtn.onclick = (e) => {
      e.stopPropagation();
      const peeking = modal.classList.toggle('peeking');
      peekBtn.textContent = peeking ? '✨ Hiện lại Lõi' : '👁️ Xem sân';
    };
  }
  updateAugTimerUI();

  const box = document.getElementById('aug-choices');
  box.innerHTML = '';
  augChoicesState.forEach((aug, idx) => {
    const col = document.createElement('div');
    col.className = 'aug-col';

    const card = document.createElement('div');
    card.className = `aug-card-tft ${augCurrentTier}`;
    card.innerHTML = `
      <div class="aug-crest ${augCurrentTier}">
        <div class="aug-crest-wing left"></div>
        <div class="aug-crest-wing right"></div>
        <div class="aug-crest-ring">
          <div class="aug-crest-core">${aug.icon}</div>
        </div>
      </div>
      <div class="aug-body-tft">
        <div class="aug-cat-tag ${augCurrentTier}">${aug.tag || 'NÂNG CẤP'}</div>
        <div class="aug-card-name">${aug.name}</div>
        <div class="aug-card-desc">${aug.desc}</div>
      </div>
      <div class="aug-shimmer"></div>
    `;
    card.onclick = () => {
      modal.classList.remove('peeking');
      if (peekBtn) peekBtn.textContent = '👁️ Xem sân';
      applyAugment(aug);
      modal.classList.add('hidden');
      renderAll();
    };

    const rerollBtn = document.createElement('button');
    rerollBtn.className = `aug-reroll-float ${augCurrentTier}`;
    rerollBtn.disabled = !!augRerollUsed[idx];
    rerollBtn.title = augRerollUsed[idx] ? 'Đã dùng lượt đổi' : 'Đổi lõi này (1 lần)';
    rerollBtn.innerHTML = augRerollUsed[idx] ? '✕' : '↻';
    rerollBtn.onclick = (e) => {
      e.stopPropagation();
      if (augRerollUsed[idx]) return;
      augRerollUsed[idx] = true;
      const shownIds = new Set(augChoicesState.map(a => a.id));
      const candidates = AUGMENTS[augCurrentTier].filter(a => !shownIds.has(a.id));
      if (candidates.length > 0) {
        augChoicesState[idx] = candidates[Math.floor(Math.random() * candidates.length)];
      }
      AudioSFX.roll();
      renderAugmentModal();
    };

    col.appendChild(card);
    col.appendChild(rerollBtn);
    box.appendChild(col);
  });
}

function grantAugmentXp(amount) {
  if (state.level >= 10) return;
  state.xp += amount;
  while (state.level < 10 && state.xp >= XP_TO_LEVEL[state.level]) {
    state.xp -= XP_TO_LEVEL[state.level];
    state.level++;
    if (state.lobby[0]) state.lobby[0].level = state.level;
    announceEvent(`⬆️ ${state.playerName} đã lên Cấp ${state.level}!`, 'level');
  }
}

function applyAugment(aug) {
  state.augments.push(aug.id);
  AudioSFX.starUp();
  if (aug.id === 's_gold') state.gold += 10;
  if (aug.id === 's_reroll_pack') state.gold += 10;
  if (aug.id === 's_items') { state.itemBag.push('giapluoi', 'nuocmat', 'gang_thao_do'); }
  if (aug.id === 's_component') {
    const c1 = rollComponentKey();
    const c2 = rollComponentKey();
    state.itemBag.push(c1, c2);
    state.gold += 4;
  }
  if (aug.id === 'g_rich') state.gold += 18;
  if (aug.id === 'g_econ_interest') state.gold += 14;
  if (aug.id === 'g_cyber_emblem') {
    state.gold += 12;
    if (typeof EMBLEM_KEYS !== 'undefined') {
      state.itemBag.push(EMBLEM_KEYS[Math.floor(Math.random() * EMBLEM_KEYS.length)]);
    }
  }
  if (aug.id === 'g_xp_rush') grantAugmentXp(24);
  if (aug.id === 'g_cyber_pack') {
    state.gold += 6;
    state.itemBag.push('giap_mau');
    const emptyIdx = state.bench.findIndex(x => x === null);
    if (emptyIdx !== -1) {
      state.bench[emptyIdx] = { uid: 'u' + uidCounter++, defId: 'cyber_hung', stars: 2, items: [] };
      checkStarUp('cyber_hung');
    } else {
      state.gold += 9; // Full bench fallback: exact value of 3g 2★!
    }
  }
  if (aug.id === 'g_duoc') {
    state.gold += 10;
    const emptyIdx = state.bench.findIndex(x => x === null);
    if (emptyIdx !== -1) {
      state.bench[emptyIdx] = { uid: 'u' + uidCounter++, defId: 'duoc_tha_thinh', stars: 2, items: [] };
      checkStarUp('duoc_tha_thinh');
    } else {
      state.gold += 6; // Full bench fallback: exact value of 2g 2★!
    }
  }
  if (aug.id === 's_wibu') {
    state.itemBag.push('an_wibu');
    const emptyIdx = state.bench.findIndex(x => x === null);
    if (emptyIdx !== -1) {
      state.bench[emptyIdx] = { uid: 'u' + uidCounter++, defId: 'hung_ngu', stars: 1, items: [] };
      checkStarUp('hung_ngu');
    } else {
      state.gold += 1; // Full bench fallback: exact value of 1g 1★!
    }
  }
  if (aug.id === 'p_crown') { state.itemBag.push('an_wibu'); state.gold += 10; }
  if (aug.id === 'p_slot') { state.bonusSlots += 1; state.gold += 22; }
  if (aug.id === 'p_items') { state.itemBag.push('vo_cuc', 'mu_phu_thuy', 'giap_mau'); state.gold += 14; }
  if (aug.id === 'p_xp_king') { state.gold += 18; grantAugmentXp(48); }
  if (aug.id === 'p_golden_egg') state.gold += 48;
  if (aug.id === 'p_god_emblem') {
    state.gold += 18;
    state.itemBag.push('gang_thao_do');
    if (typeof EMBLEM_KEYS !== 'undefined') {
      state.itemBag.push(EMBLEM_KEYS[Math.floor(Math.random() * EMBLEM_KEYS.length)]);
      state.itemBag.push(EMBLEM_KEYS[Math.floor(Math.random() * EMBLEM_KEYS.length)]);
    }
  }
}

function showEndModal(victory) {
  saveMatchRecord(victory);
  const modal = document.getElementById('end-modal');
  const allAugs = [...AUGMENTS.silver, ...AUGMENTS.gold, ...AUGMENTS.prismatic];
  // Sync local player board & augments into lobby[0] before rendering final standings!
  if (state.lobby[0]) {
    state.lobby[0].hp = state.hp;
    state.lobby[0].level = state.level;
    state.lobby[0].board = state.board.slice();
    state.lobby[0].augments = state.augments.slice();
  }
  const sorted = state.lobby.slice().sort((a, b) => (b.hp || 0) - (a.hp || 0));
  const myRank = Math.max(1, sorted.findIndex(p => p.isMe) + 1);

  document.getElementById('end-title').textContent = victory
    ? '🏆 TOP 1 HUYỀN THOẠI!'
    : `🏁 HẠNG #${myRank} — BAY MÀU RỒI!`;
  document.getElementById('end-subtitle').textContent = victory
    ? `Bạn đã thống trị bàn cờ A4K26 ở Vòng ${formatStage(state.round)}!`
    : `Dừng bước ở Vòng ${formatStage(state.round)} — xem tổng kết đội hình cả 8 nhà bên dưới!`;

  const summary = document.getElementById('end-summary');
  if (summary) {
    summary.innerHTML = sorted.map((p, idx) => {
      const rank = idx + 1;
      const rankCls = rank === 1 ? 'r1' : rank === 2 ? 'r2' : rank === 3 ? 'r3' : 'rn';
      const augsHtml = (p.augments || []).slice(0, 3).map(aid => {
        const a = allAugs.find(x => x.id === aid);
        if (!a) return '';
        return `<span class="es-aug ${a.tier}" title="${a.name}: ${a.desc}">${a.icon}</span>`;
      }).join('');
      const boardArr = Array.isArray(p.board) ? p.board : [];
      const unitsHtml = boardArr.slice(0, 10).map(u => {
        const d = CHAMPIONS.find(c => c.id === u.defId);
        if (!d) return '';
        const st = '★'.repeat(u.stars || 1);
        return `<div class="es-unit cost-${d.cost}" title="${d.name} (${st})">
          <img src="${d.sprite || ''}" alt="${d.short}" loading="lazy" />
          <span class="es-stars">${st}</span>
        </div>`;
      }).join('') || `<span class="es-empty">—</span>`;

      return `<div class="es-row ${p.isMe ? 'me' : ''}">
        <div class="es-rank ${rankCls}">#${rank}</div>
        <div class="es-avt">${p.avatar || '🐉'}</div>
        <div class="es-meta">
          <div class="es-name">${p.name}${p.isMe ? ' <span>(Bạn)</span>' : ''}</div>
          <div class="es-sub">Lv.${p.level || 2} • ❤️ ${p.hp || 0} ${augsHtml ? `<span class="es-augs">${augsHtml}</span>` : ''}</div>
        </div>
        <div class="es-units">${unitsHtml}</div>
      </div>`;
    }).join('');
  }
  modal.classList.remove('hidden');
}

const RECORDS_KEY = 'squad_tactics_records_v1';
function loadRecords() {
  try {
    return JSON.parse(localStorage.getItem(RECORDS_KEY)) || { wins: 0, games: 0, bestRound: 1, history: [] };
  } catch (e) {
    return { wins: 0, games: 0, bestRound: 1, history: [] };
  }
}

function saveMatchRecord(victory) {
  const rec = loadRecords();
  rec.games++;
  if (victory) rec.wins++;
  if (state.round > rec.bestRound) rec.bestRound = state.round;
  const rank = victory ? 1 : (state.lobby.filter(p => !p.isMe && p.hp > 0).length + 1);
  const squad = state.board.map(u => {
    const def = CHAMPIONS.find(c => c.id === u.defId);
    return `${def ? def.short : ''} ${'★'.repeat(u.stars)}`;
  }).join(', ');
  rec.history.unshift({ rank, stage: formatStage(state.round), squad });
  rec.history = rec.history.slice(0, 8);
  localStorage.setItem(RECORDS_KEY, JSON.stringify(rec));
  if (typeof NetSync !== 'undefined') {
    NetSync.recordGlobalResult(state.playerName, state.playerAvatar, victory, state.round);
  }
  updateRecordsBadge();
}

function updateRecordsBadge() {
  const el = document.getElementById('top1-count');
  if (el) el.textContent = loadRecords().wins;
}

async function openRecordsModal() {
  const rec = loadRecords();
  document.getElementById('records-stats').innerHTML = `
    Cá nhân: <strong>${rec.games}</strong> trận • Top 1: <strong style="color:#fbbf24">${rec.wins}</strong> • Vòng cao nhất: <strong>${formatStage(rec.bestRound)}</strong>
  `;
  const hist = document.getElementById('records-history');
  hist.innerHTML = '<div style="color:#94a3b8;font-size:12px;">Đang tải bảng xếp hạng lớp A4K26...</div>';
  document.getElementById('records-modal').classList.remove('hidden');

  let globalHtml = '';
  if (typeof NetSync !== 'undefined') {
    const board = await NetSync.fetchGlobalLeaderboard();
    if (board.length > 0) {
      globalHtml = `<div style="font-size:11px;font-weight:800;color:#fbbf24;margin-bottom:4px;">🌐 BẢNG XẾP HẠNG ONLINE A4K26:</div>` +
        board.map((p, idx) => `
          <div style="background:#0f172a;border:1px solid #33456e;padding:6px 10px;border-radius:7px;font-size:12px;display:flex;justify-content:space-between;">
            <span><strong>#${idx + 1}</strong> ${p.avatar || '🐉'} ${p.name}</span>
            <span style="color:#fbbf24;">${p.wins} Top 1 <span style="color:#94a3b8;">(${p.games} trận)</span></span>
          </div>
        `).join('');
    }
  }
  const localHtml = rec.history.length
    ? `<div style="font-size:11px;font-weight:800;color:#93c5fd;margin:8px 0 4px;">📜 LỊCH SỬ GẦN ĐÂY:</div>` +
      rec.history.map(h => `
        <div style="background:#1a243d;padding:7px 10px;border-radius:7px;font-size:12px;">
          <strong>#${h.rank}</strong> (Vòng ${h.stage}) — <span style="color:#93c5fd">${h.squad || 'Trống'}</span>
        </div>
      `).join('')
    : '<div style="color:#64748b;font-size:12px;margin-top:6px;">Chưa có trận nào được lưu.</div>';

  hist.innerHTML = globalHtml + localHtml;
}

function tryUseItemOnUnit(unit, zone, benchIdx) {
  const itemId = state.itemBag[state.selectedItemIdx];
  const it = ITEMS[itemId];
  if (!it) return false;
  unit.items = unit.items || [];

  if (it.isRemover) {
    if (unit.items.length === 0) {
      alert('Tướng này chưa có trang bị nào để tháo!');
      return false;
    }
    state.itemBag.splice(state.selectedItemIdx, 1);
    unit.items.forEach(id => state.itemBag.push(id));
    unit.items = [];
    state.selectedItemIdx = null;
    AudioSFX.buy();
    showInspector(unit, zone, benchIdx, true);
    renderAll();
    return true;
  }

  const def = CHAMPIONS.find(c => c.id === unit.defId);
  if (it.grantTrait && (def.traits.includes(it.grantTrait) || unit.items.includes(itemId))) {
    alert(`Không thể lắp ${it.name}: Tướng đã có sẵn hệ này rồi!`);
    return false;
  }

  if (unit.items.length >= 3) {
    alert('Tướng đã đủ 3 trang bị!');
    return false;
  }

  state.itemBag.splice(state.selectedItemIdx, 1);
  unit.items.push(itemId);
  state.selectedItemIdx = null;
  AudioSFX.itemEquip();
  showInspector(unit, zone, benchIdx, true);
  renderAll();
  return true;
}

// === DRAG & DROP + CLICK INTERACTION ===
let dragState = null; // { unit, x, y, startX, startY, moved }

function getCanvasCoords(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (canvas.width / rect.width),
    y: (e.clientY - rect.top) * (canvas.height / rect.height)
  };
}

canvas.addEventListener('mousedown', (e) => {
  if (e.button !== 0 || state.phase !== 'prep' || state.scoutingIdx !== null) return;
  const { x, y } = getCanvasCoords(e);
  const hex = pixelToHex(x, y);
  if (!hex || hex.row < 4) return;
  const occupant = state.board.find(u => u.row === hex.row && u.col === hex.col);
  if (occupant && state.selectedItemIdx === null) {
    dragState = { unit: occupant, x, y, startX: x, startY: y, moved: false };
  }
});

canvas.addEventListener('mousemove', (e) => {
  if (!dragState) return;
  const { x, y } = getCanvasCoords(e);
  if (Math.hypot(x - dragState.startX, y - dragState.startY) > 8) {
    dragState.moved = true;
  }
  dragState.x = x;
  dragState.y = y;
});

canvas.addEventListener('mouseup', (e) => {
  if (!dragState) return;
  const { unit, moved } = dragState;
  const { x, y } = getCanvasCoords(e);
  dragState = null;
  if (!moved) return;

  const hex = pixelToHex(x, y);
  if (!hex || hex.row < 4) { renderAll(); return; }
  const targetOcc = state.board.find(u => u.row === hex.row && u.col === hex.col);
  if (targetOcc && targetOcc.uid !== unit.uid) {
    targetOcc.row = unit.row;
    targetOcc.col = unit.col;
  }
  unit.row = hex.row;
  unit.col = hex.col;
  state.selected = { zone: 'board', uid: unit.uid };
  showInspector(unit, 'board');
  renderAll();
});

// === INTERACTION ===
canvas.addEventListener('click', (e) => {
  if (state.phase !== 'prep' || state.scoutingIdx !== null) return;
  const { x: px, y: py } = getCanvasCoords(e);
  const hex = pixelToHex(px, py);
  if (!hex || hex.row < 4) return; // Player owns bottom 4 rows (4..7)

  const occupant = state.board.find(u => u.row === hex.row && u.col === hex.col);

  // Equip or remove item if one is selected!
  if (state.selectedItemIdx !== null && occupant) {
    tryUseItemOnUnit(occupant, 'board', null);
    return;
  }

  if (!state.selected) {
    if (occupant) {
      state.selected = { zone: 'board', uid: occupant.uid };
      showInspector(occupant, 'board');
    }
  } else {
    if (state.selected.zone === 'board') {
      const moving = state.board.find(u => u.uid === state.selected.uid);
      if (moving) {
        if (occupant && occupant.uid !== moving.uid) {
          occupant.row = moving.row;
          occupant.col = moving.col;
        }
        moving.row = hex.row;
        moving.col = hex.col;
      }
    } else if (state.selected.zone === 'bench') {
      const bIdx = state.selected.idx;
      const moving = state.bench[bIdx];
      if (moving) {
        if (occupant) {
          // Swap board <-> bench
          state.bench[bIdx] = { uid: occupant.uid, defId: occupant.defId, stars: occupant.stars, items: occupant.items || [] };
          state.board = state.board.filter(u => u.uid !== occupant.uid);
          state.board.push({ ...moving, row: hex.row, col: hex.col });
        } else if (state.board.length < state.level + state.bonusSlots) {
          state.bench[bIdx] = null;
          state.board.push({ ...moving, row: hex.row, col: hex.col });
        }
      }
    }
    state.selected = null;
  }
  renderAll();
});

canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  const rect = canvas.getBoundingClientRect();
  const px = (e.clientX - rect.left) * (canvas.width / rect.width);
  const py = (e.clientY - rect.top) * (canvas.height / rect.height);
  const hex = pixelToHex(px, py);
  if (!hex) return;
  const occupant = state.board.find(u => u.row === hex.row && u.col === hex.col);
  if (occupant) showInspector(occupant, 'board');
});

function hideInspector() {
  document.getElementById('inspector-card')?.classList.add('hidden');
  state.lastInspUid = null;
  state.selected = null;
}

// Click anywhere outside a unit / popup to dismiss inspector, quick-sell & unlock hints
document.addEventListener('click', (e) => {
  const target = e.target;
  if (!target || typeof target.closest !== 'function') return;
  const insideInsp = target.closest('#inspector-card') || target.closest('#quick-sell-btn');
  const onUnit = target.closest('#game-canvas') || target.closest('.bench-slot');
  const onItem = target.closest('#item-bag') || target.closest('#item-detail');
  if (!insideInsp && !onUnit && !onItem) {
    hideInspector();
  }
  if (!target.closest('.trait-champ-item.locked-champ')) {
    document.querySelectorAll('.trait-champ-item.locked-champ.show-hint').forEach(x => x.classList.remove('show-hint'));
  }
});

function showInspector(unit, zone, benchIdx = null, forceOpen = false) {
  const card = document.getElementById('inspector-card');
  if (!forceOpen && card && !card.classList.contains('hidden') && state.lastInspUid === unit.uid) {
    hideInspector();
    return;
  }
  state.lastInspUid = unit.uid;
  const def = CHAMPIONS.find(c => c.id === unit.defId);
  card.classList.remove('hidden');
  document.getElementById('insp-name').textContent = `${def.avatar} ${def.name} (${'★'.repeat(unit.stars)})`;
  document.getElementById('insp-cost').textContent = `${def.cost} 🪙`;
  document.getElementById('insp-pos').textContent = def.range === 1 ? '🛡️ Khuyên dùng: HÀNG TRƯỚC' : '🏹 Khuyên dùng: HÀNG SAU';
  const eq = unit.items || [];
  let bonusHp = 0, bonusAd = 0, bonusArmor = 0, bonusAp = 0, bonusAs = 0, bonusCrit = 0, bonusVamp = 0, bonusMana = 0;
  const grantedTraits = [];
  eq.forEach(id => {
    const it = ITEMS[id];
    if (!it) return;
    if (it.hp) bonusHp += it.hp;
    if (it.ad) bonusAd += it.ad;
    if (it.armor) bonusArmor += it.armor;
    if (it.ap) bonusAp += it.ap;
    if (it.as) bonusAs += it.as;
    if (it.crit) bonusCrit += it.crit;
    if (it.vamp) bonusVamp += it.vamp;
    if (it.startMana) bonusMana += it.startMana;
    if (it.grantTrait && !def.traits.includes(it.grantTrait) && TRAITS[it.grantTrait]) {
      grantedTraits.push(TRAITS[it.grantTrait]);
    }
  });
  const traitLabels = def.traits.map(t => `${TRAITS[t].icon} ${TRAITS[t].name}`);
  grantedTraits.forEach(gt => traitLabels.push(`<span style="color:#fde047;">${gt.icon} ${gt.name} (Ấn)</span>`));
  document.getElementById('insp-traits').innerHTML = traitLabels.join(' • ');

  const is5g3s = def.cost === 5 && unit.stars === 3;
  const mult = is5g3s ? 4.2 : (unit.stars === 1 ? 1 : unit.stars === 2 ? 1.65 : 2.6);
  const baseHp = Math.round(def.hp * mult);
  const baseAd = Math.round(def.ad * mult);
  const baseArmor = def.armor;
  const totalHp = baseHp + bonusHp;
  const totalAd = baseAd + bonusAd;
  const totalArmor = baseArmor + bonusArmor;
  const fmtBonus = (v, suffix = '') => v > 0 ? ` <span style="color:#4ade80;font-weight:800;">(+${v}${suffix})</span>` : '';

  const extraLines = [];
  if (bonusAp > 0) extraLines.push(`<div>✨ AP: ${100 + bonusAp}${fmtBonus(bonusAp)}</div>`);
  if (bonusAs > 0) extraLines.push(`<div>⚡ TĐ: +${Math.round(bonusAs * 100)}%</div>`);
  if (bonusCrit > 0) extraLines.push(`<div>💥 CM: +${Math.round(bonusCrit * 100)}%</div>`);
  if (bonusVamp > 0) extraLines.push(`<div>🩸 Hút máu: ${Math.round(bonusVamp * 100)}%</div>`);
  if (bonusMana > 0) extraLines.push(`<div>💧 Mana đầu: ${(def.startMana || 0) + bonusMana}${fmtBonus(bonusMana)}</div>`);

  document.getElementById('insp-stats').innerHTML = `
    <div>❤️ Máu: ${totalHp}${fmtBonus(bonusHp)}</div>
    <div>⚔️ ST: ${totalAd}${fmtBonus(bonusAd)}</div>
    <div>🛡️ Giáp: ${totalArmor}${fmtBonus(bonusArmor)}</div>
    <div>🎯 Tầm: ${def.range}</div>
    ${extraLines.join('')}
  `;
  document.getElementById('insp-items').innerHTML = eq.length
    ? `<div class="insp-item-row"><span style="color:#94a3b8;font-size:10.5px;">Đang lắp:</span>${eq.map(id => {
      const it = ITEMS[id];
      return it ? `<div class="insp-item-slot equipped" title="${it.name}: ${it.desc}">${it.img ? `<img src="${it.img}" alt="${it.name}"/>` : it.icon}</div>` : '';
    }).join('')}</div>`
    : '<span style="color:#64748b;font-size:11px;">Chưa có trang bị (Tối đa 3)</span>';
  const best = getBestItems(def);
  document.getElementById('insp-best-items').innerHTML = `
    <div style="font-weight:800;font-size:10.5px;display:flex;justify-content:space-between;">
      <span>💡 Đồ đề xuất (6 ô)</span>
      <span style="color:#94a3b8;font-weight:600;">Viền vàng = đang có</span>
    </div>
    <div class="best-items-grid">
      ${best.map(id => {
        const it = ITEMS[id];
        if (!it) return '';
        const owned = state.itemBag.includes(id);
        return `<div class="best-item-slot ${owned ? 'owned' : ''}" title="${it.name}: ${it.desc}">${it.img ? `<img src="${it.img}" alt="${it.name}"/>` : it.icon}</div>`;
      }).join('')}
    </div>
  `;
  document.getElementById('insp-skill').innerHTML = `<strong>${def.skillName}:</strong> ${def.skillDesc}`;
  const sellBtn = document.getElementById('btn-sell-insp');
  const refund = def.cost * Math.pow(3, unit.stars - 1);
  const eqCount = eq.length;
  sellBtn.textContent = eqCount > 0
    ? `🗑️ Bán (+${refund}🪙 • Hoàn ${eqCount} đồ)`
    : `🗑️ Bán Tướng (+${refund} 🪙)`;
  sellBtn.onclick = () => sellUnit(unit, zone, benchIdx);
}

function updateClockUI() {
  const phaseEl = document.getElementById('phase-display');
  const textEl = document.getElementById('phase-text');
  const ringEl = document.getElementById('clock-ring');
  const handEl = document.getElementById('clock-hand');
  if (!phaseEl || !textEl) return;

  if (state.phase === 'prep') {
    const sec = Math.max(0, Math.ceil(state.prepTimer));
    const pct = Math.max(0, state.prepTimer / 30);
    textEl.textContent = `CHUẨN BỊ • ${sec}s`;
    phaseEl.classList.remove('combat');
    phaseEl.classList.toggle('urgent', state.prepTimer <= 5);
    if (ringEl) ringEl.style.strokeDashoffset = (94.25 * (1 - pct)).toFixed(2);
    if (handEl) handEl.style.transform = `rotate(${(1 - pct) * 360}deg)`;
  } else if (state.phase === 'waiting_round') {
    const sec = Math.max(0, Math.ceil(state.waitRoundTimer || 0));
    const prog = (state.waitReadyTotal && state.waitReadyTotal > 1)
      ? ` ${state.waitReadyDone || 1}/${state.waitReadyTotal}`
      : '';
    textEl.textContent = `⏳ ĐỢI${prog} • ${sec}s`;
    phaseEl.classList.remove('combat');
    phaseEl.classList.add('urgent');
    if (ringEl) ringEl.style.strokeDashoffset = '0';
  } else if (state.phase === 'post_combat') {
    const sec = Math.max(0, Math.ceil(state.postCombatTimer));
    textEl.textContent = `KẾT QUẢ • ${sec}s`;
    phaseEl.classList.remove('combat');
    phaseEl.classList.add('urgent');
    if (ringEl) ringEl.style.strokeDashoffset = '0';
    if (handEl) handEl.style.transform = 'rotate(0deg)';
  } else {
    const rem = state.combat ? Math.max(0, Math.ceil(60 - state.combat.elapsed)) : 60;
    const pct = state.combat ? Math.max(0, (60 - state.combat.elapsed) / 60) : 1;
    textEl.textContent = `GIAO TRANH • ${rem}s`;
    phaseEl.classList.add('combat');
    phaseEl.classList.remove('urgent');
    if (ringEl) ringEl.style.strokeDashoffset = (94.25 * (1 - pct)).toFixed(2);
    if (handEl) handEl.style.transform = `rotate(${(1 - pct) * 360}deg)`;
  }
}

// === RENDERING UI ===
function buildScoutCombat(scoutIdx) {
  const scouted = state.lobby[scoutIdx];
  if (!scouted || !scouted.board || scouted.board.length === 0) {
    state.scoutCombat = null;
    return;
  }
  const isPve = isPveRound(state.round);
  let enemyUnits = [];
  let eTraits = {};
  let eAugs = [];
  if (isPve) {
    enemyUnits = generatePveMonsters();
  } else {
    const pair = (state.pvpPairings || []).find(m => m.a === scoutIdx || (!m.isGhost && m.b === scoutIdx));
    const oppIdx = pair ? (pair.a === scoutIdx ? pair.b : pair.a) : null;
    const opp = oppIdx !== null ? state.lobby[oppIdx] : null;
    enemyUnits = (opp && opp.board && opp.board.length) ? opp.board : generateEnemySquad();
    eTraits = computeTraits(enemyUnits, false);
    eAugs = (opp && opp.augments) ? opp.augments : [];
  }
  const pTraits = computeTraits(scouted.board, false);
  state.scoutCombat = new CombatEngine(scouted.board, enemyUnits, pTraits, eTraits, 10, hexToPixel, scouted.augments || [], eAugs);
}

function renderAll() {
  checkAllStarUps();
  checkUnlocks();
  scheduleSyncOnline();
  document.getElementById('round-display').textContent = `Vòng ${formatStage(state.round)}`;
  updateClockUI();

  const isPve = isPveRound(state.round);
  const opp = state.lobby[state.currentTargetIdx];
  document.getElementById('vs-display').textContent = isPve
    ? '👾 Đánh Quái (Rớt Đồ!)'
    : state.isFightingGhost
      ? `👻 Đấu Bóng: ${opp ? opp.name : '...'}`
      : `Đấu với: ${opp ? opp.name : '...'}`;

  const interest = Math.min(5, Math.floor(state.gold / 10));
  document.getElementById('player-hp').textContent = state.hp;
  document.getElementById('player-gold').textContent = state.gold;
  document.getElementById('interest-display').textContent = `Lợi tức +${interest}`;
  const pipsEl = document.getElementById('interest-pips');
  if (pipsEl) {
    pipsEl.innerHTML = [1, 2, 3, 4, 5].map(i => `<span class="interest-pip ${i <= interest ? 'lit' : ''}"></span>`).join('');
  }
  document.getElementById('player-streak').textContent = state.streak >= 0 ? `+${state.streak}` : state.streak;

  const maxSlots = state.level + state.bonusSlots;
  const deployEl = document.getElementById('deploy-limit');
  if (state.scoutingIdx !== null) {
    const scouted = state.lobby[state.scoutingIdx];
    deployEl.textContent = `👁️ Đang soi: ${scouted.name} (Click #1 Bạn để về sân)`;
    deployEl.style.color = '#facc15';
  } else {
    deployEl.textContent = `Đội hình: ${state.board.length} / ${maxSlots}`;
    deployEl.style.color = '#60a5fa';
  }
  document.getElementById('player-level').textContent = state.level;
  const needXp = XP_TO_LEVEL[state.level];
  document.getElementById('xp-text').textContent = state.level >= 10 ? 'MAX' : `${state.xp} / ${needXp} XP`;
  document.getElementById('xp-bar').style.width = state.level >= 10 ? '100%' : `${(state.xp / needXp) * 100}%`;

  const odds = SHOP_ODDS[state.level] || SHOP_ODDS[10];
  document.getElementById('odds-display').textContent = odds.map((o, i) => o > 0 ? `${i + 1}g ${o}%` : null).filter(Boolean).join(' | ');
  const topOddsBar = document.getElementById('top-odds-bar');
  if (topOddsBar) {
    const colors = ['var(--cost-1)', 'var(--cost-2)', 'var(--cost-3)', 'var(--cost-4)', 'var(--cost-5)'];
    topOddsBar.innerHTML = odds.map((o, i) =>
      `<span class="odd-item" style="color:${colors[i]};opacity:${o > 0 ? 1 : 0.35}"><span class="odd-dot" style="background:${colors[i]}"></span>${o}%</span>`
    ).join('');
    topOddsBar.title = Object.entries(SHOP_ODDS)
      .map(([lv, arr]) => `Cấp ${lv}: ${arr.map((p, i) => `${i + 1}g:${p}%`).join(' | ')}`)
      .join('\n');
  }

  const skipBtn = document.getElementById('btn-skip-prep');
  if (skipBtn) {
    const isSolo = !(typeof NetSync !== 'undefined' && NetSync.isConnected());
    skipBtn.classList.toggle('hidden', !(state.phase === 'prep' && isSolo));
  }

  document.getElementById('btn-xp').disabled = state.phase === 'ended' || state.gold < 4 || state.level >= 10;
  document.getElementById('btn-roll').disabled = state.phase === 'ended' || state.gold < 2;

  const lockBtn = document.getElementById('btn-lock-shop');
  if (lockBtn) {
    lockBtn.classList.toggle('locked', state.shopLocked);
    document.getElementById('lock-icon').textContent = state.shopLocked ? '🔒' : '🔓';
    document.getElementById('lock-text').textContent = state.shopLocked ? 'Đã Khóa' : 'Khóa';
    document.getElementById('shop-cards').classList.toggle('locked-glow', state.shopLocked);
  }

  renderTraits();
  renderAugmentBar();
  renderBench();
  renderItemBag();
  renderShop();
  renderLobby();
}

function renderAugmentBar() {
  const bar = document.getElementById('aug-bar');
  if (!bar) return;
  const augIds = (state.scoutingIdx !== null && state.lobby[state.scoutingIdx])
    ? (state.lobby[state.scoutingIdx].augments || [])
    : state.augments;
  const allAugs = [...AUGMENTS.silver, ...AUGMENTS.gold, ...AUGMENTS.prismatic];

  bar.innerHTML = [0, 1, 2].map(i => {
    const id = augIds[i];
    const aug = id ? allAugs.find(a => a.id === id) : null;
    if (!aug) {
      return `<div class="aug-pill" title="Ô Lõi ${i + 1} (Chưa mở)">•</div>`;
    }
    return `<div class="aug-pill ${aug.tier}" title="${aug.name}: ${aug.desc}">${aug.icon}</div>`;
  }).join('');
}

function canCraftRecipe(r) {
  if (r.a === r.b) return state.itemBag.filter(x => x === r.a).length >= 2;
  return state.itemBag.includes(r.a) && state.itemBag.includes(r.b);
}

function craftRecipe(r) {
  if (!canCraftRecipe(r)) return;
  const i1 = state.itemBag.indexOf(r.a);
  if (i1 !== -1) state.itemBag.splice(i1, 1);
  const i2 = state.itemBag.indexOf(r.b);
  if (i2 !== -1) state.itemBag.splice(i2, 1);
  state.itemBag.push(r.result);
  state.selectedItemIdx = null;
  AudioSFX.craft();
  pushToast(`⚒️ Ghép thành công: ${ITEMS[r.result].name}!`, 'star');
  renderItemBag();
}

let activeItemFilter = 'all';

function formatStatChips(it) {
  const chips = [];
  if (it.hp) chips.push(`<span class="stat-chip hp">+${it.hp} Máu</span>`);
  if (it.ad) chips.push(`<span class="stat-chip ad">+${it.ad} ST</span>`);
  if (it.ap) chips.push(`<span class="stat-chip ap">+${it.ap} AP</span>`);
  if (it.armor) chips.push(`<span class="stat-chip ar">+${it.armor} Giáp</span>`);
  if (it.as) chips.push(`<span class="stat-chip as">+${Math.round(it.as * 100)}% TĐ</span>`);
  if (it.crit) chips.push(`<span class="stat-chip cr">+${Math.round(it.crit * 100)}% CM</span>`);
  if (it.vamp) chips.push(`<span class="stat-chip vp">+${Math.round(it.vamp * 100)}% HM</span>`);
  if (it.startMana) chips.push(`<span class="stat-chip mn">+${it.startMana} Mana</span>`);
  if (it.bonusMana) chips.push(`<span class="stat-chip mn">+${it.bonusMana} Mana/đòn</span>`);
  if (it.grantTrait && TRAITS[it.grantTrait]) chips.push(`<span class="stat-chip tr">${TRAITS[it.grantTrait].icon} +${TRAITS[it.grantTrait].name}</span>`);
  if (it.isRemover) chips.push(`<span class="stat-chip mn">Tháo sạch đồ về kho</span>`);
  return chips.join('');
}

function renderItemBag() {
  const bag = document.getElementById('item-bag');
  const detailBox = document.getElementById('item-detail-box');
  if (!bag) return;

  // Wire filter pills if present
  const panel = document.getElementById('panel-items-view');
  if (panel && !panel.dataset.filtersBound) {
    panel.dataset.filtersBound = '1';
    panel.querySelectorAll('.item-filter-btn').forEach(btn => {
      btn.onclick = () => {
        activeItemFilter = btn.dataset.filter;
        panel.querySelectorAll('.item-filter-btn').forEach(b => b.classList.toggle('active', b === btn));
        renderItemBag();
      };
    });
    const wikiItemsBtn = document.getElementById('btn-open-recipes-wiki');
    if (wikiItemsBtn) wikiItemsBtn.onclick = () => openWikiModal('items');
  }

  bag.innerHTML = '';
  if (state.itemBag.length === 0) {
    bag.innerHTML = '<div style="font-size:11px;color:#94a3b8;padding:6px;text-align:center;">Kho trống • Đánh quái để rớt mảnh đồ!</div>';
  } else {
    // Group identical items into crisp stacked slots with count badge (×N)!
    const groups = new Map();
    state.itemBag.forEach((id, idx) => {
      const it = ITEMS[id];
      if (!it) return;
      if (activeItemFilter === 'comp' && !it.isComponent) return;
      if (activeItemFilter === 'big' && (it.isComponent || it.grantTrait || it.isRemover)) return;
      if (activeItemFilter === 'emblem' && !it.grantTrait) return;
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push(idx);
    });

    if (groups.size === 0) {
      bag.innerHTML = '<div style="font-size:11px;color:#64748b;padding:6px;text-align:center;">Không có món đồ thuộc nhóm này.</div>';
    } else {
      groups.forEach((indices, itemId) => {
        const it = ITEMS[itemId];
        const count = indices.length;
        const isSel = indices.includes(state.selectedItemIdx);
        const chip = document.createElement('div');
        const cls = it.isRemover ? ' remover-chip' : it.grantTrait ? ' emblem-chip' : it.isComponent ? ' component-chip' : ' completed-chip';
        chip.className = 'item-chip' + cls + (isSel ? ' selected' : '');
        chip.title = `${it.name}: ${it.desc}`;
        chip.innerHTML = `${it.img ? `<img src="${it.img}" alt="${it.name}" />` : it.icon}${count > 1 ? `<span class="item-stack-badge">×${count}</span>` : ''}`;
        chip.onclick = () => {
          state.selectedItemIdx = isSel ? null : indices[0];
          AudioSFX.click();
          renderItemBag();
        };
        bag.appendChild(chip);
      });
    }
  }

  if (detailBox) {
    const selId = state.selectedItemIdx !== null ? state.itemBag[state.selectedItemIdx] : null;
    const selItem = selId ? ITEMS[selId] : null;

    if (selItem) {
      const typeTag = selItem.isRemover ? 'Dụng cụ' : selItem.grantTrait ? 'Ấn Tộc Hệ' : selItem.isComponent ? 'Mảnh Đồ' : 'Đồ Lớn';
      const relevantRecipes = selItem.isComponent
        ? ITEM_RECIPES.map((r, ri) => ({ r, ri })).filter(x => x.r.a === selId || x.r.b === selId)
        : [];
      const craftListHtml = relevantRecipes.length > 0
        ? `<div class="recipe-mini-head">⚒️ GHÉP TỪ ${selItem.name.toUpperCase()}:</div>
           <div class="recipe-grid-tft">${relevantRecipes.map(({ r, ri }) => {
             const ok = canCraftRecipe(r);
             const otherId = r.a === selId ? r.b : r.a;
             const iOther = ITEMS[otherId];
             const iRes = ITEMS[r.result];
             return `<button type="button" class="recipe-tile ${ok ? 'craftable' : ''}" data-ri="${ri}">
               <div class="rt-icons"><img src="${iOther.img}" class="recipe-icon"/><span>→</span><img src="${iRes.img}" class="recipe-icon"/></div>
               <div class="rt-name">${iRes.name}</div>
               <div class="rt-stats">${ok ? '✅ Bấm ghép!' : iOther.name}</div>
             </button>`;
           }).join('')}</div>`
        : '';

      detailBox.innerHTML = `
        <div class="item-card-tft">
          <div class="ict-head">
            <img src="${selItem.img}" class="ict-img" alt="${selItem.name}" />
            <div class="ict-meta">
              <div class="ict-name">${selItem.name}</div>
              <span class="ict-type">${typeTag}</span>
            </div>
          </div>
          <div class="stat-chips-row">${formatStatChips(selItem)}</div>
          <div class="ict-hint">${selItem.isRemover ? '👉 Bấm vào tướng đang có đồ để tháo về kho!' : '👉 Chạm vào tướng trên sân/hàng chờ để lắp!'}</div>
        </div>
        ${craftListHtml}
      `;
    } else {
      const ready = ITEM_RECIPES.map((r, ri) => ({ r, ri })).filter(x => canCraftRecipe(x.r));
      const readyHtml = ready.length > 0
        ? `<div class="recipe-mini-head" style="color:#4ade80;">✨ GHÉP ĐƯỢC NGAY (${ready.length}):</div>
           <div class="recipe-grid-tft">${ready.map(({ r, ri }) => {
             const ia = ITEMS[r.a], ib = ITEMS[r.b], ir = ITEMS[r.result];
             return `<button type="button" class="recipe-tile craftable" data-ri="${ri}">
               <div class="rt-icons"><img src="${ia.img}" class="recipe-icon"/>+<img src="${ib.img}" class="recipe-icon"/>→<img src="${ir.img}" class="recipe-icon"/></div>
               <div class="rt-name">${ir.name}</div>
               <div class="rt-stats">${formatStatChips(ir)}</div>
             </button>`;
           }).join('')}</div>`
        : `<div style="font-size:11px;color:#94a3b8;text-align:center;padding:6px 0;">Chạm vào 1 món đồ ở trên để xem chỉ số & công thức ghép!</div>`;

      detailBox.innerHTML = readyHtml;
    }

    detailBox.classList.remove('hidden');
    detailBox.querySelectorAll('.recipe-tile.craftable').forEach(el => {
      el.onclick = () => craftRecipe(ITEM_RECIPES[parseInt(el.dataset.ri, 10)]);
    });
  }
}

function renderTraits() {
  const counts = computeTraits(state.board, true);
  const container = document.getElementById('traits-list');
  container.innerHTML = '';

  const getRank = (t) => {
    const c = counts[t.id] || 0;
    const activeM = [...t.milestones].reverse().find(m => c >= m);
    if (activeM) {
      const isPrism = activeM === t.milestones[t.milestones.length - 1] && t.milestones.length >= 3;
      return { tier: isPrism ? 4 : 3, ratio: activeM / t.milestones[t.milestones.length - 1], c, activeM };
    }
    const firstM = t.milestones[0];
    const isAlmost = c > 0 && c === firstM - 1;
    if (isAlmost) return { tier: 2, ratio: c / firstM, c, activeM: null, isAlmost: true };
    if (c > 0) return { tier: 1, ratio: c / firstM, c, activeM: null };
    return { tier: 0, ratio: 0, c: 0, activeM: null };
  };

  const sorted = Object.values(TRAITS).sort((a, b) => {
    const ra = getRank(a), rb = getRank(b);
    if (rb.tier !== ra.tier) return rb.tier - ra.tier;
    if (rb.ratio !== ra.ratio) return rb.ratio - ra.ratio;
    return rb.c - ra.c;
  });

  for (const t of sorted) {
    const r = getRank(t);
    const c = r.c;
    const activeM = r.activeM;
    const isPrism = activeM && activeM === t.milestones[t.milestones.length - 1] && t.milestones.length >= 3;
    const nextM = t.milestones.find(m => c < m);

    const div = document.createElement('div');
    div.className = 'trait-row' + (isPrism ? ' prismatic' : activeM ? ' active' : r.isAlmost ? ' almost' : '');
    div.title = 'Click để xem danh sách tướng ' + t.name;
    div.innerHTML = `
      <div>
        <div class="trait-name">${t.icon} ${t.name} ${r.isAlmost ? '<span style="color:#fde047;font-size:10px;">(Sắp kích!)</span>' : ''}</div>
        <div class="trait-tooltip">${activeM ? t.effects[activeM].label : r.isAlmost ? `Thiếu 1 để kích (${c}/${nextM})!` : `Cần ${t.milestones[0]}`}</div>
      </div>
      <div class="trait-count">${c} / ${t.milestones.join('/')}</div>
    `;
    div.onclick = (e) => {
      e.stopPropagation();
      openTraitPopover(t, c, activeM);
    };
    container.appendChild(div);
  }
}

let openTraitId = null;
function openTraitPopover(t, currentCount, activeM) {
  const pop = document.getElementById('trait-popover');
  if (openTraitId === t.id && !pop.classList.contains('hidden')) {
    pop.classList.add('hidden');
    openTraitId = null;
    return;
  }
  openTraitId = t.id;

  const boardIds = new Set(state.board.map(u => u.defId));
  const champs = CHAMPIONS.filter(c => c.traits.includes(t.id)).sort((a, b) => a.cost - b.cost);

  pop.innerHTML = `
    <div class="trait-pop-header">
      <span>${t.icon} ${t.name} (${currentCount})</span>
      <button class="trait-pop-close" id="btn-close-trait">✕</button>
    </div>
    <div class="trait-pop-desc">${t.desc}</div>
    <div class="trait-pop-tiers">
      ${t.milestones.map(m => `<div class="tier-line ${activeM === m ? 'active' : ''}">(${m}) ${t.effects[m].label}</div>`).join('')}
    </div>
    <div style="font-size:11px;font-weight:800;color:#94a3b8;">TƯỚNG THUỘC HỆ (${champs.length}):</div>
    <div class="trait-champs-grid">
      ${champs.map(ch => {
        const locked = !isChampUnlocked(ch);
        return `
        <div class="trait-champ-item ${boardIds.has(ch.id) ? 'on-board' : ''} ${locked ? 'locked-champ' : ''}" data-cost="${ch.cost}">
          ${ch.sprite ? `<img src="${ch.sprite}" class="sprite-thumb" alt="${ch.short}" />` : `<div style="font-size:20px">${ch.avatar}</div>`}
          <div style="font-weight:700;line-height:1.15">${ch.short}</div>
          <div style="color:var(--gold);font-size:10px">${locked ? '🔒 Ẩn' : ch.cost + '🪙'}</div>
          ${locked ? `<div class="unlock-hover-card"><div class="uhc-title">🔒 ${ch.name} (${ch.cost}🪙)</div><div class="uhc-cond">${ch.unlockHint}</div></div>` : ''}
        </div>
      `;
      }).join('')}
    </div>
  `;
  pop.classList.remove('hidden');
  pop.querySelectorAll('.trait-champ-item.locked-champ').forEach(el => {
    el.onclick = (ev) => {
      ev.stopPropagation();
      const wasOpen = el.classList.contains('show-hint');
      pop.querySelectorAll('.trait-champ-item.locked-champ').forEach(x => x.classList.remove('show-hint'));
      if (!wasOpen) el.classList.add('show-hint');
    };
  });
  document.getElementById('btn-close-trait').onclick = () => {
    pop.classList.add('hidden');
    openTraitId = null;
  };
}

document.addEventListener('click', (e) => {
  const pop = document.getElementById('trait-popover');
  if (pop && !pop.classList.contains('hidden') && !pop.contains(e.target)) {
    pop.classList.add('hidden');
    openTraitId = null;
  }
});

let benchDragIdx = null;

function renderBench() {
  const container = document.getElementById('bench-slots');
  container.innerHTML = '';
  for (let i = 0; i < 8; i++) {
    const u = state.bench[i];
    const slot = document.createElement('div');
    slot.className = 'bench-slot' + (u ? ' occupied' : '') + (state.selected?.zone === 'bench' && state.selected?.idx === i ? ' selected' : '');

    // Enable drag & drop between bench slots (works during BOTH prep & combat!)
    slot.ondragover = (e) => {
      e.preventDefault();
      slot.classList.add('drag-over');
    };
    slot.ondragleave = () => slot.classList.remove('drag-over');
    slot.ondrop = (e) => {
      e.preventDefault();
      slot.classList.remove('drag-over');
      if (state.phase === 'ended' || benchDragIdx === null || benchDragIdx === i) return;
      const fromUnit = state.bench[benchDragIdx];
      const toUnit = state.bench[i];
      state.bench[i] = fromUnit;
      state.bench[benchDragIdx] = toUnit;
      benchDragIdx = null;
      state.selected = null;
      AudioSFX.roll();
      renderBench();
    };

    if (u) {
      slot.draggable = state.phase !== 'ended';
      slot.ondragstart = (e) => {
        benchDragIdx = i;
        e.dataTransfer.effectAllowed = 'move';
        slot.classList.add('dragging');
      };
      slot.ondragend = () => {
        benchDragIdx = null;
        slot.classList.remove('dragging');
      };

      const def = CHAMPIONS.find(c => c.id === u.defId);
      slot.style.borderColor = `var(--cost-${def.cost})`;
      const iconHtml = def.sprite
        ? `<img src="${def.sprite}" class="sprite-thumb" alt="${def.short}" />`
        : `<div style="font-size:18px;line-height:1">${def.avatar}</div>`;
      const activeBubble = benchBubbles[u.uid] && benchBubbles[u.uid].expiresAt > Date.now()
        ? `<div class="roblox-bubble">💬 ${benchBubbles[u.uid].text}</div>`
        : '';
      const bp = benchPillars[u.uid];
      const pillarHtml = bp && bp.expiresAt > Date.now()
        ? `<div class="bench-pillar ${bp.stars >= 3 ? 'star3' : 'star2'}"></div>`
        : '';
      const eqItems = u.items || [];
      const itemsHtml = eqItems.length > 0
        ? `<div class="bench-items-bar">${eqItems.map(id => {
          const it = ITEMS[id];
          if (!it) return '';
          return `<div class="bench-item-badge" title="${it.name}: ${it.desc}">${it.img ? `<img src="${it.img}" alt="${it.name}" />` : it.icon}</div>`;
        }).join('')}</div>`
        : '';
      slot.innerHTML = `
        ${pillarHtml}
        ${activeBubble}
        ${itemsHtml}
        <div class="unit-stars">${'★'.repeat(u.stars)}</div>
        ${iconHtml}
        <div class="unit-short">${def.short}</div>
      `;
      slot.onclick = () => {
        if (state.phase === 'ended') return;
        if (state.selectedItemIdx !== null) {
          tryUseItemOnUnit(u, 'bench', i);
          return;
        }
        if (state.selected?.zone === 'bench' && state.selected?.idx === i) {
          state.selected = null;
        } else {
          state.selected = { zone: 'bench', idx: i };
          showInspector(u, 'bench', i);
        }
        renderAll();
      };
    } else {
      slot.onclick = () => {
        if (state.phase === 'ended' || !state.selected) return;
        if (state.selected.zone === 'bench') {
          const fromIdx = state.selected.idx;
          if (state.bench[fromIdx]) {
            state.bench[i] = state.bench[fromIdx];
            state.bench[fromIdx] = null;
            state.selected = null;
            renderBench();
          }
        } else if (state.selected.zone === 'board' && state.phase === 'prep') {
          const moving = state.board.find(x => x.uid === state.selected.uid);
          if (moving) {
            state.board = state.board.filter(x => x.uid !== moving.uid);
            state.bench[i] = { uid: moving.uid, defId: moving.defId, stars: moving.stars, items: moving.items || [] };
          }
          state.selected = null;
          renderAll();
        }
      };
    }
    container.appendChild(slot);
  }
}

function renderShop() {
  const container = document.getElementById('shop-cards');
  container.innerHTML = '';
  const boardTraits = new Set();
  state.board.forEach(u => {
    const bd = CHAMPIONS.find(c => c.id === u.defId);
    if (bd) bd.traits.forEach(t => boardTraits.add(t));
  });
  state.shop.forEach((item, idx) => {
    const def = CHAMPIONS.find(c => c.id === item.defId);
    const c1 = countCopies(def.id, 1);
    const c2 = countCopies(def.id, 2);
    const will3 = !item.bought && c1 >= 2 && c2 >= 2;
    const will2 = !item.bought && !will3 && c1 >= 2;
    const isPair = !item.bought && !will3 && !will2 && (c1 + c2 * 3) >= 1;
    const traitMatch = !item.bought && def.traits.some(t => boardTraits.has(t));
    const card = document.createElement('div');
    card.className = 'shop-card'
      + (item.bought ? ' bought' : '')
      + (will3 ? ' will-star3' : will2 ? ' will-star2' : isPair ? ' pair-glow' : traitMatch ? ' trait-match' : '');
    card.dataset.cost = def.cost;
    const bgStyle = def.sprite
      ? `background-image: url('${def.sprite}'); background-position: ${def.artPos || 'center 30%'};`
      : `background: linear-gradient(135deg, ${def.color}, #0f172a);`;
    const upBadge = will3
      ? `<div class="star-up-badge gold">★★★ LÊN 3★!</div>`
      : will2
        ? `<div class="star-up-badge silver">★★ LÊN 2★!</div>`
        : traitMatch
          ? `<div class="shop-trait-match">+Hệ</div>`
          : '';
    card.innerHTML = `
      <div class="shop-card-bg" style="${bgStyle}"></div>
      <div class="shop-card-overlay"></div>
      ${upBadge}
      <div class="shop-card-content">
        <div class="card-traits-overlay">
          ${def.traits.map(t => `<span class="trait-chip">${TRAITS[t].icon} ${TRAITS[t].name}</span>`).join('')}
        </div>
        <div class="card-bottom">
          <div class="card-top">
            <span>${def.short}</span>
            <span style="color:var(--gold)">${def.cost}🪙</span>
          </div>
          <div class="card-role">${def.role}</div>
        </div>
      </div>
    `;
    card.onclick = () => buyChampion(idx);
    container.appendChild(card);
  });
}

// === LIVE REAL-TIME COMBAT SPECTATING (FIREBASE STREAM + 60 FPS LERP) ===
let scoutLiveFrame = null;
let scoutLiveSmooth = {}; // keyed by uid -> { x, y, hp, mp, sh, def, stars, team, items, stunned, silenced }

function serializeLiveFrame(phase, entities, isPost = false) {
  const list = [];
  (entities || []).forEach(e => {
    if (!e) return;
    if (!isPost && !e.alive) return;
    const defId = e.def ? e.def.id : (e.defId || '');
    if (!defId) return;
    list.push({
      u: e.uid || (defId + '_' + Math.round(e.x)),
      id: defId,
      s: e.stars || 1,
      t: e.team || 'player',
      x: Math.round(e.x || 480),
      y: Math.round(e.y || 260),
      hp: isPost ? +(e.hpPct ?? 1).toFixed(2) : +Math.max(0, e.hp / (e.maxHp || 1)).toFixed(2),
      mp: isPost ? +(e.manaPct ?? 0).toFixed(2) : +Math.max(0, e.mana / (e.def?.maxMana || 1)).toFixed(2),
      sh: isPost ? +(e.shieldPct ?? 0).toFixed(2) : +Math.max(0, e.shield / (e.maxHp || 1)).toFixed(2),
      st: e.stunTimer > 0 ? 1 : 0,
      si: e.silenceTimer > 0 ? 1 : 0,
      it: Array.isArray(e.items) ? e.items : []
    });
  });
  return { phase, round: state.round, ts: Date.now(), e: list };
}

function drawScoutLiveEntities(dt, labelPrefix) {
  const scouted = state.lobby[state.scoutingIdx];
  if (!scouted) return;
  const isOnlineHuman = !scouted.isBot && typeof NetSync !== 'undefined' && NetSync.isConnected();

  if (isOnlineHuman) {
    if (scoutLiveFrame && scoutLiveFrame.round === state.round && Array.isArray(scoutLiveFrame.e)) {
      const seen = new Set();
      const k = Math.min(1, dt * 10);
      for (const raw of scoutLiveFrame.e) {
        const def = CHAMPIONS.find(c => c.id === raw.id) || MONSTERS.find(m => m.id === raw.id);
        if (!def) continue;
        seen.add(raw.u);
        if (!scoutLiveSmooth[raw.u]) {
          scoutLiveSmooth[raw.u] = { x: raw.x, y: raw.y, hp: raw.hp, mp: raw.mp, sh: raw.sh, def, stars: raw.s, team: raw.t, items: raw.it || [], st: !!raw.st, si: !!raw.si };
        } else {
          const cur = scoutLiveSmooth[raw.u];
          cur.x += (raw.x - cur.x) * k;
          cur.y += (raw.y - cur.y) * k;
          cur.hp += (raw.hp - cur.hp) * k;
          cur.mp += (raw.mp - cur.mp) * k;
          cur.sh += (raw.sh - cur.sh) * k;
          cur.st = !!raw.st;
          cur.si = !!raw.si;
          cur.items = raw.it || [];
          cur.stars = raw.s;
        }
        const cur = scoutLiveSmooth[raw.u];
        drawUnit(cur.x, cur.y, cur.def, cur.stars, cur.team, cur.hp, cur.mp, cur.sh, 1, cur.st, cur.si, 0, false, cur.items);
      }
      // Remove units that died in the live stream immediately!
      Object.keys(scoutLiveSmooth).forEach(uid => { if (!seen.has(uid)) delete scoutLiveSmooth[uid]; });
      const liveTag = scoutLiveFrame.phase === 'combat' ? '🔴 TRỰC TIẾP' : '⏳ ĐANG CHỜ';
      ctx.fillStyle = scoutLiveFrame.phase === 'combat' ? 'rgba(248, 113, 113, 0.96)' : 'rgba(250, 204, 21, 0.95)';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${liveTag} • ${labelPrefix}: ${scouted.name.toUpperCase()} (Bấm #1 Bạn để về)`, 480, 38);
      return;
    }
    // Fallback while first live packet arrives (<200ms)
    if (scouted.board && scouted.board.length) {
      for (const u of scouted.board) {
        const def = CHAMPIONS.find(c => c.id === u.defId);
        if (!def) continue;
        const { x, y } = hexToPixel(u.row, u.col);
        drawUnit(x, y, def, u.stars, 'enemy', 1, def.startMana / def.maxMana, 0, 1, false, false, 0, false, u.items || []);
      }
    }
    ctx.fillStyle = 'rgba(125, 211, 252, 0.95)';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`📡 Đang đồng bộ trực tiếp: ${scouted.name.toUpperCase()}...`, 480, 38);
    return;
  }

  // Bot fallback (resting board during waiting/post_combat)
  if (scouted.board && scouted.board.length) {
    for (const u of scouted.board) {
      const def = CHAMPIONS.find(c => c.id === u.defId);
      if (!def) continue;
      const { x, y } = hexToPixel(u.row, u.col);
      drawUnit(x, y, def, u.stars, 'enemy', 1, def.startMana / def.maxMana, 0, 1, false, false, 0, false, u.items || []);
    }
  }
  ctx.fillStyle = 'rgba(250, 204, 21, 0.95)';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`👁️ ${labelPrefix}: ${scouted.name.toUpperCase()} (Bấm #1 Bạn để về)`, 480, 38);
}

function renderLobby() {
  const container = document.getElementById('lobby-list');
  container.innerHTML = '';
  const allAugs = [...AUGMENTS.silver, ...AUGMENTS.gold, ...AUGMENTS.prismatic];
  const sorted = state.lobby.map((p, idx) => ({ ...p, idx })).sort((a, b) => b.hp - a.hp);
  sorted.forEach((p, rank) => {
    const isScouting = state.scoutingIdx === p.idx;
    const statusIcon = p.matchStatus === 'fighting' ? '⚔️🔥'
      : p.matchStatus === 'win' ? '✅'
      : p.matchStatus === 'loss' ? '❌'
      : (p.idx === state.currentTargetIdx ? '⚔️' : '');
    const row = document.createElement('div');
    row.className = 'lobby-row'
      + (p.isMe ? ' me' : '')
      + (p.idx === state.currentTargetIdx ? ' target' : '')
      + (isScouting ? ' scouting' : '')
      + (p.hp <= 0 ? ' dead' : '');
    row.title = p.isMe ? 'Về sân của bạn' : 'Click để soi đội hình & Lõi nhà này';
    const lv = p.isMe ? state.level : (p.level || 2);
    const hpPct = Math.max(0, Math.min(100, p.hp));
    const pAugs = p.isMe ? state.augments : (p.augments || []);
    const augDots = [0, 1, 2].map(i => {
      const aid = pAugs[i];
      const aug = aid ? allAugs.find(x => x.id === aid) : null;
      if (!aug) return `<span class="lb-aug-dot empty" title="Lõi ${i + 1}: chưa mở">·</span>`;
      return `<span class="lb-aug-dot ${aug.tier}" title="${aug.name}: ${aug.desc}">${aug.icon}</span>`;
    }).join('');
    row.innerHTML = `
      <div class="lb-info">
        <div class="lb-top-line">
          <span class="lb-player-name">${p.name}</span>
          ${statusIcon ? `<span class="lb-status">${statusIcon}</span>` : ''}
        </div>
        <div class="lb-meta-line">
          <span class="lb-rank">#${rank + 1}</span>
          <span class="lv-badge">Lv.${lv}</span>
          <div class="lb-hp-bar"><div class="lb-hp-fill" style="width:${hpPct}%;"></div></div>
          <strong class="lb-hp-num">${p.hp}</strong>
        </div>
        <div class="lb-aug-row">${augDots}</div>
      </div>
      <div class="lb-avt-circle">${p.avatar || '🐉'}</div>
    `;
    row.onclick = () => {
      state.scoutingIdx = p.isMe ? null : p.idx;
      scoutLiveFrame = null;
      scoutLiveSmooth = {};
      state.scoutCombat = null;
      if (typeof NetSync !== 'undefined' && NetSync.clearLiveFrameListener) {
        NetSync.clearLiveFrameListener();
      }
      if (state.scoutingIdx !== null) {
        const targetP = state.lobby[state.scoutingIdx];
        if (targetP && !targetP.isBot && typeof NetSync !== 'undefined' && NetSync.isConnected() && NetSync.subscribeLiveFrame) {
          NetSync.subscribeLiveFrame(targetP.peerId, (frame) => {
            scoutLiveFrame = frame;
          });
        } else if (state.phase === 'combat' && targetP && targetP.isBot) {
          buildScoutCombat(state.scoutingIdx);
        }
      }
      renderAll();
    };
    container.appendChild(row);
  });
}

// === CANVAS RENDER LOOP ===
function drawHex(x, y, r, fill, stroke) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 6;
    const hx = x + r * Math.cos(angle);
    const hy = y + r * Math.sin(angle);
    if (i === 0) ctx.moveTo(hx, hy);
    else ctx.lineTo(hx, hy);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

function drawUnit(x, y, def, stars, team, hpPct, manaPct, shieldPct, scale = 1, isSelected = false, isStunned = false, hitFlash = 0, isBurning = false, items = []) {
  const starScale = stars === 3 ? 1.18 : stars === 2 ? 1.08 : 1.0;
  // Subtle 2.5D depth scaling based on board Y position!
  const depthScale = Math.max(0.84, Math.min(1.12, 0.84 + ((y - 78) / 360) * 0.28));
  const R = 26;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * starScale * depthScale, scale * starScale * depthScale);

  const now = performance.now();
  const bob = Math.sin(now * 0.0042 + x * 0.04) * 1.8;

  // Grounded 2.5D contact shadow on the stone hex
  ctx.beginPath();
  ctx.ellipse(0, R * 0.62, R * 0.92, 11, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
  ctx.fill();

  // 2.5D Extruded Metallic Pedestal Base (anchors champion onto the board!)
  const baseGrad = ctx.createLinearGradient(-R, 0, R, 0);
  if (stars === 3) {
    baseGrad.addColorStop(0, '#92400e'); baseGrad.addColorStop(0.5, '#fef08a'); baseGrad.addColorStop(1, '#b45309');
  } else if (stars === 2) {
    baseGrad.addColorStop(0, '#334155'); baseGrad.addColorStop(0.5, '#e0f2fe'); baseGrad.addColorStop(1, '#475569');
  } else {
    baseGrad.addColorStop(0, '#1e293b'); baseGrad.addColorStop(0.5, '#64748b'); baseGrad.addColorStop(1, '#0f172a');
  }
  ctx.beginPath();
  ctx.ellipse(0, R * 0.52, R * 0.86, 10, 0, 0, Math.PI * 2);
  ctx.fillStyle = baseGrad;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, R * 0.42, R * 0.86, 9, 0, 0, Math.PI * 2);
  ctx.fillStyle = team === 'player' ? 'rgba(14, 165, 233, 0.45)' : 'rgba(232, 121, 249, 0.42)';
  ctx.fill();
  ctx.strokeStyle = stars === 3 ? '#fef08a' : stars === 2 ? '#bae6fd' : 'rgba(148, 163, 184, 0.7)';
  ctx.lineWidth = stars === 3 ? 2.2 : 1.5;
  ctx.stroke();

  // Elevate miniature portrait slightly above its 2.5D pedestal with subtle breathing motion
  ctx.translate(0, -6 + bob);

  // Upgraded star aura halo (2★ shimmering silver, 3★ radiant gold — fast zero-shadowBlur!)
  if (stars >= 2) {
    const pulse = 1 + Math.sin(now * 0.006) * 0.08;
    ctx.beginPath();
    ctx.arc(0, 0, (R + 5) * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = stars === 3 ? 'rgba(253, 224, 71, 0.35)' : 'rgba(186, 230, 253, 0.28)';
    ctx.lineWidth = stars === 3 ? 7 : 5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, (R + 3.5) * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = stars === 3 ? 'rgba(253, 224, 71, 0.92)' : 'rgba(186, 230, 253, 0.78)';
    ctx.lineWidth = stars === 3 ? 2.8 : 1.8;
    ctx.stroke();
  }

  // Selection ring
  if (isSelected) {
    ctx.beginPath();
    ctx.arc(0, 0, R + 7, 0, Math.PI * 2);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }

  // Team ring & body
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.fillStyle = def.color;
  ctx.fill();

  const img = SPRITE_CACHE[def.id];
  if (img && img.complete && img.naturalWidth > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, R - 2, 0, Math.PI * 2);
    ctx.clip();
    const size = (R - 2) * 2;
    const scaleImg = Math.max(size / img.naturalWidth, size / img.naturalHeight);
    const dw = img.naturalWidth * scaleImg;
    const dh = img.naturalHeight * scaleImg;
    let yPct = 0.35;
    if (def.artPos) {
      const m = def.artPos.match(/(\d+)%\s+(\d+)%/);
      if (m) yPct = parseInt(m[2], 10) / 100;
    }
    const maxOffset = Math.max(0, dh - size);
    const dy = -(R - 2) - maxOffset * yPct;
    ctx.drawImage(img, -dw / 2, dy, dw, dh);
    ctx.restore();
  } else {
    // Avatar emoji/icon
    ctx.font = '30px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.avatar, 0, 2);
  }

  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = hitFlash > 0.2 ? '#ffffff' : (team === 'player' ? '#38bdf8' : '#ef4444');
  ctx.stroke();

  if (hitFlash > 0.1) {
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 255, 255, ${hitFlash * 0.45})`;
    ctx.fill();
  }

  // Stars
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = stars === 3 ? '#fbbf24' : stars === 2 ? '#e2e8f0' : '#d97706';
  ctx.fillText('★'.repeat(stars), 0, -R - 14);

  // HP Bar
  const bw = 46;
  ctx.fillStyle = '#090d16';
  ctx.fillRect(-bw / 2 - 1, -R - 10, bw + 2, 11);
  ctx.fillStyle = team === 'player' ? '#22c55e' : '#ef4444';
  ctx.fillRect(-bw / 2, -R - 9, bw * Math.max(0, hpPct), 5.5);

  if (shieldPct > 0) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-bw / 2, -R - 9, bw * Math.min(1, shieldPct), 2.5);
  }

  // Mana Bar
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(-bw / 2, -R - 2.5, bw * Math.max(0, manaPct), 3);

  // Equipped items badges (rendered crisply using original SVG icons BOTH in prep AND combat!)
  if (items && items.length > 0) {
    const s = 13;
    const totalW = items.length * (s + 2) - 2;
    const startX = -totalW / 2;
    items.forEach((itId, idx) => {
      const ix = startX + idx * (s + 2);
      const iy = R - 10;
      ctx.fillStyle = '#090d16';
      ctx.fillRect(ix - 1, iy - 1, s + 2, s + 2);
      const iImg = ITEM_IMG_CACHE[itId];
      if (iImg && iImg.complete && iImg.naturalWidth > 0) {
        ctx.drawImage(iImg, ix, iy, s, s);
      } else if (ITEMS[itId]) {
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(ITEMS[itId].icon, ix + s / 2, iy + s / 2 + 2);
      }
    });
  }

  // Name pill
  ctx.font = 'bold 11px sans-serif';
  const tw = ctx.measureText(def.short).width + 10;
  ctx.fillStyle = 'rgba(9, 13, 22, 0.82)';
  ctx.beginPath();
  ctx.roundRect(-tw / 2, R + 3, tw, 16, 4);
  ctx.fill();
  ctx.fillStyle = '#f1f5f9';
  ctx.textBaseline = 'middle';
  ctx.fillText(def.short, 0, R + 11);

  if (isStunned) {
    ctx.font = '18px sans-serif';
    ctx.fillText('💫', R - 6, -R + 6);
  }
  if (isBurning) {
    ctx.font = '16px sans-serif';
    ctx.fillText('🔥', -R + 6, -R + 6);
  }

  ctx.restore();
}

function drawRobloxBubble(x, y, text) {
  ctx.save();
  ctx.font = 'bold 12px sans-serif';
  const padX = 10;
  const w = ctx.measureText(text).width + padX * 2;
  const h = 26;
  const rx = x - w / 2;
  const ry = y - h;

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(rx, ry, w, h, 8);
  ctx.fill();
  ctx.stroke();

  // Pointer triangle
  ctx.beginPath();
  ctx.moveTo(x - 6, ry + h);
  ctx.lineTo(x + 6, ry + h);
  ctx.lineTo(x, ry + h + 7);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#111827';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, ry + h / 2);
  ctx.restore();
}

// === ORIGINAL A4K26 FLOATING ISLAND ARENA (procedural) ===
const ARENA = (() => {
  let seed = 26042026;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const W = 960, H = 520;
  const cx = 480, cy = 235, hx = 262, hy = 228;

  const stars = Array.from({ length: 170 }, () => ({
    x: rand() * W, y: rand() * H, r: rand() * 1.4 + 0.3, p: rand() * Math.PI * 2, s: rand() * 0.003 + 0.001
  }));

  const nebulas = [
    { x: 120, y: 90, r: 260, c: 'rgba(139, 92, 246, 0.35)' },
    { x: 860, y: 420, r: 300, c: 'rgba(236, 72, 153, 0.22)' },
    { x: 820, y: 80, r: 220, c: 'rgba(59, 130, 246, 0.25)' },
    { x: 140, y: 470, r: 240, c: 'rgba(76, 29, 149, 0.4)' }
  ];

  const makeRock = (r) => {
    const n = 7 + Math.floor(rand() * 4);
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const d = r * (0.7 + rand() * 0.35);
      return [Math.cos(a) * d, Math.sin(a) * d];
    });
  };

  const asteroids = Array.from({ length: 9 }, () => {
    const r = 6 + rand() * 18;
    const leftSide = rand() < 0.5;
    return {
      x: leftSide ? rand() * 190 : 770 + rand() * 190,
      y: rand() * H,
      r,
      vy: (rand() * 6 + 2) * (rand() < 0.5 ? 1 : -1),
      rot: rand() * Math.PI,
      vr: (rand() - 0.5) * 0.4,
      pts: makeRock(r)
    };
  });

  // Squarish superellipse island outline with jagged edge
  const island = [];
  const N = 96;
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    const c = Math.cos(t), s = Math.sin(t);
    const e = 2 / 8;
    const jitter = 1.0 + rand() * 0.045;
    island.push([
      cx + hx * jitter * Math.sign(c) * Math.pow(Math.abs(c), e),
      cy + hy * jitter * Math.sign(s) * Math.pow(Math.abs(s), e)
    ]);
  }

  // Hanging rock chunks under the island
  const stalactites = Array.from({ length: 9 }, (_, i) => ({
    x: 290 + i * 48 + rand() * 20,
    w: 26 + rand() * 30,
    d: 18 + rand() * 30
  }));

  // Stone floor slabs
  const slabs = [];
  for (let y = 0; y < 480; y += 44) {
    const shift = (y / 44) % 2 ? 22 : 0;
    for (let x = 200; x < 770; x += 44) {
      slabs.push({ x: x + shift, y, l: rand() * 0.1 - 0.05 });
    }
  }

  const rimRocks = island.filter((_, i) => i % 3 === 0).map(([x, y]) => ({ x, y, r: 6 + rand() * 7, pts: makeRock(6 + rand() * 7) }));

  // Small floating side platforms
  const platforms = [
    { x: 105, y: 160, w: 120, bob: 0 },
    { x: 855, y: 330, w: 110, bob: 1.7 }
  ];

  return { stars, nebulas, asteroids, island, stalactites, slabs, rimRocks, platforms, cx, cy };
})();

function tracePoly(pts, dx = 0, dy = 0) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => {
    if (i === 0) ctx.moveTo(x + dx, y + dy);
    else ctx.lineTo(x + dx, y + dy);
  });
  ctx.closePath();
}

function drawRock(pts, x, y, rot, fill, stroke) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  tracePoly(pts);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

function drawCrystal(x, y, h, color, ts, phase) {
  const glow = 0.5 + Math.sin(ts * 0.004 + phase) * 0.25;
  const g = ctx.createRadialGradient(x, y - h * 0.4, 1, x, y - h * 0.4, h * 1.6);
  g.addColorStop(0, color.replace('ALPHA', (0.55 * glow).toFixed(2)));
  g.addColorStop(1, color.replace('ALPHA', '0'));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y - h * 0.4, h * 1.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.lineTo(x + h * 0.28, y - h * 0.35);
  ctx.lineTo(x, y);
  ctx.lineTo(x - h * 0.28, y - h * 0.35);
  ctx.closePath();
  ctx.fillStyle = color.replace('ALPHA', '0.9');
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawRowTag(text, y, color) {
  ctx.save();
  ctx.font = 'bold 10.5px sans-serif';
  const w = ctx.measureText(text).width + 14;
  const x = 200 - w;
  ctx.fillStyle = 'rgba(15, 10, 35, 0.75)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y - 9, w, 18, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 7, y + 0.5);
  ctx.restore();
}

function drawArenaHex(x, y, r, isPlayer, ts, row, col) {
  const traceHex = (ox, oy, rad) => {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const hx = ox + rad * Math.cos(a);
      // True 2.5D foreshortened perspective hex!
      const hy = oy + rad * Math.sin(a) * 0.78;
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
  };

  // 2.5D extruded stone bevel skirt underneath every hex
  traceHex(x, y + 6, r);
  ctx.fillStyle = isPlayer ? 'rgba(8, 36, 62, 0.62)' : 'rgba(46, 12, 68, 0.6)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Top face of carved 2.5D stone tile
  traceHex(x, y, r);
  const g = ctx.createLinearGradient(x, y - r, x, y + r);
  if (isPlayer) {
    g.addColorStop(0, 'rgba(125, 211, 252, 0.22)');
    g.addColorStop(1, 'rgba(14, 116, 144, 0.28)');
  } else {
    g.addColorStop(0, 'rgba(244, 114, 182, 0.18)');
    g.addColorStop(1, 'rgba(126, 34, 206, 0.26)');
  }
  ctx.fillStyle = g;
  ctx.fill();

  // Soft outer glow + crisp inner rune rim
  const shimmer = 0.35 + Math.sin(ts * 0.002 + row * 0.6 + col * 0.4) * 0.12;
  ctx.strokeStyle = isPlayer ? `rgba(56, 189, 248, ${shimmer * 0.55})` : `rgba(232, 121, 249, ${shimmer * 0.5})`;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.strokeStyle = isPlayer ? `rgba(224, 242, 254, ${shimmer + 0.3})` : `rgba(251, 207, 232, ${shimmer + 0.22})`;
  ctx.lineWidth = 1.3;
  ctx.stroke();
}

// 2.5D Hand-Painted Fantasy Arena Background + VFX Juice Engine!
const arenaBgImg = new Image();
arenaBgImg.src = 'assets/arena_bg.jpg';
const fxParticles = [];
const fxShockwaves = [];
const fxShieldPops = [];
const fxShadowBlinks = [];
const fxUnique = [];
let fxShake = 0;

window.triggerUniqueFx = function (kind, x, y, color = '#fde047') {
  if (fxUnique.length >= 16) fxUnique.shift();
  fxUnique.push({ kind, x, y, color, life: 0.65, maxLife: 0.65 });
};

window.triggerShieldPop = function (x, y, color = '#60a5fa') {
  if (fxShieldPops.length >= 12) fxShieldPops.shift();
  fxShieldPops.push({ x, y, color, life: 0.45, maxLife: 0.45 });
};

window.triggerShadowBlink = function (x1, y1, x2, y2) {
  if (fxShadowBlinks.length >= 8) fxShadowBlinks.shift();
  fxShadowBlinks.push({ x1, y1, x2, y2, life: 0.55, maxLife: 0.55 });
  if (window.triggerJuice) {
    window.triggerJuice(x1, y1, '#9333ea', 10, 0, true);
    window.triggerJuice(x2, y2, '#c084fc', 12, 0, true);
  }
};

window.triggerJuice = function (x, y, color = '#fde047', count = 12, shake = 0, ring = true, kind = 'burst') {
  if (shake > fxShake) fxShake = Math.min(8, shake);
  if (ring && fxShockwaves.length < 16) {
    fxShockwaves.push({ x, y, r: 8, maxR: 52 + count * 1.3, color, life: 0.4, maxLife: 0.4, kind });
  }
  const n = Math.min(count, Math.max(0, 90 - fxParticles.length));
  for (let i = 0; i < n; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 75 + Math.random() * 195;
    fxParticles.push({
      x, y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - (kind === 'fire' ? 40 : 0),
      size: 2.2 + Math.random() * 3.2,
      color,
      kind,
      life: 0.32 + Math.random() * 0.34,
      maxLife: 0.66
    });
  }
};

function drawSpaceArena(ts) {
  const W = canvas.width, H = canvas.height;
  const A = ARENA;

  // Use gorgeous 2.5D hand-painted floating arena art when loaded!
  if (arenaBgImg.complete && arenaBgImg.naturalWidth > 0) {
    const scale = Math.max(W / arenaBgImg.naturalWidth, H / arenaBgImg.naturalHeight);
    const dw = arenaBgImg.naturalWidth * scale;
    const dh = arenaBgImg.naturalHeight * scale;
    ctx.drawImage(arenaBgImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
    // Subtle dark vignette so hex tiles & champion portraits pop effortlessly
    const vig = ctx.createRadialGradient(W / 2, H / 2, W * 0.22, W / 2, H / 2, W * 0.62);
    vig.addColorStop(0, 'rgba(10, 12, 28, 0.12)');
    vig.addColorStop(1, 'rgba(5, 6, 18, 0.58)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
    // Soft ambient drifting mana motes
    for (let i = 0; i < 24; i++) {
      const mx = ((i * 197 + ts * 0.014 * (i % 2 === 0 ? 1 : -1)) % W + W) % W;
      const my = ((i * 113 + Math.sin(ts * 0.001 + i) * 18) % H + H) % H;
      const alpha = 0.25 + Math.abs(Math.sin(ts * 0.002 + i)) * 0.55;
      ctx.fillStyle = i % 3 === 0 ? `rgba(253, 224, 71, ${alpha})` : `rgba(103, 232, 249, ${alpha})`;
      ctx.beginPath();
      ctx.arc(mx, my, 1.3 + (i % 3) * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  // Deep space fallback
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0d0721');
  bg.addColorStop(0.55, '#1a0b3d');
  bg.addColorStop(1, '#2a0f4f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Nebula clouds
  for (const n of A.nebulas) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, n.c);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }

  // Twinkling stars
  for (const s of A.stars) {
    const a = 0.35 + Math.abs(Math.sin(ts * s.s + s.p)) * 0.65;
    ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Drifting asteroids on both flanks
  const dtSec = 1 / 60;
  for (const ast of A.asteroids) {
    ast.y += ast.vy * dtSec;
    ast.rot += ast.vr * dtSec;
    if (ast.y < -30) ast.y = H + 30;
    if (ast.y > H + 30) ast.y = -30;
    drawRock(ast.pts, ast.x, ast.y, ast.rot, '#4b4566', 'rgba(196, 181, 253, 0.35)');
  }

  // Floating side platforms with crystals
  for (const p of A.platforms) {
    const by = p.y + Math.sin(ts * 0.0012 + p.bob) * 6;
    ctx.beginPath();
    ctx.moveTo(p.x - p.w / 2, by);
    ctx.lineTo(p.x + p.w / 2, by);
    ctx.lineTo(p.x + p.w * 0.25, by + 26);
    ctx.lineTo(p.x, by + 40);
    ctx.lineTo(p.x - p.w * 0.3, by + 24);
    ctx.closePath();
    ctx.fillStyle = '#2e2a45';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(p.x, by, p.w / 2, 10, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#5b5778';
    ctx.fill();
    drawCrystal(p.x - 18, by + 2, 26, 'rgba(56, 189, 248, ALPHA)', ts, p.bob);
    drawCrystal(p.x + 14, by + 3, 18, 'rgba(232, 121, 249, ALPHA)', ts, p.bob + 1);
  }

  // Island underside (thickness) + hanging rocks
  const under = ctx.createLinearGradient(0, A.cy, 0, H);
  under.addColorStop(0, '#2b2840');
  under.addColorStop(1, '#16132a');
  tracePoly(A.island, 0, 30);
  ctx.fillStyle = under;
  ctx.fill();
  for (const st of A.stalactites) {
    ctx.beginPath();
    ctx.moveTo(st.x - st.w / 2, 480);
    ctx.lineTo(st.x + st.w / 2, 480);
    ctx.lineTo(st.x + st.w * 0.1, 480 + st.d);
    ctx.closePath();
    ctx.fillStyle = '#1d1a33';
    ctx.fill();
  }

  // Island top surface
  tracePoly(A.island);
  const top = ctx.createRadialGradient(A.cx, A.cy - 40, 40, A.cx, A.cy, 320);
  top.addColorStop(0, '#6b7189');
  top.addColorStop(0.7, '#4c5068');
  top.addColorStop(1, '#383b52');
  ctx.fillStyle = top;
  ctx.fill();

  // Stone slabs clipped to island
  ctx.save();
  tracePoly(A.island);
  ctx.clip();
  for (const sl of A.slabs) {
    ctx.fillStyle = sl.l > 0 ? `rgba(255,255,255,${sl.l})` : `rgba(0,0,0,${-sl.l})`;
    ctx.fillRect(sl.x + 1, sl.y + 1, 42, 42);
    ctx.strokeStyle = 'rgba(20, 18, 40, 0.28)';
    ctx.lineWidth = 1;
    ctx.strokeRect(sl.x + 1, sl.y + 1, 42, 42);
  }
  // Inner edge shadow
  tracePoly(A.island);
  ctx.strokeStyle = 'rgba(10, 8, 25, 0.45)';
  ctx.lineWidth = 26;
  ctx.stroke();
  ctx.restore();

  // Rim highlight + rim boulders
  tracePoly(A.island);
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  for (const rr of A.rimRocks) {
    drawRock(rr.pts, rr.x, rr.y, 0, '#3f4259', 'rgba(203, 213, 225, 0.25)');
  }

  // Glowing crystals on island edges
  drawCrystal(236, 125, 30, 'rgba(56, 189, 248, ALPHA)', ts, 0);
  drawCrystal(236, 355, 24, 'rgba(56, 189, 248, ALPHA)', ts, 1.2);
  drawCrystal(724, 125, 24, 'rgba(232, 121, 249, ALPHA)', ts, 2.1);
  drawCrystal(724, 355, 30, 'rgba(232, 121, 249, ALPHA)', ts, 3.3);

  // Faint A4K26 emblem in the middle
  ctx.save();
  ctx.globalAlpha = 0.09;
  ctx.strokeStyle = '#e9d5ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(A.cx, A.cy, 70, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = '900 30px sans-serif';
  ctx.fillStyle = '#e9d5ff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('A4K26', A.cx, A.cy);
  ctx.restore();
}

function drawWesternArena(ts) {
  // Warm medieval stone courtyard background
  const bgGrad = ctx.createRadialGradient(490, 290, 60, 490, 290, 560);
  bgGrad.addColorStop(0, '#2c241d');
  bgGrad.addColorStop(0.6, '#1e1915');
  bgGrad.addColorStop(1, '#100d0b');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle cobblestone grid lines
  ctx.strokeStyle = 'rgba(214, 180, 128, 0.05)';
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
  }

  // Carved stone arena border & golden trim
  ctx.strokeStyle = '#6b5335';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);
  ctx.strokeStyle = 'rgba(245, 185, 66, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(26, 26, canvas.width - 52, canvas.height - 52);

  // 4 Corner flickering torches
  const flicker = 0.88 + Math.sin(ts * 0.012) * 0.12;
  const torches = [[44, 44], [canvas.width - 44, 44], [44, canvas.height - 44], [canvas.width - 44, canvas.height - 44]];
  for (const [tx, ty] of torches) {
    const tGrad = ctx.createRadialGradient(tx, ty, 2, tx, ty, 78 * flicker);
    tGrad.addColorStop(0, 'rgba(251, 191, 36, 0.45)');
    tGrad.addColorStop(0.5, 'rgba(234, 88, 12, 0.15)');
    tGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = tGrad;
    ctx.beginPath();
    ctx.arc(tx, ty, 78 * flicker, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(tx, ty, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Western banners on left & right flanks
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(36, 170, 20, 80);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(36, 330, 20, 80);
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(canvas.width - 56, 170, 20, 80);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(canvas.width - 56, 330, 20, 80);
}

let lastDmgRenderMs = 0;
function renderDamageMeter(entities) {
  const now = performance.now();
  if (now - lastDmgRenderMs < 250) return;
  lastDmgRenderMs = now;
  const container = document.getElementById('damage-meter');
  if (!container) return;
  const allies = entities.filter(e => e.team === 'player').sort((a, b) => b.damageDealt - a.damageDealt).slice(0, 5);
  const maxDmg = Math.max(1, allies[0]?.damageDealt || 1);
  container.innerHTML = allies.map(a => `
    <div class="dmg-row">
      <div class="dmg-label">
        <span>${a.def.short} ${'★'.repeat(a.stars)}</span>
        <span>${a.damageDealt}</span>
      </div>
      <div class="dmg-bar-bg">
        <div class="dmg-bar-fill" style="width:${(a.damageDealt / maxDmg) * 100}%"></div>
      </div>
    </div>
  `).join('');
}
function gameLoop(ts) {
  const dt = Math.min(0.05, (ts - state.lastTime) / 1000 || 0.016);
  state.lastTime = ts;
  lastClockMs = Date.now();

  if (state.inMenu) {
    requestAnimationFrame(gameLoop);
    return;
  }

  ctx.save();
  if (fxShake > 0.1) {
    ctx.translate((Math.random() - 0.5) * fxShake * 2, (Math.random() - 0.5) * fxShake * 2);
    fxShake *= Math.pow(0.05, dt);
    if (fxShake < 0.15) fxShake = 0;
  }
  if (state.combat && state.combat.shakeTime > 0) {
    const s = state.combat.shakeIntensity;
    ctx.translate((Math.random() - 0.5) * s * 2, (Math.random() - 0.5) * s * 2);
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawSpaceArena(ts);

  // Carved stone hex tiles (true 2.5D perspective!)
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const { x, y, pScale } = hexToPixel(r, c);
      drawArenaHex(x, y, (HEX_R - 2) * pScale, r >= 4, ts, r, c);
    }
  }

  // Glowing center divider
  const divY = (hexToPixel(3, 0).y + hexToPixel(4, 0).y) / 2;
  const pulse = 0.55 + Math.sin(ts * 0.003) * 0.2;
  const divGrad = ctx.createLinearGradient(250, 0, 710, 0);
  divGrad.addColorStop(0, 'rgba(168, 85, 247, 0)');
  divGrad.addColorStop(0.5, `rgba(232, 121, 249, ${pulse})`);
  divGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.strokeStyle = divGrad;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(250, divY);
  ctx.lineTo(710, divY);
  ctx.stroke();

  // Row labels on the left floating area
  drawRowTag('HÀNG TRƯỚC', hexToPixel(4, 0).y, '#38bdf8');
  drawRowTag('HÀNG SAU', hexToPixel(7, 0).y, '#38bdf8');
  drawRowTag('ĐỐI THỦ', hexToPixel(1, 0).y, '#f472b6');

  if (state.phase === 'prep') {
    // 20s Augment timer OR 30s prep countdown
    const augModal = document.getElementById('augment-modal');
    const augModalOpen = !augModal.classList.contains('hidden');
    if (augModalOpen) {
      augTimer -= dt;
      updateAugTimerUI();
      if (augTimer <= 0) {
        applyAugment(augChoicesState[0]);
        augModal.classList.add('hidden');
        renderAll();
      }
    } else {
      state.prepTimer -= dt;
      updateClockUI();
      if (state.prepTimer <= 0) {
        ctx.restore();
        startCombat();
        requestAnimationFrame(gameLoop);
        return;
      }
    }

    if (state.scoutingIdx !== null) {
      const scouted = state.lobby[state.scoutingIdx];
      if (scouted && scouted.board) {
        for (const u of scouted.board) {
          const def = CHAMPIONS.find(c => c.id === u.defId);
          const { x, y } = hexToPixel(u.row, u.col);
          drawUnit(x, y, def, u.stars, 'enemy', 1, def.startMana / def.maxMana, 0, 1, false, false);
        }
      }
      ctx.fillStyle = 'rgba(250, 204, 21, 0.9)';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`👁️ ĐANG SOI ĐỘI HÌNH: ${scouted.name.toUpperCase()}`, 510, 38);
    } else {
      for (const u of state.board) {
        if (dragState && dragState.moved && dragState.unit.uid === u.uid) continue;
        const def = CHAMPIONS.find(c => c.id === u.defId);
        const { x, y } = hexToPixel(u.row, u.col);
        const isSel = state.selected?.zone === 'board' && state.selected?.uid === u.uid;
        if (isSel) {
          const rPx = def.range === 1 ? 58 : def.range * 78;
          ctx.beginPath();
          ctx.arc(x, y, rPx, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        drawUnit(x, y, def, u.stars, 'player', 1, def.startMana / def.maxMana, 0, 1, isSel, false, 0, false, u.items);
      }

      // Draw dragged unit + range preview!
      if (dragState && dragState.moved) {
        const u = dragState.unit;
        const def = CHAMPIONS.find(c => c.id === u.defId);
        const rPx = def.range === 1 ? 58 : def.range * 78;
        ctx.beginPath();
        ctx.arc(dragState.x, dragState.y, rPx, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.09)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        drawUnit(dragState.x, dragState.y, def, u.stars, 'player', 1, def.startMana / def.maxMana, 0, 1.08, true, false, 0, false, u.items);
      }
    }

    // Draw Star-Up Light Pillars!
    for (let i = starPillars.length - 1; i >= 0; i--) {
      const sp = starPillars[i];
      sp.life -= dt;
      if (sp.life <= 0) { starPillars.splice(i, 1); continue; }
      const u = state.board.find(x => x.uid === sp.uid);
      if (u) {
        const { x, y } = hexToPixel(u.row, u.col);
        const alpha = sp.life / sp.maxLife;
        const col = sp.stars >= 3 ? `rgba(251, 191, 36, ${alpha * 0.7})` : `rgba(56, 189, 248, ${alpha * 0.6})`;
        const g = ctx.createLinearGradient(x, y - 220, x, y + 30);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.6, col);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - 28, y - 220, 56, 250);
        ctx.beginPath();
        ctx.arc(x, y, (1 - alpha) * 80 + 20, 0, Math.PI * 2);
        ctx.strokeStyle = sp.stars >= 3 ? `rgba(253, 224, 71, ${alpha})` : `rgba(125, 211, 252, ${alpha})`;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }

    // Draw Roblox-style star-up chat bubbles
    for (let i = boardBubbles.length - 1; i >= 0; i--) {
      const b = boardBubbles[i];
      b.life -= dt;
      if (b.life <= 0) {
        boardBubbles.splice(i, 1);
        continue;
      }
      const u = state.board.find(x => x.uid === b.uid);
      if (u) {
        const { x, y } = hexToPixel(u.row, u.col);
        drawRobloxBubble(x, y - 46, '💬 ' + b.text);
      }
    }
  } else if (state.phase === 'combat' && state.combat) {
    state.combat.update(dt);
    if (typeof NetSync !== 'undefined' && NetSync.isConnected() && NetSync.pushLiveFrame) {
      NetSync.pushLiveFrame(serializeLiveFrame('combat', state.combat.entities, false), false);
    }
    updateClockUI();
    renderDamageMeter(state.combat.entities);

    if (state.scoutingIdx !== null) {
      const scouted = state.lobby[state.scoutingIdx];
      if (scouted && !scouted.isBot && typeof NetSync !== 'undefined' && NetSync.isConnected()) {
        drawScoutLiveEntities(dt, 'XEM TRẬN');
      } else {
        if (!state.scoutCombat && scouted && scouted.board && scouted.board.length) {
          buildScoutCombat(state.scoutingIdx);
        }
        if (state.scoutCombat) {
          state.scoutCombat.update(dt);
          for (const z of (state.scoutCombat.zones || [])) {
            const fade = Math.min(1, z.life / 0.8);
            ctx.save();
            ctx.globalAlpha = fade * 0.85;
            ctx.fillStyle = z.kind === 'poison' ? 'rgba(132, 204, 22, 0.25)' : 'rgba(52, 211, 153, 0.22)';
            ctx.beginPath(); ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
          for (const ent of state.scoutCombat.entities) {
            if (!ent.alive) continue;
            drawUnit(ent.x, ent.y, ent.def, ent.stars, ent.team, ent.hp / ent.maxHp, ent.mana / ent.def.maxMana, ent.shield / ent.maxHp, 1, ent.stunTimer > 0, ent.silenceTimer > 0, 0, false, ent.items || []);
          }
          for (const pr of (state.scoutCombat.projectiles || [])) {
            ctx.fillStyle = pr.color || '#fde047';
            ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.radius || 5, 0, Math.PI * 2); ctx.fill();
          }
          for (const fl of (state.scoutCombat.floatingTexts || [])) {
            ctx.fillStyle = fl.color || '#ffffff';
            ctx.font = 'bold 12px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(fl.text, fl.x, fl.y);
          }
        } else if (scouted && scouted.board) {
          for (const u of scouted.board) {
            const def = CHAMPIONS.find(c => c.id === u.defId);
            const { x, y } = hexToPixel(u.row, u.col);
            drawUnit(x, y, def, u.stars, 'enemy', 1, def.startMana / def.maxMana, 0, 1, false, false, 0, false, u.items || []);
          }
        }
        ctx.fillStyle = 'rgba(250, 204, 21, 0.95)';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`👁️ ĐANG XEM TRẬN: ${scouted.name.toUpperCase()} (Bấm #1 Bạn để về trận)`, 480, 38);
      }
    } else {
      // Persistent AoE Zones (Poison cloud & Healing circle!)
      for (const z of (state.combat.zones || [])) {
        const fade = Math.min(1, z.life / 0.8);
        const pulse = 1 + Math.sin(ts * 0.008) * 0.05;
        ctx.save();
        ctx.globalAlpha = fade;
        const g = ctx.createRadialGradient(z.x, z.y, 10, z.x, z.y, z.radius * pulse);
        if (z.kind === 'poison') {
          g.addColorStop(0, 'rgba(132, 204, 22, 0.34)');
          g.addColorStop(0.65, 'rgba(63, 98, 18, 0.24)');
          g.addColorStop(1, 'rgba(63, 98, 18, 0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.ellipse(z.x, z.y, z.radius * pulse, z.radius * pulse * 0.72, 0, 0, Math.PI * 2); ctx.fill();
          // Billowing swirling toxic smoke puffs!
          for (let k = 0; k < 5; k++) {
            const ang = ts * 0.0014 + k * (Math.PI * 2 / 5);
            const sx = z.x + Math.cos(ang) * z.radius * 0.46;
            const sy = z.y + Math.sin(ang) * z.radius * 0.32 - ((ts * 0.02 + k * 9) % 18);
            ctx.fillStyle = 'rgba(163, 230, 53, 0.22)';
            ctx.beginPath(); ctx.arc(sx, sy, 14 + (k % 3) * 4, 0, Math.PI * 2); ctx.fill();
          }
          // Rising acid bubbles
          for (let b = 0; b < 4; b++) {
            const bx = z.x + Math.sin(ts * 0.002 + b * 2.1) * z.radius * 0.55;
            const by = z.y + 8 - ((ts * 0.045 + b * 14) % 34);
            ctx.strokeStyle = 'rgba(217, 249, 157, 0.75)';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(bx, by, 3.5 + (b % 2) * 1.5, 0, Math.PI * 2); ctx.stroke();
          }
        } else {
          g.addColorStop(0, 'rgba(74, 222, 128, 0.30)');
          g.addColorStop(0.6, 'rgba(244, 114, 182, 0.16)');
          g.addColorStop(1, 'rgba(74, 222, 128, 0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.ellipse(z.x, z.y, z.radius * pulse, z.radius * pulse * 0.72, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(134, 239, 172, 0.75)';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(z.x, z.y, z.radius * 0.9, z.radius * 0.64, 0, 0, Math.PI * 2); ctx.stroke();
          // Rising glowing '+' healing motes!
          ctx.fillStyle = '#bbf7d0';
          ctx.font = 'bold 13px sans-serif';
          ctx.textAlign = 'center';
          for (let h = 0; h < 5; h++) {
            const hx = z.x + Math.cos(ts * 0.0018 + h * 1.25) * z.radius * 0.58;
            const hy = z.y + 10 - ((ts * 0.036 + h * 12) % 38);
            ctx.fillText('+', hx, hy);
          }
        }
        ctx.restore();
      }

      // Beams (Goku fire breath & Gojo laser!)
      for (const b of state.combat.beams) {
        const alpha = b.life / b.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.width * alpha;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = b.width * 0.45 * alpha;
        ctx.stroke();
        ctx.restore();
      }

      // Effects
      for (const ef of state.combat.effects) {
        const alpha = ef.life / ef.maxLife;
        ctx.beginPath();
        ctx.arc(ef.x, ef.y, ef.radius * (1 - alpha * 0.4), 0, Math.PI * 2);
        ctx.strokeStyle = ef.color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Entities (with jump arc height AND equipped items visible during combat!)
      for (const ent of state.combat.entities) {
        if (!ent.alive) continue;
        drawUnit(
          ent.x + ent.lungeX, ent.y + ent.lungeY - (ent.jumpHeight || 0), ent.def, ent.stars, ent.team,
          ent.hp / ent.maxHp, ent.mana / ent.maxMana, ent.shield / ent.maxHp,
          ent.scaleAnim, false, ent.stunTimer > 0, ent.hitFlash, ent.burnTimer > 0, ent.items
        );
      }

      // Projectiles (with optional curve & icon!)
      for (const p of state.combat.projectiles) {
        const t = p.t;
        const mx = (p.x1 + p.target.x) / 2;
        const my = (p.y1 + p.target.y) / 2 + (p.curve || 0);
        const px = (1 - t) * (1 - t) * p.x1 + 2 * (1 - t) * t * mx + t * t * p.target.x;
        const py = (1 - t) * (1 - t) * p.y1 + 2 * (1 - t) * t * my + t * t * p.target.y;
        if (p.icon) {
          ctx.font = '18px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(p.icon, px, py);
        } else {
          ctx.beginPath();
          ctx.arc(px, py, p.radius, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.fill();
        }
      }

      // Floating Texts
      for (const ft of state.combat.floatingTexts) {
        ctx.globalAlpha = Math.min(1, ft.life * 1.4);
        ctx.font = 'bold 13px sans-serif';
        ctx.fillStyle = ft.color;
        ctx.textAlign = 'center';
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.globalAlpha = 1;
      }
    }

    if (state.combat.finished) {
      finishCombat(state.combat.winner);
    }
  } else if (state.phase === 'waiting_round') {
    state.waitRoundTimer = (state.waitRoundTimer ?? 65) - dt;
    updateClockUI();
    if (state.scoutingIdx !== null) {
      drawScoutLiveEntities(dt, 'SOI ĐỘI BẠN');
    } else if (state.postCombatEntities && state.postCombatEntities.length > 0) {
      for (const e of state.postCombatEntities) {
        drawUnit(e.x, e.y, e.def, e.stars, e.team, e.hpPct, e.manaPct, e.shieldPct, 1, false, false, 0, false, e.items);
      }
    } else {
      for (const u of state.board) {
        const def = CHAMPIONS.find(c => c.id === u.defId);
        const { x, y } = hexToPixel(u.row, u.col);
        drawUnit(x, y, def, u.stars, 'player', 1, def.startMana / def.maxMana, 0, 1, false, false, 0, false, u.items);
      }
    }
    if (state.waitRoundTimer <= 0) {
      // Only reached after full 65s safety ceiling (e.g. opponent froze/closed without disconnecting)
      if (typeof NetSync !== 'undefined' && NetSync.clearRoundReadyListener) NetSync.clearRoundReadyListener();
      state.phase = 'post_combat';
      state.postCombatTimer = 5;
      if (typeof NetSync !== 'undefined' && NetSync.isHost && NetSync.isHost()) {
        syncPhaseOnline('post_combat', 5);
      }
      renderAll();
    }
  } else if (state.phase === 'post_combat') {
    state.postCombatTimer -= dt;
    updateClockUI();
    if (state.scoutingIdx !== null) {
      drawScoutLiveEntities(dt, 'SOI ĐỘI BẠN');
    } else if (state.postCombatEntities && state.postCombatEntities.length > 0) {
      for (const e of state.postCombatEntities) {
        drawUnit(e.x, e.y, e.def, e.stars, e.team, e.hpPct, e.manaPct, e.shieldPct, 1, false, false, 0, false, e.items);
      }
    } else {
      for (const u of state.board) {
        const def = CHAMPIONS.find(c => c.id === u.defId);
        const { x, y } = hexToPixel(u.row, u.col);
        drawUnit(x, y, def, u.stars, 'player', 1, def.startMana / def.maxMana, 0, 1, false, false, 0, false, u.items);
      }
    }

    if (state.postCombatTimer <= 0) {
      ctx.restore();
      advanceToNextRound();
      requestAnimationFrame(gameLoop);
      return;
    }
  }

  // Purple Shadow Blink trails (assassins!)
  for (let i = fxShadowBlinks.length - 1; i >= 0; i--) {
    const sb = fxShadowBlinks[i];
    sb.life -= dt;
    if (sb.life <= 0) { fxShadowBlinks.splice(i, 1); continue; }
    const p = sb.life / sb.maxLife;
    ctx.save();
    ctx.globalAlpha = p * 0.8;
    const sg = ctx.createLinearGradient(sb.x1, sb.y1, sb.x2, sb.y2);
    sg.addColorStop(0, 'rgba(88, 28, 135, 0.15)');
    sg.addColorStop(0.5, 'rgba(168, 85, 247, 0.85)');
    sg.addColorStop(1, 'rgba(232, 121, 249, 0.95)');
    ctx.strokeStyle = sg;
    ctx.lineWidth = 10 * p + 2;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sb.x1, sb.y1); ctx.lineTo(sb.x2, sb.y2); ctx.stroke();
    // Phantom violet silhouettes at origin & landing
    ctx.fillStyle = 'rgba(147, 51, 234, 0.45)';
    ctx.beginPath(); ctx.arc(sb.x1, sb.y1, 22 * p, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sb.x2, sb.y2, 28 * (1 - p * 0.4), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Unique signature VFX per champion!
  for (let i = fxUnique.length - 1; i >= 0; i--) {
    const fx = fxUnique[i];
    fx.life -= dt;
    if (fx.life <= 0) { fxUnique.splice(i, 1); continue; }
    const t = 1 - fx.life / fx.maxLife; // 0 -> 1
    const alpha = Math.max(0, 1 - t);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (fx.kind === 'sleep_wave') {
      // Hùng Ngủ Gật: 3 soft expanding snoring soundwave arcs + rising Zzz
      for (let w = 0; w < 3; w++) {
        const wt = Math.max(0, Math.min(1, t * 1.4 - w * 0.22));
        if (wt <= 0) continue;
        ctx.strokeStyle = '#93c5fd';
        ctx.lineWidth = 3 * (1 - wt);
        ctx.beginPath();
        ctx.arc(fx.x, fx.y - 6, 16 + wt * 68, -Math.PI * 0.8, -Math.PI * 0.2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(fx.x, fx.y + 4, 18 + wt * 72, (18 + wt * 72) * 0.65, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#e0f2fe';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Z', fx.x + 14 + t * 14, fx.y - 24 - t * 28);
      ctx.fillText('z', fx.x - 10 - t * 8, fx.y - 30 - t * 22);
    } else if (fx.kind === 'pink_bag_spin') {
      // Trùm Vest Đen: 360° spinning neon-pink arc ribbons + orbiting bag!
      const ang = t * Math.PI * 4.5;
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 5 * (1 - t * 0.5);
      ctx.beginPath();
      ctx.ellipse(fx.x, fx.y, 58, 38, 0, ang, ang + Math.PI * 1.35);
      ctx.stroke();
      ctx.strokeStyle = '#fbcfe8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(fx.x, fx.y, 44, 29, 0, -ang, -ang + Math.PI);
      ctx.stroke();
      ctx.font = '22px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('👜', fx.x + Math.cos(ang) * 52, fx.y + Math.sin(ang) * 32);
    } else if (fx.kind === 'mech_cracks') {
      // Mecha Khổng Lồ: jagged glowing seismic ground cracks + cyan arcs!
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 3 * (1 - t * 0.4);
      for (let k = 0; k < 6; k++) {
        const a = k * (Math.PI / 3) + 0.25;
        const len = 20 + t * 86;
        const mx = fx.x + Math.cos(a + 0.14) * len * 0.5;
        const my = fx.y + Math.sin(a + 0.14) * len * 0.36;
        const ex = fx.x + Math.cos(a) * len;
        const ey = fx.y + Math.sin(a) * len * 0.72;
        ctx.beginPath();
        ctx.moveTo(fx.x, fx.y);
        ctx.lineTo(mx, my);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(fx.x, fx.y, 20 + t * 90, (20 + t * 90) * 0.7, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (fx.kind === 'scooter_drift') {
      // Shipper Áo Mưa: blazing yellow speed-lines & drift sparks!
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4 * (1 - t);
      ctx.lineCap = 'round';
      for (let s = -2; s <= 2; s++) {
        const sy = fx.y + s * 9;
        const sx = fx.x - 42 - t * 28 + Math.abs(s) * 6;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + 56, sy);
        ctx.stroke();
      }
      ctx.font = '20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('💨', fx.x - 28 - t * 20, fx.y + 4);
    }
    ctx.restore();
  }

  // Giant Expanding-then-Shrinking Hexagonal Energy Shield Pops!
  for (let i = fxShieldPops.length - 1; i >= 0; i--) {
    const sp = fxShieldPops[i];
    sp.life -= dt;
    if (sp.life <= 0) { fxShieldPops.splice(i, 1); continue; }
    const t = 1 - sp.life / sp.maxLife; // 0 -> 1
    // Fast pop UP to 58px then snap cleanly DOWN onto 28px!
    const rad = t < 0.35 ? (22 + (t / 0.35) * 38) : (60 - ((t - 0.35) / 0.65) * 32);
    const alpha = t < 0.35 ? (0.4 + t * 1.4) : Math.max(0, 1 - (t - 0.35) / 0.65);
    ctx.save();
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI / 3) * k - Math.PI / 2;
      const hx = sp.x + rad * Math.cos(a);
      const hy = sp.y + rad * Math.sin(a);
      if (k === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.fillStyle = sp.color + '33';
    ctx.fill();
    ctx.strokeStyle = sp.color;
    ctx.lineWidth = 4 * (1 - t * 0.5);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }

  // Additive glowing shockwaves & velocity-streaked magic spark bursts!
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = fxShockwaves.length - 1; i >= 0; i--) {
    const sw = fxShockwaves[i];
    sw.life -= dt;
    if (sw.life <= 0) { fxShockwaves.splice(i, 1); continue; }
    const p = 1 - sw.life / sw.maxLife;
    const rad = sw.r + (sw.maxR - sw.r) * (1 - Math.pow(1 - p, 2.2));
    // Core bloom flash on first frame
    if (p < 0.35) {
      const fl = ctx.createRadialGradient(sw.x, sw.y, 0, sw.x, sw.y, rad * 0.7);
      fl.addColorStop(0, '#ffffff');
      fl.addColorStop(0.4, sw.color);
      fl.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = (1 - p / 0.35) * 0.65;
      ctx.fillStyle = fl;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, rad * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    // Outer colored shockwave ring
    ctx.globalAlpha = (1 - p) * 0.9;
    ctx.strokeStyle = sw.color;
    ctx.lineWidth = 5 * (1 - p) + 1;
    ctx.beginPath();
    ctx.ellipse(sw.x, sw.y, rad, rad * 0.72, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Crisp white inner energy ring
    ctx.globalAlpha = (1 - p) * 0.7;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(sw.x, sw.y, rad * 0.82, rad * 0.59, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = fxParticles.length - 1; i >= 0; i--) {
    const pt = fxParticles[i];
    pt.life -= dt;
    if (pt.life <= 0) { fxParticles.splice(i, 1); continue; }
    const prevX = pt.x, prevY = pt.y;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 120 * dt; // subtle gravity arc
    pt.vx *= 0.95;
    pt.vy *= 0.95;
    const alpha = Math.max(0, pt.life / pt.maxLife);
    // Fast, crisp additive spark streak (no heavy shadowBlur per particle!)
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = pt.color;
    ctx.lineWidth = pt.size * 1.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(prevX, prevY);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size * 0.45 * alpha, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
  requestAnimationFrame(gameLoop);
}

// === BINDINGS ===
document.getElementById('btn-roll').onclick = () => {
  const btn = document.getElementById('btn-roll');
  btn.classList.add('spinning');
  setTimeout(() => btn.classList.remove('spinning'), 360);
  rollShop(false);
};
document.getElementById('btn-lock-shop').onclick = () => {
  state.shopLocked = !state.shopLocked;
  AudioSFX.buy();
  renderAll();
};
document.getElementById('btn-xp').onclick = buyXp;
document.getElementById('btn-restart').onclick = () => initGame(null);
const endHomeBtn = document.getElementById('btn-end-home');
if (endHomeBtn) endHomeBtn.onclick = () => {
  document.getElementById('end-modal').classList.add('hidden');
  returnToMainMenu();
};
document.getElementById('btn-toggle-shop').onclick = () => {
  const hud = document.getElementById('bottom-hud');
  const closed = hud.classList.toggle('shop-closed');
  document.getElementById('btn-toggle-shop').textContent = closed ? '🛒 Mở Shop' : '🛒 Ẩn Shop';
};
document.getElementById('btn-sound').onclick = () => {
  const on = AudioSFX.toggle();
  document.getElementById('btn-sound').textContent = on ? '🔊' : '🔇';
};

document.getElementById('tab-traits').onclick = () => {
  document.getElementById('tab-traits').classList.add('active');
  document.getElementById('tab-items').classList.remove('active');
  document.getElementById('panel-traits-view').classList.remove('hidden');
  document.getElementById('panel-items-view').classList.add('hidden');
};

document.getElementById('tab-items').onclick = () => {
  document.getElementById('tab-items').classList.add('active');
  document.getElementById('tab-traits').classList.remove('active');
  document.getElementById('panel-items-view').classList.remove('hidden');
  document.getElementById('panel-traits-view').classList.add('hidden');
};

// === TFT KEYBOARD SHORTCUTS (D: Roll, F: XP, E: Sell) ===
document.addEventListener('keydown', (e) => {
  if (state.phase === 'ended' || state.inMenu) return;
  const k = e.key.toLowerCase();
  if (k === 'd') {
    const btn = document.getElementById('btn-roll');
    if (btn && !btn.disabled) btn.click();
  } else if (k === 'f') {
    const btn = document.getElementById('btn-xp');
    if (btn && !btn.disabled) btn.click();
  } else if (k === 'e' && state.selected) {
    if (state.selected.zone === 'board' && state.phase === 'prep') {
      const u = state.board.find(x => x.uid === state.selected.uid);
      if (u) sellUnit(u, 'board', null);
    } else if (state.selected.zone === 'bench') {
      const u = state.bench[state.selected.idx];
      if (u) sellUnit(u, 'bench', state.selected.idx);
    }
  }
});

document.getElementById('btn-records').onclick = openRecordsModal;
document.getElementById('btn-close-records').onclick = () => {
  document.getElementById('records-modal').classList.add('hidden');
};

// === TOAST FEED & TOP 4 BANNER ===
function pushToast(text, kind = 'level') {
  const feed = document.getElementById('toast-feed');
  if (!feed) return;
  const el = document.createElement('div');
  el.className = `game-toast ${kind}`;
  el.textContent = text;
  feed.appendChild(el);
  while (feed.children.length > 4) feed.firstChild.remove();
  setTimeout(() => { el.remove(); }, 3800);
}

function announceEvent(text, kind) {
  pushToast(text, kind);
  if (typeof NetSync !== 'undefined' && NetSync.isConnected()) {
    NetSync.broadcast({ type: 'toast', text, kind });
  }
}

function normalizeBoard(b) {
  if (!b) return [];
  const arr = Array.isArray(b) ? b : Object.values(b);
  return arr.filter(u => u && u.defId).map(u => ({
    uid: u.uid,
    defId: u.defId,
    stars: u.stars || 1,
    row: typeof u.row === 'number' ? u.row : 4,
    col: typeof u.col === 'number' ? u.col : 3,
    items: Array.isArray(u.items) ? u.items : (u.items ? Object.values(u.items) : [])
  }));
}

let syncTimer = null;
function scheduleSyncOnline() {
  if (typeof NetSync === 'undefined' || !NetSync.isConnected() || state.inMenu) return;
  if (syncTimer) return;
  syncTimer = setTimeout(() => {
    syncTimer = null;
    syncMyStateOnline();
  }, 80);
}

function syncPhaseOnline(phase, timer) {
  if (typeof NetSync === 'undefined' || !NetSync.isConnected() || !NetSync.isHost()) return;
  NetSync.syncPhase({ round: state.round, phase, timer });
}

function syncMyStateOnline() {
  if (typeof NetSync === 'undefined' || !NetSync.isConnected()) return;
  NetSync.broadcast({
    type: 'state',
    peerId: NetSync.getMyPeerId(),
    data: { hp: state.hp, level: state.level, board: state.board, augments: state.augments, matchStatus: state.lobby[0]?.matchStatus || null }
  });
}

function showTop4Banner(alivePlayers) {
  const modal = document.getElementById('top4-modal');
  const list = document.getElementById('top4-list');
  const timerEl = document.getElementById('top4-timer');
  if (!modal || !list) return;
  list.innerHTML = alivePlayers
    .sort((a, b) => b.hp - a.hp)
    .map((p, i) => `
      <div style="background:#1a243d;border:1.5px solid #e879f9;border-radius:10px;padding:10px;display:flex;align-items:center;gap:8px;">
        <span style="font-size:26px;">${p.avatar || '🐉'}</span>
        <div>
          <div style="font-weight:800;font-size:13px;">#${i + 1} ${p.name}</div>
          <div style="font-size:11px;color:#93c5fd;">Lv.${p.isMe ? state.level : (p.level || 3)} • ${p.hp} ❤️</div>
        </div>
      </div>
    `).join('');
  modal.classList.remove('hidden');
  let sec = 5;
  if (timerEl) timerEl.textContent = `Tự đóng sau ${sec}s`;
  const iv = setInterval(() => {
    sec--;
    if (sec <= 0) {
      clearInterval(iv);
      modal.classList.add('hidden');
    } else if (timerEl) {
      timerEl.textContent = `Tự đóng sau ${sec}s`;
    }
  }, 1000);
}

// === MAIN MENU, AVATAR PICKER & ONLINE LOBBY ===
function renderAvatarPicker() {
  const box = document.getElementById('avatar-picker');
  if (!box) return;
  box.innerHTML = AVATARS.map(av => `
    <button class="avt-btn ${state.playerAvatar === av ? 'selected' : ''}" data-av="${av}">${av}</button>
  `).join('');
  box.querySelectorAll('.avt-btn').forEach(btn => {
    btn.onclick = () => {
      state.playerAvatar = btn.dataset.av;
      localStorage.setItem('squad_tactics_avatar', state.playerAvatar);
      renderAvatarPicker();
      renderCustomLobby();
    };
  });
}

function renderCustomLobby() {
  const slotsEl = document.getElementById('custom-lobby-slots');
  if (!slotsEl) return;
  document.getElementById('room-code-text').textContent = state.roomCode;
  const chk = document.getElementById('chk-fill-bots');
  if (chk) chk.checked = state.fillBots;

  const humans = state.onlineMembers.length > 0
    ? state.onlineMembers
    : [{ peerId: 'local', name: state.playerName, avatar: state.playerAvatar, isHost: true }];

  const displayList = humans.map(m => ({ ...m, role: m.isHost ? '👑 Chủ phòng' : '🟢 Online' }));
  if (state.fillBots) {
    let bi = 0;
    while (displayList.length < 8 && bi < BOT_NAMES.length) {
      displayList.push({ name: BOT_NAMES[bi], avatar: AVATARS[(bi + 1) % AVATARS.length], role: '🤖 Bot lấp chỗ', isHost: false });
      bi++;
    }
  }
  slotsEl.innerHTML = displayList.map((m, i) => `
    <div class="custom-slot ${m.isHost ? 'host' : ''}">
      <strong style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">#${i + 1} ${m.avatar || '🐉'} ${m.name}</strong>
      <span style="font-size:10px;color:#94a3b8;">${m.role}</span>
    </div>
  `).join('');
}

const LOADING_TIPS = [
  '💡 Mẹo: Roll 4 lần ở vòng 2.1 – 2.3 để mở khóa Doanh Nhân Bánh Tẻ!',
  '💡 Mẹo: 10 Anh Em Wibu kích hoạt Thánh Địa Isekai Tối Thượng bá sàn!',
  '💡 Mẹo: Ghép đủ 4 chiến binh Saiyan để Biến Hình ngay đầu trận!',
  '💡 Mẹo: Kích hoạt Cyberpunk (4) & thắng 2 vòng để mở khóa Cross-Blade Đức!',
  '💡 Mẹo: Giữ 50 vàng để ăn tối đa +5 lợi tức mỗi vòng đấu!',
  '💡 Mẹo: Bấm vào người chơi khác trên bảng 8 nhà để soi trực tiếp trận đấu!',
  '💡 Mẹo: Lên cấp 10 để roll tướng 5 vàng 3★ siêu mãn nhãn!'
];

// === REAL GAME-ENGINE BOOT PRELOADER (CONCURRENT + PRIORITY + ZERO-STALL) ===
function runBootPreloader() {
  const splash = document.getElementById('boot-splash');
  const fill = document.getElementById('boot-bar-fill');
  const status = document.getElementById('boot-status');
  const title = document.getElementById('boot-title');
  const skipBtn = document.getElementById('boot-skip-btn');
  if (!splash) return;

  // Priority order: critical UI & arena first, then compact SVG items, then champion portraits
  const priorityUrls = [
    'assets/chibi_game_avatar.jpg',
    'assets/arena_bg.jpg',
    'assets/chibi_game_banner.jpg'
  ];
  const itemUrls = new Set();
  const champUrls = new Set();
  Object.values(ITEMS).forEach(it => { if (it.img) itemUrls.add(it.img); });
  CHAMPIONS.forEach(c => { if (c.sprite) champUrls.add(c.sprite); });

  const list = Array.from(new Set([...priorityUrls, ...itemUrls, ...champUrls]));
  const total = list.length;
  let loaded = 0;
  let failed = 0;
  let cursor = 0;
  let active = 0;
  let finished = false;
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth <= 920;
  const CONCURRENCY = isMobile ? 6 : 10;

  function updateUI() {
    const pct = total > 0 ? Math.round((loaded / total) * 100) : 100;
    if (fill) fill.style.width = pct + '%';
    if (status) {
      status.textContent = failed > 0
        ? `${pct}% (${loaded}/${total} • bỏ qua ${failed} tệp lỗi)`
        : `${pct}% (${loaded} / ${total})`;
    }
    if (title) {
      if (pct < 35) title.textContent = 'ĐANG NẠP ĐẤU TRƯỜNG 2.5D...';
      else if (pct < 80) title.textContent = 'ĐANG NẠP TRANG BỊ & TƯỚNG...';
      else if (pct < 100) title.textContent = 'HOÀN TẤT ĐỒNG BỘ...';
    }
  }

  function finish() {
    if (finished) return;
    finished = true;
    clearTimeout(maxWait);
    clearTimeout(skipTimer);
    if (fill) fill.style.width = '100%';
    if (status) status.textContent = `100% (${loaded} / ${total})`;
    if (title) title.textContent = '✨ SẴN SÀNG!';
    if (skipBtn) skipBtn.classList.add('hidden');
    setTimeout(() => {
      splash.classList.add('fade-out');
      setTimeout(() => splash.classList.add('hidden'), 320);
    }, 180);
  }

  if (skipBtn) {
    skipBtn.addEventListener('click', finish, { once: true });
  }
  // Show "Vào ngay" skip button on slow connections after 3.5s
  const skipTimer = setTimeout(() => {
    if (!finished && skipBtn) skipBtn.classList.remove('hidden');
  }, 3500);
  // Hard safety cap so players are never stuck on flaky WiFi/4G
  const maxWait = setTimeout(finish, 14000);

  function pump() {
    while (!finished && active < CONCURRENCY && cursor < total) {
      const url = list[cursor++];
      active++;
      const img = new Image();
      img.decoding = 'async';
      let settled = false;
      const doneOne = (isErr = false) => {
        if (settled) return;
        settled = true;
        clearTimeout(itemTimer);
        if (isErr) failed++;
        loaded++;
        active--;
        updateUI();
        if (loaded >= total) finish();
        else pump();
      };
      // Per-image timeout so 1 stalled asset never blocks the queue
      const itemTimer = setTimeout(() => doneOne(true), 6000);
      img.onload = () => {
        // Only GPU-decode critical raster assets (avoids SVG decode stalls on mobile WebKit/Chrome)
        if (img.decode && priorityUrls.includes(url)) {
          img.decode().catch(() => {}).finally(() => doneOne(false));
        } else {
          doneOne(false);
        }
      };
      img.onerror = () => doneOne(true);
      img.src = url;
    }
  }

  updateUI();
  pump();
}

function playMatchTransition(onDone) {
  const ov = document.getElementById('match-loading-overlay');
  if (!ov) { onDone(); return; }
  const fill = document.getElementById('ml-bar-fill');
  const pctEl = document.getElementById('ml-percent');
  const tipEl = document.getElementById('ml-tip');
  const titleEl = document.getElementById('ml-title');
  if (tipEl) tipEl.textContent = LOADING_TIPS[Math.floor(Math.random() * LOADING_TIPS.length)];
  if (titleEl) titleEl.textContent = 'ĐANG NẠP ĐẤU TRƯỜNG 2.5D...';
  if (fill) fill.style.width = '0%';
  if (pctEl) pctEl.textContent = '0%';
  ov.classList.remove('hidden', 'fade-out');
  AudioSFX.cutscene?.();

  // Warm up audio & arena background decode during smooth 1.65s cinematic load!
  const startMs = performance.now();
  const minDurMs = 1650;
  let pct = 0;
  const iv = setInterval(() => {
    const elapsed = performance.now() - startMs;
    const targetPct = Math.min(100, (elapsed / minDurMs) * 100);
    pct = Math.max(pct, targetPct);
    const rounded = Math.round(pct);
    if (fill) fill.style.width = rounded + '%';
    if (pctEl) pctEl.textContent = rounded + '%';
    if (titleEl) {
      if (rounded < 40) titleEl.textContent = 'ĐANG NẠP ĐẤU TRƯỜNG 2.5D...';
      else if (rounded < 80) titleEl.textContent = 'ĐANG NẠP TƯỚNG, ĐỒ & ÂM THANH...';
      else titleEl.textContent = '⚔️ SẴN SÀNG CHIẾN!';
    }
    if (elapsed >= minDurMs && arenaBgImg.complete) {
      clearInterval(iv);
      if (fill) fill.style.width = '100%';
      if (pctEl) pctEl.textContent = '100%';
      onDone();
      setTimeout(() => {
        ov.classList.add('fade-out');
        setTimeout(() => ov.classList.add('hidden'), 380);
      }, 220);
    } else if (elapsed >= 3200) {
      clearInterval(iv);
      onDone();
      ov.classList.add('fade-out');
      setTimeout(() => ov.classList.add('hidden'), 380);
    }
  }, 60);
}

function enterGameFromMenu(membersOverride = null) {
  const nameVal = document.getElementById('player-name-input').value.trim();
  state.playerName = nameVal || 'Bạn (Chủ Phòng)';
  localStorage.setItem('squad_tactics_name', state.playerName);
  playMatchTransition(() => {
    state.inMenu = false;
    document.getElementById('main-menu').classList.add('hidden');
    document.getElementById('app').classList.remove('hidden');
    initGame(membersOverride);
  });
}

function returnToMainMenu() {
  state.inMenu = true;
  if (typeof NetSync !== 'undefined') NetSync.destroy();
  document.getElementById('app').classList.add('hidden');
  document.getElementById('main-menu').classList.remove('hidden');
  document.getElementById('menu-home-view').classList.remove('hidden');
  document.getElementById('menu-lobby-view').classList.add('hidden');
}

if (typeof NetSync !== 'undefined') {
  NetSync.initCallbacks({
    onStatusChange: (txt) => {
      const el = document.getElementById('net-status');
      if (el) el.textContent = txt;
    },
    onLobbyUpdate: (evt) => {
      if (evt.type === 'sync' && Array.isArray(evt.members)) {
        state.onlineMembers = evt.members;
        renderCustomLobby();
      }
    },
    onFillBotsSync: (fb) => {
      state.fillBots = fb;
      renderCustomLobby();
    },
    onRemoteMembers: (members) => {
      if (state.inMenu) return;
      const myId = NetSync.getMyPeerId();
      members.forEach(m => {
        if (m.peerId === myId || m.id === myId) return;
        const target = state.lobby.find(p => p.peerId === m.peerId || p.peerId === m.id);
        if (target) {
          target.hp = m.hp ?? target.hp;
          target.level = m.level ?? target.level;
          const normBoard = normalizeBoard(m.board);
          if (normBoard.length > 0) target.board = normBoard;
          target.augments = Array.isArray(m.augments) ? m.augments : (m.augments ? Object.values(m.augments) : target.augments);
          target.matchStatus = m.matchStatus ?? target.matchStatus;
        }
      });
      renderLobby();
    },
    onGameStart: (members, fillBots) => {
      state.fillBots = fillBots;
      const myId = NetSync.getMyPeerId();
      const mapped = members.map(m => ({ ...m, isMe: (m.peerId === myId || m.id === myId) }));
      enterGameFromMenu(mapped);
    },
    onPhaseSync: (ps) => {
      if (!ps || state.phase === 'ended') return;
      if (ps.phase === 'prep' && ps.round > state.round && (state.phase === 'post_combat' || state.phase === 'waiting_round')) {
        // Both Host & Guest advance together into the exact same next round!
        if (typeof NetSync !== 'undefined' && NetSync.clearRoundReadyListener) NetSync.clearRoundReadyListener();
        advanceToNextRound();
        state.round = ps.round;
        state.prepTimer = ps.timer || 30;
        renderAll();
      } else if (ps.phase === 'combat' && state.phase === 'prep' && state.round === ps.round) {
        startCombat();
      } else if (ps.phase === 'post_combat' && state.phase === 'waiting_round' && state.round === ps.round) {
        if (typeof NetSync !== 'undefined' && NetSync.clearRoundReadyListener) NetSync.clearRoundReadyListener();
        state.phase = 'post_combat';
        state.postCombatTimer = ps.timer || 5;
        renderAll();
      }
    },
    onRemoteToast: (text, kind) => pushToast(text, kind)
  });
}

document.getElementById('player-name-input').value = state.playerName;
document.getElementById('player-name-input').addEventListener('input', (e) => {
  const val = e.target.value.trim();
  if (!val) return;
  state.playerName = val;
  localStorage.setItem('squad_tactics_name', val);
  if (typeof NetSync !== 'undefined' && NetSync.isConnected()) {
    NetSync.updateProfile({ name: state.playerName, avatar: state.playerAvatar });
  }
});
renderAvatarPicker();

const urlRoom = new URLSearchParams(window.location.search).get('room');
if (urlRoom) {
  document.getElementById('join-code-input').value = urlRoom.toUpperCase();
}

document.getElementById('chk-fill-bots').onchange = (e) => {
  state.fillBots = e.target.checked;
  renderCustomLobby();
  if (typeof NetSync !== 'undefined' && NetSync.isHost()) {
    NetSync.setFillBots(state.fillBots);
  }
};

document.getElementById('btn-mode-ai').onclick = () => {
  state.fillBots = true;
  enterGameFromMenu();
};
document.getElementById('btn-mode-friends').onclick = () => {
  const nameVal = document.getElementById('player-name-input').value.trim();
  state.playerName = nameVal || 'Bạn (Chủ Phòng)';
  state.onlineMembers = [{ peerId: 'host', name: state.playerName, avatar: state.playerAvatar, isHost: true }];
  document.getElementById('menu-home-view').classList.add('hidden');
  document.getElementById('menu-lobby-view').classList.remove('hidden');
  const startBtn = document.getElementById('btn-start-lobby');
  if (startBtn) { startBtn.disabled = false; startBtn.textContent = '🚀 Bắt Đầu Trận'; }
  renderCustomLobby();
  if (typeof NetSync !== 'undefined') NetSync.hostRoom(state.roomCode, { name: state.playerName, avatar: state.playerAvatar }, state.fillBots);
};
document.getElementById('btn-back-menu').onclick = returnToMainMenu;
document.getElementById('btn-copy-invite').onclick = () => {
  const url = `${window.location.href.split('?')[0]}?room=${state.roomCode}`;
  navigator.clipboard?.writeText(url).catch(() => {});
  pushToast(`📋 Đã copy link mời phòng ${state.roomCode}!`, 'level');
};
document.getElementById('btn-join-room').onclick = () => {
  const code = document.getElementById('join-code-input').value.trim().toUpperCase();
  if (!code) return pushToast('Nhập mã phòng trước nhé!', 'star');
  state.roomCode = code;
  const nameVal = document.getElementById('player-name-input').value.trim();
  state.playerName = nameVal || 'Khách';
  const startBtn = document.getElementById('btn-start-lobby');
  if (startBtn) { startBtn.disabled = true; startBtn.textContent = '⏳ Đợi chủ phòng bắt đầu...'; }
  if (typeof NetSync !== 'undefined') {
    NetSync.joinRoom(code, { name: state.playerName, avatar: state.playerAvatar });
  }
};
document.getElementById('btn-start-lobby').onclick = () => {
  if (typeof NetSync !== 'undefined' && NetSync.isConnected() && !NetSync.isHost()) {
    return pushToast('Chỉ chủ phòng mới bấm Bắt Đầu được!', 'star');
  }
  const myId = typeof NetSync !== 'undefined' ? NetSync.getMyPeerId() : 'local';
  const members = state.onlineMembers.length > 0
    ? state.onlineMembers.map((m, i) => ({ ...m, isMe: (m.peerId === myId || m.id === myId || i === 0) }))
    : [{ peerId: myId, name: state.playerName, avatar: state.playerAvatar, isMe: true }];
  if (typeof NetSync !== 'undefined' && NetSync.isHost() && NetSync.isConnected()) {
    NetSync.broadcast({ type: 'game_start', members, fillBots: state.fillBots });
  }
  enterGameFromMenu(members);
};
document.getElementById('btn-home').onclick = () => {
  if (confirm('Quay về Sảnh Chính? Trận hiện tại sẽ kết thúc.')) returnToMainMenu();
};
document.getElementById('btn-menu-records').onclick = openRecordsModal;

// === WALL-CLOCK BACKGROUND TICK (keeps timers running when tab is hidden!) ===
let lastClockMs = Date.now();
function tickTimersRealTime() {
  const now = Date.now();
  const dt = Math.min(0.5, (now - lastClockMs) / 1000);
  lastClockMs = now;
  if (state.inMenu || state.phase === 'ended' || dt <= 0) return;

  if (state.phase === 'prep') {
    const augModal = document.getElementById('augment-modal');
    const augModalOpen = augModal && !augModal.classList.contains('hidden');
    if (augModalOpen) {
      augTimer -= dt;
      updateAugTimerUI();
      if (augTimer <= 0) {
        applyAugment(augChoicesState[0]);
        augModal.classList.add('hidden');
        renderAll();
      }
    } else {
      state.prepTimer -= dt;
      updateClockUI();
      if (state.prepTimer <= 0) {
        startCombat();
      }
    }
  } else if (state.phase === 'combat' && state.combat) {
    state.combat.update(dt);
    updateClockUI();
    if (state.combat.finished) {
      finishCombat(state.combat.winner);
    }
  } else if (state.phase === 'waiting_round') {
    state.waitRoundTimer = (state.waitRoundTimer ?? 65) - dt;
    updateClockUI();
    if (state.waitRoundTimer <= 0) {
      if (typeof NetSync !== 'undefined' && NetSync.clearRoundReadyListener) NetSync.clearRoundReadyListener();
      state.phase = 'post_combat';
      state.postCombatTimer = 5;
      if (typeof NetSync !== 'undefined' && NetSync.isHost && NetSync.isHost()) {
        syncPhaseOnline('post_combat', 5);
      }
      renderAll();
    }
  } else if (state.phase === 'post_combat') {
    state.postCombatTimer -= dt;
    updateClockUI();
    if (state.postCombatTimer <= 0) {
      advanceToNextRound();
    }
  }
}
setInterval(() => {
  if (document.hidden) tickTimersRealTime();
}, 250);

// === FLOATING MENU ART & WIKI MODAL ===
function populateFloatingMenuArt() {
  const wrap = document.getElementById('menu-floating-art');
  if (!wrap) return;
  const picks = ['hung_ngu', 'hung_robot', 'duoc_tha_thinh', 'duoc_gemini', 'dung_thang_lam', 'nguyenanh_catmu', 'nguyenanh_iquefe', 'alien_co_giao', 'anime_12', 'anime_2'];
  const spots = [
    [6, 12], [18, 72], [86, 14], [78, 74], [4, 42], [90, 44], [28, 10], [68, 10], [32, 82], [62, 82]
  ];
  wrap.innerHTML = picks.map((id, i) => {
    const ch = CHAMPIONS.find(c => c.id === id);
    if (!ch || !ch.sprite) return '';
    const [lx, ty] = spots[i];
    return `<img src="${ch.sprite}" class="float-portrait" style="left:${lx}%;top:${ty}%;animation-delay:${(i * 0.6).toFixed(1)}s" alt="" />`;
  }).join('');
}

let activeWikiTab = 'champs';
function openWikiModal(tab = 'champs') {
  activeWikiTab = tab;
  document.querySelectorAll('[data-wtab]').forEach(b => b.classList.toggle('active', b.dataset.wtab === tab));
  const body = document.getElementById('wiki-body');
  if (!body) return;

  if (tab === 'champs') {
    const sorted = [...CHAMPIONS].sort((a, b) => a.cost - b.cost);
    body.innerHTML = `<div class="wiki-grid">` + sorted.map(c => `
      <div class="wiki-card" style="border-color:var(--cost-${c.cost})">
        <div style="display:flex;align-items:center;gap:8px;">
          ${c.sprite ? `<img src="${c.sprite}" class="sprite-thumb" style="width:36px;height:36px;"/>` : `<span style="font-size:24px">${c.avatar}</span>`}
          <div>
            <div style="font-weight:800;font-size:12px;">${c.name}</div>
            <div style="color:var(--gold);font-size:10.5px;">${c.cost}🪙 • ${c.role}</div>
          </div>
        </div>
        <div style="color:#93c5fd;font-size:10px;">${c.traits.map(t => `${TRAITS[t].icon} ${TRAITS[t].name}`).join(' • ')}</div>
        <div style="color:#cbd5e1;font-size:10.5px;"><strong>${c.skillName}:</strong> ${c.skillDesc}</div>
        ${c.unlockable ? `<div class="lock-tag">🔒 Điều kiện mở khóa: ${c.unlockHint}</div>` : ''}
      </div>
    `).join('') + `</div>`;
  } else if (tab === 'traits') {
    body.innerHTML = `<div class="wiki-grid">` + Object.values(TRAITS).map(t => `
      <div class="wiki-card">
        <div style="font-weight:800;font-size:12.5px;color:#fbbf24;">${t.icon} ${t.name} (${t.milestones.join('/')})</div>
        <div style="color:#cbd5e1;font-size:10.5px;">${t.desc}</div>
        <div style="color:#7dd3fc;font-size:10px;">${t.milestones.map(m => `(${m}) ${t.effects[m].label}`).join('<br>')}</div>
      </div>
    `).join('') + `</div>`;
  } else {
    body.innerHTML = `
      <div style="font-weight:800;color:#fbbf24;font-size:12px;">⚒️ TẤT CẢ TRANG BỊ (${Object.keys(ITEMS).length})</div>
      <div class="wiki-grid">${Object.values(ITEMS).map(it => `
        <div class="wiki-card" style="flex-direction:row;align-items:center;gap:8px;">
          <img src="${it.img}" style="width:36px;height:36px;border-radius:6px;flex-shrink:0;"/>
          <div>
            <div style="font-weight:800;font-size:11.5px;">${it.name}</div>
            <div style="color:#cbd5e1;font-size:10px;">${it.desc}</div>
          </div>
        </div>
      `).join('')}</div>
      <div style="font-weight:800;color:#fbbf24;font-size:12px;margin-top:6px;">📜 CÔNG THỨC GHÉP ĐỒ</div>
      <div class="wiki-grid">${ITEM_RECIPES.map(r => {
        const a = ITEMS[r.a], b = ITEMS[r.b], res = ITEMS[r.result];
        return `<div class="wiki-card" style="flex-direction:row;align-items:center;justify-content:center;gap:6px;">
          <img src="${a.img}" class="recipe-icon"/> + <img src="${b.img}" class="recipe-icon"/> → <img src="${res.img}" class="recipe-icon"/> <strong>${res.name}</strong>
        </div>`;
      }).join('')}</div>
    `;
  }
  document.getElementById('wiki-modal').classList.remove('hidden');
}

populateFloatingMenuArt();
runBootPreloader();
document.getElementById('btn-wiki').onclick = () => openWikiModal(activeWikiTab);
document.getElementById('btn-menu-wiki').onclick = () => openWikiModal('champs');
document.getElementById('btn-close-wiki').onclick = () => document.getElementById('wiki-modal').classList.add('hidden');
document.getElementById('btn-close-unlock').onclick = () => {
  document.getElementById('unlock-modal').classList.add('hidden');
  if (state.unlockQueue && state.unlockQueue.length > 0) {
    showUnlockModal(state.unlockQueue.shift());
  }
};
document.querySelectorAll('[data-wtab]').forEach(btn => {
  btn.onclick = () => openWikiModal(btn.dataset.wtab);
});
document.getElementById('btn-skip-prep').onclick = () => {
  if (state.phase === 'prep') startCombat();
};
document.getElementById('btn-bgm').onclick = () => {
  const on = AudioSFX.toggleBgm();
  const b = document.getElementById('btn-bgm');
  b.style.borderColor = on ? '#fbbf24' : '';
  b.style.boxShadow = on ? '0 0 10px rgba(251,191,36,0.45)' : '';
};

// Global crisp UI click sound on interactive buttons/cards
document.addEventListener('click', (e) => {
  if (e.target.closest('button, .trait-row, .lobby-row, .item-chip, .avt-btn')) {
    AudioSFX.click();
  }
}, true);

updateRecordsBadge();
requestAnimationFrame(gameLoop);
