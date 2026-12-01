/* js/levels_neptune.js - Mundo 4: Neptuno
   Subniveles 4-1, 4-2 y 4-3.
   4-1: Jefe Tres Caballos Kelpies.
   4-2: Jefe Tigre Dientes de Saber con tres fases.
   4-3: Jefe Quimera Celestial.
*/
(function (DW) {
  "use strict";

  const F = (DW.LevelFactories = DW.LevelFactories || {});

  // ============================================================
  // 4-1 SURF INTERGALÁCTICO + JEFE TRES CABALLOS KELPIES
  // ============================================================
  F["4-1"] = function () {
    let phase = "surf";
    let surfTimer = 0;
    let spawnCd = 0;
    let shootCd = 0;
    let enemies = [];
    let horseWaves = [];
    let lightning = [];
    let boss = null;
    let stunTimer = 0;

    return {
      init(api) {
        const p = api.player;

        p.x = 90;
        p.y = 300;
        p.w = 38;
        p.h = 30;

        phase = "surf";
        surfTimer = 0;
        spawnCd = 0.5;
        shootCd = 0;
        enemies = [];
        horseWaves = [];
        lightning = [];
        boss = null;
        stunTimer = 0;

        api.spawnPowerPickup(380, 260);
      },

      update(dt, api) {
        const p = api.player;
        const spd = 255;

        if (stunTimer > 0) {
          stunTimer = Math.max(0, stunTimer - dt);
        }

        const playerStunned = stunTimer > 0;

        if (!playerStunned) {
          if (api.keys.left) p.x -= spd * dt;
          if (api.keys.right) p.x += spd * dt;
          if (api.keys.up) p.y -= spd * dt;
          if (api.keys.down) p.y += spd * dt;

          if (api.justPressed.jump) {
            p.y -= 44;
            api.AudioFX.jump();
          }
        }

        p.x = api.clamp(p.x, 16, phase === "boss" ? 500 : 730);
        p.y = api.clamp(p.y, 175, 428);

        // DISPARO MEJORADO
        shootCd = Math.max(0, shootCd - dt);

        if (!playerStunned && api.keys.shoot && shootCd <= 0) {
          shootCd = p.powerTimer > 0 ? 0.09 : 0.11;

          api.spawnPlayerBullet(
            p.x + p.w,
            p.y + 8,
            540,
            0,
            { color: "#45f0ff", w: 14, h: 5 }
          );

          api.AudioFX.shoot();
        }

        // FASE DE OLEADAS
        if (phase === "surf") {
          surfTimer += dt;
          spawnCd -= dt;

          if (spawnCd <= 0 && surfTimer < 15) {
            spawnCd = Math.max(0.55, 1.05 - surfTimer * 0.03);

            const kind = Math.random() < 0.5 ? "sub" : "wave";

            if (kind === "sub") {
              enemies.push({
                x: 820,
                y: 210 + Math.random() * 195,
                w: 38,
                h: 20,
                vx: -195,
                hp: 2,
                kind: "sub"
              });
            } else {
              horseWaves.push({
                x: 820,
                y: 220 + Math.random() * 170,
                w: 34,
                h: 42,
                vx: -220 - surfTimer * 6,
                hp: 2,
                flash: 0
              });
            }
          }

          if (
            surfTimer >= 16.5 &&
            enemies.length === 0 &&
            horseWaves.length === 0
          ) {
            phase = "boss";

            boss = {
              x: 585,
              y: 165,
              w: 170,
              h: 220,
              cyclesLeft: 4,
              cycleHp: 8,
              maxCycleHp: 8,
              step: "horseWaves",
              timer: 2.8,
              subCd: 0.9,
              minionCd: 2.8,
              minionsSpawned: 0,
              flash: 0,
              freezeTimer: 0,
              powerDropped: false,
              lightning: []
            };

            api.setObjective(
              "¡Tres Caballos Kelpies! Esquiva sus rayos, destruye sus esbirros y dispara al pecho cuando esté expuesto."
            );
          }
        }

        // SUBMARINOS Y ENEMIGOS AUXILIARES
        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];

          e.x += e.vx * dt;

          if (e.x < -60) {
            enemies.splice(i, 1);
            continue;
          }

          let destroyed = false;

          for (let j = api.bullets.length - 1; j >= 0; j--) {
            const b = api.bullets[j];

            if (api.rectsOverlap(b, e)) {
              api.bullets.splice(j, 1);

              e.hp -= b.dmg || 1;
              api.AudioFX.hit();

              if (e.hp <= 0) {
                api.burst(
                  e.x + e.w / 2,
                  e.y + e.h / 2,
                  "#45f0ff",
                  12
                );

                api.addScore(e.kind === "kelpieScout" ? 140 : 110);
                api.AudioFX.explode();

                enemies.splice(i, 1);
                destroyed = true;
                break;
              }
            }
          }

          if (destroyed) continue;

          if (api.rectsOverlap(p, e)) {
            api.damagePlayer(
              1,
              "Un enemigo marino de Neptuno te derribó."
            );
          }
        }

        // OLEADAS DE CABALLOS KELPIES
        for (let i = horseWaves.length - 1; i >= 0; i--) {
          const hw = horseWaves[i];

          hw.x += hw.vx * dt;

          if (hw.flash > 0) {
            hw.flash = Math.max(0, hw.flash - dt);
          }

          if (hw.x < -60) {
            horseWaves.splice(i, 1);
            continue;
          }

          let destroyed = false;

          for (let j = api.bullets.length - 1; j >= 0; j--) {
            const b = api.bullets[j];

            if (api.rectsOverlap(b, hw)) {
              api.bullets.splice(j, 1);

              hw.hp -= b.dmg || 1;
              hw.flash = 0.08;

              api.AudioFX.hit();

              api.burst(
                hw.x + 15,
                hw.y + 20,
                "#45f0ff",
                5
              );

              if (hw.hp <= 0) {
                api.burst(
                  hw.x + 15,
                  hw.y + 20,
                  "#7ce8ff",
                  16
                );

                api.AudioFX.explode();
                api.addScore(150);

                horseWaves.splice(i, 1);
                destroyed = true;
                break;
              }
            }
          }

          if (destroyed) continue;

          if (api.rectsOverlap(p, hw)) {
            horseWaves.splice(i, 1);

            api.damagePlayer(
              1,
              "Una ola furiosa de los Kelpies te golpeó."
            );
          }
        }

        // JEFE: TRES CABALLOS KELPIES
        if (phase === "boss" && boss) {
          if (boss.flash > 0) {
            boss.flash = Math.max(0, boss.flash - dt);
          }

          // ACTIVACIÓN DEL POWER-UP
          if (
            api.justPressed.power &&
            p.powerTimer > 0 &&
            boss.freezeTimer <= 0
          ) {
            boss.freezeTimer = 2.6;

            api.burst(
              boss.x + 34,
              boss.y + 116,
              "#45f0ff",
              24
            );

            api.AudioFX.powerup();

            api.setObjective(
              "¡IMPACTO DIMENSIONAL! El jefe está inmovilizado. ¡Dispara a su pecho!"
            );
          }

          // INMOVILIZACIÓN DEL JEFE
          if (boss.freezeTimer > 0) {
            boss.freezeTimer = Math.max(
              0,
              boss.freezeTimer - dt
            );

            if (boss.freezeTimer <= 0) {
              boss.step = "recharge";
              boss.timer = 1.8;

              api.setObjective(
                "¡El jefe se recupera! Aprovecha su última ventana de vulnerabilidad."
              );
            }
          } else {
            boss.timer -= dt;

            // ATAQUE 1: OLEADAS DE CABALLOS
            if (boss.step === "horseWaves") {
              boss.subCd -= dt;

              if (boss.subCd <= 0) {
                boss.subCd = 0.85;

                horseWaves.push({
                  x: boss.x - 20,
                  y: 190 + Math.random() * 200,
                  w: 40,
                  h: 46,
                  vx: -250,
                  hp: 2,
                  flash: 0
                });
              }

              if (boss.timer <= 0) {
                boss.step = "lightningWarning";
                boss.timer = 1.05;
                boss.lightning = [];

                const positions = [
                  105 + Math.random() * 65,
                  245 + Math.random() * 70,
                  385 + Math.random() * 65
                ];

                positions.forEach((x) => {
                  boss.lightning.push({
                    x,
                    hit: false
                  });
                });

                api.setObjective(
                  "¡Tormenta eléctrica! Observa las columnas luminosas y muévete para esquivar los rayos."
                );
              }
            }

            // AVISO DE RAYOS
            else if (boss.step === "lightningWarning") {
              if (boss.timer <= 0) {
                boss.step = "lightningStrike";
                boss.timer = 0.28;

                api.AudioFX.hit();
              }
            }

            // CAÍDA DE LOS RAYOS
            else if (boss.step === "lightningStrike") {
              for (const bolt of boss.lightning) {
                if (bolt.hit) continue;

                const strikeBox = {
                  x: bolt.x - 17,
                  y: 175,
                  w: 34,
                  h: 300
                };

                if (api.rectsOverlap(p, strikeBox)) {
                  stunTimer = Math.max(stunTimer, 1.15);

                  api.damagePlayer(
                    1,
                    "¡Un rayo de los Kelpies te paralizó!"
                  );
                }

                bolt.hit = true;
              }

              if (boss.timer <= 0) {
                boss.step = "waterJet";
                boss.timer = 1.9;

                api.setObjective(
                  "¡Cuidado con el chorro de agua! Busca una posición segura."
                );
              }
            }

            // CHORRO DE AGUA
            else if (boss.step === "waterJet") {
              const jetBox = {
                x: 0,
                y: 262,
                w: boss.x + 40,
                h: 52
              };

              if (api.rectsOverlap(p, jetBox)) {
                api.damagePlayer(
                  1,
                  "El chorro de agua del Kelpie te impactó."
                );
              }

              if (boss.timer <= 0) {
                boss.step = "recharge";
                boss.timer = 3.2;

                api.setObjective(
                  `¡Recarga del Kelpie! Dispara al pecho brillante. Ciclos restantes: ${boss.cyclesLeft}.`
                );
              }
            }

            // RECARGA: PUNTO DÉBIL EXPUESTO
            else if (boss.step === "recharge") {
              if (boss.timer <= 0) {
                boss.step = "horseWaves";
                boss.timer = 2.8;
                boss.subCd = 0.9;

                api.setObjective(
                  "¡Los Kelpies vuelven a atacar! Esquiva sus oleadas y prepara tu siguiente disparo."
                );
              }
            }
          }

          // ENEMIGOS AUXILIARES
          if (boss.minionsSpawned < 6) {
            boss.minionCd -= dt;

            if (boss.minionCd <= 0) {
              boss.minionCd = 3.6;

              const amount = Math.min(
                2,
                6 - boss.minionsSpawned
              );

              for (let k = 0; k < amount; k++) {
                enemies.push({
                  x: 810 + k * 42,
                  y: 205 + Math.random() * 190,
                  w: 32,
                  h: 28,
                  vx: -165 - Math.random() * 25,
                  hp: 2,
                  kind: "kelpieScout"
                });

                boss.minionsSpawned++;
              }

              api.setObjective(
                "¡Los Kelpies han invocado esbirros! Destrúyelos para ganar puntos."
              );
            }
          }

          const bossBox = {
            x: boss.x - 14,
            y: boss.y - 12,
            w: 142,
            h: 214
          };

          const chestWeak = {
            x: boss.x - 8,
            y: boss.y + 74,
            w: 84,
            h: 84
          };

          const chestExposed =
            boss.step === "recharge" ||
            boss.freezeTimer > 0;

          // IMPACTOS CONTRA EL JEFE
          for (let j = api.bullets.length - 1; j >= 0; j--) {
            const b = api.bullets[j];

            if (
              chestExposed &&
              api.rectsOverlap(b, chestWeak)
            ) {
              api.bullets.splice(j, 1);

              boss.cycleHp -= b.dmg || 1;
              boss.flash = 0.08;

              api.AudioFX.hit();

              api.burst(
                chestWeak.x + chestWeak.w / 2,
                chestWeak.y + chestWeak.h / 2,
                "#45f0ff",
                8
              );

              if (boss.cycleHp <= 0) {
                boss.cyclesLeft--;

                api.burst(
                  boss.x + 70,
                  boss.y + 110,
                  "#ffd447",
                  24
                );

                api.AudioFX.explode();
                api.addScore(250);

                if (boss.cyclesLeft <= 0) {
                  boss = null;

                  api.winLevel(
                    "¡Has derrotado a los Tres Caballos Kelpies tras superar sus cuatro ciclos!"
                  );

                  return;
                }

                boss.cycleHp = boss.maxCycleHp;
                boss.step = "horseWaves";
                boss.timer = 2.8;
                boss.subCd = 0.9;
                boss.freezeTimer = 0;

                if (
                  boss.cyclesLeft === 3 &&
                  !boss.powerDropped
                ) {
                  api.spawnPowerPickup(445, 350);
                  boss.powerDropped = true;

                  api.setObjective(
                    "¡Primer ciclo superado! Recoge el núcleo eléctrico y activa el rayo especial con L."
                  );
                } else {
                  api.setObjective(
                    `¡Ciclo superado! Quedan ${boss.cyclesLeft} ciclos. Prepárate para el siguiente ataque.`
                  );
                }
              }

              continue;
            }

            if (api.rectsOverlap(b, bossBox)) {
              api.bullets.splice(j, 1);
            }
          }
        }
      },

      draw(ctx, api) {
        const sky = ctx.createLinearGradient(0, 0, 0, 180);
        sky.addColorStop(0, "#051937");
        sky.addColorStop(1, "#0b4675");

        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, 800, 185);

        const sea = ctx.createLinearGradient(0, 185, 0, 480);
        sea.addColorStop(0, "#0c6ca8");
        sea.addColorStop(1, "#052d52");

        ctx.fillStyle = sea;
        ctx.fillRect(0, 185, 800, 295);

        ctx.fillStyle = "rgba(180, 240, 255, 0.28)";

        for (let i = 0; i < 6; i++) {
          const wx =
            ((i * 170 - api.time * 180) % 900 + 900) % 900 - 80;

          ctx.fillRect(wx, 210 + i * 42, 70, 4);
        }

        for (const e of enemies) {
          if (e.kind === "kelpieScout") {
            ctx.fillStyle = "#25c6c8";
            ctx.fillRect(e.x, e.y + 7, e.w, 19);

            ctx.fillStyle = "#a5f3fc";
            ctx.fillRect(e.x + 7, e.y, 18, 12);

            ctx.fillStyle = "#ff3b5c";
            ctx.fillRect(e.x + 20, e.y + 8, 5, 5);

            ctx.fillStyle = "#0e7490";
            ctx.fillRect(e.x + 5, e.y + 24, 8, 5);
          } else {
            ctx.fillStyle = "#4d5e80";
            ctx.fillRect(e.x, e.y + 5, e.w, e.h - 5);

            ctx.fillStyle = "#ffae42";
            ctx.fillRect(e.x + 12, e.y, 12, 7);
          }
        }

        for (const hw of horseWaves) {
          ctx.fillStyle =
            hw.flash > 0 ? "#ffffff" : "#7ce8ff";

          ctx.fillRect(
            hw.x,
            hw.y + 12,
            hw.w,
            hw.h - 12
          );

          ctx.fillRect(
            hw.x - 6,
            hw.y,
            20,
            18
          );

          ctx.fillStyle = "#ff3b5c";
          ctx.fillRect(
            hw.x - 2,
            hw.y + 5,
            5,
            5
          );
        }

        if (boss) {
          [0, 1, 2].forEach((idx) => {
            const hx = boss.x + idx * 36;
            const hy = boss.y + (idx === 1 ? -12 : 12);

            ctx.fillStyle =
              boss.flash > 0
                ? "#ffffff"
                : (idx === 1 ? "#169c8e" : "#11757a");

            ctx.fillRect(hx, hy + 40, 56, 150);
            ctx.fillRect(hx - 14, hy, 42, 42);

            ctx.fillStyle = "#ffd447";
            ctx.fillRect(hx - 6, hy + 10, 8, 8);
          });

          if (boss.freezeTimer > 0) {
            ctx.strokeStyle = "#45f0ff";
            ctx.lineWidth = 4;

            ctx.strokeRect(
              boss.x - 18,
              boss.y - 18,
              150,
              230
            );

            ctx.fillStyle = "rgba(69,240,255,0.18)";
            ctx.fillRect(
              boss.x - 18,
              boss.y - 18,
              150,
              230
            );

            ctx.fillStyle = "#ffffff";
            ctx.font = "bold 13px Courier New";
            ctx.textAlign = "center";
            ctx.fillText(
              "INMOVILIZADO",
              boss.x + 55,
              boss.y - 26
            );
          }

          if (boss.step === "lightningWarning") {
            for (const bolt of boss.lightning) {
              ctx.fillStyle = "rgba(255, 212, 71, 0.20)";
              ctx.fillRect(bolt.x - 17, 175, 34, 300);

              ctx.strokeStyle = "#ffd447";
              ctx.lineWidth = 2;
              ctx.setLineDash([8, 7]);

              ctx.beginPath();
              ctx.moveTo(bolt.x, 175);
              ctx.lineTo(bolt.x, 475);
              ctx.stroke();

              ctx.setLineDash([]);

              ctx.fillStyle = "#ffffff";
              ctx.fillRect(bolt.x - 5, 178, 10, 8);
            }

            ctx.fillStyle = "#ffd447";
            ctx.font = "bold 13px Courier New";
            ctx.textAlign = "center";
            ctx.fillText("¡RAYOS INMINENTES!", 400, 155);
          }

          if (boss.step === "lightningStrike") {
            for (const bolt of boss.lightning) {
              ctx.fillStyle = "rgba(69,240,255,0.22)";
              ctx.fillRect(bolt.x - 20, 175, 40, 300);

              ctx.strokeStyle = "#ffffff";
              ctx.lineWidth = 5;

              ctx.beginPath();
              ctx.moveTo(bolt.x, 175);
              ctx.lineTo(bolt.x - 12, 230);
              ctx.lineTo(bolt.x + 13, 265);
              ctx.lineTo(bolt.x - 9, 315);
              ctx.lineTo(bolt.x + 8, 365);
              ctx.lineTo(bolt.x, 475);
              ctx.stroke();

              ctx.strokeStyle = "#45f0ff";
              ctx.lineWidth = 2;
              ctx.stroke();
            }
          }

          if (boss.step === "waterJet") {
            ctx.fillStyle = "rgba(69, 240, 255, 0.85)";
            ctx.fillRect(0, 265, boss.x + 25, 46);

            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 278, boss.x + 25, 18);
          }

          const chestExposed =
            boss.step === "recharge" ||
            boss.freezeTimer > 0;

          api.Sprites.drawWeakPoint(
            ctx,
            boss.x + 34,
            boss.y + 116,
            16,
            api.time,
            chestExposed
          );

          if (chestExposed) {
            ctx.strokeStyle = "#45f0ff";
            ctx.lineWidth = 2;
            ctx.strokeRect(
              boss.x - 8,
              boss.y + 74,
              84,
              84
            );
          }

          const totalHp =
            (boss.cyclesLeft - 1) * boss.maxCycleHp +
            boss.cycleHp;

          api.Sprites.drawBossBar(
            ctx,
            `TRES CABALLOS KELPIES (CICLO ${5 - boss.cyclesLeft}/4)`,
            totalHp,
            4 * boss.maxCycleHp,
            "#45f0ff"
          );
        } else {
          ctx.fillStyle = "rgba(0,0,0,0.5)";
          ctx.fillRect(16, 14, 190, 18);

          ctx.fillStyle = "#45f0ff";
          ctx.fillRect(
            18,
            16,
            Math.min(186, (surfTimer / 16.5) * 186),
            14
          );

          ctx.fillStyle = "#fff";
          ctx.font = "bold 11px Courier New";
          ctx.fillText("OLEADAS MARINAS", 24, 27);
        }

        if (stunTimer > 0) {
          ctx.strokeStyle = "#45f0ff";
          ctx.lineWidth = 3;

          ctx.strokeRect(
            api.player.x - 3,
            api.player.y - 3,
            api.player.w + 6,
            api.player.h + 6
          );

          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 11px Courier New";
          ctx.textAlign = "center";

          ctx.fillText(
            "¡PARALIZADO!",
            api.player.x + api.player.w / 2,
            api.player.y - 10
          );
        }

        api.Sprites.drawPlayer(ctx, api.player);
      }
    };
  };

  // ============================================================
  // 4-2 EL MUNDO CONGELADO + TIGRE DIENTES DE SABER
  // JEFE REDISEÑADO EN TRES FASES
  // ============================================================
  F["4-2"] = function () {
    let phase = "snow";
    let waveTimer = 0;
    let spawnCd = 0;
    let shootCd = 0;

    let foes = [];
    let snowballs = [];
    let meteors = [];
    let tornadoes = [];

    let tiger = null;

    return {
      init(api) {
        const p = api.player;

        p.x = 100;
        p.y = 370;
        p.w = 34;
        p.h = 34;
        p.vx = 0;
        p.vy = 0;
        p.onGround = true;

        phase = "snow";
        waveTimer = 0;
        spawnCd = 0.6;
        shootCd = 0;

        foes = [];
        snowballs = [];
        meteors = [];
        tornadoes = [];
        tiger = null;

        api.spawnPowerPickup(390, 320);
      },

      update(dt, api) {
        const p = api.player;
        const speed = 235;

        // ------------------------------------------------------
        // MOVIMIENTO DEL JUGADOR
        // ------------------------------------------------------
        if (api.keys.left) {
          p.vx = -speed;
          p.facing = -1;
        } else if (api.keys.right) {
          p.vx = speed;
          p.facing = 1;
        } else {
          p.vx *= 0.72;
        }

        if (api.justPressed.jump && p.onGround) {
          p.vy = -650;
          p.onGround = false;
          api.AudioFX.jump();
        }

        p.vy = Math.min(720, p.vy + 1240 * dt);

        p.x = api.clamp(
          p.x + p.vx * dt,
          16,
          phase === "boss" ? 500 : 750
        );

        p.y += p.vy * dt;

        if (p.y >= 370) {
          p.y = 370;
          p.vy = 0;
          p.onGround = true;
        }

        // ------------------------------------------------------
        // DISPARO
        // ------------------------------------------------------
        shootCd = Math.max(0, shootCd - dt);

        if (api.keys.shoot && shootCd <= 0) {
          shootCd = p.powerTimer > 0 ? 0.09 : 0.11;

          const vy = api.keys.up ? -280 : 0;
          const vx = api.keys.up
            ? p.facing * 420
            : p.facing * 500;

          api.spawnPlayerBullet(
            p.x + p.w / 2,
            p.y + 12,
            vx,
            vy,
            { color: "#e0fbff", w: 12, h: 7 }
          );

          api.AudioFX.shoot();
        }

        // ======================================================
        // FASE DE NIEVE: ENEMIGOS Y OLEADAS
        // ======================================================
        if (phase === "snow") {
          waveTimer += dt;
          spawnCd -= dt;

          if (spawnCd <= 0 && waveTimer < 16) {
            spawnCd = Math.max(0.5, 1.15 - waveTimer * 0.04);

            if (Math.random() < 0.55) {
              snowballs.push({
                x: 820,
                y: 378 - Math.random() * 90,
                r: 12 + Math.min(8, waveTimer * 0.4),
                vx: -220 - waveTimer * 8,
                hp: 1
              });
            } else {
              const kinds = ["lobo", "yeti", "oso"];

              foes.push({
                x: 820,
                y: 366,
                w: 32,
                h: 38,
                vx: -145 - Math.random() * 45,
                hp: 3,
                kind: kinds[Math.floor(Math.random() * kinds.length)]
              });
            }
          }

          if (waveTimer >= 17 && foes.length === 0) {
            phase = "boss";
            snowballs = [];

            tiger = {
              x: 550,
              y: 330,
              w: 190,
              h: 174,

              phase: 1,
              hp: 45,
              maxHp: 45,

              // FASE 1: EMBESTIDAS
              state: "warning",
              timer: 1.3,
              dashSpeed: 560,
              pauseTimer: 0,
              flash: 0,

              // FASE 2: ARMADURA
              armorHits: 0,
              armorPickupReady: false,
              armorPickupDropped: false,
              armorPowerUsed: false,
              meteorCd: 1.1,

              // FASE 3: TORNADOS
              tornadoWave: 0,
              tornadoPickupReady: false,
              tornadoPowerUsed: false,
              tornadoCooldown: 0,

              hitFlash: 0
            };

            api.setObjective(
              "¡Tigre Dientes de Saber! Esquiva sus embestidas. Dispara cuando se detenga y brille en rojo."
            );
          }
        }

        // ======================================================
        // BOLAS DE NIEVE
        // ======================================================
        for (let i = snowballs.length - 1; i >= 0; i--) {
          const s = snowballs[i];

          s.x += s.vx * dt;

          if (s.x < -30) {
            snowballs.splice(i, 1);
            continue;
          }

          const box = {
            x: s.x - s.r,
            y: s.y - s.r,
            w: s.r * 2,
            h: s.r * 2
          };

          let hit = false;

          for (let j = api.bullets.length - 1; j >= 0; j--) {
            if (api.rectsOverlap(api.bullets[j], box)) {
              api.bullets.splice(j, 1);

              api.burst(s.x, s.y, "#ffffff", 8);
              api.addScore(50);

              snowballs.splice(i, 1);
              hit = true;
              break;
            }
          }

          if (!hit && api.rectsOverlap(p, box)) {
            snowballs.splice(i, 1);

            api.damagePlayer(
              1,
              "Una bola de nieve gigante te derribó."
            );
          }
        }

        // ======================================================
        // ENEMIGOS NORMALES DE LA NIEVE
        // ======================================================
        for (let i = foes.length - 1; i >= 0; i--) {
          const f = foes[i];

          f.x += f.vx * dt;

          if (f.x < -50) {
            foes.splice(i, 1);
            continue;
          }

          let destroyed = false;

          for (let j = api.bullets.length - 1; j >= 0; j--) {
            const b = api.bullets[j];

            if (api.rectsOverlap(b, f)) {
              api.bullets.splice(j, 1);

              f.hp -= b.dmg || 1;
              api.AudioFX.hit();

              if (f.hp <= 0) {
                api.burst(
                  f.x + 16,
                  f.y + 18,
                  "#8be9fd",
                  10
                );

                api.addScore(120);

                foes.splice(i, 1);
                destroyed = true;
                break;
              }
            }
          }

          if (destroyed) continue;

          if (api.rectsOverlap(p, f)) {
            api.damagePlayer(
              1,
              `Un ${f.kind} del hielo te atacó.`
            );
          }
        }

        // ======================================================
        // JEFE: TIGRE DIENTES DE SABER
        // ======================================================
        if (phase === "boss" && tiger) {
          if (tiger.flash > 0) {
            tiger.flash = Math.max(0, tiger.flash - dt);
          }

          if (tiger.hitFlash > 0) {
            tiger.hitFlash = Math.max(0, tiger.hitFlash - dt);
          }

          // ====================================================
          // FASE 1: EMBESTIDAS HORIZONTALES
          // ====================================================
          if (tiger.phase === 1) {
            tiger.timer -= dt;

            // AVISO: DESTELLOS BLANCOS Y ROJOS
            if (tiger.state === "warning") {
              tiger.x = 550;

              if (tiger.timer <= 0) {
                tiger.state = "redPause";
                tiger.timer = 1.15;

                api.setObjective(
                  "¡Ahora! El tigre está detenido y completamente rojo. ¡Dispara para dañarlo!"
                );
              }
            }

            // PAUSA ROJA: VENTANA DE VULNERABILIDAD
            else if (tiger.state === "redPause") {
              tiger.x = 550;

              if (tiger.timer <= 0) {
                tiger.state = "dash";
                tiger.x = 550;

                api.setObjective(
                  "¡Embiste! Salta y evita el avance del tigre."
                );
              }
            }

            // EMBESTIDA DE DERECHA A IZQUIERDA
            else if (tiger.state === "dash") {
              tiger.x -= tiger.dashSpeed * dt;

              const dashBox = {
                x: tiger.x + 20,
                y: 350,
                w: 160,
                h: 100
              };

              if (api.rectsOverlap(p, dashBox)) {
                api.damagePlayer(
                  1,
                  "¡El tigre te alcanzó durante su embestida!"
                );
              }

              if (tiger.x < -210) {
                tiger.state = "return";
                tiger.timer = 1.0;
              }
            }

            // REGRESO DEL TIGRE
            else if (tiger.state === "return") {
              tiger.timer -= dt;

              if (tiger.timer <= 0) {
                tiger.x = 550;
                tiger.state = "warning";
                tiger.timer = 1.25;
              }
            }

            // DISPAROS DURANTE LA PAUSA ROJA
            if (tiger.state === "redPause") {
              const weakPoint = {
                x: tiger.x + 30,
                y: tiger.y + 35,
                w: 125,
                h: 100
              };

              for (let j = api.bullets.length - 1; j >= 0; j--) {
                const b = api.bullets[j];

                if (api.rectsOverlap(b, weakPoint)) {
                  api.bullets.splice(j, 1);

                  tiger.hp -= b.dmg || 1;
                  tiger.hitFlash = 0.1;

                  api.AudioFX.hit();

                  api.burst(
                    weakPoint.x + weakPoint.w / 2,
                    weakPoint.y + weakPoint.h / 2,
                    "#ff3b5c",
                    7
                  );

                  if (tiger.hp <= 30) {
                    tiger.phase = 2;
                    tiger.hp = 30;
                    tiger.state = "armor";
                    tiger.y = 120;
                    tiger.x = 545;
                    tiger.meteorCd = 1.0;
                    tiger.armorPickupDropped = false;
                    tiger.armorPickupReady = false;
                    tiger.armorPowerUsed = false;

                    api.setObjective(
                      "¡La armadura se ha activado! Esquiva los meteoritos, recoge el Power-Up y pulsa L para golpear su punto débil."
                    );

                    break;
                  }
                }
              }
            }
          }

          // ====================================================
          // FASE 2: TIGRE SUSPENDIDO Y ARMADURA
          // ====================================================
          else if (tiger.phase === 2) {
            tiger.y = 115 + Math.sin(api.time * 2.4) * 13;

            tiger.meteorCd -= dt;

            if (tiger.meteorCd <= 0) {
              tiger.meteorCd = 1.15;

              meteors.push({
                x: tiger.x + 20 + Math.random() * 120,
                y: tiger.y + 80,
                r: 12 + Math.random() * 5,
                vx: -80 + Math.random() * 160,
                vy: 185 + Math.random() * 65
              });

              if (Math.random() < 0.22) {
                meteors.push({
                  x: tiger.x + 50 + Math.random() * 90,
                  y: tiger.y + 70,
                  r: 10,
                  vx: -60 + Math.random() * 120,
                  vy: 210
                });
              }
            }

            // EL PUNTO DE LA ARMADURA RECIBE DISPAROS NORMALES,
            // PERO SOLO EL POWER-UP COMPLETA ESTA FASE.
            const armorWeakPoint = {
              x: tiger.x + 45,
              y: tiger.y + 55,
              w: 100,
              h: 75
            };

            for (let j = api.bullets.length - 1; j >= 0; j--) {
              const b = api.bullets[j];

              if (api.rectsOverlap(b, armorWeakPoint)) {
                api.bullets.splice(j, 1);

                api.burst(
                  armorWeakPoint.x + 50,
                  armorWeakPoint.y + 35,
                  "#94a3b8",
                  4
                );

                api.AudioFX.hit();
              }
            }

            // DEJAR DISPONIBLE EL POWER-UP DE LA ARMADURA
            if (!tiger.armorPickupDropped) {
              api.spawnPowerPickup(420, 330);
              tiger.armorPickupDropped = true;

              api.setObjective(
                "¡El núcleo de energía ha aparecido! Recógelo y pulsa L para destruir la armadura."
              );
            }

            // ACTIVACIÓN DEL POWER-UP
            if (
              api.justPressed.power &&
              p.powerTimer > 0 &&
              !tiger.armorPowerUsed
            ) {
              tiger.armorPowerUsed = true;

              tiger.hp = 15;
              tiger.phase = 3;
              tiger.state = "tornadoes";

              tiger.tornadoWave = 0;
              tiger.tornadoPickupReady = false;
              tiger.tornadoPowerUsed = false;
              tiger.tornadoCooldown = 1.0;

              meteors = [];

              api.burst(
                tiger.x + 90,
                tiger.y + 95,
                "#45f0ff",
                35
              );

              api.AudioFX.powerup();

              api.setObjective(
                "¡Armadura destruida! El tigre invoca tres tornados. Esquiva sus remolinos y espera el siguiente Power-Up."
              );
            }

            // COLISIÓN CON METEORITOS
            for (let i = meteors.length - 1; i >= 0; i--) {
              const m = meteors[i];

              m.x += m.vx * dt;
              m.y += m.vy * dt;

              if (m.y > 500 || m.x < -40 || m.x > 840) {
                meteors.splice(i, 1);
                continue;
              }

              const meteorBox = {
                x: m.x - m.r,
                y: m.y - m.r,
                w: m.r * 2,
                h: m.r * 2
              };

              if (api.rectsOverlap(p, meteorBox)) {
                meteors.splice(i, 1);

                api.damagePlayer(
                  1,
                  "Un meteorito del tigre te golpeó."
                );
              }
            }
          }

          // ====================================================
          // FASE 3: TRES TORNADOS Y POWER-UPS
          // ====================================================
          else if (tiger.phase === 3) {
            tiger.y = 65 + Math.sin(api.time * 1.5) * 8;

            tiger.tornadoCooldown -= dt;

            // CREAR UNA OLEADA DE TRES TORNADOS
            if (
              tiger.state === "tornadoes" &&
              tornadoes.length === 0 &&
              tiger.tornadoCooldown <= 0 &&
              !tiger.tornadoPickupReady
            ) {
              const positions = [145, 300, 455];

              positions.forEach((x, index) => {
                tornadoes.push({
                  x,
                  y: 365,
                  w: 58,
                  h: 100,
                  speed: 1.8 + index * 0.25,
                  angle: Math.random() * Math.PI * 2,
                  stopped: false
                });
              });

              tiger.state = "tornadoAttack";

              api.setObjective(
                "¡Tres tornados! Muévete para evitarlos. Si te atrapan, quedarás girando hasta que se detengan."
              );
            }

            // MOVIMIENTO Y COLISIÓN DE LOS TORNADOS
            if (tiger.state === "tornadoAttack") {
              for (let i = tornadoes.length - 1; i >= 0; i--) {
                const t = tornadoes[i];

                t.angle += dt * t.speed;

                t.y = 350 + Math.sin(api.time * 2 + i) * 10;

                const tornadoBox = {
                  x: t.x,
                  y: t.y - 35,
                  w: t.w,
                  h: t.h
                };

                if (api.rectsOverlap(p, tornadoBox)) {
                  // El daño se aplica, pero el tornado también
                  // empuja y desorienta al jugador.
                  api.damagePlayer(
                    1,
                    "¡Un tornado te atrapó! Espera a que se detenga para escapar."
                  );

                  p.vx = (p.x < t.x ? -1 : 1) * 320;
                  p.vy = -160;
                }

                if (tornadoes.length > 0) {
                  t.life = (t.life || 0) + dt;

                  if (t.life >= 4.2) {
                    t.stopped = true;
                  }
                }
              }

              if (
                tornadoes.length > 0 &&
                tornadoes.every((t) => t.stopped)
              ) {
                tornadoes = [];

                tiger.state = "tornadoReward";
                tiger.tornadoPickupReady = true;

                api.spawnPowerPickup(420, 330);

                api.setObjective(
                  "¡Los tornados se han detenido! Recoge el Power-Up y pulsa L para golpear automáticamente al tigre."
                );
              }
            }

            // ACTIVACIÓN DEL POWER-UP PARA DAÑAR AL JEFE
            if (
              tiger.state === "tornadoReward" &&
              api.justPressed.power &&
              p.powerTimer > 0 &&
              !tiger.tornadoPowerUsed
            ) {
              tiger.tornadoPowerUsed = true;

              tiger.hp -= 5;
              tiger.flash = 0.25;

              api.burst(
                tiger.x + 90,
                tiger.y + 95,
                "#45f0ff",
                32
              );

              api.AudioFX.powerup();
              api.AudioFX.explode();
              api.addScore(250);

              if (tiger.hp <= 0) {
                api.burst(
                  tiger.x + 90,
                  tiger.y + 95,
                  "#ffd447",
                  45
                );

                api.AudioFX.explode();
                api.addScore(1000);

                tiger = null;

                api.winLevel(
                  "¡Has derrotado al Tigre Dientes de Saber y superado las tres fases del mundo congelado!"
                );

                return;
              }

              tiger.tornadoWave++;

              if (tiger.tornadoWave >= 3) {
                tiger.hp = 0;

                api.burst(
                  tiger.x + 90,
                  tiger.y + 95,
                  "#ffd447",
                  45
                );

                api.AudioFX.explode();
                api.addScore(1000);

                tiger = null;

                api.winLevel(
                  "¡Has derrotado al Tigre Dientes de Saber y superado las tres fases del mundo congelado!"
                );

                return;
              }

              tiger.tornadoPickupReady = false;
              tiger.tornadoPowerUsed = false;
              tiger.state = "tornadoes";
              tiger.tornadoCooldown = 1.5;

              api.setObjective(
                `¡Impacto dimensional! El tigre ha perdido parte de su energía. Oleadas restantes: ${3 - tiger.tornadoWave}.`
              );
            }
          }

          // ====================================================
          // DIBUJO Y COLISIÓN DE METEORITOS
          // ====================================================
          for (let i = meteors.length - 1; i >= 0; i--) {
            const m = meteors[i];

            // Su movimiento y colisión se procesan en la fase 2.
            // En otras fases se eliminan para evitar residuos.
            if (tiger.phase !== 2) {
              meteors.splice(i, 1);
            }
          }
        }
      },

      draw(ctx, api) {
        const g = ctx.createLinearGradient(0, 0, 0, 480);
        g.addColorStop(0, "#0b2447");
        g.addColorStop(1, "#2a5d8a");

        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 800, 480);

        // SUELO NEVADO
        ctx.fillStyle = "#cdeeff";
        ctx.fillRect(0, 404, 800, 76);

        ctx.fillStyle = "#7dd3fc";
        ctx.fillRect(0, 404, 800, 8);

        // BOLAS DE NIEVE
        for (const s of snowballs) {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fillStyle = "#ffffff";
          ctx.fill();
        }

        // ENEMIGOS
        for (const f of foes) {
          ctx.fillStyle =
            f.kind === "lobo"
              ? "#94a3b8"
              : f.kind === "yeti"
                ? "#e2e8f0"
                : "#78350f";

          ctx.fillRect(f.x, f.y, f.w, f.h);

          ctx.fillStyle = "#ff3b5c";
          ctx.fillRect(f.x + 4, f.y + 8, 6, 6);
        }

        // METEORITOS
        for (const m of meteors) {
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);

          ctx.fillStyle = "#ff8b3d";
          ctx.fill();

          ctx.strokeStyle = "#ffe0a3";
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = "#fff3d1";
          ctx.fillRect(m.x - 3, m.y - 3, 5, 5);
        }

        // TORNADOS
        for (const t of tornadoes) {
          ctx.save();

          ctx.translate(t.x + t.w / 2, t.y + 15);
          ctx.rotate(t.angle);

          ctx.fillStyle = t.stopped
            ? "rgba(180,230,255,0.45)"
            : "rgba(125,211,252,0.75)";

          for (let k = 0; k < 4; k++) {
            ctx.beginPath();
            ctx.ellipse(
              0,
              k * 18,
              12 + k * 5,
              7,
              0,
              0,
              Math.PI * 2
            );
            ctx.fill();
          }

          ctx.restore();

          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 10px Courier New";
          ctx.textAlign = "center";

          if (t.stopped) {
            ctx.fillText("DETENIDO", t.x + 29, t.y - 30);
          }
        }

        // JEFE
        if (tiger) {
          const redPause =
            tiger.phase === 1 &&
            tiger.state === "redPause";

          const warning =
            tiger.phase === 1 &&
            tiger.state === "warning";

          const tigerColor =
            tiger.hitFlash > 0
              ? "#ffffff"
              : redPause
                ? "#ff2020"
                : warning && Math.floor(api.time * 12) % 2 === 0
                  ? "#ffffff"
                  : "#d9822b";

          // CUERPO
          ctx.fillStyle = tigerColor;
          ctx.fillRect(
            tiger.x + 28,
            tiger.y + 52,
            140,
            120
          );

          // RAYAS
          ctx.fillStyle = "#334155";
          ctx.fillRect(
            tiger.x + 24,
            tiger.y + 58,
            92,
            34
          );

          ctx.fillRect(
            tiger.x + 80,
            tiger.y + 105,
            60,
            16
          );

          // CABEZA
          ctx.fillStyle = tigerColor;
          ctx.fillRect(
            tiger.x + 6,
            tiger.y + 18,
            68,
            56
          );

          // COLMILLOS
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(
            tiger.x + 12,
            tiger.y + 74,
            9,
            24
          );

          ctx.fillRect(
            tiger.x + 30,
            tiger.y + 74,
            9,
            24
          );

          // OJOS
          ctx.fillStyle = "#ff3b5c";
          ctx.fillRect(
            tiger.x + 18,
            tiger.y + 37,
            8,
            7
          );

          ctx.fillRect(
            tiger.x + 42,
            tiger.y + 37,
            8,
            7
          );

          // EFECTO DE ARMADURA
          if (tiger.phase >= 2) {
            ctx.strokeStyle = "#94a3b8";
            ctx.lineWidth = 6;

            ctx.strokeRect(
              tiger.x + 38,
              tiger.y + 55,
              110,
              75
            );

            ctx.fillStyle = "rgba(148,163,184,0.28)";
            ctx.fillRect(
              tiger.x + 38,
              tiger.y + 55,
              110,
              75
            );

            ctx.fillStyle = "#45f0ff";
            ctx.fillRect(
              tiger.x + 82,
              tiger.y + 82,
              22,
              22
            );
          }

          // AVISO DE EMBESTIDA
          if (warning) {
            ctx.fillStyle = "#ffffff";
            ctx.font = "bold 14px Courier New";
            ctx.textAlign = "center";

            ctx.fillText(
              "¡PREPÁRATE!",
              tiger.x + 90,
              tiger.y - 18
            );
          }

          // PAUSA ROJA: PUNTO VULNERABLE
          if (redPause) {
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 4;

            ctx.strokeRect(
              tiger.x + 30,
              tiger.y + 35,
              125,
              100
            );

            ctx.fillStyle = "#ffffff";
            ctx.font = "bold 14px Courier New";
            ctx.textAlign = "center";

            ctx.fillText(
              "¡DISPARA!",
              tiger.x + 90,
              tiger.y - 18
            );
          }

          // FASE 2: AVISO DEL NÚCLEO
          if (tiger.phase === 2) {
            ctx.fillStyle = "#45f0ff";
            ctx.font = "bold 12px Courier New";
            ctx.textAlign = "center";

            ctx.fillText(
              "ARMADURA ACTIVA",
              tiger.x + 90,
              tiger.y - 18
            );
          }

          // FASE 3: TIGRE SUSPENDIDO
          if (tiger.phase === 3) {
            ctx.fillStyle = "#45f0ff";
            ctx.font = "bold 12px Courier New";
            ctx.textAlign = "center";

            ctx.fillText(
              "ENERGÍA DIMENSIONAL",
              tiger.x + 90,
              tiger.y - 18
            );
          }

          // BARRA DE VIDA
          api.Sprites.drawBossBar(
            ctx,
            `TIGRE DIENTES DE SABER - FASE ${tiger.phase}/3`,
            tiger.hp,
            tiger.maxHp,
            "#ff3b5c"
          );
        } else {
          ctx.fillStyle = "rgba(0,0,0,0.5)";
          ctx.fillRect(16, 14, 190, 18);

          ctx.fillStyle = "#7dd3fc";
          ctx.fillRect(
            18,
            16,
            Math.min(186, (waveTimer / 17) * 186),
            14
          );

          ctx.fillStyle = "#fff";
          ctx.font = "bold 11px Courier New";
          ctx.fillText("OLEADAS HELADAS", 24, 27);
        }

        api.Sprites.drawPlayer(ctx, api.player);
      }
    };
  };

  // ============================================================
  // 4-3 EL REINO DE LOS CIELOS + JEFE QUIMERA
  // ============================================================
  F["4-3"] = function () {
    let phase = "sky";
    let skyTimer = 0;
    let spawnCd = 0;
    let shootCd = 0;
    let skyFoes = [];
    let windPush = 0;
    let chimera = null;

    return {
      init(api) {
        const p = api.player;

        p.x = 90;
        p.y = 220;
        p.w = 36;
        p.h = 26;

        phase = "sky";
        skyTimer = 0;
        spawnCd = 0.5;
        shootCd = 0;
        skyFoes = [];
        chimera = null;

        api.spawnPowerPickup(390, 220);
      },

      update(dt, api) {
        const p = api.player;
        const spd = 265;

        windPush =
          phase === "sky"
            ? Math.sin(api.time * 1.8) * 65
            : 0;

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

        p.x = api.clamp(p.x + windPush * dt, 16, 730);
        p.y = api.clamp(p.y, 24, 430);

        // DISPARO MEJORADO
        shootCd = Math.max(0, shootCd - dt);

        if (api.keys.shoot && shootCd <= 0) {
          shootCd = p.powerTimer > 0 ? 0.09 : 0.11;

          api.spawnPlayerBullet(
            p.x + p.w,
            p.y + 10,
            560,
            0,
            { color: "#ffd447", w: 14, h: 5 }
          );

          api.AudioFX.shoot();
        }

        // FASE DE OLEADAS
        if (phase === "sky") {
          skyTimer += dt;
          spawnCd -= dt;

          if (spawnCd <= 0 && skyTimer < 15.5) {
            spawnCd = 0.85;

            const kind = ["eagle", "rocket", "winged"][
              Math.floor(Math.random() * 3)
            ];

            skyFoes.push({
              x: 820,
              y: 45 + Math.random() * 365,
              w: 34,
              h: 24,
              vx: kind === "rocket" ? -295 : -185,
              hp: kind === "rocket" ? 1 : 2,
              kind
            });
          }

          if (skyTimer >= 16.5 && skyFoes.length === 0) {
            phase = "boss";

            chimera = {
              x: 560,
              y: 135,
              w: 170,
              h: 190,
              hp: 45,
              maxHp: 45,
              cycle: 1,
              pattern: "bubble",
              subCount: 0,
              timer: 1.8,
              bubbleRadius: 0,
              visible: true,
              flash: 0
            };

            api.setObjective(
              "¡Quimera! Esquiva en las esquinas la burbuja, dispara a su boca entre los rayos."
            );
          }
        }

        // ENEMIGOS AÉREOS
        for (let i = skyFoes.length - 1; i >= 0; i--) {
          const f = skyFoes[i];

          f.x += f.vx * dt;

          if (f.x < -50) {
            skyFoes.splice(i, 1);
            continue;
          }

          let destroyed = false;

          for (let j = api.bullets.length - 1; j >= 0; j--) {
            const b = api.bullets[j];

            if (api.rectsOverlap(b, f)) {
              api.bullets.splice(j, 1);

              f.hp -= b.dmg || 1;
              api.AudioFX.hit();

              if (f.hp <= 0) {
                api.burst(
                  f.x + 17,
                  f.y + 12,
                  "#ffae42",
                  10
                );

                api.addScore(120);

                skyFoes.splice(i, 1);
                destroyed = true;
                break;
              }
            }
          }

          if (destroyed) continue;

          if (api.rectsOverlap(p, f)) {
            api.damagePlayer(
              1,
              "Un enemigo aéreo te derribó."
            );
          }
        }

        // ======================================================
        // JEFE: QUIMERA
        // ======================================================
        if (phase === "boss" && chimera) {
          if (chimera.flash > 0) {
            chimera.flash = Math.max(0, chimera.flash - dt);
          }

          const isFinalCycle = chimera.cycle >= 3;

          if (isFinalCycle) {
            chimera.visible = true;
          }

          chimera.timer -= dt;

          if (chimera.pattern === "bubble") {
            chimera.visible = true;

            const speedScale = isFinalCycle ? 0.65 : 1.0;

            chimera.bubbleRadius += 250 * speedScale * dt;

            const dist = Math.hypot(
              (p.x + p.w / 2) - 400,
              (p.y + p.h / 2) - 240
            );

            const inCornerSafe =
              p.x < 115 && (p.y < 115 || p.y > 350);

            if (
              !inCornerSafe &&
              Math.abs(dist - chimera.bubbleRadius) < 16 &&
              chimera.bubbleRadius > 60
            ) {
              api.damagePlayer(
                1,
                "La burbuja expansiva de la Quimera te alcanzó. ¡Esquiva en las esquinas!"
              );
            }

            if (chimera.bubbleRadius >= 430) {
              chimera.bubbleRadius = 0;
              chimera.subCount += 1;

              if (chimera.subCount >= (isFinalCycle ? 1 : 3)) {
                chimera.pattern = "beams";
                chimera.subCount = 0;
                chimera.timer = isFinalCycle ? 3.2 : 2.8;
              }
            }
          }

          else if (chimera.pattern === "beams") {
            chimera.visible = true;

            const inCenterGap =
              p.y > 185 && p.y + p.h < 295;

            if (
              !inCenterGap &&
              chimera.timer < 2.1 &&
              Math.floor(chimera.timer * 4) % 2 === 0
            ) {
              [120, 260, 400].forEach((bx) => {
                if (Math.abs((p.x + p.w / 2) - bx) < 18) {
                  api.damagePlayer(
                    1,
                    "Un rayo vertical de la Quimera te impactó. ¡Usa el espacio central!"
                  );
                }
              });
            }

            if (chimera.timer <= 0) {
              chimera.pattern = "meteors";
              chimera.timer = 2.0;

              const spdM = isFinalCycle ? -180 : -265;

              [-90, 0, 90].forEach((vy) => {
                api.spawnEnemyBullet(
                  chimera.x + 20,
                  chimera.y + 90,
                  spdM,
                  vy,
                  8,
                  "#ff7b1a"
                );
              });
            }
          }

          else if (chimera.pattern === "meteors") {
            if (!isFinalCycle && chimera.timer < 1.1) {
              chimera.visible = false;
            }

            if (chimera.timer <= 0) {
              chimera.cycle = Math.min(3, chimera.cycle + 1);
              chimera.pattern = "bubble";
              chimera.bubbleRadius = 0;
              chimera.subCount = 0;

              if (chimera.cycle === 3) {
                api.setObjective(
                  "¡3ª repetición! La Quimera ya no desaparece y sus ataques son más lentos. ¡Remátala!"
                );
              }
            }
          }

          const mouthBox = {
            x: chimera.x + 10,
            y: chimera.y + 40,
            w: 120,
            h: 120
          };

          for (let j = api.bullets.length - 1; j >= 0; j--) {
            const b = api.bullets[j];

            if (
              chimera.visible &&
              api.rectsOverlap(b, mouthBox)
            ) {
              const dmg = b.dmg || 1;
              api.bullets.splice(j, 1);

              chimera.hp -= dmg;
              chimera.flash = 0.08;

              api.AudioFX.hit();

              api.burst(
                chimera.x + 30,
                chimera.y + 90,
                "#ffd447",
                5
              );

              if (chimera.hp <= 0) {
                api.burst(
                  chimera.x + 80,
                  chimera.y + 95,
                  "#45f0ff",
                  42
                );

                api.AudioFX.explode();
                api.addScore(900);

                chimera = null;

                api.winLevel(
                  "¡Has derrotado a la Quimera y conquistado el Reino de los Cielos!"
                );

                return;
              }
            }
          }
        }
      },

      draw(ctx, api) {
        const g = ctx.createLinearGradient(0, 0, 0, 480);
        g.addColorStop(0, "#15316b");
        g.addColorStop(1, "#3e8ec9");

        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 800, 480);

        ctx.fillStyle = "rgba(255,255,255,0.2)";

        for (let i = 0; i < 7; i++) {
          const cx =
            ((i * 150 - api.time * 90) % 900 + 900) % 900 - 80;

          ctx.fillRect(
            cx,
            60 + (i % 4) * 95,
            85,
            18
          );
        }

        for (const f of skyFoes) {
          ctx.fillStyle =
            f.kind === "rocket"
              ? "#ff3b5c"
              : f.kind === "eagle"
                ? "#d97706"
                : "#8b5cf6";

          ctx.fillRect(f.x, f.y, f.w, f.h);
        }

        if (chimera) {
          if (chimera.visible) {
            ctx.fillStyle = "#94a3b8";
            ctx.fillRect(chimera.x + 40, chimera.y - 24, 95, 36);
            ctx.fillRect(chimera.x + 40, chimera.y + 156, 95, 36);

            ctx.fillStyle =
              chimera.flash > 0 ? "#fff" : "#92400e";

            ctx.fillRect(
              chimera.x + 45,
              chimera.y + 38,
              100,
              105
            );

            ctx.fillStyle = "#f59e0b";
            ctx.fillRect(
              chimera.x,
              chimera.y + 34,
              66,
              72
            );

            if (chimera.pattern === "beams") {
              ctx.fillStyle = "#ff2e55";
              ctx.fillRect(
                chimera.x + 4,
                chimera.y + 66,
                26,
                26
              );
            }

            ctx.fillStyle = "#22c55e";
            ctx.fillRect(
              chimera.x + 140,
              chimera.y + 85,
              38,
              18
            );
          }

          ctx.fillStyle = "#ff2e55";
          ctx.fillRect(chimera.x + 14, chimera.y + 48, 10, 10);
          ctx.fillRect(chimera.x + 34, chimera.y + 48, 10, 10);

          if (
            chimera.pattern === "bubble" &&
            chimera.bubbleRadius > 5
          ) {
            ctx.strokeStyle = "rgba(69, 240, 255, 0.85)";
            ctx.lineWidth = 8;

            ctx.beginPath();
            ctx.arc(
              400,
              240,
              chimera.bubbleRadius,
              0,
              Math.PI * 2
            );

            ctx.stroke();
          }

          if (
            chimera.pattern === "beams" &&
            chimera.timer < 2.2
          ) {
            ctx.fillStyle = "rgba(255, 212, 71, 0.8)";

            [120, 260, 400].forEach((bx) => {
              ctx.fillRect(bx - 12, 0, 24, 185);
              ctx.fillRect(bx - 12, 295, 24, 185);
            });
          }

          api.Sprites.drawBossBar(
            ctx,
            `QUIMERA CELESTIAL (CICLO ${chimera.cycle}/3)`,
            chimera.hp,
            chimera.maxHp,
            "#ffae42"
          );
        } else {
          ctx.fillStyle = "rgba(0,0,0,0.5)";
          ctx.fillRect(16, 14, 210, 18);

          ctx.fillStyle = "#ffd447";
          ctx.fillRect(
            18,
            16,
            Math.min(206, (skyTimer / 16.5) * 206),
            14
          );

          ctx.fillStyle = "#fff";
          ctx.font = "bold 11px Courier New";

          ctx.fillText(
            `VIENTO: ${Math.round(windPush)} | CIELO`,
            24,
            27
          );
        }

        api.Sprites.drawPlayer(ctx, api.player);
      }
    };
  };
})(window.DW = window.DW || {});