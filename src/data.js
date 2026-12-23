// 19 TỘC / HỆ & DỮ LIỆU 47 TƯỚNG — A4K26 TACTICS

const TRAITS = {
  wibu: {
    id: 'wibu',
    name: 'Anh Em Wibu',
    icon: '🌸',
    milestones: [3, 5, 7, 10],
    desc: 'Tăng AP & Hút máu. Mốc (7) gọi Waifu Beam. Mốc KIM CƯƠNG (10): Thánh Địa Isekai Tối Thượng bá sàn luôn!',
    effects: {
      3: { ap: 20, vamp: 0.10, label: '+20 AP, 10% Hút máu' },
      5: { ap: 45, vamp: 0.18, label: '+45 AP, 18% Hút máu, +15% Tốc đánh' },
      7: { ap: 80, vamp: 0.28, domain: true, label: '+80 AP, 28% Hút máu + WAIFU BEAM' },
      10: { ap: 220, vamp: 0.50, domain: true, supreme: true, label: 'KIM CƯƠNG: +220 AP, 50% Hút máu, +60% TĐ + MƯA WAIFU!' }
    }
  },
  doanh_nhan: {
    id: 'doanh_nhan',
    name: 'Đế Chế',
    icon: '💼',
    milestones: [2, 4, 7],
    desc: 'Thưởng thêm Vàng sau mỗi vòng. Tướng Đế Chế tăng Máu & ST theo số Vàng bạn đang giữ. Mốc (7): Tài Phiệt Tối Thượng!',
    effects: {
      2: { bonusGold: 1, hpPerGold: 4, label: '+1 Vàng/vòng, +4 Máu mỗi 1 vàng' },
      4: { bonusGold: 3, hpPerGold: 10, label: '+3 Vàng/vòng, +10 Máu & +1 AD mỗi 1 vàng' },
      7: { bonusGold: 6, hpPerGold: 18, label: 'TÀI PHIỆT (7): +6 Vàng/vòng, +18 Máu & +2 AD mỗi 1 vàng!' }
    }
  },
  gangster: {
    id: 'gangster',
    name: 'Bạo Loạn',
    icon: '🕶️',
    milestones: [2, 4, 6, 7],
    desc: 'Tăng Sát thương (AD) & Chí mạng. Hạ gục kẻ địch giúp hồi 15% Máu và tăng mạnh Tốc đánh.',
    effects: {
      2: { ad: 18, crit: 0.2, label: '+18 AD, +20% Chí mạng' },
      4: { ad: 40, crit: 0.35, label: '+40 AD, +35% Chí mạng' },
      6: { ad: 75, crit: 0.55, label: '+75 AD, +55% Chí mạng, Cuồng nộ!' },
      7: { ad: 120, crit: 0.75, label: 'TRÙM BẠO LOẠN (7): +120 AD, +75% Chí mạng, Hủy diệt!' }
    }
  },
  phu_thuy: {
    id: 'phu_thuy',
    name: 'Phù Thủy',
    icon: '🔮',
    milestones: [2, 4, 6],
    desc: 'Tăng AP cho toàn đội và hồi thêm Năng lượng (Mana) mỗi đòn đánh.',
    effects: {
      2: { teamAp: 18, bonusMana: 4, label: '+18 AP toàn đội, +4 Mana/đòn' },
      4: { teamAp: 40, bonusMana: 8, label: '+40 AP toàn đội, +8 Mana/đòn' },
      6: { teamAp: 80, bonusMana: 14, label: '+80 AP toàn đội, +14 Mana/đòn' }
    }
  },
  ky_yeu: {
    id: 'ky_yeu',
    name: 'Kỷ Yếu Đoàn',
    icon: '📸',
    milestones: [2, 4, 7, 10],
    desc: 'Đầu trận tạo Lá chắn cho toàn đội + Bất tử 1.5s khi sắp gục. Mốc KIM CƯƠNG (10): Hào Quang Thanh Xuân bá sàn!',
    effects: {
      2: { teamShield: 160, lastStand: true, label: '+160 Khiên toàn đội + Bất tử 1.5s' },
      4: { teamShield: 360, lastStand: true, label: '+360 Khiên toàn đội + Bất tử 1.5s & Hồi máu' },
      7: { teamShield: 700, lastStand: true, label: '+700 Khiên toàn đội + Bất tử 2.0s & +30% TĐ!' },
      10: { teamShield: 1600, lastStand: true, label: 'KIM CƯƠNG (10): +1600 Khiên đội + Bất tử + Bá Sàn!' }
    }
  },
  cau_thu: {
    id: 'cau_thu',
    name: 'Sân Cỏ',
    icon: '⚽',
    milestones: [2, 4],
    desc: 'Tăng Tốc đánh. Mỗi đòn đánh thứ 4 sút bóng cực mạnh gây sát thương lan.',
    effects: {
      2: { as: 0.25, kickDmg: 90, label: '+25% Tốc đánh, Sút xoáy 90 ST' },
      4: { as: 0.55, kickDmg: 210, label: '+55% Tốc đánh, Sút xoáy 210 ST' }
    }
  },
  ti_hon: {
    id: 'ti_hon',
    name: 'Tí Hon',
    icon: '💎',
    milestones: [2, 3, 4],
    desc: 'Nhỏ nhưng có võ! Tăng Né tránh & Tốc đánh. Mốc (4) bắn tia Ngọc Gemini liên tục.',
    effects: {
      2: { dodge: 0.18, as: 0.15, label: '+18% Né tránh, +15% Tốc đánh' },
      3: { dodge: 0.28, as: 0.30, label: '+28% Né tránh, +30% Tốc đánh' },
      4: { dodge: 0.40, as: 0.50, gemBeam: true, label: '+40% Né, +50% Tốc đánh + TIA NGỌC!' }
    }
  },
  ho_phap: {
    id: 'ho_phap',
    name: 'Hộ Pháp',
    icon: '🛡️',
    milestones: [2, 4, 6],
    desc: 'Tuyến đầu bất khả xâm phạm! Tăng mạnh Máu tối đa và Giáp cho các Hộ Pháp.',
    effects: {
      2: { hp: 220, armor: 22, label: '+220 Máu, +22 Giáp' },
      4: { hp: 480, armor: 48, label: '+480 Máu, +48 Giáp' },
      6: { hp: 900, armor: 85, label: '+900 Máu, +85 Giáp' }
    }
  },
  vien_kich: {
    id: 'vien_kich',
    name: 'Thiện Xạ',
    icon: '🏹',
    milestones: [2, 4],
    desc: 'Bắn tỉa tầm xa! Tăng thêm +1 ô Tầm đánh và gây thêm Sát thương theo khoảng cách.',
    effects: {
      2: { range: 1, dmgPct: 0.18, label: '+1 Tầm đánh, +18% ST tầm xa' },
      4: { range: 2, dmgPct: 0.38, label: '+2 Tầm đánh, +38% ST tầm xa' }
    }
  },
  sat_thu: {
    id: 'sat_thu',
    name: 'Sát Thủ',
    icon: '🗡️',
    milestones: [2, 4],
    desc: 'Chuyên gia kết liễu! Tăng mạnh Tỉ lệ Chí mạng và Sát thương Chí mạng.',
    effects: {
      2: { crit: 0.25, ad: 20, label: '+25% Chí mạng, +20 AD' },
      4: { crit: 0.50, ad: 50, label: '+50% Chí mạng, +50 AD' }
    }
  },
  dau_si: {
    id: 'dau_si',
    name: 'Đấu Sĩ',
    icon: '🥊',
    milestones: [2, 4],
    desc: 'Toàn đội nhận thêm Máu tối đa. Đấu Sĩ nhận gấp đôi lượng máu và đấm cực rát!',
    effects: {
      2: { teamHp: 140, ad: 15, label: '+140 Máu toàn đội, +15 AD' },
      4: { teamHp: 320, ad: 38, label: '+320 Máu toàn đội, +38 AD' }
    }
  },
  bao_thu: {
    id: 'bao_thu',
    name: 'Báo Thủ',
    icon: '💣',
    milestones: [2, 4],
    desc: 'Khi tướng Báo Thủ bị hạ gục, tự phát nổ gây sát thương phép lan lên kẻ địch xung quanh!',
    effects: {
      2: { explodeDmg: 220, label: 'Chết phát nổ 220 ST lan' },
      4: { explodeDmg: 520, label: 'Chết phát nổ 520 ST lan + Choáng!' }
    }
  },
  cu_dem: {
    id: 'cu_dem',
    name: 'Cú Đêm',
    icon: '🦉',
    milestones: [2, 4],
    desc: 'Sau 8 giây giao tranh, tướng Cú Đêm "tỉnh ngủ" tăng vọt Tốc đánh và Hồi mana!',
    effects: {
      2: { lateAs: 0.45, label: 'Sau 8s: +45% Tốc đánh' },
      4: { lateAs: 0.90, label: 'Sau 8s: +90% Tốc đánh + +20 AP!' }
    }
  },
  mom_chua: {
    id: 'mom_chua',
    name: 'Mõm Chúa',
    icon: '📢',
    milestones: [2, 3],
    desc: 'Khẩu chiến làm giảm Giáp toàn bộ kẻ địch khi giao tranh bắt đầu!',
    effects: {
      2: { shred: 0.22, label: 'Giảm 22% Giáp toàn bộ địch' },
      3: { shred: 0.42, label: 'Giảm 42% Giáp toàn bộ địch' }
    }
  },
  than_gemini: {
    id: 'than_gemini',
    name: 'Độc Tôn Gemini',
    icon: '🌟',
    milestones: [1],
    desc: 'Tộc riêng của Thần Gemini (5 Vàng): Tự tạo Khiên 250 mỗi 4 giây trong giao tranh!',
    effects: {
      1: { shieldLoop: 250, label: 'Tự tạo 250 Khiên mỗi 4 giây' }
    }
  },
  vua_lao_cai: {
    id: 'vua_lao_cai',
    name: 'Đế Vương Lào Cai',
    icon: '👑',
    milestones: [1],
    desc: 'Tộc riêng của Thắng Lắm (5 Vàng): Tăng +30 AP cho toàn bộ Wibu và +15% Hút máu toàn đội!',
    effects: {
      1: { wibuAp: 30, teamVamp: 0.15, label: '+30 AP Wibu & +15% Hút máu đội' }
    }
  },
  alien: {
    id: 'alien',
    name: 'Alien (Độc Bản)',
    icon: '👽',
    milestones: [1],
    desc: 'Tộc riêng của Cô Giáo Alien (3 Vàng): Không kích chung với ai, tự cộng +350 Máu, +35 Giáp, +25 AP & +20% Hút máu để kẹp mọi đội hình!',
    effects: {
      1: { hp: 350, armor: 35, ap: 25, vamp: 0.20, label: '+350 Máu, +35 Giáp, +25 AP, +20% Hút máu' }
    }
  },
  phun_lua: {
    id: 'phun_lua',
    name: 'Saiyan',
    icon: '🔥',
    milestones: [2, 3, 4],
    desc: 'Đúng 4 chiến binh Saiyan! Mỗi 5s Biến Hình hồi Máu & tăng mạnh AP/Tốc đánh. Mốc (4): Siêu Saiyan ngay đầu trận + 300 Khiên!',
    effects: {
      2: { ascendAs: 0.20, ascendAp: 25, ascendHeal: 0.14, label: 'Mỗi 5s hồi 14% Máu, +20% TĐ, +25 AP' },
      3: { ascendAs: 0.35, ascendAp: 45, ascendHeal: 0.22, label: 'Mỗi 5s hồi 22% Máu, +35% TĐ, +45 AP' },
      4: { ascendAs: 0.55, ascendAp: 75, ascendHeal: 0.30, instantAscend: true, label: 'SIÊU SAIYAN NGAY: +55% TĐ, +75 AP, Khiên 300!' }
    }
  },
  cyberpunk: {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    icon: '⚡',
    milestones: [2, 4, 6],
    desc: 'Đúng 6 chiến binh Neo-A4K26! Đầu trận nhận Lá chắn Nano, tăng Tốc đánh & AP. Mốc (6): Liên tục bắn Tia Neon Quá Tải!',
    effects: {
      2: { teamShield: 180, as: 0.20, ap: 20, label: '+180 Khiên Nano, +20% TĐ, +20 AP' },
      4: { teamShield: 380, as: 0.40, ap: 45, label: '+380 Khiên Nano, +40% TĐ, +45 AP' },
      6: { teamShield: 680, as: 0.65, ap: 80, neonBeam: true, label: 'QUÁ TẢI (6): +680 Khiên, +65% TĐ, +80 AP + TIA NEON!' }
    }
  }
};

// === DANH SÁCH 47 TƯỚNG ===
const CHAMPIONS = [
  // === ĐỖ THÀNH HÙNG (3 PHIÊN BẢN TANKER) ===
  {
    id: 'hung_ngu',
    name: 'Hùng Ngủ Gật',
    short: 'Hùng Ngủ',
    cost: 1,
    traits: ['ho_phap', 'ky_yeu', 'wibu'],
    role: 'Hộ Pháp Đầu Trận',
    hp: 780, armor: 42, ad: 45, as: 0.65, range: 1, maxMana: 80, startMana: 30,
    color: '#3b82f6', accent: '#ffffff', avatar: '😴', sprite: 'assets/hung_ngu.png', artPos: '40% 25%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    skillName: 'Ôm Gối Ngáy Vang',
    skillDesc: 'Tạo lá chắn (260/380/550) và phát sóng âm ngáy làm Choáng kẻ địch cạnh bên trong 1.2s.',
    skillType: 'shield_stun',
    skillPower: [260, 380, 550]
  },
  {
    id: 'hung_ky_yeu',
    name: 'Trùm Vest Đen',
    short: 'Trùm Vest',
    cost: 2,
    traits: ['ho_phap', 'ky_yeu', 'doanh_nhan'],
    role: 'Hộ Pháp Khiêu Khích',
    hp: 980, armor: 48, ad: 58, as: 0.7, range: 1, maxMana: 75, startMana: 25,
    color: '#1e293b', accent: '#f472b6', avatar: '👜', sprite: 'assets/hung_ky_yeu.png', artPos: '50% 18%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    skillName: 'Cầm Túi Hộ Bạn',
    skillDesc: 'Vung túi hồng gây (140/220/360) ST xung quanh, Khiêu khích địch đánh mình 2.5s và tăng Giáp.',
    skillType: 'taunt_spin',
    skillPower: [140, 220, 360]
  },
  {
    id: 'hung_robot',
    name: 'Mecha Khổng Lồ',
    short: 'Mecha',
    cost: 4,
    traits: ['ho_phap', 'wibu', 'dau_si'],
    role: 'Siêu Hộ Pháp Strongman',
    hp: 1550, armor: 65, ad: 88, as: 0.75, range: 1, maxMana: 100, startMana: 40,
    color: '#7c3aed', accent: '#22d3ee', avatar: '🤖', sprite: 'assets/hung_robot.png', artPos: '50% 42%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    skillName: 'Hùng Thù Hủy Diệt',
    skillDesc: 'Nhận lá chắn (450/800/1600) và nện đất gây (240/380/900 + 12% Máu tối đa) ST, Hất tung 1.4s!',
    skillType: 'mech_slam',
    skillPower: [240, 380, 900]
  },

  // === NGÔ NGỌC ĐƯỢC (5 PHIÊN BẢN) ===
  {
    id: 'duoc_ao_mua',
    name: 'Shipper Áo Mưa',
    short: 'Áo Mưa',
    cost: 1,
    traits: ['ti_hon', 'doanh_nhan'],
    role: 'Đấu Sĩ / Shipper',
    hp: 690, armor: 35, ad: 48, as: 0.72, range: 1, maxMana: 70, startMana: 25,
    color: '#64748b', accent: '#facc15', avatar: '🛵', sprite: 'assets/duoc_ao_mua.png', artPos: '48% 35%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    passive: 'duoc_dodge_15',
    skillName: 'Tạt Đầu Xe Điện',
    skillDesc: 'Nội tại: +15% Né tránh. Kỹ năng: Lướt xe tạo khiên (220/340/500) và gây (130/200/320) ST.',
    skillType: 'scooter_dash',
    skillPower: [130, 200, 320]
  },
  {
    id: 'duoc_tha_thinh',
    name: 'Được Cute',
    short: 'Được Cute',
    cost: 2,
    traits: ['ti_hon', 'ky_yeu', 'mom_chua'],
    role: 'Hỗ Trợ / Vùng Hồi Máu',
    hp: 620, armor: 24, ad: 44, as: 0.75, range: 3, maxMana: 70, startMana: 25,
    color: '#ec4899', accent: '#f9a8d4', avatar: '💗', sprite: 'assets/duoc_tha_thinh.png', artPos: '50% 78%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    passive: 'ok_man_mana',
    skillName: 'Vùng Trái Tim Hồi Máu',
    skillDesc: 'Nội tại: Đồng minh tung chiêu giúp hồi 6 Mana. Kỹ năng: Tạo vùng hồi máu (38/60/105 HP mỗi 0.5s) trong 4.5s & +20% Tốc đánh!',
    skillType: 'heal_zone',
    skillPower: [38, 60, 105]
  },
  {
    id: 'duoc_bo_huc',
    name: 'Mãnh Thú Bò Húc',
    short: 'Bò Húc',
    cost: 3,
    traits: ['cau_thu', 'dau_si', 'gangster'],
    role: 'Đấu Sĩ Tốc Độ (AD)',
    hp: 860, armor: 34, ad: 78, as: 0.92, range: 1, maxMana: 65, startMana: 20,
    color: '#dc2626', accent: '#fef08a', avatar: '🐂', sprite: 'assets/duoc_bo_huc.png', artPos: '45% 28%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    passive: 'redbull_ramp',
    skillName: 'Húc Tung Sân',
    skillDesc: 'Nội tại: +8% Tốc đánh mỗi giây. Kỹ năng: Húc chí mạng (260/410/680) ST, Choáng 0.8s & hồi 15% Máu.',
    skillType: 'redbull_rush',
    skillPower: [260, 410, 680]
  },
  {
    id: 'duoc_phun_lua',
    name: 'Kakarot Khạc Lửa',
    short: 'Kakarot',
    cost: 4,
    traits: ['phu_thuy', 'wibu', 'vien_kich', 'phun_lua'],
    role: 'Pháp Sư Chủ Lực (AP)',
    hp: 750, armor: 28, ad: 58, as: 0.82, range: 3, maxMana: 80, startMana: 35,
    color: '#ea580c', accent: '#fde047', avatar: '🔥', sprite: 'assets/duoc_phun_lua.png', artPos: '50% 45%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    passive: 'wibu_true_dmg',
    skillName: 'Khạc Lửa Isekai',
    skillDesc: 'Nội tại: Đòn đánh gây thêm 25% ST chuẩn. Kỹ năng: Khạc lửa diện rộng (360/560/1150) ST phép & Thiêu đốt!',
    skillType: 'fire_breath',
    skillPower: [360, 560, 1150]
  },
  {
    id: 'duoc_gemini',
    name: 'Thần Gemini',
    short: 'Thần Gemini',
    cost: 5,
    traits: ['than_gemini', 'ti_hon', 'phu_thuy'],
    role: 'Huyền Thoại 5 Vàng',
    hp: 1180, armor: 48, ad: 95, as: 0.95, range: 3, maxMana: 95, startMana: 40,
    color: '#059669', accent: '#6ee7b7', avatar: '💎', sprite: 'assets/duoc_gemini.png', artPos: '50% 48%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    passive: 'gemini_dodge_mana',
    skillName: 'Siêu Tân Tinh Gemini',
    skillDesc: 'Nội tại: +25% Né tránh, né hồi 12 Mana. Kỹ năng: Mưa Ngọc toàn sân (380/640/2200) ST phép, Choáng 1.2s & Trừ giáp!',
    skillType: 'gemini_nova',
    skillPower: [380, 640, 2200]
  },

  // === NGUYỄN HOÀNG DŨNG (5 PHIÊN BẢN) ===
  {
    id: 'dung_dau_to',
    name: 'Quái Đầu To',
    short: 'Quái Đầu To',
    cost: 1,
    traits: ['ho_phap', 'wibu', 'bao_thu'],
    role: 'Hộ Pháp Đầu To',
    hp: 750, armor: 38, ad: 48, as: 0.7, range: 1, maxMana: 75, startMana: 25,
    color: '#475569', accent: '#fde047', avatar: '🗿', sprite: 'assets/dung_1.png', artPos: '50% 36%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    passive: 'big_head_dr',
    skillName: 'Cụng Đầu Chí Mạng',
    skillDesc: 'Nội tại: Giảm 12% ST nhận vào. Kỹ năng: Húc đầu gây (180/280/450) ST & Choáng 1.0s.',
    skillType: 'headbutt_stun',
    skillPower: [180, 280, 450]
  },
  {
    id: 'dung_ngo_nhan',
    name: 'Kẻ Ngộ Nhận',
    short: 'Ngộ Nhận',
    cost: 2,
    traits: ['wibu', 'phu_thuy', 'cu_dem'],
    role: 'Pháp Sư Lào Cai',
    hp: 630, armor: 25, ad: 46, as: 0.78, range: 3, maxMana: 65, startMana: 20,
    color: '#8b5cf6', accent: '#f472b6', avatar: '💔', sprite: 'assets/dung_2.png', artPos: '55% 45%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    passive: 'lao_cai_rage',
    skillName: 'Ảo Tưởng Tường Vi',
    skillDesc: 'Nội tại: Máu < 50% tăng +25% Tốc đánh. Kỹ năng: Tạo khiên (200/320/500) & bắn tim gây (160/250/400) ST phép.',
    skillType: 'shield_nuke',
    skillPower: [160, 250, 400]
  },
  {
    id: 'dung_bat_tay',
    name: 'Bắt Tay Đa Cấp',
    short: 'Bắt Tay',
    cost: 3,
    traits: ['doanh_nhan', 'ky_yeu', 'mom_chua'],
    role: 'Đấu Sĩ / Hack Vàng',
    hp: 910, armor: 40, ad: 70, as: 0.82, range: 1, maxMana: 75, startMana: 25,
    color: '#0f172a', accent: '#fbbf24', avatar: '🤝', sprite: 'assets/dung_3.png', artPos: '55% 22%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    passive: 'steal_gold',
    skillName: 'Chốt Kèo Đa Cấp',
    skillDesc: 'Nội tại: 25% cướp +1 Vàng khi đánh (tối đa 2g/trận). Kỹ năng: Hồi (220/340/560) Máu & gây ST xung quanh.',
    skillType: 'handshake_heal',
    skillPower: [220, 340, 560]
  },
  {
    id: 'dung_danh_doi',
    name: 'Flow Đánh Đổi',
    short: 'Đánh Đổi',
    cost: 4,
    traits: ['wibu', 'gangster', 'sat_thu'],
    role: 'Carry Flow MCK',
    hp: 860, armor: 34, ad: 86, as: 0.92, range: 2, maxMana: 80, startMana: 30,
    color: '#18181b', accent: '#f97316', avatar: '🎤', sprite: 'assets/dung_4.png', artPos: '48% 30%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    passive: 'mck_mana',
    skillName: 'Flow Đánh Đổi',
    skillDesc: 'Nội tại: Hồi +5 Mana/giây. Kỹ năng: Xả rap diện rộng gây (350/550/1100) ST & Câm lặng 1.5s!',
    skillType: 'rap_aoe',
    skillPower: [350, 550, 1100]
  },
  {
    id: 'dung_thang_lam',
    name: 'Thắng Lắm',
    short: 'Thắng Lắm',
    cost: 5,
    traits: ['vua_lao_cai', 'wibu', 'phu_thuy'],
    role: 'Huyền Thoại 5 Vàng',
    hp: 1220, armor: 52, ad: 94, as: 0.92, range: 3, maxMana: 95, startMana: 40,
    color: '#b45309', accent: '#fef08a', avatar: '👑', sprite: 'assets/dung_5.png?v=3', artPos: '35% 18%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    passive: 'lao_cai_king',
    skillName: 'Thất Tình Bộc Phát',
    skillDesc: 'Nội tại: Vào trận có 42% Mana. Kỹ năng: Nổ tung toàn sân (360/620/2400) ST chuẩn, hồi 20% Máu đội & Choáng 1.2s!',
    skillType: 'heartbreak_nova',
    skillPower: [360, 620, 2400]
  },

  // === NGUYỄN NGUYÊN ANH ===
  {
    id: 'nguyenanh_catmu',
    name: 'Cật Mủ',
    short: 'Cật Mủ',
    cost: 2,
    traits: ['ky_yeu', 'phu_thuy', 'bao_thu'],
    role: 'Pháp Sư Độc NPC',
    hp: 650, armor: 26, ad: 46, as: 0.76, range: 3, maxMana: 70, startMana: 25,
    color: '#a16207', accent: '#84cc16', avatar: '🥔', sprite: 'assets/nguyenanh_catmu.png?v=2', artPos: '50% 42%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    passive: 'npc_face',
    skillName: 'Vùng Độc Khoai Tây',
    skillDesc: 'Nội tại: Miễn nhiễm Khiêu khích. Kỹ năng: Tạo vùng khói độc xanh rút (40/68/120) ST phép mỗi 0.5s trong 4.5s!',
    skillType: 'poison_zone',
    skillPower: [40, 68, 120]
  },
  {
    id: 'nguyenanh_iquefe',
    name: 'Iquefe',
    short: 'Iquefe',
    cost: 4,
    traits: ['cau_thu', 'vien_kich', 'doanh_nhan'],
    role: 'Siêu Sao Viễn Kích',
    hp: 840, armor: 32, ad: 94, as: 1.02, range: 4, maxMana: 70, startMana: 20,
    color: '#1d4ed8', accent: '#ef4444', avatar: '⚽', sprite: 'assets/nguyenanh_iquefe.png', artPos: '50% 42%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    passive: 'yamal_crit',
    skillName: 'Cứa Lòng Iquefe',
    skillDesc: 'Nội tại: Đòn đánh thứ 3 chắc chắn Chí mạng! Kỹ năng: Sút xoáy gây (380/580/1150) ST diện rộng & +35% Tốc đánh.',
    skillType: 'iquefe_curve',
    skillPower: [380, 580, 1150]
  },

  // === 12 TƯỚNG ANIME BỔ SUNG (MỞ RỘNG 16 TỘC HỆ) ===
  {
    id: 'anime_1',
    name: 'Thánh Một Đấm',
    short: 'Saitama',
    cost: 3,
    traits: ['dau_si', 'wibu'],
    role: 'Đấu Sĩ Chủ Lực',
    hp: 960, armor: 40, ad: 85, as: 0.85, range: 1, maxMana: 80, startMana: 20,
    color: '#f59e0b', accent: '#fef08a', avatar: '👊', sprite: 'assets/anime_1.png', artPos: '50% 35%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    skillName: 'Đấm Nghiêm Túc',
    skillDesc: 'Tung cú đấm hủy diệt gây (320/500/900) ST vật lý chí mạng!',
    skillType: 'nuke_single',
    skillPower: [320, 500, 900]
  },
  {
    id: 'anime_2',
    name: 'Thầy Bịt Mắt',
    short: 'Gojo',
    cost: 4,
    traits: ['phu_thuy', 'wibu'],
    role: 'Pháp Sư Laze Hư Vô',
    hp: 820, armor: 30, ad: 55, as: 0.82, range: 3, maxMana: 85, startMana: 35,
    color: '#38bdf8', accent: '#e0f2fe', avatar: '🤞', sprite: 'assets/anime_2.png', artPos: '50% 42%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    skillName: 'Laze Hư Vô Tím',
    skillDesc: 'Bắn tia Laze xuyên thẳng toàn bộ kẻ địch trên đường đạn gây (340/520/980) ST phép & Choáng 0.8s!',
    skillType: 'laser_beam',
    skillPower: [340, 520, 980]
  },
  {
    id: 'anime_3',
    name: 'Yakuza Cầm Kiếm',
    short: 'Yakuza',
    cost: 2,
    traits: ['sat_thu', 'dau_si'],
    role: 'Sát Thủ Nhảy Hàng Sau',
    hp: 740, armor: 30, ad: 66, as: 0.88, range: 1, maxMana: 65, startMana: 20,
    color: '#334155', accent: '#cbd5e1', avatar: '🗡️', sprite: 'assets/anime_3.png', artPos: '50% 35%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    backlineJump: true,
    skillName: 'Nhất Kiếm Xăm Trổ',
    skillDesc: 'Đầy mana: Lướt bóng tím ra sau hàng sau địch, chém (210/320/520) ST vật lý & +35% Tốc đánh!',
    skillType: 'strike_buff',
    skillPower: [210, 320, 520]
  },
  {
    id: 'anime_4',
    name: 'Sát Thủ Áo Vest',
    short: 'Vest Ngầu',
    cost: 2,
    traits: ['bao_thu', 'sat_thu'],
    role: 'Sát Thủ Nhảy Hàng Sau',
    hp: 650, armor: 26, ad: 64, as: 0.9, range: 1, maxMana: 60, startMana: 20,
    color: '#1e293b', accent: '#fef08a', avatar: '🕶️', sprite: 'assets/anime_4.png', artPos: '50% 52%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    backlineJump: true,
    skillName: 'Ám Sát Cổng Làng',
    skillDesc: 'Đầy mana: Lướt bóng tím ra sau hàng sau địch & đâm chí mạng gây (220/340/560) ST!',
    skillType: 'nuke_single',
    skillPower: [220, 340, 560]
  },
  {
    id: 'anime_5',
    name: 'Sếp Tùng Lạc Trôi',
    short: 'Sếp Tùng',
    cost: 3,
    traits: ['dau_si', 'bao_thu'],
    role: 'Chủ Tịch Showbiz',
    hp: 940, armor: 38, ad: 72, as: 0.85, range: 1, maxMana: 75, startMana: 25,
    color: '#ec4899', accent: '#fbcfe8', avatar: '🕺', sprite: 'assets/anime_5.png', artPos: '50% 42%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    skillName: 'Chạy Ngay Đi!',
    skillDesc: 'Tạo bão âm nhạc diện rộng gây (250/390/650) ST & tạo khiên.',
    skillType: 'mech_slam',
    skillPower: [250, 390, 650]
  },
  {
    id: 'anime_6',
    name: 'Thánh Bắn Tỉa',
    short: 'Usopp',
    cost: 1,
    traits: ['vien_kich', 'mom_chua'],
    role: 'Viễn Kích 1 Vàng',
    hp: 530, armor: 20, ad: 52, as: 0.82, range: 4, maxMana: 65, startMana: 15,
    color: '#0ea5e9', accent: '#bae6fd', avatar: '🎯', sprite: 'assets/anime_6.png', artPos: '50% 35%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    skillName: 'Đạn Chém Gió',
    skillDesc: 'Bắn đạn nổ gây (180/280/440) ST diện rộng.',
    skillType: 'aoe_ball',
    skillPower: [180, 280, 440]
  },
  {
    id: 'anime_7',
    name: 'Khiên Anh Hùng',
    short: 'Naofumi',
    cost: 2,
    traits: ['ho_phap', 'cu_dem'],
    role: 'Hộ Pháp Thuần',
    hp: 920, armor: 46, ad: 45, as: 0.65, range: 1, maxMana: 75, startMana: 30,
    color: '#64748b', accent: '#cbd5e1', avatar: '🛡️', sprite: 'assets/anime_7.png', artPos: '50% 35%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    skillName: 'Khiên Ngục Tối',
    skillDesc: 'Tạo lá chắn lớn (300/450/700) và làm Choáng địch xung quanh 1.2s.',
    skillType: 'shield_stun',
    skillPower: [300, 450, 700]
  },
  {
    id: 'anime_8',
    name: 'Bóng Đêm Huyết Nhãn',
    short: 'Itachi',
    cost: 3,
    traits: ['sat_thu', 'cu_dem'],
    role: 'Sát Thủ Nhảy Hàng Sau',
    hp: 760, armor: 28, ad: 76, as: 0.92, range: 2, maxMana: 70, startMana: 25,
    color: '#18181b', accent: '#ef4444', avatar: '🥷', sprite: 'assets/anime_8.png', artPos: '50% 38%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    backlineJump: true,
    skillName: 'Ảo Thuật Tsukuyomi',
    skillDesc: 'Đầy mana: Lướt bóng tím ra sau hàng sau địch, gây (250/390/650) ST phép chí mạng & Choáng 1.1s!',
    skillType: 'aoe_stun',
    skillPower: [250, 390, 650]
  },
  {
    id: 'anime_9',
    name: 'Ánh Mắt Cú Đêm',
    short: 'Cú Đêm',
    cost: 1,
    traits: ['cu_dem', 'cau_thu'],
    role: 'Game Thủ 3h Sáng',
    hp: 620, armor: 24, ad: 55, as: 0.85, range: 1, maxMana: 60, startMana: 20,
    color: '#4f46e5', accent: '#c7d2fe', avatar: '🦉', sprite: 'assets/anime_9.png', artPos: '55% 62%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    skillName: 'Cày Xuyên Đêm',
    skillDesc: 'Uống bò húc tăng +35% Tốc đánh và đánh (180/270/430) ST.',
    skillType: 'strike_buff',
    skillPower: [180, 270, 430]
  },
  {
    id: 'anime_10',
    name: 'Thanh Niên Hoảng Hốt',
    short: 'Hoảng Hốt',
    cost: 2,
    traits: ['mom_chua', 'gangster'],
    role: 'Mõm Chúa / Giảng Đạo',
    hp: 680, armor: 26, ad: 54, as: 0.8, range: 3, maxMana: 65, startMana: 25,
    color: '#eab308', accent: '#fef08a', avatar: '🙌', sprite: 'assets/anime_10.png', artPos: '48% 28%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    skillName: 'Bất Ngờ Chưa?!',
    skillDesc: 'Hét lớn gây (190/290/480) ST diện rộng & Câm lặng 1.5s!',
    skillType: 'rap_aoe',
    skillPower: [190, 290, 480]
  },
  {
    id: 'alien_co_giao',
    name: 'Alien (Cô Giáo)',
    short: 'Alien',
    cost: 3,
    traits: ['alien'],
    role: 'Độc Bản Kẹp Mọi Bài',
    hp: 1050, armor: 48, ad: 75, as: 0.85, range: 1, maxMana: 75, startMana: 30,
    color: '#10b981', accent: '#a7f3d0', avatar: '👽', sprite: 'assets/alien_co_giao.png', artPos: '48% 58%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    skillName: 'Kiểm Tra Miệng!',
    skillDesc: 'Gọi kiểm tra miệng gây (260/420/800) ST diện rộng, Choáng 1.3s & hồi 20% Máu!',
    skillType: 'aoe_stun',
    skillPower: [260, 420, 800]
  },
  {
    id: 'anime_11',
    name: 'Pepe Đồ Tể',
    short: 'Pepe',
    cost: 3,
    traits: ['vien_kich', 'cau_thu'],
    role: 'Hậu Vệ Sút Xa',
    hp: 760, armor: 32, ad: 84, as: 0.96, range: 4, maxMana: 70, startMana: 20,
    color: '#16a34a', accent: '#bbf7d0', avatar: '⚽', sprite: 'assets/anime_11.png', artPos: '50% 45%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    skillName: 'Thẻ Đỏ Bay Màu',
    skillDesc: 'Phất bóng tầm xa gây (280/430/720) ST lan cực gắt!',
    skillType: 'aoe_ball',
    skillPower: [280, 430, 720]
  },
  {
    id: 'anime_12',
    name: 'Quỷ Vương Sukuna',
    short: 'Sukuna',
    cost: 5,
    traits: ['sat_thu', 'gangster', 'vien_kich'],
    role: 'Quỷ Vương 5 Vàng',
    hp: 1220, armor: 50, ad: 112, as: 1.0, range: 3, maxMana: 90, startMana: 45,
    color: '#f43f5e', accent: '#fecdd3', avatar: '👹', sprite: 'assets/anime_12.png', artPos: '50% 42%',
    starUpQuote: 'Giờ đã biết lớn biết khôn',
    skillName: 'Phục Ma Ngự Trù Tử',
    skillDesc: 'Trảm kích toàn sân gây (370/630/2200) ST chuẩn chí mạng!',
    skillType: 'heartbreak_nova',
    skillPower: [370, 630, 2200]
  },

  // === 3 TƯỚNG KHẠC LỬA (SAIYAN 4 TƯỚNG CÙNG KAKAROT) ===
  {
    id: 'khac_1',
    name: 'Kính Râm Khạc Laze',
    short: 'Khạc Laze',
    cost: 2,
    traits: ['phun_lua', 'phu_thuy'],
    role: 'Pháp Sư Khạc Đờm',
    hp: 680, armor: 28, ad: 52, as: 0.78, range: 3, maxMana: 70, startMana: 25,
    color: '#0284c7', accent: '#fde047', avatar: '🔥', sprite: 'assets/khac_1.png', artPos: '50% 42%',
    starUpQuote: 'Khạc phát cháy màn hình!',
    skillName: 'Khạc Đờm Quang Phổ',
    skillDesc: 'Phun tia lửa xanh-vàng diện rộng gây (210/340/580) ST phép & Thiêu đốt!',
    skillType: 'fire_breath',
    skillPower: [210, 340, 580]
  },
  {
    id: 'khac_2',
    name: 'Mắt Vàng Khạc Nham',
    short: 'Khạc Nham',
    cost: 3,
    traits: ['phun_lua', 'dau_si'],
    role: 'Đấu Sĩ Thăng Hoa',
    hp: 940, armor: 40, ad: 72, as: 0.84, range: 2, maxMana: 75, startMana: 30,
    color: '#d97706', accent: '#fef08a', avatar: '⚡', sprite: 'assets/khac_2.png', artPos: '50% 42%',
    starUpQuote: 'Mắt sáng là sân cháy!',
    skillName: 'Dòng Dung Nham Miệng',
    skillDesc: 'Khạc luồng dung nham gây (280/450/820) ST phép & tự tạo khiên 220!',
    skillType: 'fire_breath',
    skillPower: [280, 450, 820]
  },
  {
    id: 'khac_3',
    name: 'Chúa Tể Khạc Đờm',
    short: 'Khạc Chúa',
    cost: 5,
    traits: ['phun_lua', 'vien_kich'],
    role: 'Hoàng Đế Khạc Lửa 5 Vàng',
    hp: 1180, armor: 46, ad: 96, as: 0.96, range: 4, maxMana: 85, startMana: 45,
    color: '#f59e0b', accent: '#fffbeb', avatar: '☄️', sprite: 'assets/khac_3.png', artPos: '50% 42%',
    starUpQuote: 'Một bãi bay cả đội hình!',
    skillName: 'Thái Dương Khạc Hủy Diệt',
    skillDesc: 'Bắn tia lửa xuyên toàn bàn cờ gây (360/620/2200) ST phép & Choáng 1.1s!',
    skillType: 'laser_beam',
    skillPower: [360, 620, 2200]
  },

  // === 3 TƯỚNG ẨN MỞ KHÓA (UNLOCKABLES) ===
  {
    id: 'unlock_tihon',
    name: 'Thống Lĩnh Tí Hon',
    short: 'Thống Lĩnh',
    cost: 4,
    traits: ['ti_hon', 'ho_phap', 'dau_si'],
    role: 'Hộ Pháp Hải Tặc (Mở Khóa)',
    hp: 1420, armor: 62, ad: 84, as: 0.85, range: 1, maxMana: 85, startMana: 35,
    color: '#10b981', accent: '#6ee7b7', avatar: '🏴‍☠️', sprite: 'assets/unlock_tihon.png', artPos: '50% 45%',
    unlockable: true,
    unlockHint: 'Kích hoạt hệ Tí Hon (3) & thắng 2 vòng đấu',
    starUpQuote: 'Lùn nhưng làm Thống Lĩnh cả biển!',
    skillName: 'Đại Pháo Hải Tặc Tí Hon',
    skillDesc: 'Nhận lá chắn (480/820/1600) và đập đất gây (280/450/980) ST phép + Choáng 1.4s!',
    skillType: 'mech_slam',
    skillPower: [280, 450, 980]
  },
  {
    id: 'unlock_gangster',
    name: 'Bà Trùm Tóc Cam',
    short: 'Tóc Cam',
    cost: 4,
    traits: ['gangster', 'bao_thu', 'doanh_nhan'],
    role: 'Carry Gangster (Mở Khóa)',
    hp: 960, armor: 38, ad: 96, as: 0.94, range: 2, maxMana: 75, startMana: 30,
    color: '#ea580c', accent: '#facc15', avatar: '🕶️', sprite: 'assets/unlock_gangster.png', artPos: '50% 42%',
    unlockable: true,
    unlockHint: 'Tích lũy ≥ 50 Vàng, hoặc kích hoạt Bạo Loạn (4) & thắng 2 vòng',
    starUpQuote: 'Mặt nạ lên, cả khu này quỳ xuống!',
    skillName: 'Bão Độc Phố Đêm',
    skillDesc: 'Xả sát thương diện rộng (360/580/1200) ST vật lý, Câm lặng 1.4s & +30% Tốc đánh!',
    skillType: 'rap_aoe',
    skillPower: [360, 580, 1200]
  },
  {
    id: 'unlock_wibu',
    name: 'Thần Tượng Isekai',
    short: 'Idol Isekai',
    cost: 5,
    traits: ['wibu', 'phu_thuy', 'gangster'],
    role: 'Huyền Thoại Ẩn (Mở Khóa)',
    hp: 1240, armor: 48, ad: 92, as: 0.98, range: 4, maxMana: 85, startMana: 45,
    color: '#ec4899', accent: '#fde047', avatar: '🕶️', sprite: 'assets/unlock_wibu.png', artPos: '50% 38%',
    unlockable: true,
    unlockHint: 'Đạt Cấp 9, HOẶC kích hoạt Wibu (7) & thắng 3 vòng đấu',
    starUpQuote: 'Sân khấu này thuộc về Isekai!',
    skillName: 'Thiên Hà Waifu Beam',
    skillDesc: 'Bắn tia laser tối thượng xuyên bản đồ gây (380/660/2300) ST phép & hồi 18% Máu đội!',
    skillType: 'laser_beam',
    skillPower: [380, 660, 2300]
  },
  {
    id: 'doanh_nhan_banh_te',
    name: 'Doanh Nhân Bánh Tẻ',
    short: 'Bánh Tẻ',
    cost: 3,
    traits: ['doanh_nhan', 'ky_yeu'],
    role: 'Đấu Sĩ / Tặng Tướng',
    hp: 920, armor: 38, ad: 72, as: 0.85, range: 1, maxMana: 75, startMana: 30,
    color: '#ca8a04', accent: '#fef08a', avatar: '🥟', sprite: 'assets/doanh_nhan_banh_te.png', artPos: '50% 42%',
    unlockable: true,
    unlockHint: 'Roll cửa hàng 4 lần trong giai đoạn 2.1 – 2.3 (từ lần 2 sẽ hiện thanh tiến trình!)',
    passive: 'banh_te_win_drop',
    starUpQuote: 'Làm hộp bánh tẻ chốt deal nào!',
    skillName: 'Chốt Đơn Bánh Tẻ',
    skillDesc: 'Nội tại: Thắng vòng đấu nhận 1 tướng lên hàng chờ (nếu đầy sẽ đổi thành Vàng!). Kỹ năng: Tạo khiên (260/420/680) & gây ST xung quanh.',
    skillType: 'handshake_heal',
    skillPower: [260, 420, 680]
  },

  // === 6 TƯỚNG KỶ YẾU ĐOÀN & ĐẾ CHẾ (TỪ 1G -> 5G + TƯỚNG ẨN) ===
  {
    id: 'ky_shh',
    name: 'Thần Dậu Duy Bính',
    short: 'Duy Bính',
    cost: 1,
    traits: ['ky_yeu', 'sat_thu', 'mom_chua'],
    role: 'Sát Thủ Câm Lặng',
    hp: 640, armor: 26, ad: 58, as: 0.85, range: 1, maxMana: 65, startMana: 25,
    color: '#0f172a', accent: '#c084fc', avatar: '🤫', sprite: 'assets/ky_shh.png', artPos: '50% 35%',
    backlineJump: true,
    starUpQuote: 'Suỵt... Thần Dậu Duy Bính đến rồi!',
    skillName: 'Mổ Câm Lặng (Dậu)',
    skillDesc: 'Đầy mana: Lướt bóng tím ra sau hàng sau địch, gây (175/275/460) ST & Câm lặng 1.6s!',
    skillType: 'strike_buff',
    skillPower: [175, 275, 460]
  },
  {
    id: 'ky_bong_hoa',
    name: 'Thiếu Gia Bàn Đầu',
    short: 'Thiếu Gia',
    cost: 2,
    traits: ['ky_yeu', 'doanh_nhan', 'wibu'],
    role: 'Hỗ Trợ Hồi Máu',
    hp: 710, armor: 30, ad: 50, as: 0.78, range: 3, maxMana: 70, startMana: 25,
    color: '#eab308', accent: '#fef08a', avatar: '🌹', sprite: 'assets/ky_left.png', artPos: '50% 38%',
    starUpQuote: 'Bông hoa này tặng cả đội!',
    skillName: 'Khoe Hoa Hồng Vàng',
    skillDesc: 'Tặng hoa hồng cho 2 đồng minh thấp máu nhất, hồi (190/310/520) Máu & +25% Tốc đánh!',
    skillType: 'love_meter',
    skillPower: [190, 310, 520]
  },
  {
    id: 'ky_kinh_can',
    name: 'Trùm Kính Cận',
    short: 'Kính Cận',
    cost: 3,
    traits: ['ky_yeu', 'doanh_nhan', 'phu_thuy'],
    role: 'Pháp Sư Xuyên Phá',
    hp: 780, armor: 30, ad: 60, as: 0.84, range: 3, maxMana: 75, startMana: 30,
    color: '#4f46e5', accent: '#38bdf8', avatar: '👓', sprite: 'assets/ky_center.png', artPos: '50% 38%',
    starUpQuote: 'Hất cằm một cái là bay màu!',
    skillName: 'Hất Cằm Phán Quyết',
    skillDesc: 'Bắn tia laser xanh-tím xuyên thẳng kẻ địch gây (290/460/840) ST phép & Choáng 0.8s!',
    skillType: 'laser_beam',
    skillPower: [290, 460, 840]
  },
  {
    id: 'ky_ok_boss',
    name: 'Đạo Sĩ Ấn Quyết',
    short: 'Ấn Quyết',
    cost: 3,
    traits: ['ky_yeu', 'gangster', 'phu_thuy'],
    role: 'Pháp Sư Khói Độc',
    hp: 840, armor: 34, ad: 62, as: 0.82, range: 2, maxMana: 70, startMana: 25,
    color: '#7c2d12', accent: '#a3e635', avatar: '👌', sprite: 'assets/ky_ok_boss.png', artPos: '50% 35%',
    starUpQuote: 'Kết ấn xong là xong phim!',
    skillName: 'Kết Ấn Đa Tầng',
    skillDesc: 'Tạo vùng khói độc axit rút (52/84/145) ST phép mỗi 0.5s trong 4.5s!',
    skillType: 'poison_zone',
    skillPower: [52, 84, 145]
  },
  {
    id: 'ky_dong_ho',
    name: 'Chủ Tịch Chốt Đơn',
    short: 'Chủ Tịch',
    cost: 4,
    traits: ['ky_yeu', 'doanh_nhan', 'dau_si'],
    role: 'Đấu Sĩ Vest Đen',
    hp: 1180, armor: 48, ad: 84, as: 0.86, range: 1, maxMana: 80, startMana: 30,
    color: '#1e293b', accent: '#fbbf24', avatar: '⌚', sprite: 'assets/ky_right.png', artPos: '50% 36%',
    passive: 'steal_gold',
    starUpQuote: 'Đồng hồ reo là tiền về!',
    skillName: 'Vung Đồng Hồ Vàng',
    skillDesc: 'Nội tại: 25% cướp +1 Vàng khi đánh (tối đa 2g/trận). Kỹ năng: Nện đất tạo vết nứt gây (280/450/920) ST & Choáng 1.2s!',
    skillType: 'mech_slam',
    skillPower: [280, 450, 920]
  },
  {
    id: 'ky_de_vuong',
    name: 'Tứ Hoàng Kỷ Yếu',
    short: 'Tứ Hoàng',
    cost: 5,
    traits: ['ky_yeu', 'doanh_nhan', 'gangster'],
    role: 'Huyền Thoại Ẩn 5 Vàng',
    hp: 1290, armor: 54, ad: 102, as: 0.96, range: 2, maxMana: 90, startMana: 40,
    color: '#991b1b', accent: '#fde047', avatar: '👟', sprite: 'assets/ky_de_vuong.png', artPos: '50% 35%',
    unlockable: true,
    unlockHint: 'Kích hoạt Kỷ Yếu Đoàn (4) & thắng 3 vòng đấu',
    starUpQuote: 'Áo vest vắt vai — cả sân quỳ xuống!',
    skillName: 'Đạp Đổ Sân Cỏ',
    skillDesc: 'Tung sóng xung kích hoàng kim toàn sân gây (390/660/2400) ST chuẩn, hồi 20% Máu đội & Choáng 1.2s!',
    skillType: 'heartbreak_nova',
    skillPower: [390, 660, 2400]
  },

  // === 6 TƯỚNG CYBERPUNK NEO-A4K26 (1G -> 5G + TƯỚNG ẨN) ===
  {
    id: 'cyber_hieu',
    name: 'Glitch-Runner Hiếu',
    short: 'Glitch Hiếu',
    cost: 1,
    traits: ['cyberpunk', 'cau_thu'],
    role: 'Đấu Sĩ Tốc Biến',
    hp: 690, armor: 30, ad: 54, as: 0.84, range: 1, maxMana: 65, startMana: 20,
    color: '#0ea5e9', accent: '#f43f5e', avatar: '⚡', sprite: 'assets/cyber_hieu.png', artPos: '50% 36%',
    starUpQuote: 'Bế anh đi, anh gánh hết!',
    skillName: 'Lướt Sóng Glitch',
    skillDesc: 'Tạo lá chắn Nano (200/320/480) và húc xuyên gây (140/220/360) ST vật lý!',
    skillType: 'scooter_dash',
    skillPower: [140, 220, 360]
  },
  {
    id: 'cyber_na',
    name: 'Zero-Code V7',
    short: 'Zero-Code',
    cost: 2,
    traits: ['cyberpunk', 'vien_kich'],
    role: 'Xạ Thủ Mã Vạch',
    hp: 620, armor: 24, ad: 64, as: 0.88, range: 4, maxMana: 70, startMana: 20,
    color: '#e2e8f0', accent: '#38bdf8', avatar: '🧬', sprite: 'assets/cyber_na.png', artPos: '50% 36%',
    starUpQuote: 'Quét mã vạch — xóa dữ liệu địch!',
    skillName: 'Đạn Quét Mã Vạch',
    skillDesc: 'Bắn quả cầu xung điện gây (200/320/520) ST diện rộng & nổ tia neon!',
    skillType: 'aoe_ball',
    skillPower: [200, 320, 520]
  },
  {
    id: 'cyber_hung',
    name: 'Crimson-Mech Hùng',
    short: 'Crimson Hùng',
    cost: 3,
    traits: ['cyberpunk', 'ho_phap', 'dau_si'],
    role: 'Hộ Pháp Hỏa Giáp',
    hp: 1080, armor: 52, ad: 72, as: 0.78, range: 1, maxMana: 85, startMana: 35,
    color: '#b91c1c', accent: '#fca5a5', avatar: '🤖', sprite: 'assets/cyber_hung.png', artPos: '50% 38%',
    starUpQuote: 'Giáp đỏ kích hoạt — không thể xuyên thủng!',
    skillName: 'Chấn Động Hỏa Giáp',
    skillDesc: 'Bung giáp đỏ và nện đất gây (260/420/760) ST diện rộng, Hất tung 1.2s!',
    skillType: 'mech_slam',
    skillPower: [260, 420, 760]
  },
  {
    id: 'cyber_manh',
    name: 'Kled Mạnh',
    short: 'Kled Mạnh',
    cost: 3,
    traits: ['cyberpunk', 'gangster', 'phu_thuy'],
    role: 'Pháp Sư Sóng Âm',
    hp: 760, armor: 30, ad: 64, as: 0.86, range: 3, maxMana: 70, startMana: 25,
    color: '#7c3aed', accent: '#c084fc', avatar: '🎧', sprite: 'assets/cyber_manh.png', artPos: '50% 38%',
    starUpQuote: 'Bật bass lên — cả sàn rung chuyển!',
    skillName: 'Sóng Bass Quá Tải',
    skillDesc: 'Phóng sóng âm neon diện rộng gây (270/440/780) ST phép & Câm lặng 1.4s!',
    skillType: 'rap_aoe',
    skillPower: [270, 440, 780]
  },
  {
    id: 'cyber_dung',
    name: 'Kuro Bút',
    short: 'Kuro Bút',
    cost: 4,
    traits: ['cyberpunk', 'wibu', 'sat_thu'],
    role: 'Sát Thủ Neon',
    hp: 890, armor: 36, ad: 88, as: 0.94, range: 1, maxMana: 70, startMana: 25,
    color: '#0284c7', accent: '#38bdf8', avatar: '💠', sprite: 'assets/cyber_dung.png', artPos: '46% 36%',
    backlineJump: true,
    starUpQuote: 'Tia neon lóe sáng — kết liễu trong bóng tối!',
    skillName: 'Trảm Ảnh Kuro-Neon',
    skillDesc: 'Đầy mana: Lướt bóng tím ra sau hàng sau địch, chém (320/520/1020) ST & +35% Tốc đánh!',
    skillType: 'strike_buff',
    skillPower: [320, 520, 1020]
  },
  {
    id: 'cyber_duc',
    name: 'Cross-Blade Đức',
    short: 'Cross Đức',
    cost: 5,
    traits: ['cyberpunk', 'doanh_nhan', 'phu_thuy'],
    role: 'Huyền Thoại Ẩn 5 Vàng',
    hp: 1240, armor: 50, ad: 98, as: 0.98, range: 4, maxMana: 85, startMana: 45,
    color: '#1e1b4b', accent: '#e0f2fe', avatar: '✝️', sprite: 'assets/cyber_duc.png', artPos: '50% 36%',
    unlockable: true,
    unlockHint: 'Kích hoạt Cyberpunk (4) & thắng 2 vòng đấu',
    starUpQuote: 'Thánh giá bạc phát sáng — phá vỡ mọi tường lửa!',
    skillName: 'Tia Phán Quyết Thánh Giá',
    skillDesc: 'Bắn tia laser điện từ xuyên toàn bàn cờ gây (390/660/2350) ST phép & Choáng 1.1s!',
    skillType: 'laser_beam',
    skillPower: [390, 660, 2350]
  }
];

const XP_TO_LEVEL = {
  2: 2,
  3: 6,
  4: 12,
  5: 24,
  6: 44,
  7: 72,
  8: 108,
  9: 152,
  10: 999
};

const SHOP_ODDS = {
  2: [100, 0, 0, 0, 0],
  3: [75, 25, 0, 0, 0],
  4: [55, 30, 15, 0, 0],
  5: [40, 35, 20, 5, 0],
  6: [28, 35, 25, 11, 1],
  7: [18, 30, 32, 16, 4],
  8: [12, 22, 32, 24, 10],
  9: [10, 15, 25, 34, 16],
  10: [5, 10, 20, 40, 25]
};

const BOT_NAMES = [
  'Thắng Báo Thủ',
  'Minh Mõm Chúa',
  'Long Sát Gái',
  'Dũng Cú Đêm',
  'Khánh Thủ Môn',
  'Huy Đa Cấp',
  'Tuấn Trùm Cuối'
];

// === TRANG BỊ (MẢNH ĐỒ + CÔNG THỨC + ĐỒ LỚN — ART SVG TỰ VẼ) ===
const ITEMS = {
  // 6 Mảnh đồ (rớt từ quái vòng đầu)
  kiembp: { id: 'kiembp', name: 'Lưỡi Kiếm Nhỏ', icon: '🗡️', img: 'assets/items/kiembp.svg', isComponent: true, desc: '+10 Sát thương (AD)', ad: 10 },
  gayphep: { id: 'gayphep', name: 'Cành Gậy Phép', icon: '🔮', img: 'assets/items/gayphep.svg', isComponent: true, desc: '+12 Sức mạnh Phép (AP)', ap: 12 },
  giapluoi: { id: 'giapluoi', name: 'Mảnh Giáp Sắt', icon: '🛡️', img: 'assets/items/giapluoi.svg', isComponent: true, desc: '+16 Giáp', armor: 16 },
  nuocmat: { id: 'nuocmat', name: 'Giọt Lệ Mana', icon: '💧', img: 'assets/items/nuocmat.svg', isComponent: true, desc: '+18 Mana khởi đầu', startMana: 18 },
  daimau: { id: 'daimau', name: 'Đai Sinh Lực', icon: '💚', img: 'assets/items/daimau.svg', isComponent: true, desc: '+130 Máu tối đa', hp: 130 },
  xeng: { id: 'xeng', name: 'Xẻng Vàng', icon: '✨', img: 'assets/items/xeng.svg', isComponent: true, desc: '+8 AP (Nguyên liệu ghép mọi Ấn Tộc/Hệ!)', ap: 8 },

  // 9 Trang bị lớn (ghép từ 2 mảnh hoặc rớt từ quái vòng sau!)
  vo_cuc: { id: 'vo_cuc', name: 'Đại Kiếm Hoàng Kim', icon: '⚔️', img: 'assets/items/vo_cuc.svg', desc: '+30 AD, +25% Chí mạng', ad: 30, crit: 0.25 },
  mu_phu_thuy: { id: 'mu_phu_thuy', name: 'Mũ Tinh Tú Tím', icon: '🪄', img: 'assets/items/mu_phu_thuy.svg', desc: '+45 AP, +18 Mana đầu trận', ap: 45, startMana: 18 },
  giap_mau: { id: 'giap_mau', name: 'Giáp Cổ Thụ', icon: '🛡️', img: 'assets/items/giap_mau.svg', desc: '+420 Máu tối đa, +18 Giáp', hp: 420, armor: 18 },
  cuong_dao: { id: 'cuong_dao', name: 'Đao Cuồng Lôi', icon: '⚡', img: 'assets/items/cuong_dao.svg', desc: '+30% Tốc đánh (+5% mỗi đòn)', as: 0.30, guinsoo: true },
  shojin: { id: 'shojin', name: 'Thương Ngọc Bích', icon: '💧', img: 'assets/items/shojin.svg', desc: '+22 AP, +6 Mana mỗi đòn đánh', ap: 22, bonusMana: 6 },
  huyet_kiem: { id: 'huyet_kiem', name: 'Huyết Nhận Đỏ', icon: '🩸', img: 'assets/items/huyet_kiem.svg', desc: '+24 AD, +24% Hút máu', ad: 24, vamp: 0.24 },
  giap_gai: { id: 'giap_gai', name: 'Giáp Gai Phản Đòn', icon: '🧱', img: 'assets/items/giap_gai.svg', desc: '+48 Giáp, +160 Máu, phản 30 ST', hp: 160, armor: 48 },
  ao_choang_bang: { id: 'ao_choang_bang', name: 'Áo Choàng Băng Lam', icon: '🧥', img: 'assets/items/ao_choang_bang.svg', desc: '+28 Giáp, +25 Mana đầu, +18 AP', armor: 28, startMana: 25, ap: 18 },
  quyen_truong_thien_than: { id: 'quyen_truong_thien_than', name: 'Quyền Trượng Thiên Thần', icon: '✨', img: 'assets/items/quyen_truong_thien_than.svg', desc: '+28 AP, +25 Mana đầu, +120 Máu', ap: 28, startMana: 25, hp: 120 },
  bua_xanh: { id: 'bua_xanh', name: 'Bùa Lam Vĩnh Cửu', icon: '🔷', img: 'assets/items/bua_xanh.svg', desc: '+45 Mana đầu, +22 AP, +6 Mana/đòn', startMana: 45, ap: 22, bonusMana: 6 },
  quyen_nang_phep: { id: 'quyen_nang_phep', name: 'Giáp Tinh Tú Pháp Thuật', icon: '🛡️', img: 'assets/items/quyen_nang_phep.svg', desc: '+24 AP, +24 Giáp, +140 Máu', ap: 24, armor: 24, hp: 140 },
  quy_thu_morello: { id: 'quy_thu_morello', name: 'Sách Hắc Hỏa', icon: '📕', img: 'assets/items/quy_thu_morello.svg', desc: '+28 AP, +240 Máu, +10% Tốc đánh', ap: 28, hp: 240, as: 0.10 },
  giap_tieu_than: { id: 'giap_tieu_than', name: 'Áo Choàng Bóng Đêm', icon: '🌑', img: 'assets/items/giap_tieu_than.svg', desc: '+24 AD, +28 Giáp, +12% Hút máu', ad: 24, armor: 28, vamp: 0.12 },
  loi_the_ho_ve: { id: 'loi_the_ho_ve', name: 'Trái Tim Bảo Hộ', icon: '💚', img: 'assets/items/loi_the_ho_ve.svg', desc: '+260 Máu, +28 Mana đầu, +18 Giáp', hp: 260, startMana: 28, armor: 18 },
  ao_choang_lua: { id: 'ao_choang_lua', name: 'Giáp Lửa Thái Dương', icon: '🔥', img: 'assets/items/ao_choang_lua.svg', desc: '+300 Máu, +32 Giáp, phản 30 ST', hp: 300, armor: 32 },

  // 6 Ấn Tộc/Hệ ghép từ Xẻng Vàng!
  an_wibu: { id: 'an_wibu', name: 'Ấn Anh Em Wibu', icon: '🌸', img: 'assets/items/an_wibu.svg', desc: '+20 AP, Tướng nhận thêm hệ Anh Em Wibu!', ap: 20, grantTrait: 'wibu' },
  an_gangster: { id: 'an_gangster', name: 'Ấn Bạo Loạn', icon: '🕶️', img: 'assets/items/an_gangster.svg', desc: '+18 AD, +15% Chí mạng, Tướng nhận thêm hệ Bạo Loạn!', ad: 18, crit: 0.15, grantTrait: 'gangster' },
  an_ti_hon: { id: 'an_ti_hon', name: 'Ấn Tí Hon', icon: '💎', img: 'assets/items/an_ti_hon.svg', desc: '+150 Máu, +10% Tốc đánh, Tướng nhận thêm hệ Tí Hon!', hp: 150, as: 0.10, grantTrait: 'ti_hon' },
  an_ho_phap: { id: 'an_ho_phap', name: 'Ấn Hộ Pháp', icon: '🛡️', img: 'assets/items/an_ho_phap.svg', desc: '+25 Giáp, +150 Máu, Tướng nhận thêm hệ Hộ Pháp!', armor: 25, hp: 150, grantTrait: 'ho_phap' },
  an_phu_thuy: { id: 'an_phu_thuy', name: 'Ấn Phù Thủy', icon: '🔮', img: 'assets/items/an_phu_thuy.svg', desc: '+20 Mana đầu, +18 AP, Tướng nhận thêm hệ Phù Thủy!', startMana: 20, ap: 18, grantTrait: 'phu_thuy' },
  an_cau_thu: { id: 'an_cau_thu', name: 'Ấn Sân Cỏ', icon: '⚽', img: 'assets/items/an_cau_thu.svg', desc: '+25% Tốc đánh, +14 AD, Tướng nhận thêm hệ Sân Cỏ!', as: 0.25, ad: 14, grantTrait: 'cau_thu' },

  // 10 Ấn Tộc/Hệ rớt từ quái vòng muộn (PvE X.7 / Boss!)
  an_cyberpunk: { id: 'an_cyberpunk', name: 'Ấn Cyberpunk', icon: '⚡', img: 'assets/items/an_cyberpunk.svg', isLootEmblem: true, desc: '+20% TĐ, +20 AP, Tướng nhận thêm hệ Cyberpunk!', as: 0.20, ap: 20, grantTrait: 'cyberpunk' },
  an_phun_lua: { id: 'an_phun_lua', name: 'Ấn Saiyan', icon: '🔥', img: 'assets/items/an_phun_lua.svg', isLootEmblem: true, desc: '+20 AP, +18 AD, Tướng nhận thêm hệ Saiyan!', ap: 20, ad: 18, grantTrait: 'phun_lua' },
  an_ky_yeu: { id: 'an_ky_yeu', name: 'Ấn Kỷ Yếu Đoàn', icon: '📸', img: 'assets/items/an_ky_yeu.svg', isLootEmblem: true, desc: '+180 Máu, +18 Giáp, Tướng nhận thêm hệ Kỷ Yếu Đoàn!', hp: 180, armor: 18, grantTrait: 'ky_yeu' },
  an_doanh_nhan: { id: 'an_doanh_nhan', name: 'Ấn Đế Chế', icon: '💼', img: 'assets/items/an_doanh_nhan.svg', isLootEmblem: true, desc: '+160 Máu, +15 AD, Tướng nhận thêm hệ Đế Chế!', hp: 160, ad: 15, grantTrait: 'doanh_nhan' },
  an_sat_thu: { id: 'an_sat_thu', name: 'Ấn Sát Thủ', icon: '🗡️', img: 'assets/items/an_sat_thu.svg', isLootEmblem: true, desc: '+18 AD, +20% Chí mạng, Tướng nhận thêm hệ Sát Thủ!', ad: 18, crit: 0.20, grantTrait: 'sat_thu' },
  an_dau_si: { id: 'an_dau_si', name: 'Ấn Đấu Sĩ', icon: '🥊', img: 'assets/items/an_dau_si.svg', isLootEmblem: true, desc: '+240 Máu, +12 AD, Tướng nhận thêm hệ Đấu Sĩ!', hp: 240, ad: 12, grantTrait: 'dau_si' },
  an_vien_kich: { id: 'an_vien_kich', name: 'Ấn Thiện Xạ', icon: '🏹', img: 'assets/items/an_vien_kich.svg', isLootEmblem: true, desc: '+20% TĐ, +16 AD, Tướng nhận thêm hệ Thiện Xạ!', as: 0.20, ad: 16, grantTrait: 'vien_kich' },
  an_bao_thu: { id: 'an_bao_thu', name: 'Ấn Báo Thủ', icon: '💣', img: 'assets/items/an_bao_thu.svg', isLootEmblem: true, desc: '+180 Máu, +18 AP, Tướng nhận thêm hệ Báo Thủ!', hp: 180, ap: 18, grantTrait: 'bao_thu' },
  an_cu_dem: { id: 'an_cu_dem', name: 'Ấn Cú Đêm', icon: '🦉', img: 'assets/items/an_cu_dem.svg', isLootEmblem: true, desc: '+20% TĐ, +18 Mana đầu, Tướng nhận thêm hệ Cú Đêm!', as: 0.20, startMana: 18, grantTrait: 'cu_dem' },
  an_mom_chua: { id: 'an_mom_chua', name: 'Ấn Mõm Chúa', icon: '📢', img: 'assets/items/an_mom_chua.svg', isLootEmblem: true, desc: '+160 Máu, +16 AP, Tướng nhận thêm hệ Mõm Chúa!', hp: 160, ap: 16, grantTrait: 'mom_chua' },

  // Dụng cụ tháo đồ (tặng mỗi 3 vòng giao tranh PvP!)
  gang_thao_do: { id: 'gang_thao_do', name: 'Găng Tháo Đồ', icon: '🧤', img: 'assets/items/gang_thao_do.svg', desc: 'Dùng lên tướng để tháo toàn bộ trang bị trả về kho (Tiêu hao 1 lần).', isRemover: true }
};

const COMPONENT_KEYS = ['kiembp', 'gayphep', 'giapluoi', 'nuocmat', 'daimau', 'xeng'];
const COMPLETED_KEYS = ['vo_cuc', 'mu_phu_thuy', 'giap_mau', 'cuong_dao', 'shojin', 'huyet_kiem', 'giap_gai', 'ao_choang_bang', 'quyen_truong_thien_than', 'bua_xanh', 'quyen_nang_phep', 'quy_thu_morello', 'giap_tieu_than', 'loi_the_ho_ve', 'ao_choang_lua', 'an_wibu', 'an_gangster', 'an_ti_hon', 'an_ho_phap', 'an_phu_thuy', 'an_cau_thu'];
const EMBLEM_KEYS = ['an_wibu', 'an_gangster', 'an_ti_hon', 'an_ho_phap', 'an_phu_thuy', 'an_cau_thu', 'an_cyberpunk', 'an_phun_lua', 'an_ky_yeu', 'an_doanh_nhan', 'an_sat_thu', 'an_dau_si', 'an_vien_kich', 'an_bao_thu', 'an_cu_dem', 'an_mom_chua'];

const ITEM_RECIPES = [
  // Kiếm
  { a: 'kiembp', b: 'kiembp', result: 'vo_cuc' },
  { a: 'kiembp', b: 'gayphep', result: 'cuong_dao' },
  { a: 'kiembp', b: 'giapluoi', result: 'giap_tieu_than' },
  { a: 'kiembp', b: 'nuocmat', result: 'shojin' },
  { a: 'kiembp', b: 'daimau', result: 'huyet_kiem' },
  // Gậy Phép
  { a: 'gayphep', b: 'gayphep', result: 'mu_phu_thuy' },
  { a: 'gayphep', b: 'giapluoi', result: 'quyen_nang_phep' },
  { a: 'gayphep', b: 'nuocmat', result: 'quyen_truong_thien_than' },
  { a: 'gayphep', b: 'daimau', result: 'quy_thu_morello' },
  // Giáp Sắt
  { a: 'giapluoi', b: 'giapluoi', result: 'giap_gai' },
  { a: 'giapluoi', b: 'nuocmat', result: 'ao_choang_bang' },
  { a: 'giapluoi', b: 'daimau', result: 'ao_choang_lua' },
  // Nước Mắt
  { a: 'nuocmat', b: 'nuocmat', result: 'bua_xanh' },
  { a: 'nuocmat', b: 'daimau', result: 'loi_the_ho_ve' },
  // Đai Máu
  { a: 'daimau', b: 'daimau', result: 'giap_mau' },
  // Xẻng Vàng (6 Ấn)
  { a: 'xeng', b: 'gayphep', result: 'an_wibu' },
  { a: 'xeng', b: 'kiembp', result: 'an_gangster' },
  { a: 'xeng', b: 'daimau', result: 'an_ti_hon' },
  { a: 'xeng', b: 'giapluoi', result: 'an_ho_phap' },
  { a: 'xeng', b: 'nuocmat', result: 'an_phu_thuy' },
  { a: 'xeng', b: 'xeng', result: 'an_cau_thu' }
];

function getBestItems(def) {
  if (def.range === 1 && def.hp >= 740) {
    return ['giap_mau', 'giap_gai', 'huyet_kiem', 'vo_cuc', 'cuong_dao', 'an_wibu'];
  }
  if (def.range === 1) {
    return ['vo_cuc', 'huyet_kiem', 'cuong_dao', 'giap_mau', 'giap_gai', 'an_wibu'];
  }
  if (def.ad >= 80 && (def.traits.includes('cau_thu') || def.traits.includes('vien_kich'))) {
    return ['cuong_dao', 'vo_cuc', 'huyet_kiem', 'shojin', 'mu_phu_thuy', 'an_wibu'];
  }
  return ['shojin', 'mu_phu_thuy', 'an_wibu', 'cuong_dao', 'vo_cuc', 'giap_mau'];
}

// === LÕI CÔNG NGHỆ (42 AUGMENTS TFT: 14 BẠC / 14 VÀNG / 14 KIM CƯƠNG — HIỆU QUẢ CỰC MẠNH!) ===
const AUGMENTS = {
  silver: [
    { id: 's_gold', tier: 'silver', tag: 'KINH TẾ', name: 'Đổ Xăng Vừa Đủ', icon: '🪙', desc: 'Nhận ngay +10 Vàng để xoay bài đầu trận.' },
    { id: 's_hp', tier: 'silver', tag: 'CHIẾN ĐẤU', name: 'Tập Gym Cơ Bản', icon: '💪', desc: 'Toàn bộ tướng của bạn nhận +180 Máu tối đa.' },
    { id: 's_as', tier: 'silver', tag: 'CHIẾN ĐẤU', name: 'Uống Trà Sữa', icon: '🧋', desc: 'Toàn đội nhận +18% Tốc đánh.' },
    { id: 's_wibu', tier: 'silver', tag: 'ẤN TỘC', name: 'Hội Wibu Tập Sự', icon: '🌸', desc: 'Nhận 1 Ấn Anh Em Wibu và 1 Hùng Ngủ Gật.' },
    { id: 's_items', tier: 'silver', tag: 'TRANG BỊ', name: 'Túi Đồ Nghề', icon: '🎒', desc: 'Nhận 1 Mảnh Giáp Sắt, 1 Giọt Lệ Mana và 1 Găng Tháo Đồ.' },
    { id: 's_stand', tier: 'silver', tag: 'THEO HỆ', name: 'Đoàn Kết I', icon: '🔗', desc: 'Mỗi Tộc/Hệ đang kích hoạt tăng +10 AD & +10 AP cho toàn đội!' },
    { id: 's_team_hp', tier: 'silver', tag: 'THEO HỆ', name: 'Đa Hệ Bền Bỉ I', icon: '🛡️', desc: 'Mỗi Tộc/Hệ đang kích hoạt tăng +80 Máu tối đa cho toàn đội!' },
    { id: 's_vamp_trait', tier: 'silver', tag: 'THEO HỆ', name: 'Hút Máu Đa Hệ', icon: '🩸', desc: 'Mỗi Tộc/Hệ đang kích hoạt tăng +3.5% Hút máu toàn đội!' },
    { id: 's_solo', tier: 'silver', tag: 'DỊ BIỆT', name: 'Dị Biệt I', icon: '🐺', desc: 'Tướng KHÔNG kích hoạt Tộc/Hệ nào nhận +300 Máu & +30% Tốc đánh!' },
    { id: 's_start_mana', tier: 'silver', tag: 'CHIẾN ĐẤU', name: 'Nạp Đầy Pin', icon: '🔋', desc: 'Toàn đội khởi đầu giao tranh với +30 Mana.' },
    { id: 's_component', tier: 'silver', tag: 'TRANG BỊ', name: 'Túi Mảnh Khởi Nghiệp', icon: '🧩', desc: 'Nhận ngẫu nhiên 2 Mảnh trang bị và +4 Vàng.' },
    { id: 's_reroll_pack', tier: 'silver', tag: 'KINH TẾ', name: 'Quỹ Roll Đầu Game', icon: '🎲', desc: 'Nhận +10 Vàng ngay & tướng 1–2 vàng nhận +22% Tốc đánh!' },
    { id: 's_armor', tier: 'silver', tag: 'CHIẾN ĐẤU', name: 'Tường Thép Cơ Bản', icon: '🧱', desc: 'Toàn đội nhận +32 Giáp suốt giao tranh.' },
    { id: 's_execute', tier: 'silver', tag: 'CHIẾN ĐẤU', name: 'Kết Liễu Nhanh I', icon: '🗡️', desc: 'Mọi đòn đánh & kỹ năng kết liễu ngay địch dưới 12% Máu!' }
  ],
  gold: [
    { id: 'g_rich', tier: 'gold', tag: 'KINH TẾ', name: 'Bao Trà Đá', icon: '🍻', desc: 'Nhận ngay +18 Vàng và +20% Tốc đánh toàn đội!' },
    { id: 'g_dmg', tier: 'gold', tag: 'CHIẾN ĐẤU', name: 'Đấm Bốc Hạng Nặng', icon: '🥊', desc: 'Toàn đội nhận +28 Sát thương (AD) và +28 Phép (AP)!' },
    { id: 'g_shield', tier: 'gold', tag: 'CHIẾN ĐẤU', name: 'Bảo Kê Kỷ Yếu', icon: '📸', desc: 'Đầu trận toàn đội nhận +360 Lá chắn!' },
    { id: 'g_heal', tier: 'gold', tag: 'CHIẾN ĐẤU', name: 'Hút Máu Dị Giới', icon: '🩸', desc: 'Toàn đội nhận +20% Hút máu toàn phần!' },
    { id: 'g_duoc', tier: 'gold', tag: 'CHIẾN ĐẤU', name: 'Triệu Hồi Ok Man', icon: '💗', desc: 'Nhận ngay 1 Được Cute 2 sao và +10 Vàng!' },
    { id: 'g_stand', tier: 'gold', tag: 'THEO HỆ', name: 'Đoàn Kết II', icon: '⚔️', desc: 'Mỗi Tộc/Hệ đang kích hoạt tăng +22 AD & +22 AP toàn đội!' },
    { id: 'g_fortress', tier: 'gold', tag: 'THEO HỆ', name: 'Pháo Đài Đa Hệ', icon: '🏰', desc: 'Mỗi Tộc/Hệ đang kích hoạt tăng +150 Máu & +14 Giáp toàn đội!' },
    { id: 'g_solo', tier: 'gold', tag: 'DỊ BIỆT', name: 'Dị Biệt II', icon: '🥷', desc: 'Tướng KHÔNG kích hoạt Tộc/Hệ nào nhận +550 Máu & +50% Tốc đánh!' },
    { id: 'g_xp_rush', tier: 'gold', tag: 'CẤP ĐỘ', name: 'Học Bá Tăng Tốc', icon: '📚', desc: 'Nhận ngay +24 XP & tự động +4 XP mỗi đầu vòng mới!' },
    { id: 'g_cyber_pack', tier: 'gold', tag: 'TRANG BỊ', name: 'Gói Đặc Vụ Neon', icon: '⚡', desc: 'Nhận 1 Crimson-Mech Hùng 2★, 1 Giáp Cổ Thụ & +6 Vàng!' },
    { id: 'g_titan', tier: 'gold', tag: 'CHIẾN ĐẤU', name: 'Người Khổng Lồ', icon: '🗿', desc: 'Toàn đội nhận +420 Máu tối đa & +30 Giáp!' },
    { id: 'g_execute', tier: 'gold', tag: 'CHIẾN ĐẤU', name: 'Tử Thần Sân Cỏ', icon: '💀', desc: 'Kết liễu ngay lập tức kẻ địch có Máu dưới 22%!' },
    { id: 'g_econ_interest', tier: 'gold', tag: 'KINH TẾ', name: 'Lãi Kép Thượng Hạng', icon: '💰', desc: 'Nhận ngay +14 Vàng & tự động +3 Vàng mỗi đầu vòng mới!' },
    { id: 'g_cyber_emblem', tier: 'gold', tag: 'ẤN TỘC', name: 'Chiếc Rương Ấn Tộc', icon: '🏅', desc: 'Nhận ngẫu nhiên 1 Ấn Tộc/Hệ và +12 Vàng!' }
  ],
  prismatic: [
    { id: 'p_crown', tier: 'prismatic', tag: 'ẤN TỘC', name: 'Vương Miện Wibu', icon: '👑', desc: '+1 mốc Anh Em Wibu vĩnh viễn, nhận 1 Ấn Wibu & +10 Vàng!' },
    { id: 'p_slot', tier: 'prismatic', tag: 'CẤP ĐỘ', name: 'Thần Tài Gõ Cửa', icon: '💎', desc: 'Tăng +1 giới hạn đội hình trên sân & nhận ngay +22 Vàng!' },
    { id: 'p_nova', tier: 'prismatic', tag: 'CHIẾN ĐẤU', name: 'Siêu Tân Tinh', icon: '🌟', desc: 'Toàn đội +45% Tốc đánh, +45 AP và +22% Hút máu!' },
    { id: 'p_items', tier: 'prismatic', tag: 'TRANG BỊ', name: 'Kho Báu Hoàng Gia', icon: '🏆', desc: 'Nhận Đại Kiếm Hoàng Kim, Mũ Tinh Tú Tím, Giáp Cổ Thụ & +14 Vàng!' },
    { id: 'p_stand', tier: 'prismatic', tag: 'THEO HỆ', name: 'Đoàn Kết III', icon: '✨', desc: 'Mỗi Tộc/Hệ đang kích hoạt tăng +36 AD, +36 AP & +12% TĐ toàn đội!' },
    { id: 'p_omni_trait', tier: 'prismatic', tag: 'THEO HỆ', name: 'Thần Binh Bách Tộc', icon: '🐉', desc: 'Mỗi Tộc/Hệ đang kích hoạt tăng +240 Máu, +22 Giáp & +5% Hút máu!' },
    { id: 'p_solo', tier: 'prismatic', tag: 'DỊ BIỆT', name: 'Độc Cô Cầu Bại', icon: '🔥', desc: 'Tướng KHÔNG kích hoạt Tộc/Hệ nào nhận +950 Máu, +80% TĐ & +60 AD!' },
    { id: 'p_crit', tier: 'prismatic', tag: 'CHIẾN ĐẤU', name: 'Chí Mạng Tuyệt Đối', icon: '🎯', desc: 'Toàn đội nhận +50% Tỉ lệ Chí mạng & +45 AD!' },
    { id: 'p_mana_storm', tier: 'prismatic', tag: 'CHIẾN ĐẤU', name: 'Bão Năng Lượng', icon: '🌀', desc: 'Toàn đội +65 Mana đầu trận & +14 Mana mỗi đòn đánh!' },
    { id: 'p_xp_king', tier: 'prismatic', tag: 'CẤP ĐỘ', name: 'Đại Học Thần Tốc', icon: '🚀', desc: 'Nhận ngay +48 XP, +18 Vàng & tự động +6 XP mỗi đầu vòng mới!' },
    { id: 'p_god_emblem', tier: 'prismatic', tag: 'ẤN TỘC', name: 'Kho Ấn Tối Thượng', icon: '🔮', desc: 'Nhận ngẫu nhiên 2 Ấn Tộc/Hệ, 1 Găng Tháo Đồ & +18 Vàng!' },
    { id: 'p_immortal', tier: 'prismatic', tag: 'CHIẾN ĐẤU', name: 'Bất Tử Chiến Thần', icon: '🪽', desc: 'Lần đầu máu < 25%, tướng nhận +1,200 Khiên & Bất tử 2.6s!' },
    { id: 'p_triple_stat', tier: 'prismatic', tag: 'CHIẾN ĐẤU', name: 'Hoàng Kim Toàn Diện', icon: '⚡', desc: 'Toàn đội nhận +520 Máu, +42 AD, +42 AP & +36 Giáp!' },
    { id: 'p_golden_egg', tier: 'prismatic', tag: 'KINH TẾ', name: 'Đại Gia Khởi Nghiệp', icon: '🤑', desc: 'Nhận ngay +48 Vàng & tự động +4 Vàng mỗi đầu vòng mới!' }
  ]
};

// === QUÁI VẬT PVE ===
const MONSTERS = [
  { id: 'mob_linh', name: 'Lính Đánh Thuê', short: 'Lính Quái', cost: 1, traits: [], role: 'Quái PvE', hp: 380, armor: 15, ad: 28, as: 0.65, range: 1, maxMana: 100, startMana: 0, color: '#475569', accent: '#94a3b8', avatar: '👾', skillName: 'Cào Nhẹ', skillDesc: 'Quái đánh thường', skillType: 'nuke_single', skillPower: [40, 40, 40] },
  { id: 'mob_soi', name: 'Sói Hoang Lào Cai', short: 'Sói Đói', cost: 2, traits: [], role: 'Quái PvE', hp: 560, armor: 22, ad: 42, as: 0.85, range: 1, maxMana: 100, startMana: 0, color: '#78350f', accent: '#fbbf24', avatar: '🐺', skillName: 'Cắn Xé', skillDesc: 'Quái đánh thường', skillType: 'nuke_single', skillPower: [60, 60, 60] },
  { id: 'mob_rong', name: 'Rồng Khoai Tây', short: 'Boss Quái', cost: 4, traits: [], role: 'Boss PvE', hp: 1350, armor: 38, ad: 68, as: 0.8, range: 2, maxMana: 80, startMana: 20, color: '#991b1b', accent: '#f97316', avatar: '🐉', skillName: 'Khạc Lửa Quái', skillDesc: 'Gây ST diện rộng', skillType: 'aoe_ball', skillPower: [140, 140, 140] }
];
