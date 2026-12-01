
/* js/levels_saturn.js - Mundo 3: Saturno */
(function (DW) {
  "use strict";

  const F = (DW.LevelFactories = DW.LevelFactories || {});

  function drawSaturnPlanet(ctx, cx, cy, r) {
    ctx.save();
    ctx.strokeStyle = "rgba(255, 224, 150, 0.45)";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 2.15, r * 0.48, -0.22, Math.PI, Math.PI * 2);
    ctx.stroke();

    const g = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
    g.addColorStop(0, "#f5d796");
    g.addColorStop(0.5, "#d49b4b");
    g.addColorStop(1, "#9c6728");
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 234, 178, 0.85)";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 2.15, r * 0.48, -0.22, 0, Math.PI);
    ctx.stroke();

    ctx.strokeStyle = "rgba(130, 210, 255, 0.5)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 1.85, r * 0.4, -0.22, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  // ============================================================
  // 3-1 LOS ANILLOS DE SATURNO
  // Se conserva la mecánica de meteoritos y las naves enemigas.
  // ============================================================

  F["3-1"] = function () {
    let progressDist = 0;
    const goalDist = 2200;
    let spawnCd = 0;
    let shootCd = 0;
    let meteors = [];
    let enemies = [];
    let enemySpawnCd = 2;

    return {
      init(api) {
        const p = api.player;
        p.x = 80;
        p.y = 220;
        p.w = 36;
        p.h = 24;

        progressDist = 0;
        spawnCd = 0.4;
        shootCd = 0;
        enemySpawnCd = 2;
        meteors = [];
        enemies = [];

        api.spawnPowerPickup(420, 200);
      },

      update(dt, api) {
        const p = api.player;
        const spd = 265;

        if (api.keys.left) p.x -= spd * dt;
        if (api.keys.right) p.x += spd * dt;
        if (api.keys.up) p.y -= spd * dt;
        if (api.keys.down) p.y += spd * dt;

        p.x = api.clamp(p.x, 12, 740);
        p.y = api.clamp(p.y, 16, 440);

        progressDist += 110 * dt;

        shootCd = Math.max(0, shootCd - dt);

        if (api.keys.shoot && shootCd <= 0) {
          shootCd = p.powerTimer > 0 ? 0.09 : 0.11;

          api.spawnPlayerBullet(
            p.x + p.w,
            p.y + p.h / 2 - 2,
            560,
            0,
            { color: "#45f0ff", w: 14, h: 5 }
          );

          api.AudioFX.shoot();
        }

        // Meteoritos originales
        spawnCd -= dt;

        if (spawnCd <= 0 && progressDist < goalDist - 150) {
          spawnCd = 0.52;

          const large = Math.random() < 0.35;
          const sz = large ? 42 : 24;

          meteors.push({
            x: 830,
            y: 25 + Math.random() * 400,
            w: sz,
            h: sz,
            vx: -180 - Math.random() * 140,
            vy: (Math.random() - 0.5) * 70,
            hp: large ? 3 : 1
          });
        }

        for (let i = meteors.length - 1; i >= 0; i--) {
          const m = meteors[i];
          m.x += m.vx * dt;
          m.y += m.vy * dt;

          if (m.x < -60) {
            meteors.splice(i, 1);
            continue;
          }

          for (let j = api.bullets.length - 1; j >= 0; j--) {
            if (api.rectsOverlap(api.bullets[j], m)) {
              const bullet = api.bullets[j];
              api.bullets.splice(j, 1);
              m.hp -= bullet.dmg || 1;

              api.AudioFX.hit();
              api.burst(m.x + m.w / 2, m.y + m.h / 2, "#a5f3fc", 6);

              if (m.hp <= 0) {
                api.addScore(80);
                api.AudioFX.explode();
                meteors.splice(i, 1);
                break;
              }
            }
          }

          if (meteors[i] && api.rectsOverlap(p, meteors[i])) {
            api.damagePlayer(1, "Un meteorito de hielo impactó tu nave.");
          }
        }

        // Naves enemigas
        enemySpawnCd -= dt;

        if (enemySpawnCd <= 0 && progressDist < goalDist - 150) {
          enemySpawnCd = 2.6 + Math.random() * 1.2;

          enemies.push({
            x: 840,
            y: 45 + Math.random() * 360,
            w: 38,
            h: 24,
            vx: -155 - Math.random() * 45,
            hp: 2,
            fireCd: 1.4 + Math.random()
          });
        }

        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];
          e.x += e.vx * dt;
          e.fireCd -= dt;

          if (e.fireCd <= 0) {
            e.fireCd = 2.1;

            api.spawnEnemyBullet(
              e.x,
              e.y + 12,
              -240,
              (p.y - e.y) * 0.25,
              5,
              "#ff4b6e"
            );
          }

          if (e.x < -60) {
            enemies.splice(i, 1);
            continue;
          }

          for (let j = api.bullets.length - 1; j >= 0; j--) {
            if (api.rectsOverlap(api.bullets[j], e)) {
              const bullet = api.bullets[j];
              api.bullets.splice(j, 1);
              e.hp -= bullet.dmg || 1;

              api.AudioFX.hit();

              if (e.hp <= 0) {
                api.burst(e.x + 19, e.y + 12, "#45f0ff", 12);
                api.addScore(150);
                api.AudioFX.explode();
                enemies.splice(i, 1);
                break;
              }
            }
          }

          if (enemies[i] && api.rectsOverlap(p, enemies[i])) {
            api.damagePlayer(1, "Una nave enemiga chocó contra tu nave.");
          }
        }

        if (progressDist >= goalDist) {
          api.winLevel("¡Has atravesado los anillos helados de Saturno!");
        }
      },

      draw(ctx, api) {
        api.Sprites.drawSpaceBackdrop(ctx, api.time, 2, api.time * 120);
        drawSaturnPlanet(ctx, 560, 185, 86);

        for (const m of meteors) {
          ctx.fillStyle = "#8be9fd";
          ctx.fillRect(m.x, m.y, m.w, m.h);
          ctx.fillStyle = "#e0fbff";
          ctx.fillRect(m.x + 4, m.y + 4, m.w * 0.45, m.h * 0.45);
        }

        for (const e of enemies) {
          ctx.fillStyle = "#8b45c7";
          ctx.fillRect(e.x, e.y + 7, e.w, 12);
          ctx.fillStyle = "#45f0ff";
          ctx.fillRect(e.x + 9, e.y, 19, 9);
          ctx.fillStyle = "#ff3b5c";
          ctx.fillRect(e.x + 15, e.y + 10, 8, 4);
        }

        if (goalDist - progressDist < 420) {
          api.Sprites.drawStar(ctx, 710, 240, api.time, 20);
        }

        api.Sprites.drawPlayer(ctx, api.player);

        const pct = Math.min(100, Math.floor((progressDist / goalDist) * 100));

        ctx.fillStyle = "rgba(0,0,0,0.55)";
        ctx.fillRect(16, 14, 185, 18);
        ctx.fillStyle = "#8be9fd";
        ctx.fillRect(18, 16, (181 * pct) / 100, 14);
        ctx.fillStyle = "#fff";
        ctx.font = "bold 11px Courier New";
        ctx.fillText(`ANILLOS: ${pct}%`, 24, 27);
      }
    };
  };

  // ============================================================
  // 3-2 CARRERA ESPACIAL
  // Cuatro alturas, cinco medallas y estrella final.
  // ============================================================

  F["3-2"] = function () {
    let shootCd = 0;
    let chasers = [];
    let hazards = [];
    let spawnCd = 0;
    let medals = [];
    let collected = 0;
    let starActive = false;

    const platforms = [
      { x: 0, y: 400, w: 800, h: 14 },
      { x: 0, y: 310, w: 800, h: 14 },
      { x: 0, y: 220, w: 800, h: 14 },
      { x: 0, y: 130, w: 800, h: 14 }
    ];

    function createMedals() {
      medals = [
        { x: 280, y: 365, collected: false },
        { x: 590, y: 275, collected: false },
        { x: 230, y: 185, collected: false },
        { x: 550, y: 95, collected: false },
        { x: 390, y: 275, collected: false }
      ];
    }

    return {
      init(api) {
        const p = api.player;

        p.x = 70;
        p.y = 400 - 26;
        p.w = 38;
        p.h = 26;
        p.vx = 0;
        p.vy = 0;
        p.onGround = true;
        p.facing = 1;

        shootCd = 0;
        chasers = [];
        hazards = [];
        spawnCd = 1.5;
        collected = 0;
        starActive = false;

        createMedals();

        api.setObjective("¡Recoge las 5 medallas para revelar la estrella!");
      },

      update(dt, api) {
        const p = api.player;
        const speed = 245;
        const previousBottom = p.y + p.h;

        if (api.keys.left) {
          p.x -= speed * dt;
          p.facing = -1;
        }

        if (api.keys.right) {
          p.x += speed * dt;
          p.facing = 1;
        }

        p.x = api.clamp(p.x, 10, 750);

        // Salto entre las cuatro alturas
        if (api.justPressed.jump && p.onGround) {
          p.vy = -500;
          p.onGround = false;
          api.AudioFX.jump();
        }

        p.vy = Math.min(680, p.vy + 1150 * dt);
        p.y += p.vy * dt;
        p.onGround = false;

        for (const platform of platforms) {
          const horizontalOverlap =
            p.x + p.w > platform.x &&
            p.x < platform.x + platform.w;

          if (
            horizontalOverlap &&
            p.vy >= 0 &&
            previousBottom <= platform.y + 8 &&
            p.y + p.h >= platform.y
          ) {
            p.y = platform.y - p.h;
            p.vy = 0;
            p.onGround = true;
          }
        }

        if (api.keys.down && p.onGround) {
          p.y += 5;
          p.onGround = false;
          p.vy = 100;
        }

        if (p.y > 455) {
          p.y = 400 - p.h;
          p.vy = 0;
          p.onGround = true;
          api.damagePlayer(1, "¡Cuidado! Has caído fuera de la pista.");
        }

        // Disparo del automóvil
        shootCd = Math.max(0, shootCd - dt);

        if (api.keys.shoot && shootCd <= 0) {
          shootCd = p.powerTimer > 0 ? 0.09 : 0.11;

          api.spawnPlayerBullet(
            p.facing === 1 ? p.x + p.w : p.x - 8,
            p.y + 8,
            520 * p.facing,
            0,
            { color: "#ffd447" }
          );

          api.AudioFX.shoot();
        }

        // Recoger medallas
        for (const medal of medals) {
          if (medal.collected) continue;

          const box = {
            x: medal.x - 10,
            y: medal.y - 10,
            w: 20,
            h: 20
          };

          if (api.rectsOverlap(p, box)) {
            medal.collected = true;
            collected += 1;
            api.addScore(150);
            api.AudioFX.powerup();
          }
        }

        if (collected >= 5 && !starActive) {
          starActive = true;
          api.setObjective("¡Las 5 medallas reunidas! ¡Alcanza la estrella!");
          api.AudioFX.powerup();
        }

        if (starActive) {
          const starBox = {
            x: 710,
            y: 72,
            w: 30,
            h: 35
          };

          if (api.rectsOverlap(p, starBox)) {
            api.winLevel("¡Has completado la carrera espacial de Saturno!");
            return;
          }
        }

        // Enemigos y obstáculos
        spawnCd -= dt;

        if (spawnCd <= 0) {
          spawnCd = 2.1;

          const platformIndex = Math.floor(Math.random() * 3);
          const platform = platforms[platformIndex];

          if (Math.random() < 0.65) {
            chasers.push({
              x: 830,
              y: platform.y - 28,
              w: 30,
              h: 28,
              vx: -190,
              hp: 2
            });
          } else {
            hazards.push({
              x: 830,
              y: platform.y - 18,
              w: 24,
              h: 18,
              vx: -170
            });
          }
        }

        for (let i = chasers.length - 1; i >= 0; i--) {
          const c = chasers[i];
          c.x += c.vx * dt;

          if (c.x < -50) {
            chasers.splice(i, 1);
            continue;
          }

          for (let j = api.bullets.length - 1; j >= 0; j--) {
            if (api.rectsOverlap(api.bullets[j], c)) {
              const bullet = api.bullets[j];
              api.bullets.splice(j, 1);
              c.hp -= bullet.dmg || 1;

              api.AudioFX.hit();

              if (c.hp <= 0) {
                api.burst(c.x + 15, c.y + 14, "#38e58d", 10);
                api.addScore(110);
                chasers.splice(i, 1);
                break;
              }
            }
          }

          if (chasers[i] && api.rectsOverlap(p, chasers[i])) {
            api.damagePlayer(1, "Un marcador espacial chocó contra tu automóvil.");
          }
        }

        for (let i = hazards.length - 1; i >= 0; i--) {
          const h = hazards[i];
          h.x += h.vx * dt;

          if (h.x < -40) {
            hazards.splice(i, 1);
            continue;
          }

          if (api.rectsOverlap(p, h)) {
            hazards.splice(i, 1);
            api.damagePlayer(1, "Pasaste sobre una trampa de la pista.");
          }
        }
      },

      draw(ctx, api) {
        api.Sprites.drawSpaceBackdrop(ctx, api.time, 2, api.time * 80);
        drawSaturnPlanet(ctx, 180, 85, 48);

        platforms.forEach((platform, idx) => {
          ctx.fillStyle = ["#24478f", "#30236b", "#24478f", "#30236b"][idx];
          ctx.fillRect(platform.x, platform.y, platform.w, platform.h);

          ctx.fillStyle = "#ffae42";
          for (let x = 0; x < 800; x += 65) {
            ctx.fillRect(x, platform.y + 4, 30, 4);
          }
        });

        for (const medal of medals) {
          if (medal.collected) continue;

          ctx.save();
          ctx.fillStyle = "#ffd447";
          ctx.beginPath();
          ctx.arc(medal.x, medal.y, 9, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "#fff4a3";
          ctx.fillRect(medal.x - 2, medal.y - 6, 4, 12);
          ctx.restore();
        }

        for (const c of chasers) {
          ctx.fillStyle = "#38e58d";
          ctx.fillRect(c.x, c.y, c.w, c.h);
          ctx.fillStyle = "#ff3b5c";
          ctx.fillRect(c.x + 6, c.y + 6, 8, 8);
        }

        for (const h of hazards) {
          ctx.fillStyle = "#ff3b5c";
          ctx.beginPath();
          ctx.moveTo(h.x, h.y + h.h);
          ctx.lineTo(h.x + h.w / 2, h.y);
          ctx.lineTo(h.x + h.w, h.y + h.h);
          ctx.fill();
        }

        if (starActive) {
          api.Sprites.drawStar(ctx, 725, 88, api.time, 22);
        }

        api.Sprites.drawPlayer(ctx, api.player);

        ctx.fillStyle = "rgba(0,0,0,0.65)";
        ctx.fillRect(16, 14, 190, 38);
        ctx.fillStyle = "#ffd447";
        ctx.font = "bold 12px Courier New";
        ctx.fillText(`MEDALLAS: ${collected} / 5`, 24, 29);
        ctx.fillStyle = "#fff";
        ctx.font = "10px Courier New";
        ctx.fillText(starActive ? "¡BUSCA LA ESTRELLA!" : "REÚNE LAS MEDALLAS", 24, 44);
      }
    };
  };

  // ============================================================
  // 3-3 COMBATE ESPACIAL
  // Se conserva la mecánica original de cuatro oleadas.
  // ============================================================

  F["3-3"] = function () {
    let wave = 1;
    let maxWaves = 4;
    let shootCd = 0;
    let fighters = [];

    function spawnWave(num) {
      fighters = [];
      const count = 4 + num * 2;

      for (let i = 0; i < count; i++) {
        fighters.push({
          x: 780 + (i % 4) * 70,
          y: 65 + (i * 55) % 340,
          w: 32,
          h: 24,
          vx: -90 - num * 15,
          vy: (i % 2 === 0 ? 1 : -1) * 75,
          hp: num >= 3 ? 3 : 2,
          fireCd: 0.9 + (i % 3) * 0.5
        });
      }
    }

    return {
      init(api) {
        const p = api.player;
        p.x = 75;
        p.y = 225;
        p.w = 36;
        p.h = 24;
        wave = 1;
        shootCd = 0;
        spawnWave(wave);
        api.spawnPowerPickup(390, 230);
      },

      update(dt, api) {
        const p = api.player;
        const spd = 270;

        if (api.keys.left) p.x -= spd * dt;
        if (api.keys.right) p.x += spd * dt;
        if (api.keys.up) p.y -= spd * dt;
        if (api.keys.down) p.y += spd * dt;

        p.x = api.clamp(p.x, 12, 740);
        p.y = api.clamp(p.y, 18, 438);

        shootCd = Math.max(0, shootCd - dt);

        if (api.keys.shoot && shootCd <= 0) {
          shootCd = p.powerTimer > 0 ? 0.09 : 0.11;

          api.spawnPlayerBullet(p.x + p.w, p.y + 10, 560, 0, {
            color: "#45f0ff",
            w: 14,
            h: 5
          });

          api.AudioFX.shoot();
        }

        for (let i = fighters.length - 1; i >= 0; i--) {
          const f = fighters[i];
          f.x += f.vx * dt;
          f.y += f.vy * dt;

          if (f.y < 30 || f.y > 420) f.vy *= -1;
          if (f.x < 460) f.vx = Math.abs(f.vx) * 0.4;
          if (f.x > 740) f.vx = -Math.abs(f.vx);

          f.fireCd -= dt;

          if (f.fireCd <= 0) {
            f.fireCd = 1.5;

            api.spawnEnemyBullet(
              f.x,
              f.y + 12,
              -260,
              (p.y - f.y) * 0.4,
              5,
              "#ff4b6e"
            );
          }

          for (let j = api.bullets.length - 1; j >= 0; j--) {
            if (api.rectsOverlap(api.bullets[j], f)) {
              const bullet = api.bullets[j];
              api.bullets.splice(j, 1);
              f.hp -= bullet.dmg || 1;

              api.AudioFX.hit();

              if (f.hp <= 0) {
                api.burst(f.x + 16, f.y + 12, "#ffae42", 10);
                api.addScore(120);
                fighters.splice(i, 1);
                break;
              }
            }
          }

          if (fighters[i] && api.rectsOverlap(p, fighters[i])) {
            api.damagePlayer(1);
          }
        }

        if (fighters.length === 0) {
          if (wave < maxWaves) {
            wave += 1;
            spawnWave(wave);
            api.AudioFX.powerup();
          } else {
            api.winLevel("¡Has despejado el sector espacial rumbo a Titán!");
          }
        }
      },

      draw(ctx, api) {
        api.Sprites.drawSpaceBackdrop(ctx, api.time, 2, api.time * 150);

        for (const f of fighters) {
          ctx.fillStyle = "#b54bff";
          ctx.fillRect(f.x, f.y + 6, f.w, 12);
          ctx.fillStyle = "#ffd447";
          ctx.fillRect(f.x + 6, f.y, 16, 24);
        }

        api.Sprites.drawPlayer(ctx, api.player);

        ctx.fillStyle = "rgba(0,0,0,0.55)";
        ctx.fillRect(16, 14, 170, 18);
        ctx.fillStyle = "#ffd447";
        ctx.font = "bold 11px Courier New";
        ctx.fillText(`OLEADA: ${wave} / ${maxWaves}`, 24, 27);
      }
    };
  };

  // ============================================================
  // 3-4 TITÁN: ROBOT ARAÑA ESPACIAL
  // Se conservan las cuatro patas, bombas, misiles y núcleo.
  // ============================================================

  F["3-4"] = function () {
    let phase = "air";
    let saucersDestroyed = 0;
    const saucersNeeded = 8;

    let spawnCd = 0;
    let shootCd = 0;
    let saucers = [];
    let spider = null;

    let bombs = [];
    let pickups = [];
    let missiles = [];

    let missileMode = false;
    let attackState = "move";
    let attackTimer = 0;
    let saucerSpawnTimer = 0;
    let centralHp = 0;
    const centralMaxHp = 18;

    let damageFunctionOriginal = null;
    let damageFunctionWrapped = null;

    function createPickup(x, y) {
      pickups.push({
        x: x,
        y: y,
        w: 22,
        h: 22,
        vy: 0,
        pulse: 0
      });
    }

    function createSpider() {
      return {
        x: 510,
        y: 115,
        w: 180,
        h: 150,
        vx: -85,
        fireCd: 1.4,
        flash: 0,
        legs: [
          { id: "PATA 1", ox: 28, oy: 110, hp: 8, maxHp: 8, side: -1 },
          { id: "PATA 2", ox: 68, oy: 125, hp: 8, maxHp: 8, side: -1 },
          { id: "PATA 3", ox: 112, oy: 125, hp: 8, maxHp: 8, side: 1 },
          { id: "PATA 4", ox: 152, oy: 110, hp: 8, maxHp: 8, side: 1 }
        ],
        centralActive: false
      };
    }

    function allLegsDestroyed() {
      return spider && spider.legs.every(function (leg) {
        return leg.hp <= 0;
      });
    }

    function spawnSaucer() {
      saucers.push({
        x: 820,
        y: 55 + Math.random() * 190,
        w: 38,
        h: 22,
        vx: -165 - Math.random() * 45,
        hp: 2,
        fireCd: 1.6
      });
    }

    function spawnBomb(api, x, y, playerX) {
      bombs.push({
        x: x,
        y: y,
        w: 13,
        h: 13,
        vx: (playerX - x) * 0.22,
        vy: 175,
        spin: 0
      });
    }

    return {
      init(api) {
        const p = api.player;

        p.x = 80;
        p.y = 220;
        p.w = 34;
        p.h = 30;

        phase = "air";
        saucersDestroyed = 0;
        saucers = [];
        spider = null;
        bombs = [];
        pickups = [];
        missiles = [];
        missileMode = false;

        spawnCd = 0.5;
        shootCd = 0;
        attackState = "move";
        attackTimer = 0;
        saucerSpawnTimer = 0;
        centralHp = centralMaxHp;

        // Detecta los impactos comunicados mediante damagePlayer.
        if (!damageFunctionOriginal) {
          damageFunctionOriginal = api.damagePlayer;
          damageFunctionWrapped = function () {
            if (phase === "boss") {
              missileMode = false;
            }
            return damageFunctionOriginal.apply(api, arguments);
          };
          api.damagePlayer = damageFunctionWrapped;
        }

        api.spawnPowerPickup(400, 210);
      },

      update(dt, api) {
        const p = api.player;

        // --------------------------------------------------------
        // FASE AÉREA: destruir ocho platillos.
        // --------------------------------------------------------

        if (phase === "air") {
          const spd = 255;

          if (api.keys.left) {
            p.x -= spd * dt;
            p.facing = -1;
          }
          if (api.keys.right) {
            p.x += spd * dt;
            p.facing = 1;
          }
          if (api.keys.up) p.y -= spd * dt;
          if (api.keys.down) p.y += spd * dt;

          p.x = api.clamp(p.x, 12, 740);
          p.y = api.clamp(p.y, 20, 390);

          shootCd = Math.max(0, shootCd - dt);

          if (api.keys.shoot && shootCd <= 0) {
            shootCd = p.powerTimer > 0 ? 0.09 : 0.11;

            api.spawnPlayerBullet(
              p.x + p.w,
              p.y + 12,
              540,
              0,
              { color: "#ffae42" }
            );

            api.AudioFX.shoot();
          }

          spawnCd -= dt;

          if (spawnCd <= 0 && saucers.length < 4 && saucersDestroyed < saucersNeeded) {
            spawnCd = 0.85;
            spawnSaucer();
          }

          for (let i = saucers.length - 1; i >= 0; i--) {
            const s = saucers[i];
            s.x += s.vx * dt;
            s.fireCd -= dt;

            if (s.fireCd <= 0) {
              s.fireCd = 1.8;

              api.spawnEnemyBullet(
                s.x,
                s.y + 10,
                -240,
                (p.y - s.y) * 0.2,
                5,
                "#45f0ff"
              );
            }

            if (s.x < -50) {
              saucers.splice(i, 1);
              continue;
            }

            for (let j = api.bullets.length - 1; j >= 0; j--) {
              if (api.rectsOverlap(api.bullets[j], s)) {
                const bullet = api.bullets[j];
                api.bullets.splice(j, 1);
                s.hp -= bullet.dmg || 1;

                api.AudioFX.hit();

                if (s.hp <= 0) {
                  api.burst(s.x + 18, s.y + 9, "#45f0ff", 12);
                  api.addScore(120);
                  saucers.splice(i, 1);
                  saucersDestroyed += 1;
                  break;
                }
              }
            }

            if (saucers[i] && api.rectsOverlap(p, saucers[i])) {
              api.damagePlayer(1);
            }
          }

          if (saucersDestroyed >= saucersNeeded) {
            phase = "boss";
            saucers = [];
            api.enemyBullets.length = 0;

            api.setForm("tank", "TANQUE DE COMBATE");
            api.setObjective("¡Destruye los cuatro puntos débiles de las patas!");

            p.x = 370;
            p.y = 370;
            p.w = 48;
            p.h = 34;
            p.vx = 0;
            p.vy = 0;
            p.onGround = true;

            spider = createSpider();
            bombs = [];
            pickups = [];
            missiles = [];
            missileMode = false;
          }

          return;
        }

        // --------------------------------------------------------
        // FASE JEFE: tanque sobre el suelo.
        // --------------------------------------------------------

        p.y = 370;
        p.vy = 0;
        p.onGround = true;

        const tankSpeed = 240;

        if (api.keys.left) {
          p.x -= tankSpeed * dt;
          p.facing = -1;
        }

        if (api.keys.right) {
          p.x += tankSpeed * dt;
          p.facing = 1;
        }

        p.x = api.clamp(p.x, 10, 742);

        if (!spider) return;

        if (spider.flash > 0) {
          spider.flash -= dt;
        }

        spider.x += spider.vx * dt;

        if (spider.x < 390) {
          spider.x = 390;
          spider.vx = Math.abs(spider.vx);
        }

        if (spider.x > 610) {
          spider.x = 610;
          spider.vx = -Math.abs(spider.vx);
        }

        // Disparo del tanque.
        // J dispara hacia arriba. Con Power-Up dispara más rápido.
        if (api.keys.shoot) {
          shootCd = Math.max(0, shootCd - dt);
        } else {
          shootCd = Math.max(0, shootCd - dt);
        }

        if (api.keys.shoot && shootCd <= 0) {
          shootCd = missileMode ? 0.65 : (p.powerTimer > 0 ? 0.09 : 0.11);

          if (missileMode && spider.centralActive) {
            missiles.push({
              x: p.x + p.w / 2 - 5,
              y: p.y - 5,
              w: 10,
              h: 16,
              speed: 300,
              damage: 4
            });
          } else {
            api.spawnPlayerBullet(
              p.x + p.w / 2 - 3,
              p.y - 8,
              0,
              -560,
              { color: "#ffd447", w: 7, h: 13 }
            );
          }

          api.AudioFX.shoot();
        }

        // Bombas lanzadas por la araña.
        spider.fireCd -= dt;

        if (spider.fireCd <= 0) {
          spider.fireCd = 1.45;

          const activeLegs = spider.legs.filter(function (leg) {
            return leg.hp > 0;
          });

          if (activeLegs.length > 0) {
            const leg = activeLegs[Math.floor(Math.random() * activeLegs.length)];

            spawnBomb(
              api,
              spider.x + leg.ox,
              spider.y + leg.oy,
              p.x + p.w / 2
            );
          } else {
            spawnBomb(
              api,
              spider.x + 90,
              spider.y + 100,
              p.x + p.w / 2
            );
          }
        }

        // Movimiento y colisión de bombas
        for (let i = bombs.length - 1; i >= 0; i--) {
          const bomb = bombs[i];

          bomb.x += bomb.vx * dt;
          bomb.y += bomb.vy * dt;
          bomb.spin += dt * 8;

          if (bomb.y > 395 || bomb.x < -30 || bomb.x > 830) {
            api.burst(bomb.x, bomb.y, "#ffae42", 7);
            bombs.splice(i, 1);
            continue;
          }

          if (api.rectsOverlap(p, bomb)) {
            bombs.splice(i, 1);
            api.burst(bomb.x, bomb.y, "#ff3b5c", 10);
            api.damagePlayer(1, "¡Una bomba de la araña impactó el tanque!");
          }
        }

        // Power-Ups que caen al destruir las cuatro patas.
        for (let i = pickups.length - 1; i >= 0; i--) {
          const pickup = pickups[i];
          pickup.pulse += dt;

          if (pickup.y < 376) {
            pickup.y = Math.min(376, pickup.y + 90 * dt);
          }

          if (api.rectsOverlap(p, pickup)) {
            pickups.splice(i, 1);
            missileMode = true;
            api.AudioFX.powerup();
            api.setObjective("¡MISILES ACTIVADOS! Dispara al núcleo central.");
          }
        }

        // Comprobar balas contra los cuatro puntos débiles.
        if (!spider.centralActive) {
          for (let j = api.bullets.length - 1; j >= 0; j--) {
            const b = api.bullets[j];
            let hitLeg = false;

            for (const leg of spider.legs) {
              if (leg.hp <= 0) continue;

              const lx = spider.x + leg.ox;
              const ly = spider.y + leg.oy;

              const box = {
                x: lx - 13,
                y: ly - 13,
                w: 26,
                h: 26
              };

              if (api.rectsOverlap(b, box)) {
                leg.hp -= b.dmg || 1;
                spider.flash = 0.08;
                api.AudioFX.hit();
                api.burst(lx, ly, "#ff3b5c", 6);

                hitLeg = true;

                if (leg.hp <= 0) {
                  api.burst(lx, ly, "#ffd447", 18);
                  api.AudioFX.explode();
                  api.addScore(250);
                  createPickup(lx, 370);
                }

                break;
              }
            }

            if (hitLeg) {
              api.bullets.splice(j, 1);
            }
          }

          if (allLegsDestroyed()) {
            spider.centralActive = true;
            centralHp = centralMaxHp;

            attackState = "charge";
            attackTimer = 2.5;
            api.AudioFX.powerup();
            api.setObjective("¡NÚCLEO EXPUESTO! Sobrevive a sus ataques y usa misiles.");
          }
        }

        // Segunda fase: ataques de embestida y desplazamientos.
        if (spider.centralActive) {
          attackTimer -= dt;

          if (attackState === "charge") {
            if (attackTimer <= 0) {
              attackState = "dive";
              attackTimer = 1.2;
            }
          } else if (attackState === "dive") {
            const targetX = p.x + p.w / 2 - spider.w / 2;
            spider.x += Math.sign(targetX - spider.x) * 250 * dt;

            if (attackTimer <= 0) {
              attackState = "retreat";
              attackTimer = 1.1;
            }
          } else if (attackState === "retreat") {
            spider.x += (510 - spider.x) * Math.min(1, dt * 2.5);

            if (attackTimer <= 0) {
              attackState = "move";
              attackTimer = 2.4;
            }
          } else if (attackState === "move") {
            spider.x += spider.vx * 1.5 * dt;

            if (spider.x < 390 || spider.x > 610) {
              spider.vx *= -1;
            }

            if (attackTimer <= 0) {
              attackState = "saucers";
              attackTimer = 4;
              saucerSpawnTimer = 0;
            }
          } else if (attackState === "saucers") {
            spider.x += (510 - spider.x) * Math.min(1, dt * 2);

            saucerSpawnTimer -= dt;

            if (saucerSpawnTimer <= 0) {
              saucerSpawnTimer = 0.9;
              spawnSaucer();
            }

            if (attackTimer <= 0) {
              attackState = "charge";
              attackTimer = 2.2;
            }
          }

          const coreBox = {
            x: spider.x + 77,
            y: spider.y + 55,
            w: 26,
            h: 26
          };

          // Misiles guiados automáticamente hacia el núcleo.
          for (let i = missiles.length - 1; i >= 0; i--) {
            const missile = missiles[i];

            const targetX = spider.x + 90;
            const targetY = spider.y + 68;

            const dx = targetX - missile.x;
            const dy = targetY - missile.y;
            const distance = Math.sqrt(dx * dx + dy * dy) || 1;

            missile.x += (dx / distance) * missile.speed * dt;
            missile.y += (dy / distance) * missile.speed * dt;

            const missileBox = {
              x: missile.x,
              y: missile.y,
              w: missile.w,
              h: missile.h
            };

            if (api.rectsOverlap(missileBox, coreBox)) {
              centralHp -= missile.damage;
              missiles.splice(i, 1);

              api.burst(targetX, targetY, "#ff3b5c", 12);
              api.AudioFX.hit();
              continue;
            }

            if (
              missile.x < -30 ||
              missile.x > 830 ||
              missile.y < -30 ||
              missile.y > 490
            ) {
              missiles.splice(i, 1);
            }
          }

          // Los disparos normales también pueden golpear el núcleo.
          for (let j = api.bullets.length - 1; j >= 0; j--) {
            const b = api.bullets[j];

            if (api.rectsOverlap(b, coreBox)) {
              api.bullets.splice(j, 1);
              centralHp -= b.dmg || 1;

              api.burst(spider.x + 90, spider.y + 68, "#ff3b5c", 7);
              api.AudioFX.hit();
            }
          }

          // Naves de la fase final.
          for (let i = saucers.length - 1; i >= 0; i--) {
            const s = saucers[i];

            s.x += s.vx * dt;
            s.fireCd -= dt;

            if (s.fireCd <= 0) {
              s.fireCd = 2;

              api.spawnEnemyBullet(
                s.x,
                s.y + 10,
                -230,
                (p.y - s.y) * 0.25,
                5,
                "#ff4b6e"
              );
            }

            if (s.x < -50) {
              saucers.splice(i, 1);
              continue;
            }

            for (let j = api.bullets.length - 1; j >= 0; j--) {
              if (api.rectsOverlap(api.bullets[j], s)) {
                const bullet = api.bullets[j];
                api.bullets.splice(j, 1);
                s.hp -= bullet.dmg || 1;

                api.AudioFX.hit();

                if (s.hp <= 0) {
                  api.burst(s.x + 18, s.y + 10, "#45f0ff", 12);
                  api.addScore(150);
                  saucers.splice(i, 1);

                  if (Math.random() < 0.65) {
                    createPickup(s.x, 350);
                  }

                  break;
                }
              }
            }

            if (saucers[i] && api.rectsOverlap(p, saucers[i])) {
              api.damagePlayer(1, "Una nave enemiga chocó contra el tanque.");
            }
          }

          // Derrota del jefe.
          if (centralHp <= 0) {
            api.burst(spider.x + 90, spider.y + 68, "#45f0ff", 45);
            api.burst(spider.x + 90, spider.y + 100, "#ffd447", 25);
            api.AudioFX.explode();
            api.addScore(1200);

            spider = null;
            api.winLevel("¡Has derrotado al Robot Araña Espacial y liberado Titán!");
            return;
          }
        }

        // Colisión del cuerpo de la araña con el tanque.
        if (spider && api.rectsOverlap(p, {
          x: spider.x + 35,
          y: spider.y + 65,
          w: spider.w - 70,
          h: 70
        })) {
          api.damagePlayer(1, "¡El Robot Araña golpeó el tanque!");
        }
      },

      draw(ctx, api) {
        if (phase === "air") {
          api.Sprites.drawSpaceBackdrop(ctx, api.time, 2, api.time * 130);
          drawSaturnPlanet(ctx, 640, 120, 50);

          for (const s of saucers) {
            ctx.fillStyle = "#38e58d";
            ctx.fillRect(s.x, s.y + 6, s.w, 10);
            ctx.fillStyle = "#45f0ff";
            ctx.fillRect(s.x + 9, s.y, 18, 8);
          }

          ctx.fillStyle = "rgba(0,0,0,0.55)";
          ctx.fillRect(16, 14, 210, 18);
          ctx.fillStyle = "#45f0ff";
          ctx.font = "bold 11px Courier New";
          ctx.fillText(`PLATILLOS: ${saucersDestroyed} / ${saucersNeeded}`, 24, 27);

          api.Sprites.drawPlayer(ctx, api.player);
          return;
        }

        // Superficie de Titán
        api.Sprites.drawSpaceBackdrop(ctx, api.time, 2, 0);

        ctx.fillStyle = "#614228";
        ctx.fillRect(0, 404, 800, 76);
        ctx.fillStyle = "#a67548";
        ctx.fillRect(0, 404, 800, 8);

        if (spider) {
          // Cuatro patas metálicas
          ctx.lineWidth = 9;
          ctx.lineCap = "round";

          spider.legs.forEach(function (leg) {
            const x = spider.x + leg.ox;
            const y = spider.y + leg.oy;

            ctx.strokeStyle = leg.hp > 0 ? "#94a3b8" : "#3f4652";
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + (leg.side * 24), 405);
            ctx.stroke();

            ctx.fillStyle = "#64748b";
            ctx.beginPath();
            ctx.arc(x, y, 9, 0, Math.PI * 2);
            ctx.fill();

            if (leg.hp > 0) {
              api.Sprites.drawWeakPoint(
                ctx,
                x,
                y,
                13,
                api.time,
                true
              );
            } else {
              ctx.fillStyle = "#374151";
              ctx.beginPath();
              ctx.arc(x, y, 7, 0, Math.PI * 2);
              ctx.fill();
            }
          });

          // Chasis central
          ctx.fillStyle = spider.flash > 0 ? "#ffffff" : "#402659";
          ctx.fillRect(spider.x + 25, spider.y + 15, 130, 105);

          ctx.fillStyle = "#6d4a91";
          ctx.fillRect(spider.x + 43, spider.y + 28, 94, 18);

          if (spider.centralActive) {
            api.Sprites.drawWeakPoint(
              ctx,
              spider.x + 90,
              spider.y + 68,
              19,
              api.time,
              true
            );
          } else {
            ctx.fillStyle = "#ff3b5c";
            ctx.fillRect(spider.x + 76, spider.y + 52, 28, 24);
            ctx.fillStyle = "#ffae42";
            ctx.fillRect(spider.x + 84, spider.y + 58, 12, 12);
          }

          if (!spider.centralActive) {
            const legHp = spider.legs.reduce(function (sum, leg) {
              return sum + Math.max(0, leg.hp);
            }, 0);

            api.Sprites.drawBossBar(
              ctx,
              "ROBOT ARAÑA - CUATRO PATAS",
              legHp,
              32,
              "#ff3b5c"
            );
          } else {
            api.Sprites.drawBossBar(
              ctx,
              "NÚCLEO CENTRAL",
              Math.max(0, centralHp),
              centralMaxHp,
              "#ff3b5c"
            );
          }
        }

        // Bombas
        for (const bomb of bombs) {
          ctx.save();
          ctx.translate(bomb.x + 6, bomb.y + 6);
          ctx.rotate(bomb.spin);

          ctx.fillStyle = "#ffae42";
          ctx.fillRect(-6, -6, 12, 12);
          ctx.fillStyle = "#ff3b5c";
          ctx.fillRect(-3, -3, 6, 6);

          ctx.restore();
        }

        // Power-Ups
        for (const pickup of pickups) {
          const pulse = Math.sin(pickup.pulse * 6) * 3;

          ctx.fillStyle = "#ffd447";
          ctx.fillRect(pickup.x - 2, pickup.y - 2 + pulse, 26, 26);

          ctx.fillStyle = "#ffffff";
          ctx.fillRect(pickup.x + 5, pickup.y + 5 + pulse, 12, 12);

          ctx.fillStyle = "#ff3b5c";
          ctx.font = "bold 12px Courier New";
          ctx.fillText("M", pickup.x + 7, pickup.y + 16 + pulse);
        }

        // Misiles guiados
        for (const missile of missiles) {
          ctx.fillStyle = "#45f0ff";
          ctx.fillRect(missile.x, missile.y, missile.w, missile.h);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(missile.x + 3, missile.y + 3, 4, 7);
        }

        // Naves de la fase final
        for (const s of saucers) {
          ctx.fillStyle = "#38e58d";
          ctx.fillRect(s.x, s.y + 6, s.w, 10);
          ctx.fillStyle = "#45f0ff";
          ctx.fillRect(s.x + 9, s.y, 18, 8);
        }

        if (missileMode) {
          ctx.fillStyle = "rgba(0,0,0,0.65)";
          ctx.fillRect(560, 14, 220, 24);
          ctx.fillStyle = "#45f0ff";
          ctx.font = "bold 12px Courier New";
          ctx.fillText("MISILES ACTIVADOS", 574, 30);
        }

        api.Sprites.drawPlayer(ctx, api.player);
      }
    };
  };

})(window.DW = window.DW || {});
