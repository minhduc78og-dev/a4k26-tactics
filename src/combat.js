// COMBAT ENGINE — HỘI ANH EM TACTICS

class CombatEngine {
  constructor(playerUnits, enemyUnits, playerTraits, enemyTraits, playerGold, hexToPixel, playerAugments = [], enemyAugments = []) {
    this.hexToPixel = hexToPixel;
    this.playerAugments = playerAugments;
    this.enemyAugments = enemyAugments;
    this.entities = [];
    this.projectiles = [];
    this.beams = [];
    this.zones = [];
    this.effects = [];
    this.floatingTexts = [];
    this.finished = false;
    this.winner = null; // 'player' | 'enemy'
    this.elapsed = 0;
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.waifuTimerP = 0;
    this.waifuTimerE = 0;
    this.gemTimerP = 0;
    this.gemTimerE = 0;
    this.neonTimerP = 0;
    this.neonTimerE = 0;
    this.stolenGold = 0;

    this.pTraits = playerTraits;
    this.eTraits = enemyTraits;

    playerUnits.forEach(u => this.entities.push(this.createEntity(u, 'player', playerTraits, playerGold)));
    enemyUnits.forEach(u => this.entities.push(this.createEntity(u, 'enemy', enemyTraits, 15)));

    // Mom Chua armor shred + Vua Lao Cai team vamp/AP!
    ['player', 'enemy'].forEach(t => {
      const tTraits = t === 'player' ? playerTraits : enemyTraits;
      if (tTraits.mom_chua >= 2) {
        const shred = tTraits.mom_chua >= 3 ? 0.42 : 0.22;
        this.entities.forEach(e => {
          if (e.team !== t) e.armor = Math.round(e.armor * (1 - shred));
        });
      }
      if (tTraits.vua_lao_cai >= 1) {
        this.entities.forEach(e => {
          if (e.team === t) {
            e.vamp += 0.15;
            if (e.def.traits.includes('wibu')) e.ap += 30;
          }
        });
      }
    });

    // Assassins no longer jump immediately at combat start — they blink into the backline when casting their FULL-MANA skill!
  }

  createEntity(unit, team, traits, gold) {
    const def = CHAMPIONS.find(c => c.id === unit.defId) || MONSTERS.find(m => m.id === unit.defId);
    const is5g3s = def.cost === 5 && unit.stars === 3;
    const starMult = is5g3s ? 4.2 : (unit.stars === 1 ? 1 : unit.stars === 2 ? 1.65 : 2.6);
    // Always mirror online enemy players' boards (rows 4..7) onto the top purple side (rows 0..3)!
    const spawnRow = (team === 'enemy' && unit.row >= 4) ? (7 - unit.row) : unit.row;
    const spawnCol = (team === 'enemy' && unit.row >= 4) ? (6 - unit.col) : unit.col;
    const pos = this.hexToPixel(spawnRow, spawnCol);

    const pveScale = unit.pveScale || 1;
    let maxHp = Math.round(def.hp * starMult * pveScale);
    let ad = Math.round(def.ad * starMult * (1 + (pveScale - 1) * 0.72));
    let ap = 100; // base 100% spell power
    let armor = def.armor + (unit.pveScale ? Math.round((unit.pveScale - 1) * 28) : 0);
    let as = def.as * (unit.pveScale ? (1 + Math.min(0.65, (unit.pveScale - 1) * 0.25)) : 1);
    let crit = 0.1;
    let vamp = 0;
    let dodge = 0;
    let bonusMana = 0;
    let shield = 0;
    let startMana = def.startMana;
    let augStartMana = 0; // Mana granted by Augments is NEVER capped/nerfed!
    let hasGuinsoo = false;
    let hasBramble = false;

    // Apply equipped items
    (unit.items || []).forEach(itemId => {
      const it = ITEMS[itemId];
      if (!it) return;
      if (it.hp) maxHp += it.hp;
      if (it.ad) ad += it.ad;
      if (it.ap) ap += it.ap;
      if (it.armor) armor += it.armor;
      if (it.as) as *= (1 + it.as);
      if (it.crit) crit += it.crit;
      if (it.vamp) vamp += it.vamp;
      if (it.startMana) startMana += it.startMana;
      if (it.bonusMana) bonusMana += it.bonusMana;
      if (it.guinsoo) hasGuinsoo = true;
      if (itemId === 'giap_gai') hasBramble = true;
    });

    // Apply Augments for both player and bots (including TFT trait-scaling & Built Different!)
    const augs = team === 'player' ? this.playerAugments : this.enemyAugments;
    const activeTraitCount = Object.keys(TRAITS).reduce((n, tid) => {
      return n + ((traits[tid] || 0) >= TRAITS[tid].milestones[0] ? 1 : 0);
    }, 0);
    const unitHasActiveTrait = (def.traits || []).some(tid => {
      return TRAITS[tid] && (traits[tid] || 0) >= TRAITS[tid].milestones[0];
    });

    // Silver augments
    if (augs.includes('s_hp')) maxHp += 180;
    if (augs.includes('s_as')) as *= 1.18;
    if (augs.includes('s_armor')) armor += 32;
    if (augs.includes('s_reroll_pack') && def.cost <= 2) as *= 1.22;
    if (augs.includes('s_start_mana')) augStartMana += 30;
    if (augs.includes('s_stand')) { ad += activeTraitCount * 10; ap += activeTraitCount * 10; }
    if (augs.includes('s_team_hp')) { maxHp += activeTraitCount * 80; }
    if (augs.includes('s_vamp_trait')) { vamp += activeTraitCount * 0.035; }
    if (augs.includes('s_solo') && !unitHasActiveTrait) { maxHp += 300; as *= 1.30; }

    // Gold augments (game-defining spikes!)
    if (augs.includes('g_rich')) as *= 1.20;
    if (augs.includes('g_dmg')) { ad += 28; ap += 28; }
    if (augs.includes('g_shield')) shield += 360;
    if (augs.includes('g_heal')) vamp += 0.20;
    if (augs.includes('g_titan')) { maxHp += 420; armor += 30; }
    if (augs.includes('g_stand')) { ad += activeTraitCount * 22; ap += activeTraitCount * 22; }
    if (augs.includes('g_fortress')) { maxHp += activeTraitCount * 150; armor += activeTraitCount * 14; }
    if (augs.includes('g_solo') && !unitHasActiveTrait) { maxHp += 550; as *= 1.50; }

    // Prismatic augments (match-winning power!)
    if (augs.includes('p_nova')) { as *= 1.45; ap += 45; vamp += 0.22; }
    if (augs.includes('p_triple_stat')) { maxHp += 520; ad += 42; ap += 42; armor += 36; }
    if (augs.includes('p_stand')) {
      ad += activeTraitCount * 36;
      ap += activeTraitCount * 36;
      as *= (1 + activeTraitCount * 0.12);
    }
    if (augs.includes('p_omni_trait')) {
      maxHp += activeTraitCount * 240;
      armor += activeTraitCount * 22;
      vamp += activeTraitCount * 0.05;
    }
    if (augs.includes('p_solo') && !unitHasActiveTrait) { maxHp += 950; as *= 1.80; ad += 60; }
    if (augs.includes('p_crit')) { crit += 0.50; ad += 45; }
    if (augs.includes('p_mana_storm')) { augStartMana += 65; bonusMana += 14; }

    // Passives on spawn
    if (def.passive === 'duoc_dodge_15') dodge += 0.15;
    if (def.passive === 'gemini_dodge_mana') dodge += 0.25;

    // Apply trait bonuses
    if (traits.phu_thuy >= 2) {
      const m = traits.phu_thuy >= 6 ? 6 : traits.phu_thuy >= 4 ? 4 : 2;
      ap += TRAITS.phu_thuy.effects[m].teamAp;
      bonusMana += TRAITS.phu_thuy.effects[m].bonusMana;
    }
    if (traits.ky_yeu >= 2) {
      const m = traits.ky_yeu >= 10 ? 10 : traits.ky_yeu >= 7 ? 7 : traits.ky_yeu >= 4 ? 4 : 2;
      shield += TRAITS.ky_yeu.effects[m].teamShield;
      if (m >= 7) as *= 1.3;
    }
    if (traits.cyberpunk >= 2) {
      const m = traits.cyberpunk >= 6 ? 6 : traits.cyberpunk >= 4 ? 4 : 2;
      const eff = TRAITS.cyberpunk.effects[m];
      shield += eff.teamShield;
      if (def.traits.includes('cyberpunk')) {
        as *= (1 + eff.as);
        ap += eff.ap;
      }
    }
    if (def.traits.includes('wibu') && traits.wibu >= 3) {
      const m = traits.wibu >= 10 ? 10 : traits.wibu >= 7 ? 7 : traits.wibu >= 5 ? 5 : 3;
      ap += TRAITS.wibu.effects[m].ap;
      vamp += TRAITS.wibu.effects[m].vamp;
      if (m >= 10) as *= 1.6;
      else if (m >= 5) as *= 1.15;
    }
    if (def.traits.includes('doanh_nhan') && traits.doanh_nhan >= 2) {
      const m = traits.doanh_nhan >= 4 ? 4 : 2;
      maxHp += gold * TRAITS.doanh_nhan.effects[m].hpPerGold;
      if (m >= 4) ad += gold;
    }
    if (def.traits.includes('gangster') && traits.gangster >= 2) {
      const m = traits.gangster >= 6 ? 6 : traits.gangster >= 4 ? 4 : 2;
      ad += TRAITS.gangster.effects[m].ad;
      crit += TRAITS.gangster.effects[m].crit;
    }
    if (def.traits.includes('cau_thu') && traits.cau_thu >= 2) {
      const m = traits.cau_thu >= 4 ? 4 : 2;
      as *= (1 + TRAITS.cau_thu.effects[m].as);
    }
    if (def.traits.includes('ti_hon') && traits.ti_hon >= 2) {
      const m = traits.ti_hon >= 4 ? 4 : traits.ti_hon >= 3 ? 3 : 2;
      dodge += TRAITS.ti_hon.effects[m].dodge;
      as *= (1 + TRAITS.ti_hon.effects[m].as);
    }
    if (def.traits.includes('ho_phap') && traits.ho_phap >= 2) {
      const m = traits.ho_phap >= 6 ? 6 : traits.ho_phap >= 4 ? 4 : 2;
      maxHp += TRAITS.ho_phap.effects[m].hp;
      armor += TRAITS.ho_phap.effects[m].armor;
    }
    if (def.traits.includes('sat_thu') && traits.sat_thu >= 2) {
      const m = traits.sat_thu >= 4 ? 4 : 2;
      crit += TRAITS.sat_thu.effects[m].crit;
      ad += TRAITS.sat_thu.effects[m].ad;
    }
    if (def.traits.includes('alien') && traits.alien >= 1) {
      maxHp += TRAITS.alien.effects[1].hp;
      armor += TRAITS.alien.effects[1].armor;
      ap += TRAITS.alien.effects[1].ap;
      vamp += TRAITS.alien.effects[1].vamp;
    }
    if (traits.dau_si >= 2) {
      const m = traits.dau_si >= 4 ? 4 : 2;
      const isDauSi = def.traits.includes('dau_si');
      maxHp += TRAITS.dau_si.effects[m].teamHp * (isDauSi ? 2 : 1);
      if (isDauSi) ad += TRAITS.dau_si.effects[m].ad;
    }

    let range = def.range;
    let dmgMult = 1;
    if (def.traits.includes('vien_kich') && traits.vien_kich >= 2) {
      const m = traits.vien_kich >= 4 ? 4 : 2;
      range += TRAITS.vien_kich.effects[m].range;
      dmgMult += TRAITS.vien_kich.effects[m].dmgPct;
    }

    return {
      uid: unit.uid + '_' + team,
      def,
      team,
      stars: unit.stars,
      x: pos.x,
      y: pos.y,
      hp: maxHp,
      maxHp,
      shield,
      mana: Math.min(def.maxMana, (def.cost === 5 ? Math.min(Math.round(def.maxMana * 0.5), startMana) : startMana) + augStartMana),
      maxMana: def.maxMana,
      ad,
      ap,
      armor,
      as,
      crit,
      vamp,
      dodge,
      bonusMana,
      hasGuinsoo,
      hasBramble,
      dmgMult,
      cuDemWoke: false,
      geminiShieldTimer: 0,
      rangePx: range === 1 ? 58 : range * 78,
      attackCooldown: 0.2 + Math.random() * 0.2,
      attackCount: 0,
      stunTimer: 0,
      invulnTimer: 0,
      burnTimer: 0,
      burnDmg: 0,
      rampTimer: 0,
      mckTimer: 0,
      silenceTimer: 0,
      rageUsed: false,
      lastStandUsed: false,
      tauntTarget: null,
      tauntTimer: 0,
      alive: true,
      scaleAnim: 1,
      hitFlash: 0,
      lungeX: 0,
      lungeY: 0,
      jumpTimer: 0,
      jumpDuration: 0.55,
      jumpStartX: 0,
      jumpStartY: 0,
      jumpEndX: 0,
      jumpEndY: 0,
      jumpHeight: 0,
      items: unit.items || [],
      damageDealt: 0
    };
  }

  update(dt) {
    if (this.finished) return;
    this.elapsed += dt;
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);

    // Update entities visual timers
    for (const ent of this.entities) {
      if (ent.hitFlash > 0) ent.hitFlash = Math.max(0, ent.hitFlash - dt * 5);
      ent.lungeX *= Math.pow(0.001, dt);
      ent.lungeY *= Math.pow(0.001, dt);
    }

    // Wibu 7 / 10 Domain Expansion: Waifu Laser!
    if (this.pTraits.wibu >= 7) {
      this.waifuTimerP += dt;
      const rate = this.pTraits.wibu >= 10 ? 0.38 : 1.15;
      if (this.waifuTimerP >= rate) {
        this.waifuTimerP = 0;
        this.fireWaifuLaser('player', this.pTraits.wibu >= 10 ? 320 : 165);
      }
    }
    if (this.eTraits.wibu >= 7) {
      this.waifuTimerE += dt;
      const rate = this.eTraits.wibu >= 10 ? 0.38 : 1.15;
      if (this.waifuTimerE >= rate) {
        this.waifuTimerE = 0;
        this.fireWaifuLaser('enemy', this.eTraits.wibu >= 10 ? 320 : 165);
      }
    }

    // Ti Hon 4: Gemini Gem Beam!
    if (this.pTraits.ti_hon >= 4) {
      this.gemTimerP += dt;
      if (this.gemTimerP >= 1.8) {
        this.gemTimerP = 0;
        this.fireGemBeam('player');
      }
    }
    if (this.eTraits.ti_hon >= 4) {
      this.gemTimerE += dt;
      if (this.gemTimerE >= 1.8) {
        this.gemTimerE = 0;
        this.fireGemBeam('enemy');
      }
    }

    // Cyberpunk 6: Neon Overload Beam!
    if (this.pTraits.cyberpunk >= 6) {
      this.neonTimerP += dt;
      if (this.neonTimerP >= 1.55) {
        this.neonTimerP = 0;
        this.fireNeonBeam('player');
      }
    }
    if (this.eTraits.cyberpunk >= 6) {
      this.neonTimerE += dt;
      if (this.neonTimerE >= 1.55) {
        this.neonTimerE = 0;
        this.fireNeonBeam('enemy');
      }
    }

    // Update entities
    for (const ent of this.entities) {
      if (!ent.alive) continue;
      if (ent.scaleAnim > 1) ent.scaleAnim = Math.max(1, ent.scaleAnim - dt * 1.5);
      if (ent.invulnTimer > 0) ent.invulnTimer -= dt;

      // Animate Backline Jump arc
      if (ent.jumpTimer > 0) {
        ent.jumpTimer = Math.max(0, ent.jumpTimer - dt);
        const p = 1 - ent.jumpTimer / ent.jumpDuration;
        ent.x = ent.jumpStartX + (ent.jumpEndX - ent.jumpStartX) * p;
        ent.y = ent.jumpStartY + (ent.jumpEndY - ent.jumpStartY) * p;
        ent.jumpHeight = Math.sin(p * Math.PI) * 58;
        if (ent.jumpTimer === 0) {
          ent.jumpHeight = 0;
          this.addEffect('ring', ent.x, ent.y, 46, '#e2e8f0', 0.25);
        }
        continue;
      }

      // Cu Dem trait: wake up after 8s!
      const eTraits = ent.team === 'player' ? this.pTraits : this.eTraits;
      if (ent.def.traits.includes('cu_dem') && eTraits.cu_dem >= 2 && !ent.cuDemWoke && this.elapsed >= 8) {
        ent.cuDemWoke = true;
        const m = eTraits.cu_dem >= 4 ? 4 : 2;
        ent.as *= (1 + TRAITS.cu_dem.effects[m].lateAs);
        if (m >= 4) ent.ap += 20;
        this.addFloat(ent.x, ent.y - 30, '🦉 TỈNH NGỦ!', '#f472b6');
      }

      // Doc Ton Gemini trait: 250 shield every 4s!
      if (ent.def.traits.includes('than_gemini') && eTraits.than_gemini >= 1) {
        ent.geminiShieldTimer += dt;
        if (ent.geminiShieldTimer >= 4) {
          ent.geminiShieldTimer = 0;
          ent.shield += 250;
          this.addFloat(ent.x, ent.y - 28, '🌟 +250 KHIÊN', '#6ee7b7');
        }
      }

      // Saiyan (4-champ trait): Transform every 5s (instant at 4!)
      if (ent.def.traits.includes('phun_lua') && eTraits.phun_lua >= 2) {
        const m = eTraits.phun_lua >= 4 ? 4 : eTraits.phun_lua >= 3 ? 3 : 2;
        const eff = TRAITS.phun_lua.effects[m];
        if (!ent.phunLuaTimer) ent.phunLuaTimer = eff.instantAscend ? 5 : 0;
        ent.phunLuaTimer += dt;
        if (ent.phunLuaTimer >= 5) {
          ent.phunLuaTimer = 0;
          const healAmt = Math.round(ent.maxHp * eff.ascendHeal);
          ent.hp = Math.min(ent.maxHp, ent.hp + healAmt);
          ent.as *= (1 + eff.ascendAs * 0.5);
          ent.ap += eff.ascendAp;
          if (eff.instantAscend) ent.shield += 300;
          this.addFloat(ent.x, ent.y - 34, '🔥 SIÊU SAIYAN!', '#fde047');
        }
      }
      // Red Bull ramp passive
      if (ent.def.passive === 'redbull_ramp') {
        ent.rampTimer += dt;
        if (ent.rampTimer >= 1) {
          ent.rampTimer = 0;
          ent.as = Math.min(3.5, ent.as * 1.08);
        }
      }

      // Burn DoT
      if (ent.burnTimer > 0) {
        ent.burnTimer -= dt;
        ent.hp -= ent.burnDmg * dt;
        if (ent.hp <= 0) this.dealDamage(null, ent, 1, 'true', false);
      }

      // MCK passive: +5 mana/sec
      if (ent.def.passive === 'mck_mana') {
        ent.mckTimer += dt;
        if (ent.mckTimer >= 1) {
          ent.mckTimer = 0;
          ent.mana = Math.min(ent.maxMana, ent.mana + 5);
        }
      }
      if (ent.silenceTimer > 0) ent.silenceTimer -= dt;

      // Lao Cai rage passive (<50% HP)
      if (ent.def.passive === 'lao_cai_rage' && !ent.rageUsed && ent.hp <= ent.maxHp * 0.5) {
        ent.rageUsed = true;
        ent.as *= 1.25;
        this.addFloat(ent.x, ent.y - 26, '💔 NHỚ LÀO CAI!', '#f472b6');
      }
      if (ent.tauntTimer > 0) {
        ent.tauntTimer -= dt;
        if (ent.tauntTimer <= 0) ent.tauntTarget = null;
      }
      if (ent.stunTimer > 0) {
        ent.stunTimer -= dt;
        continue;
      }

      const target = this.findTarget(ent);
      if (!target) continue;

      const dx = target.x - ent.x;
      const dy = target.y - ent.y;
      const dist = Math.hypot(dx, dy);

      if (dist > ent.rangePx) {
        const speed = ent.def.traits.includes('cau_thu') ? 105 : 82;
        ent.x += (dx / dist) * speed * dt;
        ent.y += (dy / dist) * speed * dt;
      } else {
        ent.attackCooldown -= dt;
        if (ent.attackCooldown <= 0) {
          ent.attackCooldown = 1 / ent.as;
          if (ent.mana >= ent.maxMana) {
            this.castSkill(ent, target);
          } else {
            this.basicAttack(ent, target);
          }
        }
      }
    }

    // Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.t += dt * 4.5;
      if (p.t >= 1) {
        if (p.onHit) p.onHit();
        this.projectiles.splice(i, 1);
      }
    }

    // Update persistent AoE Zones (poison & heal)
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      z.life -= dt;
      z.tickTimer -= dt;
      if (z.tickTimer <= 0) {
        z.tickTimer = 0.5;
        if (z.kind === 'poison') {
          for (const e of this.entities) {
            if (e.alive && e.team !== z.team && Math.hypot(e.x - z.x, e.y - z.y) <= z.radius) {
              this.dealDamage(z.owner, e, z.power, 'magic', false);
              this.addFloat(e.x, e.y - 22, '☠️', '#84cc16');
            }
          }
        } else if (z.kind === 'heal') {
          for (const a of this.entities) {
            if (a.alive && a.team === z.team && Math.hypot(a.x - z.x, a.y - z.y) <= z.radius) {
              a.hp = Math.min(a.maxHp, a.hp + Math.round(z.power));
              this.addFloat(a.x, a.y - 22, `+${Math.round(z.power)} 💚`, '#4ade80');
            }
          }
        }
      }
      if (z.life <= 0) this.zones.splice(i, 1);
    }

    // Update beams
    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life -= dt;
      if (this.beams[i].life <= 0) this.beams.splice(i, 1);
    }

    // Update visual effects
    for (let i = this.effects.length - 1; i >= 0; i--) {
      this.effects[i].life -= dt;
      if (this.effects[i].life <= 0) this.effects.splice(i, 1);
    }

    // Update floating texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 28 * dt;
      ft.life -= dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    // Check win/loss or 60s timeout (both teams lose!)
    const pAlive = this.entities.some(e => e.alive && e.team === 'player');
    const eAlive = this.entities.some(e => e.alive && e.team === 'enemy');
    if (!pAlive || !eAlive) {
      this.finished = true;
      this.winner = pAlive ? 'player' : 'enemy';
    } else if (this.elapsed >= 60) {
      this.finished = true;
      this.winner = 'draw_loss';
    }
  }

  fireWaifuLaser(team, dmg = 165) {
    const enemies = this.entities.filter(e => e.alive && e.team !== team);
    if (!enemies.length) return;
    const target = enemies[Math.floor(Math.random() * enemies.length)];
    const startX = 480;
    const startY = team === 'player' ? 495 : 35;
    this.projectiles.push({
      x1: startX, y1: startY, target, color: '#f472b6', radius: 8, t: 0,
      onHit: () => {
        if (target.alive) this.dealDamage(null, target, dmg, 'magic', true);
      }
    });
    this.addFloat(startX, startY, dmg >= 300 ? '🌸 10 WIBU BEAM!' : '🌸 WAIFU BEAM!', '#f472b6');
  }

  fireGemBeam(team) {
    const enemies = this.entities.filter(e => e.alive && e.team !== team);
    if (!enemies.length) return;
    const target = enemies[Math.floor(Math.random() * enemies.length)];
    const startX = 120;
    const startY = team === 'player' ? 420 : 80;
    this.projectiles.push({
      x1: startX, y1: startY, target, color: '#34d399', radius: 7, t: 0,
      onHit: () => {
        if (target.alive) this.dealDamage(null, target, 150, 'magic', true);
      }
    });
    this.addFloat(startX, startY, '💎 GEMINI BEAM!', '#34d399');
  }

  fireNeonBeam(team) {
    const enemies = this.entities.filter(e => e.alive && e.team !== team);
    if (!enemies.length) return;
    const target = enemies[Math.floor(Math.random() * enemies.length)];
    const startX = 480;
    const startY = team === 'player' ? 470 : 45;
    this.beams.push({ x1: startX, y1: startY, x2: target.x, y2: target.y, color: '#22d3ee', width: 12, life: 0.32, maxLife: 0.32 });
    this.beams.push({ x1: startX, y1: startY, x2: target.x, y2: target.y, color: '#a855f7', width: 6, life: 0.32, maxLife: 0.32 });
    this.dealDamage(null, target, 195, 'magic', true);
    this.addEffect('ring', target.x, target.y, 44, '#22d3ee', 0.28);
    this.addFloat(target.x, target.y - 26, '⚡ NEON!', '#22d3ee');
    if (window.AudioSFX) AudioSFX.laser();
  }

  findTarget(ent) {
    if (ent.tauntTarget && ent.tauntTarget.alive) return ent.tauntTarget;
    let best = null;
    let bestDist = Infinity;
    for (const other of this.entities) {
      if (!other.alive || other.team === ent.team) continue;
      const d = Math.hypot(other.x - ent.x, other.y - ent.y);
      if (d < bestDist) {
        bestDist = d;
        best = other;
      }
    }
    return best;
  }

  basicAttack(ent, target) {
    ent.attackCount++;
    if (ent.hasGuinsoo) {
      ent.as = Math.min(4.0, ent.as * 1.05);
      this.addEffect('ring', ent.x, ent.y, 26, '#facc15', 0.22);
    }
    if (ent.silenceTimer <= 0) {
      ent.mana = Math.min(ent.maxMana, ent.mana + 10 + ent.bonusMana);
    }
    // Soft, weapon-matched basic attack sound!
    if (ent.def.id === 'anime_6' || (ent.def.traits && ent.def.traits.includes('vien_kich') && !ent.def.traits.includes('phu_thuy'))) {
      AudioSFX.slingshot();
    } else if (ent.def.traits && ent.def.traits.includes('phu_thuy')) {
      AudioSFX.magic();
    } else if (ent.def.traits && ent.def.traits.includes('sat_thu')) {
      AudioSFX.slash();
    } else if (ent.def.range === 1) {
      AudioSFX.punch();
    } else {
      AudioSFX.hit();
    }

    // Dung Bat Tay passive: 25% steal 1 gold (max 2 per battle)
    if (ent.team === 'player' && ent.def.passive === 'steal_gold' && this.stolenGold < 2 && Math.random() < 0.25) {
      this.stolenGold++;
      if (typeof state !== 'undefined') state.gold += 1;
      AudioSFX.coin();
      this.addFloat(ent.x, ent.y - 28, '+1🪙 CHỐT KÈO!', '#fbbf24');
    }

    const isCrit = (ent.def.passive === 'yamal_crit' && (ent.attackCount % 3 === 0)) || Math.random() < ent.crit;
    const dmg = Math.round(ent.ad * (isCrit ? 1.65 : 1));

    // Cau Thu 4th attack soccer kick!
    const traits = ent.team === 'player' ? this.pTraits : this.eTraits;
    const isCauThuKick = ent.def.traits.includes('cau_thu') && traits.cau_thu >= 2 && ent.attackCount % 4 === 0;

    // Character-specific projectile icon
    let projIcon = null;
    let curve = 0;
    if (ent.def.id === 'nguyenanh_iquefe' || isCauThuKick) { projIcon = '⚽'; curve = -38; }
    else if (ent.def.id === 'nguyenanh_catmu') projIcon = '🥔';
    else if (ent.def.id === 'duoc_tha_thinh') projIcon = '💗';
    else if (ent.def.id === 'dung_ngo_nhan') projIcon = '💔';
    else if (ent.def.id === 'duoc_phun_lua') projIcon = '🔥';
    else if (ent.def.id === 'duoc_gemini' || ent.def.id === 'dung_thang_lam') projIcon = '💎';

    if (ent.def.range === 1) {
      // Melee lunge toward target
      const dist = Math.hypot(target.x - ent.x, target.y - ent.y) || 1;
      ent.lungeX = ((target.x - ent.x) / dist) * 14;
      ent.lungeY = ((target.y - ent.y) / dist) * 14;
      this.dealDamage(ent, target, dmg, 'physical', isCrit, true);
      if (ent.def.passive === 'wibu_true_dmg' && target.alive) {
        this.dealDamage(ent, target, Math.round(dmg * 0.25), 'true', false);
      }
      if (isCauThuKick) this.triggerSoccerKick(ent, target, traits);
    } else {
      this.projectiles.push({
        x1: ent.x, y1: ent.y, target, color: isCauThuKick ? '#22c55e' : ent.def.accent,
        radius: isCauThuKick ? 7 : 4.5, icon: projIcon, curve, t: 0,
        onHit: () => {
          if (!target.alive) return;
          this.dealDamage(ent, target, dmg, 'physical', isCrit, true);
          if (ent.def.passive === 'wibu_true_dmg' && target.alive) {
            this.dealDamage(ent, target, Math.round(dmg * 0.25), 'true', false);
          }
          if (isCauThuKick) this.triggerSoccerKick(ent, target, traits);
        }
      });
    }
  }

  triggerSoccerKick(ent, target, traits) {
    const m = traits.cau_thu >= 4 ? 4 : 2;
    const bonus = TRAITS.cau_thu.effects[m].kickDmg;
    this.addEffect('ring', target.x, target.y, 55, '#22c55e', 0.35);
    this.addFloat(target.x, target.y - 25, '⚽ SÚT XOÁY!', '#4ade80');
    for (const e of this.entities) {
      if (e.alive && e.team !== ent.team && Math.hypot(e.x - target.x, e.y - target.y) <= 75) {
        this.dealDamage(ent, e, bonus, 'physical', false);
      }
    }
  }

  castFiveStarGodUlt(ent) {
    const id = ent.def.id;
    const color = ent.def.color || '#a855f7';
    const accent = ent.def.accent || '#fde047';
    const enemies = this.entities.filter(e => e.alive && e.team !== ent.team);
    const allies = this.entities.filter(e => e.alive && e.team === ent.team);

    this.triggerShake(0.58, 13);
    if (window.AudioSFX) {
      AudioSFX.slam();
      AudioSFX.laser();
    }
    if (window.triggerJuice) window.triggerJuice(ent.x, ent.y, accent, 34, 12, true);
    this.addFloat(ent.x, ent.y - 46, `👑 ${ent.def.skillName.toUpperCase()}!`, accent);

    if (id === 'duoc_gemini') {
      // 1. BLACK HOLE VORTEX: pulls ALL enemies into the arena center, then detonates emerald supernova + heal zone!
      const cx = 480, cy = 260;
      this.addEffect('ring', cx, cy, 240, '#34d399', 0.8);
      this.addEffect('ring', cx, cy, 120, '#6ee7b7', 0.65);
      this.zones.push({ kind: 'heal', team: ent.team, owner: ent, x: cx, y: cy, radius: 220, power: 260, life: 5.5, tickTimer: 0.1 });
      for (const e of enemies) {
        e.jumpStartX = e.x; e.jumpStartY = e.y;
        e.jumpEndX = cx + (Math.random() - 0.5) * 44;
        e.jumpEndY = cy + (Math.random() - 0.5) * 34;
        e.jumpDuration = 0.38; e.jumpTimer = 0.38;
        this.beams.push({ x1: e.x, y1: e.y, x2: cx, y2: cy, color: '#34d399', width: 10, life: 0.48, maxLife: 0.48 });
        e.stunTimer = Math.max(e.stunTimer, 2.8);
        e.shield = 0;
        this.dealDamage(ent, e, 8500, 'true', true);
        this.addFloat(cx, cy - 26, '🌀 HỐ ĐEN 8500!', '#6ee7b7');
      }
      for (const a of allies) { a.hp = a.maxHp; a.shield += 1000; }
    } else if (id === 'dung_thang_lam') {
      // 2. IMMORTAL EMPEROR: turns ALL allies INVULNERABLE 4s + rains golden heartbreak meteors!
      for (const a of allies) {
        a.invulnTimer = Math.max(a.invulnTimer, 4.0);
        a.hp = a.maxHp;
        a.shield += 1600;
        this.addEffect('ring', a.x, a.y, 58, '#fde047', 0.65);
        this.addFloat(a.x, a.y - 34, '👑 BẤT TỬ 4s!', '#fde047');
      }
      this.addEffect('ring', ent.x, ent.y, 280, '#fbbf24', 0.72);
      for (const e of enemies) {
        this.beams.push({ x1: e.x, y1: 10, x2: e.x, y2: e.y, color: '#fde047', width: 28, life: 0.55, maxLife: 0.55 });
        this.addEffect('ring', e.x, e.y, 92, '#f59e0b', 0.5);
        e.shield = 0;
        this.dealDamage(ent, e, 7500, 'true', true);
        this.addFloat(e.x, e.y - 28, '☄️ 7500!', '#fde047');
      }
    } else if (id === 'anime_12') {
      // 3. MALEVOLENT SHRINE: 16 criss-crossing crimson slash lines engulfing the arena!
      this.addEffect('ring', 480, 260, 290, '#e11d48', 0.75);
      for (let i = 0; i < 16; i++) {
        const y1 = 40 + (i * 28) % 440;
        const y2 = 460 - y1;
        this.beams.push({ x1: 180, y1, x2: 780, y2, color: i % 2 === 0 ? '#f43f5e' : '#0f172a', width: i % 2 === 0 ? 11 : 6, life: 0.48, maxLife: 0.48 });
      }
      for (const e of enemies) {
        e.shield = 0;
        if (e.hp / e.maxHp <= 0.65) {
          this.dealDamage(ent, e, 9999, 'true', true);
          this.addFloat(e.x, e.y - 30, '🩸 TRẢM TỬ!', '#fb7185');
        } else {
          this.dealDamage(ent, e, 9000, 'true', true);
          this.addFloat(e.x, e.y - 30, '⚔️ 9000!', '#fda4af');
        }
      }
    } else if (id === 'khac_3') {
      // 4. SOLAR FLARE SAIYAN: giant blazing beam + 3 burning lava zones across enemy side!
      const targets = enemies.slice(0, 3);
      targets.forEach(t => {
        this.zones.push({ kind: 'poison', team: ent.team, owner: ent, x: t.x, y: t.y, radius: 130, power: 600, life: 4.5, tickTimer: 0.1 });
        this.addEffect('ring', t.x, t.y, 130, '#f97316', 0.6);
      });
      this.beams.push({ x1: ent.x, y1: ent.y, x2: 480, y2: ent.team === 'player' ? 40 : 480, color: '#fb923c', width: 58, life: 0.65, maxLife: 0.65 });
      this.beams.push({ x1: ent.x, y1: ent.y, x2: 480, y2: ent.team === 'player' ? 40 : 480, color: '#fef08a', width: 26, life: 0.65, maxLife: 0.65 });
      for (const e of enemies) {
        e.burnTimer = 5; e.burnDmg = 1200;
        e.shield = 0;
        this.dealDamage(ent, e, 8000, 'true', true);
        this.addFloat(e.x, e.y - 28, '🔥 8000!', '#fef08a');
      }
    } else if (id === 'unlock_wibu') {
      // 5. ISEKAI STAGE: pink charm freeze + rainbow Waifu rain + +50% AS & +2000 shield to allies!
      for (const a of allies) {
        a.hp = a.maxHp; a.shield += 2000; a.as = Math.min(4.0, a.as * 1.5);
        this.addEffect('ring', a.x, a.y, 52, '#f472b6', 0.5);
      }
      const rainbow = ['#f472b6', '#c084fc', '#38bdf8', '#fde047'];
      enemies.forEach((e, idx) => {
        const col = rainbow[idx % rainbow.length];
        this.beams.push({ x1: 480, y1: 15, x2: e.x, y2: e.y, color: col, width: 22, life: 0.6, maxLife: 0.6 });
        this.addEffect('ring', e.x, e.y, 78, col, 0.45);
        e.stunTimer = Math.max(e.stunTimer, 3.0);
        e.shield = 0;
        this.dealDamage(ent, e, 8500, 'true', true);
        this.addFloat(e.x, e.y - 30, '💖 MÊ HOẶC 8500!', col);
      });
    } else if (id === 'ky_de_vuong') {
      // 6. IMPERIAL KNOCKUP: launches EVERY enemy sky-high, then slams golden shockwaves!
      this.addEffect('ring', ent.x, ent.y, 270, '#fde047', 0.72);
      for (const e of enemies) {
        e.jumpStartX = e.x; e.jumpStartY = e.y;
        e.jumpEndX = e.x; e.jumpEndY = e.y;
        e.jumpDuration = 0.75; e.jumpTimer = 0.75;
        e.stunTimer = Math.max(e.stunTimer, 2.8);
        e.shield = 0;
        this.addEffect('ring', e.x, e.y, 90, '#eab308', 0.55);
        this.dealDamage(ent, e, 8800, 'true', true);
        this.addFloat(e.x, e.y - 34, '👟 TRẤN ÁP 8800!', '#fde047');
      }
      for (const a of allies) { a.hp = a.maxHp; a.shield += 1200; }
    } else {
      // 7. CYBER DUC (Zero-Day Cross Grid) + default fallback: giant cyan-violet CROSS laser grid!
      this.beams.push({ x1: 160, y1: 260, x2: 800, y2: 260, color: '#22d3ee', width: 34, life: 0.62, maxLife: 0.62 });
      this.beams.push({ x1: 480, y1: 15, x2: 480, y2: 505, color: '#a855f7', width: 34, life: 0.62, maxLife: 0.62 });
      this.beams.push({ x1: 160, y1: 260, x2: 800, y2: 260, color: '#fff', width: 12, life: 0.62, maxLife: 0.62 });
      this.beams.push({ x1: 480, y1: 15, x2: 480, y2: 505, color: '#fff', width: 12, life: 0.62, maxLife: 0.62 });
      this.addEffect('ring', 480, 260, 230, '#22d3ee', 0.65);
      for (const e of enemies) {
        e.silenceTimer = Math.max(e.silenceTimer, 3.0);
        e.stunTimer = Math.max(e.stunTimer, 2.5);
        e.shield = 0;
        this.dealDamage(ent, e, 9200, 'true', true);
        this.addFloat(e.x, e.y - 30, '✝️ ZERO-DAY 9200!', '#22d3ee');
      }
      for (const a of allies) { a.hp = a.maxHp; a.shield += 1500; }
    }
  }

  castSkill(ent, target) {
    ent.mana = 0;
    ent.scaleAnim = 1.3;

    // Trigger dramatic 5-Gold 3-Star Cutscene + Catastrophic Board-Wiping God Ultimate!
    if (ent.def.cost === 5 && ent.stars === 3) {
      if (!ent.cutscenePlayed && typeof window.playCutscene === 'function') {
        ent.cutscenePlayed = true;
        window.playCutscene(ent.def);
      }
      this.castFiveStarGodUlt(ent);
      return;
    }

    const power = ent.def.skillPower[ent.stars - 1] * (ent.ap / 100);
    const type = ent.def.skillType;

    // Assassin Shadow Blink Skill: When full mana hits, blink behind the farthest enemy carry with a purple shadow!
    if (ent.def.backlineJump) {
      const enemies = this.entities.filter(e => e.alive && e.team !== ent.team);
      if (enemies.length > 0) {
        enemies.sort((a, b) => Math.hypot(b.x - ent.x, b.y - ent.y) - Math.hypot(a.x - ent.x, a.y - ent.y));
        const backTarget = enemies[0];
        const oldX = ent.x, oldY = ent.y;
        const offsetY = ent.team === 'player' ? -34 : 34;
        ent.x = Math.max(200, Math.min(760, backTarget.x + (Math.random() - 0.5) * 24));
        ent.y = Math.max(60, Math.min(460, backTarget.y + offsetY));
        target = backTarget;
        ent.tauntTarget = null;
        if (window.triggerShadowBlink) window.triggerShadowBlink(oldX, oldY, ent.x, ent.y);
        this.addFloat(ent.x, ent.y - 30, '🟣 LƯỚT BÓNG!', '#c084fc');
        AudioSFX.teleport();
      }
    }

    this.addFloat(ent.x, ent.y - 34, ent.def.skillName.toUpperCase() + '!', '#fde047');

    // Distinct pleasant SFX per skill type
    if (type === 'laser_beam') { AudioSFX.laser(); if (window.triggerJuice) window.triggerJuice(ent.x, ent.y, '#38bdf8', 18, 5, true); }
    else if (type === 'poison_zone') { AudioSFX.poison(); if (window.triggerJuice) window.triggerJuice(target.x, target.y, '#84cc16', 14, 0, true); }
    else if (type === 'heal_zone' || type === 'heal_ally' || type === 'love_meter') { AudioSFX.healZone(); if (window.triggerJuice) window.triggerJuice(ent.x, ent.y, '#4ade80', 14, 0, true); }
    else if (type === 'mech_slam' || type === 'heartbreak_nova' || type === 'headbutt_stun' || type === 'gemini_nova') { AudioSFX.slam(); if (window.triggerJuice) window.triggerJuice(ent.x, ent.y, ent.def.accent || '#fde047', 24, 7.5, true); }
    else if (type === 'strike_buff' || type === 'nuke_single') { AudioSFX.slash(); if (window.triggerJuice) window.triggerJuice(target.x, target.y, '#f43f5e', 14, 3.5, true); }
    else if (type === 'iquefe_curve' || type === 'aoe_ball' || type === 'redbull_rush') { AudioSFX.kick(); if (window.triggerJuice) window.triggerJuice(target.x, target.y, '#fbbf24', 15, 4, true); }
    else if (type === 'fire_breath') { AudioSFX.fire(); if (window.triggerJuice) window.triggerJuice(target.x, target.y, '#f97316', 20, 5, true); }
    else if (type === 'rap_aoe') { AudioSFX.rap(); if (window.triggerJuice) window.triggerJuice(ent.x, ent.y, '#e879f9', 18, 4.5, true); }
    else { AudioSFX.skill(); if (window.triggerJuice) window.triggerJuice(ent.x, ent.y, ent.def.color || '#a78bfa', 10, 0, false); }

    // Ok Man passive: allies gain mana when teammates cast!
    for (const ally of this.entities) {
      if (ally.alive && ally.team === ent.team && ally.uid !== ent.uid && ally.def.passive === 'ok_man_mana') {
        ally.mana = Math.min(ally.maxMana, ally.mana + 6);
        this.addFloat(ally.x, ally.y - 26, '👌 +6 Mana', '#f9a8d4');
      }
    }

    if (type === 'shield_stun') {
      ent.shield += power;
      AudioSFX.shield();
      if (ent.def.id === 'anime_7') {
        // ONLY Naofumi gets the iconic giant hexagonal Energy Shield Pop!
        if (window.triggerShieldPop) window.triggerShieldPop(ent.x, ent.y, '#34d399');
      } else {
        // Hùng Ngủ Gật: concentric pastel-blue snoring soundwaves + floating Zzz!
        if (window.triggerUniqueFx) window.triggerUniqueFx('sleep_wave', ent.x, ent.y, '#93c5fd');
        this.addFloat(ent.x - 18, ent.y - 44, '💤 Zzz...', '#93c5fd');
      }
      this.addEffect('ring', ent.x, ent.y, 85, '#60a5fa', 0.45);
      for (const e of this.entities) {
        if (e.alive && e.team !== ent.team && Math.hypot(e.x - ent.x, e.y - ent.y) <= 95) {
          e.stunTimer = Math.max(e.stunTimer, 1.2);
          this.addFloat(e.x, e.y - 20, '💫 CHOÁNG', '#93c5fd');
        }
      }
    } else if (type === 'taunt_spin') {
      ent.armor += 18;
      // Trùm Vest Đen: spinning pink ribbon whirlwind + handbag!
      if (window.triggerUniqueFx) window.triggerUniqueFx('pink_bag_spin', ent.x, ent.y, '#f472b6');
      this.addEffect('ring', ent.x, ent.y, 95, '#f472b6', 0.45);
      this.addFloat(ent.x + 24, ent.y - 10, '👜', '#f472b6');
      for (const e of this.entities) {
        if (e.alive && e.team !== ent.team && Math.hypot(e.x - ent.x, e.y - ent.y) <= 105) {
          this.dealDamage(ent, e, power, 'magic', false);
          if (e.def.passive !== 'npc_face') {
            e.tauntTarget = ent;
            e.tauntTimer = 2.5;
          }
        }
      }
    } else if (type === 'mech_slam') {
      ent.shield += ent.stars === 1 ? 450 : ent.stars === 2 ? 800 : 1600;
      // Mecha Khổng Lồ: seismic cracks + electric cyan/violet charge arcs!
      if (window.triggerUniqueFx) window.triggerUniqueFx('mech_cracks', ent.x, ent.y, '#22d3ee');
      ent.jumpHeight = 26;
      setTimeout(() => { ent.jumpHeight = 0; }, 140);
      const slamDmg = power + ent.maxHp * 0.12;
      this.triggerShake(0.3, 7);
      this.addEffect('ring', ent.x, ent.y, 130, '#a855f7', 0.55);
      this.addEffect('ring', ent.x, ent.y, 85, '#22d3ee', 0.4);
      for (const e of this.entities) {
        if (e.alive && e.team !== ent.team && Math.hypot(e.x - ent.x, e.y - ent.y) <= 125) {
          this.dealDamage(ent, e, slamDmg, 'magic', true);
          e.stunTimer = Math.max(e.stunTimer, 1.4);
        }
      }
    } else if (type === 'nuke_single') {
      this.projectiles.push({
        x1: ent.x, y1: ent.y, target, color: ent.def.accent, radius: 9, t: 0,
        onHit: () => {
          if (target.alive) {
            this.dealDamage(ent, target, power, 'magic', true);
            this.addEffect('ring', target.x, target.y, 45, ent.def.accent, 0.3);
          }
        }
      });
    } else if (type === 'strike_buff') {
      this.dealDamage(ent, target, power, 'physical', true);
      ent.as *= 1.35;
      this.addEffect('ring', ent.x, ent.y, 45, '#ef4444', 0.3);
    } else if (type === 'heal_ally') {
      const allies = this.entities.filter(a => a.alive && a.team === ent.team);
      allies.sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp));
      const hurt = allies[0];
      if (hurt) {
        hurt.hp = Math.min(hurt.maxHp, hurt.hp + power);
        this.addFloat(hurt.x, hurt.y - 25, `+${Math.round(power)} ❤️`, '#4ade80');
        this.addEffect('ring', hurt.x, hurt.y, 45, '#4ade80', 0.4);
      }
    } else if (type === 'aoe_ball' || type === 'aoe_stun') {
      if (ent.def.id === 'alien_co_giao') {
        ent.hp = Math.min(ent.maxHp, ent.hp + Math.round(ent.maxHp * 0.2));
      }
      this.addEffect('ring', target.x, target.y, 110, ent.def.accent, 0.5);
      for (const e of this.entities) {
        if (e.alive && e.team !== ent.team && Math.hypot(e.x - target.x, e.y - target.y) <= 115) {
          this.dealDamage(ent, e, power, 'magic', false);
          if (type === 'aoe_stun') e.stunTimer = Math.max(e.stunTimer, 1.1);
        }
      }
    } else if (type === 'scooter_dash') {
      ent.shield += ent.stars === 1 ? 220 : ent.stars === 2 ? 340 : 500;
      // Shipper Áo Mưa: golden scooter drift speed-lines + tire sparks!
      if (window.triggerUniqueFx) window.triggerUniqueFx('scooter_drift', ent.x, ent.y, '#facc15');
      this.addEffect('ring', ent.x, ent.y, 70, '#facc15', 0.4);
      this.dealDamage(ent, target, power, 'physical', false);
    } else if (type === 'love_meter') {
      const allies = this.entities.filter(a => a.alive && a.team === ent.team);
      allies.sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp));
      allies.slice(0, 2).forEach(ally => {
        ally.hp = Math.min(ally.maxHp, ally.hp + power);
        ally.as *= 1.25;
        this.addFloat(ally.x, ally.y - 25, `+${Math.round(power)} 💗`, '#f472b6');
        this.addEffect('ring', ally.x, ally.y, 45, '#f472b6', 0.4);
      });
    } else if (type === 'redbull_rush') {
      this.dealDamage(ent, target, power, 'physical', true);
      if (target.alive) target.stunTimer = Math.max(target.stunTimer, 0.8);
      const heal = Math.round(ent.maxHp * 0.15);
      ent.hp = Math.min(ent.maxHp, ent.hp + heal);
      this.addEffect('ring', target.x, target.y, 60, '#ef4444', 0.35);
      this.addFloat(ent.x, ent.y - 25, `+${heal} 🐂`, '#f87171');
    } else if (type === 'fire_breath') {
      this.triggerShake(0.25, 6);
      this.beams.push({ x1: ent.x, y1: ent.y, x2: target.x, y2: target.y, color: '#f97316', width: 18, life: 0.35, maxLife: 0.35 });
      this.addEffect('ring', target.x, target.y, 130, '#f97316', 0.55);
      for (const e of this.entities) {
        if (e.alive && e.team !== ent.team && Math.hypot(e.x - target.x, e.y - target.y) <= 135) {
          this.dealDamage(ent, e, power, 'magic', true);
          e.burnTimer = 3.0;
          e.burnDmg = Math.round(e.maxHp * 0.04);
        }
      }
    } else if (type === 'gemini_nova') {
      ent.invulnTimer = 0.8;
      this.triggerShake(0.35, 8);
      this.addEffect('ring', 480, 240, 290, '#34d399', 0.7);
      for (const e of this.entities) {
        if (e.alive && e.team !== ent.team) {
          this.projectiles.push({ x1: ent.x, y1: ent.y, target: e, icon: '💎', color: '#34d399', radius: 7, curve: -20, t: 0 });
          this.dealDamage(ent, e, power, 'magic', true);
          e.stunTimer = Math.max(e.stunTimer, 1.3);
          e.armor = Math.round(e.armor * 0.7);
        }
      }
    } else if (type === 'poison_zone') {
      this.zones.push({
        kind: 'poison', x: target.x, y: target.y, radius: 105,
        team: ent.team, owner: ent, power, life: 4.5, maxLife: 4.5, tickTimer: 0.1
      });
      this.addFloat(target.x, target.y - 26, '☠️ VÙNG ĐỘC!', '#84cc16');
    } else if (type === 'heal_zone') {
      const allies = this.entities.filter(a => a.alive && a.team === ent.team);
      allies.sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp));
      const anchor = allies[0] || ent;
      anchor.as = Math.min(3.5, anchor.as * 1.2);
      this.zones.push({
        kind: 'heal', x: anchor.x, y: anchor.y, radius: 115,
        team: ent.team, owner: ent, power, life: 4.5, maxLife: 4.5, tickTimer: 0.1
      });
      this.addFloat(anchor.x, anchor.y - 26, '💗 VÙNG HỒI MÁU!', '#4ade80');
    } else if (type === 'laser_beam') {
      this.triggerShake(0.28, 6);
      const dx = target.x - ent.x;
      const dy = target.y - ent.y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len, uy = dy / len;
      const endX = ent.x + ux * 780;
      const endY = ent.y + uy * 780;
      this.beams.push({ x1: ent.x, y1: ent.y, x2: endX, y2: endY, color: '#38bdf8', width: 22, life: 0.42, maxLife: 0.42 });
      this.beams.push({ x1: ent.x, y1: ent.y, x2: endX, y2: endY, color: '#e879f9', width: 12, life: 0.42, maxLife: 0.42 });
      for (const e of this.entities) {
        if (!e.alive || e.team === ent.team) continue;
        // Distance from enemy to laser ray
        const vx = e.x - ent.x, vy = e.y - ent.y;
        const proj = vx * ux + vy * uy;
        if (proj >= -10 && proj <= 780) {
          const perp = Math.abs(vx * uy - vy * ux);
          if (perp <= 42) {
            this.dealDamage(ent, e, power, 'magic', true);
            e.stunTimer = Math.max(e.stunTimer, 0.8);
          }
        }
      }
    } else if (type === 'headbutt_stun') {
      ent.scaleAnim = 1.65; // Big head slam!
      this.dealDamage(ent, target, power, 'physical', true);
      if (target.alive) target.stunTimer = Math.max(target.stunTimer, 1.0);
      this.addEffect('ring', target.x, target.y, 55, '#fde047', 0.35);
    } else if (type === 'shield_nuke') {
      ent.shield += ent.stars === 1 ? 200 : ent.stars === 2 ? 320 : 500;
      this.projectiles.push({
        x1: ent.x, y1: ent.y, target, icon: '💔', color: '#f472b6', radius: 8, curve: 0, t: 0,
        onHit: () => { if (target.alive) this.dealDamage(ent, target, power, 'magic', true); }
      });
    } else if (type === 'handshake_heal') {
      ent.hp = Math.min(ent.maxHp, ent.hp + power);
      const allies = this.entities.filter(a => a.alive && a.team === ent.team && a.uid !== ent.uid);
      if (allies.length) {
        allies.sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp));
        allies[0].hp = Math.min(allies[0].maxHp, allies[0].hp + power);
        this.addFloat(allies[0].x, allies[0].y - 24, `+${Math.round(power)} 🤝`, '#4ade80');
      }
      this.addEffect('ring', ent.x, ent.y, 85, '#fbbf24', 0.4);
      for (const e of this.entities) {
        if (e.alive && e.team !== ent.team && Math.hypot(e.x - ent.x, e.y - ent.y) <= 95) {
          this.dealDamage(ent, e, power * 0.7, 'physical', false);
        }
      }
    } else if (type === 'rap_aoe') {
      this.addEffect('ring', ent.x, ent.y, 130, '#f97316', 0.5);
      this.addFloat(ent.x, ent.y - 44, '🎵 ĐÁNH ĐỔI!', '#fb923c');
      for (const e of this.entities) {
        if (e.alive && e.team !== ent.team && Math.hypot(e.x - ent.x, e.y - ent.y) <= 135) {
          this.dealDamage(ent, e, power, 'magic', true);
          e.silenceTimer = 1.5;
          this.addFloat(e.x, e.y - 28, '🔇 CÂM LẶNG', '#fb923c');
        }
      }
    } else if (type === 'heartbreak_nova') {
      this.triggerShake(0.4, 9);
      this.addEffect('ring', 480, 240, 300, '#fde047', 0.75);
      this.addFloat(ent.x, ent.y - 48, '💔 ĐỖ TƯỜNG VI!', '#fef08a');
      for (const a of this.entities) {
        if (a.alive && a.team === ent.team) {
          a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * 0.25));
        }
      }
      for (const e of this.entities) {
        if (e.alive && e.team !== ent.team) {
          this.dealDamage(ent, e, power, 'true', true);
          e.stunTimer = Math.max(e.stunTimer, 1.5);
        }
      }
    } else if (type === 'iquefe_curve') {
      ent.as = Math.min(3.5, ent.as * 1.35);
      this.projectiles.push({
        x1: ent.x, y1: ent.y, target, icon: '⚽', color: '#2563eb', radius: 9, curve: -65, t: 0,
        onHit: () => {
          this.addEffect('ring', target.x, target.y, 120, '#2563eb', 0.45);
          for (const e of this.entities) {
            if (e.alive && e.team !== ent.team && Math.hypot(e.x - target.x, e.y - target.y) <= 125) {
              this.dealDamage(ent, e, power, 'physical', true);
            }
          }
        }
      });
    }
  }

  dealDamage(attacker, target, rawDmg, dmgType, isCrit, isBasic = false) {
    if (!target.alive || target.invulnTimer > 0) return;

    // Big Head passive: 12% damage reduction
    if (target.def.passive === 'big_head_dr') {
      rawDmg *= 0.88;
    }

    // Dodge check on basic attacks
    if (isBasic && target.dodge > 0 && Math.random() < target.dodge) {
      this.addFloat(target.x, target.y - 22, '💨 NÉ!', '#a7f3d0');
      if (target.def.passive === 'gemini_dodge_mana') {
        // Slight mana gain on taking damage (5-gold gains slower so they must attack to charge skill!)
      const manaOnHit = target.def.cost === 5 ? 5 : 12;
      target.mana = Math.min(target.maxMana, target.mana + manaOnHit);
      }
      return;
    }

    const mitigation = dmgType === 'true' ? 1 : dmgType === 'physical' ? (100 / (100 + target.armor)) : 0.85;
    const mult = attacker ? (attacker.dmgMult || 1) : 1;
    let dmg = Math.max(5, Math.round(rawDmg * mult * mitigation));

    if (attacker && attacker.vamp > 0) {
      const healAmt = Math.round(dmg * attacker.vamp);
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + healAmt);
      if (healAmt >= 15) this.addEffect('ring', attacker.x, attacker.y, 26, '#f43f5e', 0.22);
    }

    if (isCrit) {
      AudioSFX.crit();
      this.addEffect('ring', target.x, target.y, 38, '#fbbf24', 0.28);
      if (window.triggerJuice) window.triggerJuice(target.x, target.y, '#fbbf24', 10, 4.5, true);
    }

    // Bramble Vest reflect damage!
    if (isBasic && target.hasBramble && attacker && attacker.alive) {
      const reflect = 30;
      attacker.hp -= reflect;
      target.damageDealt += reflect;
      this.addFloat(attacker.x, attacker.y - 16, `🧱${reflect}`, '#94a3b8');
      if (attacker.hp <= 0) attacker.alive = false;
    }

    target.mana = Math.min(target.maxMana, target.mana + 5);

    if (target.shield > 0) {
      const absorbed = Math.min(target.shield, dmg);
      target.shield -= absorbed;
      dmg -= absorbed;
    }

    target.hp -= dmg;
    target.hitFlash = 1;
    if (attacker) attacker.damageDealt += dmg;
    this.addFloat(target.x + (Math.random() * 16 - 8), target.y - 18, (isCrit ? '💥' : '') + dmg, isCrit ? '#fbbf24' : '#ffffff');

    // Augment Execute check (s_execute: 12%, g_execute: 22%)
    if (attacker && target.hp > 0 && target.alive) {
      const aAugs = attacker.team === 'player' ? this.playerAugments : this.enemyAugments;
      const execPct = aAugs.includes('g_execute') ? 0.22 : aAugs.includes('s_execute') ? 0.12 : 0;
      if (execPct > 0 && (target.hp / target.maxHp) <= execPct) {
        target.hp = 0;
        this.addFloat(target.x, target.y - 34, '💀 KẾT LIỄU!', '#fb7185');
      }
    }

    // Prismatic Immortal Augment check (first time < 25% HP -> +1200 shield & 2.6s invuln!)
    const tAugs = target.team === 'player' ? this.playerAugments : this.enemyAugments;
    if (target.hp > 0 && target.alive && !target.immortalAugUsed && tAugs.includes('p_immortal') && (target.hp / target.maxHp) < 0.25) {
      target.immortalAugUsed = true;
      target.shield += 1200;
      target.invulnTimer = Math.max(target.invulnTimer, 2.6);
      this.addFloat(target.x, target.y - 36, '🪽 BẤT TỬ +1200!', '#fde047');
      this.addEffect('ring', target.x, target.y, 58, '#fde047', 0.45);
    }

    if (target.hp <= 0) {
      // Ky Yeu Last Stand!
      const tTraits = target.team === 'player' ? this.pTraits : this.eTraits;
      if (target.def.traits.includes('ky_yeu') && tTraits.ky_yeu >= 2 && !target.lastStandUsed) {
        target.lastStandUsed = true;
        target.hp = 1;
        target.invulnTimer = 1.5;
        this.addFloat(target.x, target.y - 32, '📸 TẠO DÁNG!', '#38bdf8');
        if (window.triggerJuice) window.triggerJuice(target.x, target.y, '#38bdf8', 16, 4, true);
        return;
      }

      target.hp = 0;
      target.alive = false;

      // Bao Thu explosion on death!
      if (target.def.traits.includes('bao_thu') && tTraits.bao_thu >= 2) {
        const m = tTraits.bao_thu >= 4 ? 4 : 2;
        const expDmg = TRAITS.bao_thu.effects[m].explodeDmg;
        this.addEffect('ring', target.x, target.y, 115, '#f97316', 0.45);
        this.addFloat(target.x, target.y - 30, '💣 BÁO THỦ NỔ!', '#fb923c');
        for (const e of this.entities) {
          if (e.alive && e.team !== target.team && Math.hypot(e.x - target.x, e.y - target.y) <= 120) {
            this.dealDamage(target, e, expDmg, 'magic', false);
            if (m >= 4) e.stunTimer = Math.max(e.stunTimer, 1.0);
          }
        }
      }

      // Gangster kill heal!
      if (attacker && attacker.alive) {
        const aTraits = attacker.team === 'player' ? this.pTraits : this.eTraits;
        if (attacker.def.traits.includes('gangster') && aTraits.gangster >= 2) {
          const heal = Math.round(attacker.maxHp * 0.15);
          attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
          attacker.as *= 1.25;
          this.addFloat(attacker.x, attacker.y - 25, `+${heal} 🕶️`, '#f87171');
        }
      }
    }
  }

  triggerShake(time, intensity) {
    this.shakeTime = Math.max(this.shakeTime, time);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  addEffect(type, x, y, radius, color, life) {
    this.effects.push({ type, x, y, radius, color, life, maxLife: life });
  }

  addFloat(x, y, text, color) {
    this.floatingTexts.push({ x, y, text, color, life: 0.9 });
  }
}
