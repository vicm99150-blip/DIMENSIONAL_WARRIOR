/* js/final_boss.js - Subnivel 4-4: El Jefe Interdimensional (3 Fases, 10 Puertas, Tanque, Máscaras + Preguntas) */
(function (DW) {
  "use strict";

  const F = (DW.LevelFactories = DW.LevelFactories || {});

  // Banco de preguntas de cultura general y lógica para la Fase 3
  const QUIZ_BANK = [
    {
      question: "¿Cuál es el planeta más grande del Sistema Solar?",
      options: ["Marte", "Júpiter", "Saturno", "Neptuno"],
      correctIndex: 1
    },
    {
      question: "Lógica: Si todos los exploradores usan visor y Kael es explorador, entonces:",
      options: ["Kael no tiene armadura", "Kael usa visor", "Ningún visor es azul", "Kael vive en Saturno"],
      correctIndex: 1
    },
    {
      question: "¿Qué gas es indispensable para la respiración de la mayoría de los seres vivos en la Tierra?",
      options: ["Oxígeno", "Helio", "Neón", "Metano"],
      correctIndex: 0
    },
    {
      question: "Lógica: Completa la secuencia numérica: 2, 6, 12, 20, 30, ...",
      options: ["36", "40", "42", "44"],
      correctIndex: 2
    },
    {
      question: "¿Cuál es el satélite natural de la Tierra?",
      options: ["Titán", "Ganímedes", "La Luna", "Fobos"],
      correctIndex: 2
    },
    {
      question: "Lógica: Un reloj tarda 4 segundos en dar 3 campanadas. ¿Cuánto tarda en dar 5 campanadas?",
      options: ["6 segundos", "8 segundos", "10 segundos", "5 segundos"],
      correctIndex: 1
    }
  ];

  /** Dibuja al Jefe Interdimensional: robot demonio gigante con un personaje en smoking en su frente. */
  function drawInterdimensionalBoss(ctx, x, y, w, h, flash, t) {
    ctx.save();
    // Cuernos demoníacos
    ctx.fillStyle = "#ff2e55";
    ctx.beginPath();
    ctx.moveTo(x + 20, y + 18);
    ctx.lineTo(x - 10, y - 28);
    ctx.lineTo(x + 48, y + 14);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + w - 20, y + 18);
    ctx.lineTo(x + w + 10, y - 28);
    ctx.lineTo(x + w - 48, y + 14);
    ctx.fill();

    // Cuerpo robot demoníaco
    ctx.fillStyle = flash > 0 ? "#ffffff" : "#2b123f";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#ff3b5c";
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);

    // Personaje vestido con smoking representado en la frente
    const fx = x + w / 2;
    const fy = y + 30;
    // Traje negro y camisa blanca
    ctx.fillStyle = "#090b12";
    ctx.fillRect(fx - 16, fy - 4, 32, 26);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(fx - 6, fy - 2, 12, 18);
    // Corbatín del smoking
    ctx.fillStyle = "#ff2e55";
    ctx.fillRect(fx - 5, fy + 1, 10, 4);
    // Cabeza del personaje en smoking
    ctx.fillStyle = "#fbd3b6";
    ctx.fillRect(fx - 7, fy - 16, 14, 12);
    ctx.fillStyle = "#111";
    ctx.fillRect(fx - 9, fy - 22, 18, 6); // sombrero/cabello elegante

    // Ojos brillantes del demonio robot
    const eyeGlow = Math.floor(t * 8) % 2 === 0 ? "#ffd447" : "#ff3b5c";
    ctx.fillStyle = eyeGlow;
    ctx.fillRect(x + 26, y + 66, 22, 12);
    ctx.fillRect(x + w - 48, y + 66, 22, 12);

    // Boca mecánica
    ctx.fillStyle = "#11071a";
    ctx.fillRect(x + 36, y + 96, w - 72, 22);
    ctx.fillStyle = "#e2e8f0";
    for (let dx = 42; dx < w - 46; dx += 16) {
      ctx.fillRect(x + dx, y + 96, 8, 9);
    }
    ctx.restore();
  }

  /**
   * 4-4 El jefe interdimensional (3 Fases completas)
   */
  F["4-4"] = function () {
    let phase = 1; // 1: Laberinto 10 puertas | 2: Tanque y bloques | 3: Máscaras y preguntas
    let statusBanner = "";
    let bannerTimer = 0;

    // --- Variables Fase 1 (Laberinto 10 puertas) ---
    let maze = null;
    let doors = [];

    // --- Variables Fase 2 (Tanque) ---
    let tankBoss = null;
    let shieldBlocks = [];
    let shootCd = 0;

    // --- Variables Fase 3 (Máscaras + Preguntas) ---
    let finalBoss = null;
    let masks = [];
    let quizPool = [];
    let awaitingQuiz = false;

    function showBanner(msg) {
      statusBanner = msg;
      bannerTimer = 2.6;
    }

    function initPhase1(api) {
      phase = 1;
      api.setForm("bomber", "EXPLORADOR");
      api.setObjective("Fase 1: Destruye muros [J] y explora las 10 puertas (7 trampas, 2 Power-Ups, 1 salida).");

      // 10 puertas ubicadas en celdas específicas del laberinto 15x11
      const doorCoords = [
        { c: 3, r: 1 }, { c: 7, r: 1 }, { c: 11, r: 1 },
        { c: 13, r: 3 }, { c: 13, r: 7 }, { c: 11, r: 9 },
        { c: 7, r: 9 }, { c: 3, r: 9 }, { c: 1, r: 5 },
        { c: 7, r: 5 }
      ];
      // 7 falsas (trampas), 2 Power-Ups, 1 salida
      const types = [
        "trap", "trap", "trap", "trap", "trap", "trap", "trap",
        "power", "power", "exit"
      ];
      // Barajar tipos
      for (let i = types.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [types[i], types[j]] = [types[j], types[i]];
      }
      doors = doorCoords.map((dc, idx) => ({
        c: dc.c,
        r: dc.r,
        type: types[idx],
        opened: false,
        num: idx + 1
      }));

      maze = DW.createBomberEngine({
        bgColor: "#14081f",
        floorColor: "#220f36",
        wallColor: "#4f1d69",
        softColor: "#9c3252",
        blockDensity: 0.42,
        requireClearEnemies: false,
        hidePortal: true,
        portal: { c: 13, r: 9 },
        keepClear: doorCoords,
        drawBeforePlayer(ctx) {
          for (const d of doors) {
            const x = maze.OX + d.c * maze.TILE + 6;
            const y = maze.OY + d.r * maze.TILE + 4;
            ctx.fillStyle = d.opened ? "#222" : "#ffae42";
            ctx.fillRect(x, y, maze.TILE - 12, maze.TILE - 8);
            ctx.strokeStyle = d.opened ? "#555" : "#ffd447";
            ctx.lineWidth = 2;
            ctx.strokeRect(x, y, maze.TILE - 12, maze.TILE - 8);
            ctx.fillStyle = d.opened ? "#888" : "#111";
            ctx.font = "bold 11px Courier New";
            ctx.textAlign = "center";
            ctx.fillText(d.opened ? "X" : String(d.num), x + (maze.TILE - 12) / 2, y + 20);
          }
          ctx.textAlign = "left";
        },
        enemies: [
          { c: 5, r: 3, vx: 90, color: "#ff3b5c" },
          { c: 9, r: 7, vy: 90, color: "#ff3b5c" }
        ]
      });
      maze.init(api);
      // Asegurar que las 10 puertas estén accesibles tras destruir bloques
      doorCoords.forEach((dc) => { maze.grid[dc.r][dc.c] = 0; });
    }

    function initPhase2(api) {
      phase = 2;
      api.enemyBullets.length = 0;
      api.bullets.length = 0;
      api.setForm("tank", "TANQUE");
      api.setObjective("Fase 2: Dispara hacia arriba [J] aprovechando las brechas entre los bloques.");
      const p = api.player;
      p.x = 380;
      p.y = 408;
      p.w = 38;
      p.h = 28;
      p.vx = 0;
      p.vy = 0;

      tankBoss = {
        x: 310,
        y: 52,
        w: 180,
        h: 126,
        vx: 165,
        hp: 26,
        maxHp: 26,
        fireCd: 0.9,
        flash: 0
      };

      // Bloques que impiden disparo directo salvo por las brechas
      shieldBlocks = [
        { x: 40, y: 270, w: 120, h: 24 },
        { x: 240, y: 270, w: 120, h: 24 },
        { x: 440, y: 270, w: 120, h: 24 },
        { x: 640, y: 270, w: 120, h: 24 }
      ];
      showBanner("¡FASE 2: DUELO DE TANQUE CONTRA EL JEFE!");
    }

    function initPhase3(api) {
      phase = 3;
      api.enemyBullets.length = 0;
      api.bullets.length = 0;
      api.setForm("warrior", "GUERRERO");
      api.setObjective("Fase 3: Destruye cada máscara y responde correctamente las preguntas.");
      const p = api.player;
      p.x = 380;
      p.y = 400;
      p.w = 28;
      p.h = 34;
      p.vx = 0;
      p.vy = 0;
      p.onGround = true;

      finalBoss = {
        x: 300,
        y: 56,
        w: 200,
        h: 132,
        vx: 110,
        hp: 4,
        maxHp: 4,
        flash: 0
      };

      const maskNames = ["MÁSCARA DEL FUEGO", "MÁSCARA DE SOMBRA", "MÁSCARA DEL HIELO", "MÁSCARA DEL VACÍO"];
      const maskColors = ["#ff5722", "#8b5cf6", "#38bdf8", "#f43f5e"];
      masks = maskNames.map((name, idx) => ({
        name,
        color: maskColors[idx],
        x: 150 + idx * 155,
        y: 225,
        w: 44,
        h: 48,
        hp: 7,
        maxHp: 7,
        fireCd: 1.0 + idx * 0.4,
        alive: true
      }));

      quizPool = [...QUIZ_BANK].sort(() => Math.random() - 0.5);
      awaitingQuiz = false;
      showBanner("¡FASE FINAL: DESTRUYE LAS 4 MÁSCARAS!");
    }

    return {
      init(api) {
        initPhase1(api);
      },

      update(dt, api) {
        if (bannerTimer > 0) bannerTimer -= dt;
        const p = api.player;

        if (phase === 1) {
          maze.update(dt, api);
          // Comprobar colisión con las 10 puertas
          for (const d of doors) {
            if (d.opened) continue;
            const dBox = {
              x: maze.OX + d.c * maze.TILE + 6,
              y: maze.OY + d.r * maze.TILE + 6,
              w: maze.TILE - 12,
              h: maze.TILE - 12
            };
            if (api.rectsOverlap(p, dBox)) {
              d.opened = true;
              if (d.type === "trap") {
                showBanner(`Puerta #${d.num}: ¡TRAMPA DIMENSIONAL!`);
                api.damagePlayer(1, "Caíste en una puerta trampa del laberinto dimensional.");
              } else if (d.type === "power") {
                showBanner(`Puerta #${d.num}: ¡POWER-UP ENCONTRADO!`);
                api.healPlayer(2);
                api.spawnPowerPickup(p.x, p.y);
                api.AudioFX.powerup();
              } else if (d.type === "exit") {
                api.AudioFX.star();
                api.addScore(300);
                initPhase2(api);
                return;
              }
            }
          }
          return;
        }

        if (phase === 2) {
          const spd = 255;
          if (api.keys.left) { p.x -= spd * dt; p.facing = -1; }
          if (api.keys.right) { p.x += spd * dt; p.facing = 1; }
          p.x = api.clamp(p.x, 20, 742);

          if (api.justPressed.jump && p.onGround) {
            p.vy = -380;
            p.onGround = false;
            api.AudioFX.jump();
          }
          p.vy = Math.min(600, p.vy + 1150 * dt);
          p.y += p.vy * dt;
          if (p.y >= 408) {
            p.y = 408;
            p.vy = 0;
            p.onGround = true;
          }

          // Disparo vertical del tanque [J]
          shootCd = Math.max(0, shootCd - dt);
          if (api.keys.shoot && shootCd <= 0) {
            shootCd = p.powerTimer > 0 ? 0.12 : 0.2;
            api.spawnPlayerBullet(p.x + p.w / 2 - 3, p.y - 6, 0, -520, { color: "#45f0ff", w: 7, h: 14 });
            api.AudioFX.shoot();
          }

          if (tankBoss) {
            if (tankBoss.flash > 0) tankBoss.flash -= dt;
            tankBoss.x += tankBoss.vx * dt;
            if (tankBoss.x < 30 || tankBoss.x + tankBoss.w > 770) tankBoss.vx *= -1;

            tankBoss.fireCd -= dt;
            if (tankBoss.fireCd <= 0) {
              tankBoss.fireCd = 0.85;
              api.spawnEnemyBullet(tankBoss.x + tankBoss.w / 2, tankBoss.y + tankBoss.h, (p.x - tankBoss.x) * 0.45, 250, 7, "#ff3b5c");
            }

            for (let j = api.bullets.length - 1; j >= 0; j--) {
              const b = api.bullets[j];
              // Choque contra bloques protectores
              if (shieldBlocks.some((sb) => api.rectsOverlap(b, sb))) {
                api.bullets.splice(j, 1);
                api.burst(b.x, b.y, "#94a3b8", 3);
                continue;
              }
              if (api.rectsOverlap(b, tankBoss)) {
                tankBoss.hp -= b.dmg;
                tankBoss.flash = 0.08;
                api.bullets.splice(j, 1);
                api.AudioFX.hit();
                api.burst(b.x, b.y, "#ffd447", 6);
                if (tankBoss.hp <= 0) {
                  api.burst(tankBoss.x + 90, tankBoss.y + 60, "#ffd447", 30);
                  api.AudioFX.explode();
                  api.addScore(500);
                  initPhase3(api);
                  return;
                }
              }
            }
          }
          return;
        }

        // FASE 3: Máscaras + Preguntas
        if (phase === 3 && !awaitingQuiz) {
          const spd = 250;
          if (api.keys.left) { p.x -= spd * dt; p.facing = -1; }
          if (api.keys.right) { p.x += spd * dt; p.facing = 1; }
          p.x = api.clamp(p.x, 20, 750);

          if (api.justPressed.jump && p.onGround) {
            p.vy = -480;
            p.onGround = false;
            api.AudioFX.jump();
          }
          p.vy = Math.min(720, p.vy + 1240 * dt);
          p.y += p.vy * dt;
          if (p.y >= 400) {
            p.y = 400;
            p.vy = 0;
            p.onGround = true;
          }

          // Disparo hacia arriba [J]
          shootCd = Math.max(0, shootCd - dt);
          if (api.keys.shoot && shootCd <= 0) {
            shootCd = p.powerTimer > 0 ? 0.12 : 0.2;
            api.spawnPlayerBullet(p.x + p.w / 2 - 3, p.y - 4, 0, -540, { color: "#ffd447", w: 7, h: 14 });
            api.AudioFX.shoot();
          }

          if (finalBoss) {
            if (finalBoss.flash > 0) finalBoss.flash -= dt;
            finalBoss.x += finalBoss.vx * dt;
            if (finalBoss.x < 100 || finalBoss.x + finalBoss.w > 700) finalBoss.vx *= -1;
          }

          for (const m of masks) {
            if (!m.alive) continue;
            m.y = 225 + Math.sin(api.time * 3 + m.x * 0.02) * 18;
            m.fireCd -= dt;
            if (m.fireCd <= 0) {
              m.fireCd = 1.65;
              api.spawnEnemyBullet(m.x + m.w / 2, m.y + m.h, (p.x - m.x) * 0.35, 220, 6, m.color);
            }

            for (let j = api.bullets.length - 1; j >= 0; j--) {
              if (api.rectsOverlap(api.bullets[j], m)) {
                m.hp -= api.bullets[j].dmg;
                api.bullets.splice(j, 1);
                api.AudioFX.hit();
                api.burst(m.x + m.w / 2, m.y + m.h / 2, m.color, 6);
                if (m.hp <= 0) {
                  m.alive = false;
                  awaitingQuiz = true;
                  const q = quizPool.pop() || QUIZ_BANK[0];
                  api.openQuiz(
                    { title: `¡${m.name} DESTRUIDA!`, ...q },
                    () => {
                      // Respuesta correcta: daño al jefe y explosiones
                      awaitingQuiz = false;
                      if (finalBoss) {
                        finalBoss.hp -= 1;
                        finalBoss.flash = 0.25;
                        api.burst(finalBoss.x + finalBoss.w / 2, finalBoss.y + finalBoss.h / 2, "#ffd447", 36);
                        api.AudioFX.explode();
                        api.addScore(400);
                        showBanner("¡RESPUESTA CORRECTA! EL JEFE SUFRE DAÑO MASIVO.");
                        if (finalBoss.hp <= 0) {
                          api.triggerBigBang();
                        }
                      }
                    },
                    () => {
                      // Respuesta incorrecta: Game Over inmediato
                      awaitingQuiz = false;
                      api.gameOver("Respuesta incorrecta frente al Jefe Interdimensional. ¡Inténtalo de nuevo!");
                    }
                  );
                  return;
                }
              }
            }
          }
        }
      },

      draw(ctx, api) {
        if (phase === 1) {
          maze.draw(ctx, api);
        } else if (phase === 2) {
          api.Sprites.drawSpaceBackdrop(ctx, api.time, 3, 0);
          // Suelo metálico dimensional
          ctx.fillStyle = "#2d1847";
          ctx.fillRect(0, 436, 800, 44);
          // Bloques bloqueadores de disparo
          for (const sb of shieldBlocks) {
            ctx.fillStyle = "#64748b";
            ctx.fillRect(sb.x, sb.y, sb.w, sb.h);
            ctx.fillStyle = "#94a3b8";
            ctx.fillRect(sb.x + 4, sb.y + 4, sb.w - 8, 6);
          }
          if (tankBoss) {
            drawInterdimensionalBoss(ctx, tankBoss.x, tankBoss.y, tankBoss.w, tankBoss.h, tankBoss.flash, api.time);
            api.Sprites.drawBossBar(ctx, "JEFE INTERDIMENSIONAL - FASE 2 (TANQUE)", tankBoss.hp, tankBoss.maxHp, "#ff3b5c");
          }
          api.Sprites.drawPlayer(ctx, api.player);
        } else {
          api.Sprites.drawSpaceBackdrop(ctx, api.time, 3, api.time * 80);
          ctx.fillStyle = "#24113d";
          ctx.fillRect(0, 434, 800, 46);
          if (finalBoss) {
            drawInterdimensionalBoss(ctx, finalBoss.x, finalBoss.y, finalBoss.w, finalBoss.h, finalBoss.flash, api.time);
            api.Sprites.drawBossBar(ctx, "JEFE INTERDIMENSIONAL - FASE 3 (MÁSCARAS)", finalBoss.hp, finalBoss.maxHp, "#ffd447");
          }
          // Máscaras flotantes
          for (const m of masks) {
            if (!m.alive) continue;
            ctx.fillStyle = m.color;
            ctx.fillRect(m.x, m.y, m.w, m.h);
            ctx.strokeStyle = "#fff";
            ctx.lineWidth = 2;
            ctx.strokeRect(m.x, m.y, m.w, m.h);
            ctx.fillStyle = "#111";
            ctx.fillRect(m.x + 8, m.y + 14, 9, 9);
            ctx.fillRect(m.x + 27, m.y + 14, 9, 9);
            ctx.fillRect(m.x + 12, m.y + 32, 20, 6);
          }
          api.Sprites.drawPlayer(ctx, api.player);
        }

        if (bannerTimer > 0 && statusBanner) {
          ctx.fillStyle = "rgba(0,0,0,0.75)";
          ctx.fillRect(150, 444, 500, 28);
          ctx.fillStyle = "#ffd447";
          ctx.font = "bold 12px Courier New";
          ctx.textAlign = "center";
          ctx.fillText(statusBanner, 400, 462);
          ctx.textAlign = "left";
        }
      }
    };
  };
})(window.DW = window.DW || {});
