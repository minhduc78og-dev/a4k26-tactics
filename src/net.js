// ONLINE MULTIPLAYER MODULE — A4K26 TACTICS (Firebase Realtime Database)
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBDPPO9KhDqxKGk8qhr8dKEpGqgcwIPf1c",
  authDomain: "a4k26-tactics.firebaseapp.com",
  databaseURL: "https://a4k26-tactics-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "a4k26-tactics",
  storageBucket: "a4k26-tactics.firebasestorage.app",
  messagingSenderId: "302111734007",
  appId: "1:302111734007:web:cc6d4c3ddd32b8f0a77bf2",
  measurementId: "G-KMB1QTEL7Z"
};

const NetSync = (() => {
  let db = null;
  let roomRef = null;
  let roomCode = '';
  // Unique per browser tab/session so even 2 tabs on the same PC never overwrite each other!
  let myId = sessionStorage.getItem('a4k26_tab_uid') || ('p_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36).slice(-4));
  sessionStorage.setItem('a4k26_tab_uid', myId);

  let isHost = false;
  let connected = false;
  let joinTs = 0;
  let statusText = 'Chưa mở phòng online';
  let cbs = {};
  let gameStartedHandled = false;

  function ensureDb() {
    if (db) return db;
    if (typeof firebase === 'undefined') {
      setStatus('🟡 Không tải được Firebase SDK (đang offline)');
      return null;
    }
    try {
      if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
      db = firebase.database();
      return db;
    } catch (e) {
      setStatus('🟡 Lỗi khởi tạo Firebase');
      return null;
    }
  }

  function setStatus(txt) {
    statusText = txt;
    if (cbs.onStatusChange) cbs.onStatusChange(txt);
  }

  function detachRoom() {
    if (roomRef) {
      try {
        roomRef.child('members').off();
        roomRef.child('fillBots').off();
        roomRef.child('gameStart').off();
        roomRef.child('phaseSync').off();
        roomRef.child('toasts').off();
        roomRef.child('roundReady').off();
        roomRef.child('liveFrames').off();
      } catch (e) {}
      roomRef = null;
    }
    connected = false;
    isHost = false;
    gameStartedHandled = false;
  }

  function attachListeners(ref, fillBotsDefault) {
    joinTs = Date.now();
    roomRef = ref;

    // Live members sync (for both lobby and in-game scouting!)
    ref.child('members').on('value', (snap) => {
      const val = snap.val() || {};
      const members = Object.values(val).sort((a, b) => (a.isHost ? -1 : b.isHost ? 1 : (a.joinedAt || 0) - (b.joinedAt || 0)));
      if (cbs.onLobbyUpdate) {
        cbs.onLobbyUpdate({ type: 'sync', members });
      }
      if (cbs.onRemoteMembers) {
        cbs.onRemoteMembers(members);
      }
    });

    // Live fillBots toggle sync
    ref.child('fillBots').on('value', (snap) => {
      const fb = snap.val();
      if (typeof fb === 'boolean' && cbs.onFillBotsSync) {
        cbs.onFillBotsSync(fb);
      }
    });

    // Live toast announcements (star-ups & level-ups)
    ref.child('toasts').limitToLast(6).on('child_added', (snap) => {
      const t = snap.val();
      if (t && t.ts >= joinTs - 1000 && t.senderId !== myId) {
        if (cbs.onRemoteToast) cbs.onRemoteToast(t.text, t.kind || 'level');
      }
    });

    // Game start signal for guests (no client clock comparison so clock skew never blocks!)
    if (!isHost) {
      ref.child('gameStart').on('value', (snap) => {
        const gs = snap.val();
        if (gs && !gameStartedHandled) {
          gameStartedHandled = true;
          if (cbs.onGameStart) cbs.onGameStart(gs.members || [], gs.fillBots);
        }
      });
      // Host-authoritative round & phase clock sync!
      ref.child('phaseSync').on('value', (snap) => {
        const ps = snap.val();
        if (ps && cbs.onPhaseSync) cbs.onPhaseSync(ps);
      });
    }
  }

  function hostRoom(code, profile, fillBots = true) {
    detachRoom();
    const database = ensureDb();
    if (!database) return false;
    roomCode = code.toUpperCase().trim();
    isHost = true;
    setStatus('Đang tạo phòng Firebase...');

    const ref = database.ref('rooms/' + roomCode);
    const memberData = {
      id: myId,
      peerId: myId,
      name: profile.name,
      avatar: profile.avatar,
      isHost: true,
      hp: 100,
      level: 2,
      joinedAt: Date.now()
    };

    ref.set({
      hostId: myId,
      fillBots,
      status: 'lobby',
      createdAt: Date.now()
    }).then(() => {
      return ref.child('members/' + myId).set(memberData);
    }).then(() => {
      ref.child('members/' + myId).onDisconnect().remove();
      connected = true;
      setStatus(`🟢 Online (Firebase) • Mã phòng: ${roomCode}`);
      attachListeners(ref, fillBots);
    }).catch((err) => {
      setStatus(`🟡 Lỗi Firebase: ${err.message || 'kiểm tra Rules'}`);
    });
    return true;
  }

  function joinRoom(code, profile) {
    detachRoom();
    const database = ensureDb();
    if (!database) return false;
    roomCode = code.toUpperCase().trim();
    isHost = false;
    setStatus(`Đang vào phòng ${roomCode}...`);

    const ref = database.ref('rooms/' + roomCode);
    ref.once('value').then((snap) => {
      if (!snap.exists()) {
        setStatus(`🔴 Không tìm thấy phòng ${roomCode}`);
        return;
      }
      const roomData = snap.val() || {};
      const existingMembers = roomData.members ? Object.keys(roomData.members) : [];
      if (roomData.status === 'playing' && !existingMembers.includes(myId)) {
        setStatus(`🔴 Phòng ${roomCode} đã bắt đầu trận rồi!`);
        return;
      }
      if (existingMembers.length >= 8 && !existingMembers.includes(myId)) {
        setStatus(`🔴 Phòng ${roomCode} đã đủ 8/8 người chơi!`);
        return;
      }
      const memberData = {
        id: myId,
        peerId: myId,
        name: profile.name,
        avatar: profile.avatar,
        isHost: false,
        hp: 100,
        level: 2,
        joinedAt: Date.now()
      };
      return ref.child('members/' + myId).set(memberData).then(() => {
        ref.child('members/' + myId).onDisconnect().remove();
        connected = true;
        setStatus(`🟢 Đã vào phòng ${roomCode} (Chờ chủ phòng bắt đầu)`);
        attachListeners(ref, true);
      });
    }).catch((err) => {
      setStatus(`🟡 Lỗi vào phòng: ${err.message || 'offline'}`);
    });
    return true;
  }

  function setFillBots(val) {
    if (connected && roomRef && isHost) {
      roomRef.child('fillBots').set(!!val).catch(() => {});
    }
  }

  function updateProfile(profile) {
    if (!connected || !roomRef || !profile) return;
    roomRef.child('members/' + myId).update({
      id: myId,
      peerId: myId,
      name: profile.name,
      avatar: profile.avatar,
      isHost: !!isHost,
      lastSeen: Date.now()
    }).catch(() => {});
  }

  function syncPhase(phaseData) {
    if (!connected || !roomRef || !isHost || !phaseData) return;
    roomRef.child('phaseSync').set({
      round: phaseData.round,
      phase: phaseData.phase,
      timer: phaseData.timer,
      ts: Date.now()
    }).catch(() => {});
  }

  function broadcast(msg) {
    if (!connected || !roomRef || !msg) return;
    if (msg.type === 'game_start' && isHost) {
      roomRef.child('status').set('playing').catch(() => {});
      roomRef.child('gameStart').set({
        ts: Date.now(),
        members: msg.members || [],
        fillBots: !!msg.fillBots
      }).catch(() => {});
    } else if (msg.type === 'state' && msg.data) {
      roomRef.child('members/' + myId).update({
        hp: msg.data.hp,
        level: msg.data.level,
        board: msg.data.board || [],
        augments: msg.data.augments || [],
        matchStatus: msg.data.matchStatus || null,
        lastSeen: Date.now()
      }).catch(() => {});
    } else if (msg.type === 'toast') {
      roomRef.child('toasts').push({
        senderId: myId,
        text: msg.text,
        kind: msg.kind || 'level',
        ts: Date.now()
      }).catch(() => {});
    } else if (msg.type === 'round_ready') {
      roomRef.child(`roundReady/${msg.round}/${myId}`).set(true).catch(() => {});
    }
  }

  let activeRoundReadyRef = null;

  function listenRoundReady(round, totalHumans, cb, onProgress) {
    if (activeRoundReadyRef) {
      try { activeRoundReadyRef.off(); } catch (e) {}
      activeRoundReadyRef = null;
    }
    if (!connected || !roomRef || totalHumans <= 1) {
      if (onProgress) onProgress(1, 1);
      if (cb) cb(true);
      return;
    }
    const rRef = roomRef.child(`roundReady/${round}`);
    activeRoundReadyRef = rRef;
    rRef.on('value', (snap) => {
      const count = snap.exists() ? Object.keys(snap.val() || {}).length : 0;
      if (onProgress) onProgress(count, totalHumans);
      if (count >= totalHumans) {
        try { rRef.off(); } catch (e) {}
        if (activeRoundReadyRef === rRef) activeRoundReadyRef = null;
        if (cb) cb(true);
      }
    });
  }

  function clearRoundReadyListener() {
    if (activeRoundReadyRef) {
      try { activeRoundReadyRef.off(); } catch (e) {}
      activeRoundReadyRef = null;
    }
  }

  let activeLiveFrameRef = null;
  let lastLivePushMs = 0;

  function pushLiveFrame(frame, force = false) {
    if (!connected || !roomRef || !frame) return;
    const now = Date.now();
    if (!force && now - lastLivePushMs < 190) return;
    lastLivePushMs = now;
    try {
      const fRef = roomRef.child(`liveFrames/${myId}`);
      fRef.set(frame).catch(() => {});
    } catch (e) {}
  }

  function clearMyLiveFrame() {
    if (!connected || !roomRef) return;
    roomRef.child(`liveFrames/${myId}`).remove().catch(() => {});
  }

  function subscribeLiveFrame(peerId, cb) {
    clearLiveFrameListener();
    if (!connected || !roomRef || !peerId) return;
    activeLiveFrameRef = roomRef.child(`liveFrames/${peerId}`);
    activeLiveFrameRef.on('value', (snap) => {
      if (cb) cb(snap.val() || null);
    });
  }

  function clearLiveFrameListener() {
    if (activeLiveFrameRef) {
      try { activeLiveFrameRef.off(); } catch (e) {}
      activeLiveFrameRef = null;
    }
  }

  function safeKey(name) {
    return (name || 'anon').toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 28) || 'player';
  }

  function recordGlobalResult(name, avatar, victory, round) {
    const database = ensureDb();
    if (!database) return;
    const key = safeKey(name);
    const ref = database.ref('leaderboard/' + key);
    ref.transaction((cur) => {
      const base = cur || { name, avatar, wins: 0, games: 0, bestRound: 1 };
      return {
        name,
        avatar,
        wins: (base.wins || 0) + (victory ? 1 : 0),
        games: (base.games || 0) + 1,
        bestRound: Math.max(base.bestRound || 1, round || 1),
        updatedAt: Date.now()
      };
    }).catch(() => {});
  }

  async function fetchGlobalLeaderboard() {
    const database = ensureDb();
    if (!database) return [];
    try {
      const snap = await database.ref('leaderboard').once('value');
      const val = snap.val() || {};
      return Object.values(val)
        .sort((a, b) => (b.wins - a.wins) || (b.bestRound - a.bestRound) || (b.games - a.games))
        .slice(0, 12);
    } catch (e) {
      return [];
    }
  }

  return {
    initCallbacks(newCbs) { cbs = newCbs || {}; },
    hostRoom,
    joinRoom,
    setFillBots,
    updateProfile,
    syncPhase,
    broadcast,
    listenRoundReady,
    clearRoundReadyListener,
    pushLiveFrame,
    clearMyLiveFrame,
    subscribeLiveFrame,
    clearLiveFrameListener,
    recordGlobalResult,
    fetchGlobalLeaderboard,
    destroy: detachRoom,
    getMyPeerId: () => myId,
    getRoomCode: () => roomCode,
    isHost: () => isHost,
    isConnected: () => connected,
    getStatus: () => statusText
  };
})();
