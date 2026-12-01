/* js/levels_jupiter.js - Mundo 2: Júpiter (3 subniveles tipo Bomberman + Ganímedes con Tanque y Hormiga León) */
(function (DW) {
  "use strict";

  const F = (DW.LevelFactories = DW.LevelFactories || {});

  /**
   * Motor reutilizable de laberinto tipo Bomberman (usado en 2-1, 2-2, 2-3 y Fase 1 del Jefe Final).
   * Rejilla 15x11 de celdas de 40x40 px centrada en el Canvas 800x480.
   */
  function createBomberEngine(config) {
    const COLS = 15;
    const ROWS = 11;
    const TILE = 40;
    const OX = (800 - COLS * TILE) / 2;
    const OY = (480 - ROWS * TILE) / 2;

    let grid = [];
    let bombs = [];
    let flames = [];
    let enemies = [];
    let cores = [];
    let portal = { c: 13, r: 9, open: false };
    let pads = [];
    let hazards = [];
    let bombCd = 0;

    function isWalkable(c, r) {
      if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return false;
      return grid[r][c] === 0;
    }

    function cellRect(c, r, shrink = 0) {
      return {
        x: OX + c * TILE + shrink,
        y: OY + r * TILE + shrink,
        w: TILE - shrink * 2,
        h: TILE - shrink * 2
      };
    }

    function canMoveBox(x, y, w, h) {
      const corners = [
        [x + 2, y + 2],
        [x + w - 2, y + 2],
        [x + 2, y + h - 2],
        [x + w - 2, y + h - 2]
      ];

      for (const [cx, cy] of corners) {
        const c = Math.floor((cx - OX) / TILE);
        const r = Math.floor((cy - OY) / TILE);
        if (!isWalkable(c, r)) return false;
      }

      return true;
    }

    function detonateBomb(b, api) {
      api.AudioFX.explode();
      const range = api.player.powerTimer > 0 ? 3 : 2;
      const dirs = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];

      flames.push({ c: b.c, r: b.r, timer: 0.42 });

      for (const [dc, dr] of dirs.slice(1)) {
        for (let step = 1; step <= range; step++) {
          const nc = b.c + dc * step;
          const nr = b.r + dr * step;

          if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) break;
          if (grid[nr][nc] === 1) break;

          flames.push({ c: nc, r: nr, timer: 0.42 });

          if (grid[nr][nc] === 2) {
            grid[nr][nc] = 0;
            api.addScore(40);
            api.burst(OX + nc * TILE + 20, OY + nr * TILE + 20, "#ffd447", 8);

            if (config.onBlockDestroyed) {
              config.onBlockDestroyed(nc, nr, api);
            }

            break;
          }
        }
      }
    }

    return {
      COLS, ROWS, TILE, OX, OY,

      get grid() { return grid; },
      get portal() { return portal; },
      get cores() { return cores; },

      init(api) {
        bombs = [];
        flames = [];
        enemies = [];
        cores = [];

        pads = config.pads
          ? config.pads.map((x) => ({ ...x, cd: 0 }))
          : [];

        hazards = config.hazards
          ? config.hazards.map((h) => ({ ...h }))
          : [];

        portal = { ...(config.portal || { c: 13, r: 9 }), open: false };

        grid = Array.from({ length: ROWS }, (_, r) =>
          Array.from({ length: COLS }, (_, c) => {
            if (r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1) return 1;
            if (r % 2 === 0 && c % 2 === 0) return 1;

            if ((c <= 2 && r <= 2) || (c === portal.c && r === portal.r)) return 0;

            if (config.keepClear && config.keepClear.some((k) => k.c === c && k.r === r)) {
              return 0;
            }

            return Math.random() < (config.blockDensity || 0.48) ? 2 : 0;
          })
        );

        const p = api.player;
        p.x = OX + TILE + 6;
        p.y = OY + TILE + 6;
        p.w = 26;
        p.h = 26;

        (config.enemies || []).forEach((e) => {
          grid[e.r][e.c] = 0;

          enemies.push({
            x: OX + e.c * TILE + 6,
            y: OY + e.r * TILE + 6,
            w: 28,
            h: 28,
            vx: e.vx || 85,
            vy: e.vy || 0,
            hp: 1,
            color: e.color || "#ff577f"
          });
        });

        (config.cores || []).forEach((co) => {
          cores.push({ c: co.c, r: co.r, taken: false });
        });

        if (config.pickup) {
          api.spawnPowerPickup(
            OX + config.pickup.c * TILE + 10,
            OY + config.pickup.r * TILE + 10
          );
        }
      },

      update(dt, api) {
        const p = api.player;
        const spd = p.powerTimer > 0 ? 210 : 165;

        let dx = 0;
        let dy = 0;

        if (api.keys.left) dx -= spd * dt;
        if (api.keys.right) dx += spd * dt;
        if (api.keys.up) dy -= spd * dt;
        if (api.keys.down) dy += spd * dt;

        if (dx !== 0 && canMoveBox(p.x + dx, p.y, p.w, p.h)) {
          p.x += dx;
        }

        if (dy !== 0 && canMoveBox(p.x, p.y + dy, p.w, p.h)) {
          p.y += dy;
        }

        // Colocar bomba con [J]
        bombCd = Math.max(0, bombCd - dt);

        if (api.justPressed.shoot && bombCd <= 0 && bombs.length < 3) {
          const pc = Math.floor((p.x + p.w / 2 - OX) / TILE);
          const pr = Math.floor((p.y + p.h / 2 - OY) / TILE);

          if (!bombs.some((b) => b.c === pc && b.r === pr)) {
            bombs.push({ c: pc, r: pr, timer: 1.5 });
            bombCd = 0.25;
            api.AudioFX.bomb();
          }
        }

        // Actualizar bombas
        for (let i = bombs.length - 1; i >= 0; i--) {
          bombs[i].timer -= dt;

          if (bombs[i].timer <= 0) {
            const b = bombs.splice(i, 1)[0];
            detonateBomb(b, api);
          }
        }

        // Actualizar llamas y daño
        for (let i = flames.length - 1; i >= 0; i--) {
          const f = flames[i];
          f.timer -= dt;

          const fBox = cellRect(f.c, f.r, 5);

          if (api.rectsOverlap(p, fBox)) {
            api.damagePlayer(1, "Te alcanzó la onda expansiva de una bomba.");
          }

          for (let ei = enemies.length - 1; ei >= 0; ei--) {
            if (api.rectsOverlap(enemies[ei], fBox)) {
              api.burst(enemies[ei].x + 14, enemies[ei].y + 14, "#ffae42", 10);
              api.addScore(120);
              enemies.splice(ei, 1);
            }
          }

          if (f.timer <= 0) flames.splice(i, 1);
        }

        // Movimiento de enemigos
        for (const e of enemies) {
          const nx = e.x + e.vx * dt;
          const ny = e.y + e.vy * dt;

          if (canMoveBox(nx, ny, e.w, e.h)) {
            e.x = nx;
            e.y = ny;
          } else {
            const spdE = Math.max(Math.abs(e.vx), Math.abs(e.vy), 80);

            const dirs = [
              [spdE, 0],
              [-spdE, 0],
              [0, spdE],
              [0, -spdE]
            ].filter(([vx, vy]) =>
              canMoveBox(e.x + vx * 0.12, e.y + vy * 0.12, e.w, e.h)
            );

            if (dirs.length > 0) {
              const pick = dirs[Math.floor(Math.random() * dirs.length)];
              e.vx = pick[0];
              e.vy = pick[1];
            } else {
              e.vx *= -1;
              e.vy *= -1;
            }
          }

          if (api.rectsOverlap(p, e)) {
            api.damagePlayer(1, "Un centinela de Júpiter te atrapó.");
          }
        }

        // Núcleos de energía coleccionables
        for (const co of cores) {
          if (
            !co.taken &&
            grid[co.r][co.c] === 0 &&
            api.rectsOverlap(p, cellRect(co.c, co.r, 6))
          ) {
            co.taken = true;
            api.addScore(150);
            api.AudioFX.powerup();
          }
        }

        // Plataformas de teletransporte urbano (2-2)
        for (const pad of pads) {
          if (pad.cd > 0) pad.cd -= dt;

          if (pad.cd <= 0 && api.rectsOverlap(p, cellRect(pad.c, pad.r, 8))) {
            p.x = OX + pad.toC * TILE + 6;
            p.y = OY + pad.toR * TILE + 6;
            pad.cd = 1.5;

            const dest = pads.find((q) => q.c === pad.toC && q.r === pad.toR);
            if (dest) dest.cd = 1.5;

            api.burst(p.x + 13, p.y + 13, "#45f0ff", 10);
          }
        }

        // Trampas de plasma periódicas (2-3)
        for (const hz of hazards) {
          const active = Math.sin(api.time * 2.4 + (hz.phase || 0)) > 0.35;

          if (active && api.rectsOverlap(p, cellRect(hz.c, hz.r, 6))) {
            api.damagePlayer(1, "Un respiradero de plasma te dañó.");
          }
        }

        // Verificar apertura del portal
        const allCores = cores.every((c) => c.taken);
        const enemiesDone = !config.requireClearEnemies || enemies.length === 0;

        portal.open = allCores && enemiesDone;

        if (portal.open && api.rectsOverlap(p, cellRect(portal.c, portal.r, 6))) {
          if (config.onExit) config.onExit(api);
        }
      },

      draw(ctx, api) {
        ctx.fillStyle = config.bgColor || "#1a1130";
        ctx.fillRect(0, 0, 800, 480);

        ctx.fillStyle = config.floorColor || "#241942";
        ctx.fillRect(OX, OY, COLS * TILE, ROWS * TILE);

        // Celdas
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const x = OX + c * TILE;
            const y = OY + r * TILE;

            if (grid[r][c] === 1) {
              ctx.fillStyle = config.wallColor || "#4b3878";
              ctx.fillRect(x + 1, y + 1, TILE - 2, TILE - 2);

              ctx.fillStyle = "#7a63b8";
              ctx.fillRect(x + 4, y + 4, TILE - 8, 6);
            } else if (grid[r][c] === 2) {
              ctx.fillStyle = config.softColor || "#b36b32";
              ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);

              ctx.fillStyle = "#e89c54";
              ctx.fillRect(x + 6, y + 6, TILE - 12, TILE - 12);
            }
          }
        }

        // Pads teletransportadores
        for (const pad of pads) {
          const x = OX + pad.c * TILE + 6;
          const y = OY + pad.r * TILE + 6;

          ctx.strokeStyle = "#45f0ff";
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, TILE - 12, TILE - 12);
        }

        // Trampas de plasma
        for (const hz of hazards) {
          const active = Math.sin(api.time * 2.4 + (hz.phase || 0)) > 0.35;
          const x = OX + hz.c * TILE + 8;
          const y = OY + hz.r * TILE + 8;

          ctx.fillStyle = active ? "#ff3b5c" : "#442233";
          ctx.fillRect(x, y, TILE - 16, TILE - 16);
        }

        // Núcleos
        for (const co of cores) {
          if (!co.taken) {
            ctx.fillStyle = "#45f0ff";
            ctx.beginPath();
            ctx.arc(OX + co.c * TILE + 20, OY + co.r * TILE + 20, 9, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Portal
        if (!config.hidePortal) {
          const px = OX + portal.c * TILE + 20;
          const py = OY + portal.r * TILE + 20;

          if (portal.open) {
            api.Sprites.drawStar(ctx, px, py, api.time, 14);
          } else {
            ctx.strokeStyle = "#667";
            ctx.lineWidth = 2;
            ctx.strokeRect(px - 12, py - 12, 24, 24);
          }
        }

        if (config.drawBeforePlayer) {
          config.drawBeforePlayer(ctx, api);
        }

        // Bombas
        for (const b of bombs) {
          const bx = OX + b.c * TILE + 20;
          const by = OY + b.r * TILE + 20;

          ctx.beginPath();
          ctx.arc(bx, by, 12 + Math.sin(api.time * 18) * 2, 0, Math.PI * 2);
          ctx.fillStyle = "#182449";
          ctx.fill();
          ctx.strokeStyle = "#ff7b1a";
          ctx.lineWidth = 3;
          ctx.stroke();
        }

        // Llamas
        for (const f of flames) {
          ctx.fillStyle = "#ffd447";
          ctx.fillRect(OX + f.c * TILE + 4, OY + f.r * TILE + 4, TILE - 8, TILE - 8);

          ctx.fillStyle = "#ff5b2e";
          ctx.fillRect(OX + f.c * TILE + 10, OY + f.r * TILE + 10, TILE - 20, TILE - 20);
        }

        // Enemigos
        for (const e of enemies) {
          ctx.fillStyle = e.color;
          ctx.fillRect(e.x, e.y, e.w, e.h);

          ctx.fillStyle = "#fff";
          ctx.fillRect(e.x + 5, e.y + 7, 5, 5);
          ctx.fillRect(e.x + 18, e.y + 7, 5, 5);
        }

        api.Sprites.drawPlayer(ctx, api.player);

        if (config.drawExtra) {
          config.drawExtra(ctx, api, { enemies, cores, portal });
        }
      }
    };
  }

  DW.createBomberEngine = createBomberEngine;

  /**
   * 2-1 Ciudad entre las nubes (Bomberman)
   */
  F["2-1"] = function () {
    const engine = createBomberEngine({
      bgColor: "#1b1640",
      floorColor: "#27225c",
      wallColor: "#48458f",
      softColor: "#c98542",
      blockDensity: 0.45,
      requireClearEnemies: true,
      portal: { c: 13, r: 9 },
      pickup: { c: 7, r: 5 },
      enemies: [
        { c: 7, r: 1, vx: 85, color: "#ff6b8b" },
        { c: 11, r: 5, vy: 85, color: "#ff6b8b" },
        { c: 5, r: 9, vx: -85, color: "#ff6b8b" }
      ],
      onExit(api) {
        api.winLevel("¡Has despejado la ciudad suspendida entre las nubes!");
      },
      drawExtra(ctx, _api, st) {
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.fillRect(14, 10, 210, 22);

        ctx.fillStyle = st.portal.open ? "#38e58d" : "#ffd447";
        ctx.font = "bold 11px Courier New";

        ctx.fillText(
          st.portal.open
            ? "PORTAL ABIERTO: VE A LA ★"
            : `ENEMIGOS RESTANTES: ${st.enemies.length}`,
          22,
          25
        );
      }
    });

    return engine;
  };

  /**
   * 2-2 Exploración urbana (Bomberman + teletransportes + 3 núcleos)
   */
  F["2-2"] = function () {
    const engine = createBomberEngine({
      bgColor: "#101b36",
      floorColor: "#1a2b52",
      wallColor: "#335494",
      softColor: "#9c6234",
      blockDensity: 0.48,
      requireClearEnemies: false,
      portal: { c: 13, r: 9 },
      keepClear: [
        { c: 3, r: 7 },
        { c: 11, r: 3 },
        { c: 7, r: 5 },
        { c: 13, r: 1 },
        { c: 1, r: 9 }
      ],
      pads: [
        { c: 3, r: 7, toC: 11, toR: 3 },
        { c: 11, r: 3, toC: 3, toR: 7 }
      ],
      cores: [
        { c: 13, r: 1 },
        { c: 1, r: 9 },
        { c: 7, r: 5 }
      ],
      pickup: { c: 5, r: 3 },
      enemies: [
        { c: 9, r: 1, vx: 95, color: "#45f0ff" },
        { c: 5, r: 5, vy: 95, color: "#45f0ff" },
        { c: 11, r: 7, vx: -95, color: "#45f0ff" },
        { c: 9, r: 9, vx: 95, color: "#45f0ff" }
      ],
      onExit(api) {
        api.winLevel("¡Has reunido los núcleos de la metrópoli de Júpiter!");
      },
      drawExtra(ctx, _api, st) {
        const left = st.cores.filter((c) => !c.taken).length;

        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.fillRect(14, 10, 225, 22);

        ctx.fillStyle = st.portal.open ? "#38e58d" : "#45f0ff";
        ctx.font = "bold 11px Courier New";

        ctx.fillText(
          st.portal.open
            ? "PORTAL ABIERTO: VE A LA ★"
            : `NÚCLEOS POR RECOGER: ${left}`,
          22,
          25
        );
      }
    });

    return engine;
  };

  /**
   * 2-3 Ciudad en peligro (Bomberman con trampas de plasma)
   */
  F["2-3"] = function () {
    const engine = createBomberEngine({
      bgColor: "#260f1e",
      floorColor: "#36182c",
      wallColor: "#6b2b52",
      softColor: "#bf7434",
      blockDensity: 0.5,
      requireClearEnemies: true,
      portal: { c: 13, r: 9 },
      keepClear: [
        { c: 5, r: 3 },
        { c: 9, r: 5 },
        { c: 5, r: 7 },
        { c: 11, r: 7 }
      ],
      hazards: [
        { c: 5, r: 3, phase: 0 },
        { c: 9, r: 5, phase: 1.5 },
        { c: 5, r: 7, phase: 3.0 },
        { c: 11, r: 7, phase: 0.7 }
      ],
      pickup: { c: 3, r: 5 },
      enemies: [
        { c: 7, r: 1, vx: 110, color: "#ffae42" },
        { c: 13, r: 3, vy: 110, color: "#ffae42" },
        { c: 3, r: 9, vx: 110, color: "#ffae42" },
        { c: 9, r: 7, vy: -110, color: "#ffae42" }
      ],
      onExit(api) {
        api.winLevel("¡Escapaste de la ciudad en peligro rumbo a Ganímedes!");
      },
      drawExtra(ctx, _api, st) {
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.fillRect(14, 10, 225, 22);

        ctx.fillStyle = st.portal.open ? "#38e58d" : "#ffae42";
        ctx.font = "bold 11px Courier New";

        ctx.fillText(
          st.portal.open
            ? "PORTAL ABIERTO: VE A LA ★"
            : `AMENAZAS RESTANTES: ${st.enemies.length}`,
          22,
          25
        );
      }
    });

    return engine;
  };

  /**
   * 2-4 Ganímedes (Tanque espacial terrestre + Jefe Hormiga León con punto débil)
   */
  F["2-4"] = function () {
    let shootCd = 0;
    let boss = null;
    let sandShots = [];
    let aimUp = false;

    return {
      init(api) {
        const p = api.player;

        p.x = 120;
        p.y = 376;
        p.w = 38;
        p.h = 28;
        p.vx = 0;
        p.vy = 0;
        p.onGround = true;

        shootCd = 0;

        boss = {
          x: 560,
          y: 250,
          w: 170,
          h: 154,
          hp: 36,
          maxHp: 36,
          state: "attack",
          timer: 3.2,
          fireCd: 0.9,
          flash: 0
        };

        sandShots = [];
        api.spawnPowerPickup(330, 360);
      },

      update(dt, api) {
        const p = api.player;
        const speed = 230;

        if (api.keys.left) {
          p.vx = -speed;
          p.facing = -1;
        } else if (api.keys.right) {
          p.vx = speed;
          p.facing = 1;
        } else {
          p.vx *= 0.72;
        }

        aimUp = api.keys.up;

        if (api.justPressed.jump && p.onGround) {
          p.vy = -440;
          p.onGround = false;
          api.AudioFX.jump();
        }

        p.vy = Math.min(680, p.vy + 1150 * dt);
        p.x = api.clamp(p.x + p.vx * dt, 20, 490);
        p.y += p.vy * dt;

        if (p.y >= 376) {
          p.y = 376;
          p.vy = 0;
          p.onGround = true;
        }

        // Disparo del tanque [J] (horizontal o diagonal arriba con W)
        shootCd = Math.max(0, shootCd - dt);

        if (api.keys.shoot && shootCd <= 0) {
          shootCd = p.powerTimer > 0 ? 0.14 : 0.24;

          const vx = aimUp ? 380 * p.facing : 500 * p.facing;
          const vy = aimUp ? -140 : -45;

          api.spawnPlayerBullet(
            p.x + p.w / 2,
            p.y + 6,
            vx,
            vy,
            { color: "#ffd447", w: 11, h: 7 }
          );

          api.AudioFX.shoot();
        }

        if (!boss) return;

        if (boss.flash > 0) boss.flash -= dt;

        boss.timer -= dt;

        if (boss.state === "attack") {
          boss.fireCd -= dt;

          if (boss.fireCd <= 0) {
            boss.fireCd = 0.85;

            sandShots.push({
              x: boss.x + 20,
              y: boss.y + 40,
              vx: -210 - Math.random() * 140,
              vy: -240 - Math.random() * 90,
              r: 9
            });
          }

          if (boss.timer <= 0) {
            boss.state = "vulnerable";
            boss.timer = 3.0;

            api.setObjective(
              "¡La Hormiga León abrió sus mandíbulas! Dispara al núcleo rojo dentro de su boca."
            );
          }
        } else {
          if (boss.timer <= 0) {
            boss.state = "attack";
            boss.timer = 3.5;

            api.setObjective(
              "Esquiva las rocas de arena y espera a que vuelva a exponer su núcleo."
            );
          }
        }

        // Proyectiles parabólicos de arena
        for (let i = sandShots.length - 1; i >= 0; i--) {
          const s = sandShots[i];

          s.vy += 420 * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;

          if (s.y > 410 || s.x < -30) {
            sandShots.splice(i, 1);
            continue;
          }

          const box = {
            x: s.x - s.r,
            y: s.y - s.r,
            w: s.r * 2,
            h: s.r * 2
          };

          if (api.rectsOverlap(box, p)) {
            sandShots.splice(i, 1);
            api.damagePlayer(
              1,
              "Una roca lanzada por la Hormiga León destruyó tu tanque."
            );
          }
        }

        // Núcleo energético situado dentro de la boca.
        // Su caja de colisión coincide con el núcleo que aparece dibujado.
        const weakSpot = {
          x: boss.x - 2,
          y: boss.y + 77,
          w: 24,
          h: 24
        };

        // Colisión de balas con el núcleo y la coraza.
        for (let j = api.bullets.length - 1; j >= 0; j--) {
          const b = api.bullets[j];

          if (
            boss.state === "vulnerable" &&
            api.rectsOverlap(b, weakSpot)
          ) {
            api.bullets.splice(j, 1);

            boss.hp -= b.dmg * 2;
            boss.flash = 0.09;

            api.AudioFX.hit();

            api.burst(
              weakSpot.x + weakSpot.w / 2,
              weakSpot.y + weakSpot.h / 2,
              "#ff3b5c",
              8
            );

            if (boss.hp <= 0) {
              api.burst(
                boss.x + 85,
                boss.y + 75,
                "#ffd447",
                36
              );

              api.AudioFX.explode();
              api.addScore(750);

              boss = null;

              api.winLevel(
                "¡Derrotaste a la Hormiga León de Ganímedes y obtuviste el Cañón Nova!"
              );

              return;
            }
          } else if (api.rectsOverlap(b, boss)) {
            // La coraza repele los disparos que no alcanzan el núcleo.
            api.bullets.splice(j, 1);
            api.burst(b.x, b.y, "#94a3b8", 3);
          }
        }
      },

      draw(ctx, api) {
        api.Sprites.drawSpaceBackdrop(ctx, api.time, 1, 0);

        // Suelo lunar de Ganímedes
        ctx.fillStyle = "#5c5248";
        ctx.fillRect(0, 404, 800, 76);

        ctx.fillStyle = "#8a7c6e";
        ctx.fillRect(0, 404, 800, 8);

        // Cráter y Hormiga León gigante
        if (boss) {
          ctx.fillStyle = "#3d332a";
          ctx.fillRect(boss.x - 10, 390, boss.w + 30, 18);

          ctx.fillStyle = boss.flash > 0 ? "#fff" : "#9c5e2b";
          ctx.fillRect(
            boss.x + 20,
            boss.y + 20,
            boss.w - 20,
            boss.h - 20
          );

          // Mandíbulas
          const jawOpen = boss.state === "vulnerable" ? -20 : 0;

          ctx.fillStyle = "#d9984e";
          ctx.fillRect(
            boss.x - 12,
            boss.y + 68 + jawOpen,
            44,
            18
          );

          ctx.fillRect(
            boss.x - 12,
            boss.y + 102 - jawOpen * 0.5,
            44,
            18
          );

          // Ojos
          ctx.fillStyle = "#ffd447";
          ctx.fillRect(boss.x + 30, boss.y + 82, 10, 10);

          // Núcleo energético: aparece únicamente cuando la boca está abierta.
          if (boss.state === "vulnerable") {
            const centerX = boss.x + 10;
            const centerY = boss.y + 89;

            // Sombra interior de la boca.
            ctx.fillStyle = "#35151b";
            ctx.fillRect(
              boss.x - 5,
              boss.y + 66,
              30,
              46
            );

            // Halo rojo del núcleo.
            ctx.beginPath();
            ctx.arc(
              centerX,
              centerY,
              20 + Math.sin(api.time * 9) * 2,
              0,
              Math.PI * 2
            );
            ctx.fillStyle = "rgba(255, 40, 70, 0.3)";
            ctx.fill();

            // Núcleo energético visible.
            api.Sprites.drawWeakPoint(
              ctx,
              centerX,
              centerY,
              16,
              api.time,
              true
            );
          }

          api.Sprites.drawBossBar(
            ctx,
            "HORMIGA LEÓN DE GANÍMEDES",
            boss.hp,
            boss.maxHp,
            "#ffae42"
          );
        }

        // Rocas de arena
        for (const s of sandShots) {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fillStyle = "#d9a05b";
          ctx.fill();
        }

        api.Sprites.drawPlayer(ctx, api.player);
      }
    };
  };
})(window.DW = window.DW || {});
