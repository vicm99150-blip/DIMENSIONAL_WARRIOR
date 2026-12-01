
/* js/levels_mars.js - Mundo 1: Marte (4 subniveles y Jefe Marciano) */
(function (DW) {
  "use strict";

  const F = (DW.LevelFactories = DW.LevelFactories || {});

  /**
   * 1-1 SUPERVIVENCIA MARCIANA
   * Versión ampliada:
   * - Enemigos con ataques diferenciados.
   * - Proyectiles enemigos y daño al jugador.
   * - Descargas que inmovilizan temporalmente.
   * - Jetpack, disparo múltiple y pulso de energía.
   * - Fondo panorámico sin deformación ni parallax.
   * - Plataformas reorganizadas para facilitar los saltos.
   * - Disparo del jugador en ocho direcciones.
   */
  F["1-1"] = function () {
    let camX = 0;
    let shootCd = 0;
    const worldW = 10000;

    let platforms = [];
    let enemies = [];
    let enemyShots = [];
    let specialPickups = [];

    let stunTimer = 0;
    let jetpackTimer = 0;
    let spreadTimer = 0;
    let jetpackFx = 0;
    let pulseFx = 0;

    const starPos = { x: 9800, y: 360 };

    const backgroundImage = new Image();
    backgroundImage.src = "assets/img/mars_background.png";

    return {
      init(api) {
        const p = api.player;

        p.x = 60;
        p.y = 330;
        p.w = 28;
        p.h = 34;
        p.vx = 0;
        p.vy = 0;
        p.onGround = false;

        camX = 0;
        shootCd = 0;
        stunTimer = 0;
        jetpackTimer = 0;
        spreadTimer = 0;
        jetpackFx = 0;
        pulseFx = 0;

        enemyShots = [];

        // Suelo principal.
        platforms = [
          { x: 0, y: 400, w: 1250, h: 80 },
          { x: 1370, y: 400, w: 1130, h: 80 },
          { x: 2630, y: 400, w: 1270, h: 80 },
          { x: 4030, y: 400, w: 1270, h: 80 },
          { x: 5430, y: 400, w: 1270, h: 80 },
          { x: 6830, y: 400, w: 1270, h: 80 },
          { x: 8230, y: 400, w: 1370, h: 80 },
          { x: 9730, y: 400, w: 270, h: 80 },

          // Plataformas elevadas: recorridos escalonados.
          // Todas quedan a una altura compatible con el salto normal.
          { x: 250, y: 315, w: 140, h: 20 },
          { x: 470, y: 300, w: 140, h: 20 },
          { x: 690, y: 320, w: 140, h: 20 },
          { x: 910, y: 300, w: 140, h: 20 },
          { x: 1120, y: 315, w: 120, h: 20 },

          { x: 1510, y: 315, w: 140, h: 20 },
          { x: 1730, y: 300, w: 140, h: 20 },
          { x: 1950, y: 320, w: 140, h: 20 },
          { x: 2170, y: 300, w: 140, h: 20 },
          { x: 2390, y: 315, w: 120, h: 20 },

          { x: 2780, y: 315, w: 140, h: 20 },
          { x: 3000, y: 300, w: 140, h: 20 },
          { x: 3220, y: 320, w: 140, h: 20 },
          { x: 3440, y: 300, w: 140, h: 20 },
          { x: 3660, y: 315, w: 140, h: 20 },

          { x: 4180, y: 315, w: 140, h: 20 },
          { x: 4400, y: 300, w: 140, h: 20 },
          { x: 4620, y: 320, w: 140, h: 20 },
          { x: 4840, y: 300, w: 140, h: 20 },
          { x: 5060, y: 315, w: 140, h: 20 },

          { x: 5580, y: 315, w: 140, h: 20 },
          { x: 5800, y: 300, w: 140, h: 20 },
          { x: 6020, y: 320, w: 140, h: 20 },
          { x: 6240, y: 300, w: 140, h: 20 },
          { x: 6460, y: 315, w: 140, h: 20 },

          { x: 6980, y: 315, w: 140, h: 20 },
          { x: 7200, y: 300, w: 140, h: 20 },
          { x: 7420, y: 320, w: 140, h: 20 },
          { x: 7640, y: 300, w: 140, h: 20 },
          { x: 7860, y: 315, w: 140, h: 20 },

          { x: 8380, y: 315, w: 140, h: 20 },
          { x: 8600, y: 300, w: 140, h: 20 },
          { x: 8820, y: 320, w: 140, h: 20 },
          { x: 9040, y: 300, w: 140, h: 20 },
          { x: 9260, y: 315, w: 140, h: 20 },
          { x: 9480, y: 300, w: 140, h: 20 }
        ];

        // Tipos de enemigos:
        // crawler: terrestre.
        // hopper: saltador.
        // drone: dron volador.
        // turret: torreta pesada.
        // soldier: soldado que dispara.
        // paralyzer: enemigo que lanza descargas eléctricas.
        // bomber: criatura explosiva que persigue al jugador.
        enemies = [
          // Zona 1: desembarco.
          { x: 390, y: 368, w: 28, h: 32, vx: -75, minX: 220, maxX: 540, hp: 2, type: "crawler" },
          { x: 820, y: 368, w: 28, h: 32, vx: 85, minX: 700, maxX: 1120, hp: 2, type: "hopper" },
          { x: 1050, y: 350, w: 34, h: 50, vx: 0, minX: 1050, maxX: 1050, hp: 4, type: "turret", fireCd: 2.2 },
          { x: 650, y: 368, w: 30, h: 32, vx: -55, minX: 590, maxX: 760, hp: 3, type: "soldier", fireCd: 1.8 },

          // Zona 2: cañones rojos.
          { x: 1510, y: 368, w: 28, h: 32, vx: 90, minX: 1420, maxX: 1770, hp: 2, type: "crawler" },
          { x: 1900, y: 245, w: 30, h: 26, vx: 80, minX: 1810, maxX: 2160, hp: 2, type: "drone", baseY: 245, phase: 1, fireCd: 2.3 },
          { x: 2220, y: 368, w: 28, h: 32, vx: -90, minX: 2110, maxX: 2460, hp: 2, type: "hopper" },
          { x: 2450, y: 350, w: 34, h: 50, vx: 0, minX: 2450, maxX: 2450, hp: 4, type: "turret", fireCd: 1.8 },
          { x: 1700, y: 368, w: 30, h: 32, vx: 65, minX: 1600, maxX: 1810, hp: 3, type: "paralyzer", fireCd: 3.0 },

          // Zona 3: territorio hostil.
          { x: 2780, y: 368, w: 28, h: 32, vx: 95, minX: 2700, maxX: 3020, hp: 2, type: "crawler" },
          { x: 3190, y: 239, w: 30, h: 26, vx: -95, minX: 3060, maxX: 3440, hp: 3, type: "drone", baseY: 239, phase: 2, fireCd: 2.1 },
          { x: 3500, y: 368, w: 28, h: 32, vx: 100, minX: 3410, maxX: 3800, hp: 3, type: "hopper" },
          { x: 3780, y: 350, w: 34, h: 50, vx: 0, minX: 3780, maxX: 3780, hp: 4, type: "turret", fireCd: 2.1 },
          { x: 3000, y: 368, w: 32, h: 32, vx: 80, minX: 2900, maxX: 3150, hp: 3, type: "bomber", fireCd: 0 },

          // Zona 4: primera línea defensiva.
          { x: 4180, y: 368, w: 28, h: 32, vx: -100, minX: 4100, maxX: 4480, hp: 2, type: "crawler" },
          { x: 4630, y: 244, w: 30, h: 26, vx: 100, minX: 4500, maxX: 4860, hp: 3, type: "drone", baseY: 244, phase: 3, fireCd: 2.0 },
          { x: 4930, y: 368, w: 28, h: 32, vx: -100, minX: 4840, maxX: 5190, hp: 3, type: "hopper" },
          { x: 5200, y: 350, w: 34, h: 50, vx: 0, minX: 5200, maxX: 5200, hp: 4, type: "turret", fireCd: 1.6 },
          { x: 4450, y: 368, w: 30, h: 32, vx: -65, minX: 4350, maxX: 4570, hp: 3, type: "soldier", fireCd: 1.5 },

          // Zona 5: campo de vigilancia.
          { x: 5570, y: 368, w: 28, h: 32, vx: 105, minX: 5480, maxX: 5830, hp: 2, type: "crawler" },
          { x: 6040, y: 239, w: 30, h: 26, vx: -105, minX: 5910, maxX: 6280, hp: 3, type: "drone", baseY: 239, phase: 4, fireCd: 2.0 },
          { x: 6370, y: 368, w: 28, h: 32, vx: 105, minX: 6270, maxX: 6610, hp: 3, type: "hopper" },
          { x: 6600, y: 350, w: 34, h: 50, vx: 0, minX: 6600, maxX: 6600, hp: 4, type: "turret", fireCd: 1.9 },
          { x: 5800, y: 368, w: 30, h: 32, vx: 70, minX: 5700, maxX: 5930, hp: 3, type: "paralyzer", fireCd: 2.8 },

          // Zona 6: resistencia marciana.
          { x: 6970, y: 368, w: 28, h: 32, vx: -110, minX: 6890, maxX: 7240, hp: 3, type: "crawler" },
          { x: 7440, y: 239, w: 30, h: 26, vx: 110, minX: 7310, maxX: 7690, hp: 3, type: "drone", baseY: 239, phase: 5, fireCd: 1.9 },
          { x: 7750, y: 368, w: 28, h: 32, vx: -110, minX: 7660, maxX: 8000, hp: 3, type: "hopper" },
          { x: 8000, y: 350, w: 34, h: 50, vx: 0, minX: 8000, maxX: 8000, hp: 4, type: "turret", fireCd: 1.7 },
          { x: 7300, y: 368, w: 32, h: 32, vx: 85, minX: 7200, maxX: 7460, hp: 4, type: "bomber", fireCd: 0 },

          // Zona final: aproximación a la estrella.
          { x: 8380, y: 368, w: 28, h: 32, vx: 115, minX: 8300, maxX: 8660, hp: 3, type: "crawler" },
          { x: 8860, y: 244, w: 30, h: 26, vx: -115, minX: 8730, maxX: 9110, hp: 3, type: "drone", baseY: 244, phase: 6, fireCd: 1.8 },
          { x: 9210, y: 368, w: 28, h: 32, vx: 115, minX: 9120, maxX: 9470, hp: 3, type: "hopper" },
          { x: 9500, y: 350, w: 34, h: 50, vx: 0, minX: 9500, maxX: 9500, hp: 4, type: "turret", fireCd: 1.5 },
          { x: 8650, y: 368, w: 30, h: 32, vx: -75, minX: 8550, maxX: 8780, hp: 3, type: "paralyzer", fireCd: 2.6 }
        ];

        // Proyectiles propios del nivel: permanecen en coordenadas del mundo.
        enemyShots = [];

        // Power-Ups especiales. Se recogen al tocar el objeto.
        specialPickups = [
          { x: 1250, y: 270, type: "jetpack", taken: false },
          { x: 3650, y: 270, type: "spread", taken: false },
          { x: 7050, y: 270, type: "pulse", taken: false }
        ];

        // Power-Ups convencionales del juego.
        api.spawnPowerPickup(900, 250);
        api.spawnPowerPickup(3250, 230);
        api.spawnPowerPickup(6100, 230);
        api.spawnPowerPickup(8850, 235);
      },

      update(dt, api) {
        const p = api.player;
        const speed = 225;

        stunTimer = Math.max(0, stunTimer - dt);
        jetpackTimer = Math.max(0, jetpackTimer - dt);
        spreadTimer = Math.max(0, spreadTimer - dt);
        jetpackFx = Math.max(0, jetpackFx - dt);
        pulseFx = Math.max(0, pulseFx - dt);

        // Movimiento horizontal.
        if (stunTimer <= 0) {
          if (api.keys.left) {
            p.vx = -speed;
            p.facing = -1;
          } else if (api.keys.right) {
            p.vx = speed;
            p.facing = 1;
          } else {
            p.vx *= 0.72;
          }
        } else {
          p.vx = 0;
        }

        // Salto convencional.
        if (
          stunTimer <= 0 &&
          api.justPressed.jump &&
          p.onGround
        ) {
          p.vy = -510;
          p.onGround = false;
          api.AudioFX.jump();
        }

        // Jetpack: permite elevarse mientras se mantiene arriba.
        if (jetpackTimer > 0 && stunTimer <= 0 && api.keys.up) {
          p.vy = Math.max(p.vy - 1250 * dt, -360);
          jetpackFx = 0.12;
        } else {
          p.vy = Math.min(720, p.vy + 1250 * dt);
        }

        const oldBottom = p.y + p.h;

        p.x = api.clamp(p.x + p.vx * dt, 0, worldW - p.w);
        p.y += p.vy * dt;
        p.onGround = false;

        // Colisiones con plataformas: solo aterrizaje desde arriba.
        for (const plat of platforms) {
          const horizontalOverlap =
            p.x + p.w > plat.x &&
            p.x < plat.x + plat.w;

          const crossedTop =
            oldBottom <= plat.y + 8 &&
            p.y + p.h >= plat.y;

          if (horizontalOverlap && p.vy >= 0 && crossedTop) {
            p.y = plat.y - p.h;
            p.vy = 0;
            p.onGround = true;
          }
        }

        // Caída en grietas.
        if (p.y > api.H + 30) {
          api.damagePlayer(2, "Caíste en una grieta marciana.");

          if (p.hp > 0) {
            p.x = Math.max(40, camX + 60);
            p.y = 200;
            p.vy = 0;
          }
        }

        // Cámara horizontal.
        camX = api.clamp(p.x - 260, 0, worldW - api.W);
        api.setCamera(camX, 0);

        // Disparo del jugador: ocho direcciones independientes del movimiento.
        shootCd = Math.max(0, shootCd - dt);

        if (api.keys.shoot && shootCd <= 0 && stunTimer <= 0) {
          shootCd = p.powerTimer > 0 ? 0.09 : 0.12;

          // Dirección vertical de apuntado.
          let dirY = 0;

          if (api.keys.up && !api.keys.down) {
            dirY = -1;
          } else if (api.keys.down && !api.keys.up) {
            dirY = 1;
          }

          // Dirección horizontal para los disparos diagonales.
          let dirX = 0;

          if (dirY !== 0) {
            if (api.keys.left && !api.keys.right) {
              dirX = -1;
            } else if (api.keys.right && !api.keys.left) {
              dirX = 1;
            }
          } else {
            // Sin apuntado vertical, conserva la orientación del personaje.
            dirX = p.facing > 0 ? 1 : -1;
          }

          // Normalizar para que las diagonales no sean más rápidas.
          const length = Math.hypot(dirX, dirY) || 1;
          dirX /= length;
          dirY /= length;

          // El proyectil nace delante del centro del personaje.
          const bx = p.x + p.w / 2 + dirX * 18 - camX;
          const by = p.y + p.h / 2 + dirY * 18;

          if (spreadTimer > 0) {
            // Disparo múltiple orientado según la dirección seleccionada.
            const baseAngle = Math.atan2(dirY, dirX);
            const spreadAngle = 0.34;

            const directions = [
              baseAngle,
              baseAngle - spreadAngle,
              baseAngle + spreadAngle
            ];

            directions.forEach((angle, index) => {
              const sideShot = index !== 0;
              const bulletSpeed = sideShot ? 460 : 520;

              api.spawnPlayerBullet(
                bx,
                by,
                Math.cos(angle) * bulletSpeed,
                Math.sin(angle) * bulletSpeed,
                {
                  color: "#45f0ff",
                  w: sideShot ? 10 : 11,
                  h: 5
                }
              );
            });
          } else {
            // Disparo individual en cualquiera de las ocho direcciones.
            api.spawnPlayerBullet(
              bx,
              by,
              dirX * 520,
              dirY * 520
            );
          }

          api.AudioFX.shoot();
        }

        // Actualización de enemigos.
        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];

          // Movimiento terrestre.
          if (
            e.type === "crawler" ||
            e.type === "hopper" ||
            e.type === "soldier" ||
            e.type === "paralyzer"
          ) {
            e.x += e.vx * dt;

            if (e.x < e.minX || e.x > e.maxX) {
              e.vx *= -1;
            }
          }

          // Drones: movimiento aéreo ondulante.
          if (e.type === "drone") {
            e.x += e.vx * dt;
            e.y = e.baseY + Math.sin(api.time * 2.8 + e.phase) * 32;

            if (e.x < e.minX || e.x > e.maxX) {
              e.vx *= -1;
            }
          }

          // Criaturas explosivas: avanzan hacia el protagonista.
          if (e.type === "bomber") {
            const direction = p.x < e.x ? -1 : 1;
            e.x += direction * 75 * dt;

            if (Math.abs(p.x - e.x) < 95) {
              e.flash = (e.flash || 0) + dt;

              if (e.flash > 0.85) {
                api.burst(
                  e.x - camX + e.w / 2,
                  e.y + e.h / 2,
                  "#ff7b1a",
                  16
                );

                if (Math.abs(p.x - e.x) < 115) {
                  api.damagePlayer(2, "¡Una criatura explosiva te alcanzó!");
                }

                api.addScore(80);
                enemies.splice(i, 1);
                continue;
              }
            } else {
              e.flash = 0;
            }
          }

          // Disparos de soldados, drones, torretas y paralizadores.
          if (
            e.type === "turret" ||
            e.type === "soldier" ||
            e.type === "drone" ||
            e.type === "paralyzer"
          ) {
            e.fireCd -= dt;

            const distance = Math.abs(e.x - p.x);

            if (e.fireCd <= 0 && distance < 650) {
              if (e.type === "turret") {
                e.fireCd = 2.15;

                const dx = p.x + p.w / 2 - (e.x + e.w / 2);
                const dy = p.y + p.h / 2 - (e.y + 20);
                const length = Math.max(1, Math.hypot(dx, dy));

                enemyShots.push({
                  x: e.x + e.w / 2,
                  y: e.y + 20,
                  vx: (dx / length) * 245,
                  vy: (dy / length) * 245,
                  w: 10,
                  h: 10,
                  damage: 1,
                  type: "heavy",
                  life: 4
                });
              }

              if (e.type === "soldier") {
                e.fireCd = 1.75;

                const direction = p.x < e.x ? -1 : 1;

                enemyShots.push({
                  x: e.x + e.w / 2,
                  y: e.y + 13,
                  vx: direction * 285,
                  vy: 0,
                  w: 9,
                  h: 6,
                  damage: 1,
                  type: "normal",
                  life: 3
                });
              }

              if (e.type === "drone") {
                e.fireCd = 2.3;

                const dx = p.x + p.w / 2 - e.x;
                const dy = p.y + p.h / 2 - e.y;
                const length = Math.max(1, Math.hypot(dx, dy));

                enemyShots.push({
                  x: e.x + e.w / 2,
                  y: e.y + 13,
                  vx: (dx / length) * 210,
                  vy: (dy / length) * 210,
                  w: 9,
                  h: 9,
                  damage: 1,
                  type: "drone",
                  life: 4
                });
              }

              if (e.type === "paralyzer") {
                e.fireCd = 3.0;

                const direction = p.x < e.x ? -1 : 1;

                enemyShots.push({
                  x: e.x + e.w / 2,
                  y: e.y + 12,
                  vx: direction * 250,
                  vy: -25,
                  w: 12,
                  h: 8,
                  damage: 1,
                  type: "electric",
                  life: 3
                });
              }
            }
          }

          // Impactos de los disparos del jugador.
          for (let j = api.bullets.length - 1; j >= 0; j--) {
            const b = api.bullets[j];

            const bWorld = {
              x: b.x + camX,
              y: b.y,
              w: b.w,
              h: b.h
            };

            if (api.rectsOverlap(bWorld, e)) {
              api.bullets.splice(j, 1);
              e.hp -= b.dmg;
              api.AudioFX.hit();

              api.burst(
                e.x - camX + e.w / 2,
                e.y + e.h / 2,
                "#ff7b1a",
                6
              );

              if (e.hp <= 0) {
                api.addScore(
                  e.type === "turret" ? 160 : 100
                );

                api.AudioFX.explode();
                enemies.splice(i, 1);
                break;
              }
            }
          }

          if (!enemies[i]) continue;

          // Contacto con el jugador y salto sobre enemigos terrestres.
          if (api.rectsOverlap(p, e)) {
            const canStomp =
              (e.type === "crawler" || e.type === "hopper") &&
              p.vy > 80 &&
              p.y + p.h - e.y < 22;

            if (canStomp) {
              p.vy = -380;
              e.hp -= 2;
              api.AudioFX.hit();

              if (e.hp <= 0) {
                api.addScore(120);
                enemies.splice(i, 1);
              }
            } else if (e.type !== "bomber") {
              api.damagePlayer(
                1,
                "Un enemigo marciano te ha golpeado."
              );
            }
          }
        }

        // Movimiento y colisión de los proyectiles enemigos.
        for (let i = enemyShots.length - 1; i >= 0; i--) {
          const shot = enemyShots[i];

          shot.x += shot.vx * dt;
          shot.y += shot.vy * dt;
          shot.life -= dt;

          if (
            shot.life <= 0 ||
            shot.x < camX - 100 ||
            shot.x > camX + api.W + 100 ||
            shot.y < -100 ||
            shot.y > api.H + 100
          ) {
            enemyShots.splice(i, 1);
            continue;
          }

          if (api.rectsOverlap(p, shot)) {
            api.damagePlayer(
              shot.damage,
              shot.type === "electric"
                ? "¡Una descarga marciana te ha alcanzado!"
                : "Un proyectil enemigo te ha impactado."
            );

            if (shot.type === "electric") {
              stunTimer = Math.max(stunTimer, 1.15);
              p.vx = 0;
              p.vy = 0;
            }

            api.burst(
              shot.x - camX,
              shot.y,
              shot.type === "electric" ? "#8ff7ff" : "#ff4b6e",
              8
            );

            enemyShots.splice(i, 1);
          }
        }

        // Recogida de Power-Ups especiales.
        for (const item of specialPickups) {
          if (item.taken) continue;

          const pickupBox = {
            x: item.x,
            y: item.y,
            w: 28,
            h: 28
          };

          if (api.rectsOverlap(p, pickupBox)) {
            item.taken = true;
            api.AudioFX.hit();

            if (item.type === "jetpack") {
              jetpackTimer = 9;
              api.setObjective("¡JETPACK ACTIVADO! Mantén ARRIBA para elevarte.");
              api.burst(item.x - camX, item.y, "#45f0ff", 16);
            }

            if (item.type === "spread") {
              spreadTimer = 12;
              api.setObjective("¡ARMA MÚLTIPLE! Dispara en tres direcciones.");
              api.burst(item.x - camX, item.y, "#ffe36b", 16);
            }

            if (item.type === "pulse") {
              pulseFx = 0.65;
              api.setObjective("¡PULSO DE ENERGÍA! Enemigos cercanos eliminados.");

              for (let j = enemies.length - 1; j >= 0; j--) {
                const e = enemies[j];
                const distance = Math.hypot(
                  e.x + e.w / 2 - (p.x + p.w / 2),
                  e.y + e.h / 2 - (p.y + p.h / 2)
                );

                if (distance < 430) {
                  api.burst(
                    e.x - camX + e.w / 2,
                    e.y + e.h / 2,
                    "#45f0ff",
                    12
                  );

                  api.addScore(100);
                  enemies.splice(j, 1);
                }
              }

              api.burst(
                p.x - camX + p.w / 2,
                p.y + p.h / 2,
                "#45f0ff",
                24
              );
            }
          }
        }

        // Meta del subnivel.
        if (
          Math.hypot(
            (p.x + p.w / 2) - starPos.x,
            (p.y + p.h / 2) - starPos.y
          ) < 34
        ) {
          api.winLevel("¡Has superado el territorio hostil de Marte!");
        }
      },

      draw(ctx, api) {
        // Fondo panorámico sin estiramiento ni parallax.
        // La imagen se dibuja a su tamaño original y se repite horizontalmente.
        if (backgroundImage.complete && backgroundImage.naturalWidth > 0) {
          const imageW = backgroundImage.naturalWidth;
          const imageH = backgroundImage.naturalHeight;

          ctx.fillStyle = "#080d1c";
          ctx.fillRect(0, 0, api.W, api.H);

          ctx.save();
          ctx.translate(-camX, 0);

          for (let x = 0; x < worldW; x += imageW) {
            ctx.drawImage(backgroundImage, x, 0, imageW, imageH);
          }

          ctx.restore();
        } else {
          ctx.fillStyle = "#080d1c";
          ctx.fillRect(0, 0, api.W, api.H);
        }

        ctx.save();
        ctx.translate(-camX, 0);

        // Plataformas y suelo marciano.
        for (const plat of platforms) {
          ctx.fillStyle = "#8a2f1d";
          ctx.fillRect(plat.x, plat.y, plat.w, plat.h);

          ctx.fillStyle = "#d95b30";
          ctx.fillRect(plat.x, plat.y, plat.w, 8);

          ctx.fillStyle = "#e66c40";
          ctx.fillRect(
            plat.x + 10,
            plat.y + 2,
            Math.min(35, plat.w - 10),
            3
          );
        }

        // Proyectiles enemigos.
        for (const shot of enemyShots) {
          if (shot.type === "electric") {
            ctx.fillStyle = "#8ff7ff";
            ctx.fillRect(shot.x, shot.y, shot.w, shot.h);
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(shot.x + 3, shot.y + 2, 4, 3);
          } else if (shot.type === "heavy") {
            ctx.fillStyle = "#ffae42";
            ctx.fillRect(shot.x, shot.y, shot.w, shot.h);
            ctx.fillStyle = "#fff1a8";
            ctx.fillRect(shot.x + 2, shot.y + 2, 4, 4);
          } else if (shot.type === "drone") {
            ctx.fillStyle = "#d65cff";
            ctx.fillRect(shot.x, shot.y, shot.w, shot.h);
            ctx.fillStyle = "#ffd6ff";
            ctx.fillRect(shot.x + 2, shot.y + 2, 4, 4);
          } else {
            ctx.fillStyle = "#ff4b6e";
            ctx.fillRect(shot.x, shot.y, shot.w, shot.h);
            ctx.fillStyle = "#ffd1d9";
            ctx.fillRect(shot.x + 2, shot.y + 2, 4, 2);
          }
        }

        // Enemigos.
        for (const e of enemies) {
          if (e.type === "crawler") {
            ctx.fillStyle = "#55e87a";
            ctx.fillRect(e.x, e.y + 8, e.w, e.h - 8);

            ctx.fillStyle = "#14301c";
            ctx.fillRect(e.x + 5, e.y + 14, 6, 6);
            ctx.fillRect(e.x + 17, e.y + 14, 6, 6);

            ctx.fillStyle = "#ff4567";
            ctx.fillRect(e.x + 6, e.y, 4, 8);
            ctx.fillRect(e.x + 18, e.y, 4, 8);
          }

          if (e.type === "hopper") {
            ctx.fillStyle = "#b8ff3b";
            ctx.fillRect(e.x + 3, e.y + 8, e.w - 6, e.h - 8);

            ctx.fillStyle = "#263d12";
            ctx.fillRect(e.x + 6, e.y + 14, 5, 6);
            ctx.fillRect(e.x + 18, e.y + 14, 5, 6);

            ctx.fillStyle = "#e6ff86";
            ctx.fillRect(e.x + 5, e.y + 2, 5, 7);
            ctx.fillRect(e.x + 18, e.y + 2, 5, 7);

            ctx.fillStyle = "#6d9d23";
            ctx.fillRect(e.x, e.y + e.h - 4, 9, 5);
            ctx.fillRect(e.x + 19, e.y + e.h - 4, 9, 5);
          }

          if (e.type === "drone") {
            ctx.fillStyle = "#b52c52";
            ctx.fillRect(e.x + 5, e.y + 5, e.w - 10, 16);

            ctx.fillStyle = "#ff6b83";
            ctx.fillRect(e.x, e.y + 9, 8, 8);
            ctx.fillRect(e.x + e.w - 8, e.y + 9, 8, 8);

            ctx.fillStyle = "#ffe36b";
            ctx.fillRect(e.x + 11, e.y + 9, 8, 6);

            ctx.fillStyle = "#8ff7ff";
            ctx.fillRect(e.x + 12, e.y + 2, 6, 3);
          }

          if (e.type === "turret") {
            ctx.fillStyle = "#4b2535";
            ctx.fillRect(e.x, e.y + 12, e.w, e.h - 12);

            ctx.fillStyle = "#a83b50";
            ctx.fillRect(e.x + 5, e.y + 5, e.w - 10, 22);

            ctx.fillStyle = "#ffae42";
            ctx.fillRect(e.x + 12, e.y, 10, 18);

            ctx.fillStyle = "#ff4b6e";
            ctx.fillRect(e.x + 14, e.y + 7, 6, 6);

            ctx.fillStyle = "#29202c";
            ctx.fillRect(e.x + 3, e.y + e.h - 8, e.w - 6, 8);
          }

          if (e.type === "soldier") {
            ctx.fillStyle = "#d7dce7";
            ctx.fillRect(e.x + 5, e.y + 5, 20, 25);

            ctx.fillStyle = "#52677e";
            ctx.fillRect(e.x + 4, e.y + 2, 22, 9);

            ctx.fillStyle = "#ff4b6e";
            ctx.fillRect(e.x + 11, e.y + 12, 12, 5);

            ctx.fillStyle = "#252d3d";
            ctx.fillRect(e.x + 7, e.y + 28, 7, 4);
            ctx.fillRect(e.x + 19, e.y + 28, 7, 4);

            ctx.fillStyle = "#ffae42";
            ctx.fillRect(e.x + 25, e.y + 14, 10, 5);
          }

          if (e.type === "paralyzer") {
            ctx.fillStyle = "#512c91";
            ctx.fillRect(e.x + 3, e.y + 7, 25, 24);

            ctx.fillStyle = "#a66cff";
            ctx.fillRect(e.x + 7, e.y + 1, 17, 9);

            ctx.fillStyle = "#8ff7ff";
            ctx.fillRect(e.x + 9, e.y + 13, 5, 5);
            ctx.fillRect(e.x + 19, e.y + 13, 5, 5);

            ctx.fillStyle = "#e6d5ff";
            ctx.fillRect(e.x + 13, e.y + 22, 7, 3);
          }

          if (e.type === "bomber") {
            const flash = e.flash > 0.45;

            ctx.fillStyle = flash ? "#ffffff" : "#b83b24";
            ctx.fillRect(e.x + 3, e.y + 5, 27, 24);

            ctx.fillStyle = "#ff7b1a";
            ctx.fillRect(e.x + 7, e.y, 18, 8);

            ctx.fillStyle = "#ffe36b";
            ctx.fillRect(e.x + 9, e.y + 12, 5, 5);
            ctx.fillRect(e.x + 20, e.y + 12, 5, 5);

            ctx.fillStyle = "#67251e";
            ctx.fillRect(e.x + 5, e.y + 27, 8, 5);
            ctx.fillRect(e.x + 21, e.y + 27, 8, 5);
          }
        }

        // Power-Ups especiales.
        for (const item of specialPickups) {
          if (item.taken) continue;

          if (item.type === "jetpack") {
            ctx.fillStyle = "#1c7896";
            ctx.fillRect(item.x + 5, item.y + 5, 18, 20);

            ctx.fillStyle = "#45f0ff";
            ctx.fillRect(item.x + 2, item.y + 9, 5, 12);
            ctx.fillRect(item.x + 21, item.y + 9, 5, 12);

            ctx.fillStyle = "#ffffff";
            ctx.fillRect(item.x + 11, item.y + 8, 6, 6);
          }

          if (item.type === "spread") {
            ctx.fillStyle = "#9b6816";
            ctx.fillRect(item.x + 3, item.y + 7, 22, 15);

            ctx.fillStyle = "#ffe36b";
            ctx.fillRect(item.x + 7, item.y + 2, 14, 7);
            ctx.fillRect(item.x + 7, item.y + 20, 14, 7);

            ctx.fillStyle = "#ffffff";
            ctx.fillRect(item.x + 11, item.y + 11, 6, 6);
          }

          if (item.type === "pulse") {
            ctx.fillStyle = "#174b83";
            ctx.fillRect(item.x + 3, item.y + 3, 22, 22);

            ctx.strokeStyle = "#45f0ff";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(item.x + 14, item.y + 14, 8, 0, Math.PI * 2);
            ctx.stroke();

            ctx.fillStyle = "#ffffff";
            ctx.fillRect(item.x + 11, item.y + 11, 6, 6);
          }
        }

        // Efecto del jetpack.
        if (jetpackFx > 0) {
          const px = api.player.x;
          const py = api.player.y;

          ctx.fillStyle = "#45f0ff";
          ctx.fillRect(px + 5, py + 31, 5, 13);
          ctx.fillRect(px + 19, py + 31, 5, 13);

          ctx.fillStyle = "#ffffff";
          ctx.fillRect(px + 7, py + 34, 2, 6);
          ctx.fillRect(px + 21, py + 34, 2, 6);
        }

        // Efecto visual del pulso.
        if (pulseFx > 0) {
          const radius = (0.65 - pulseFx) * 620 + 30;

          ctx.strokeStyle = `rgba(69,240,255,${pulseFx})`;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(
            api.player.x + api.player.w / 2,
            api.player.y + api.player.h / 2,
            radius,
            0,
            Math.PI * 2
          );
          ctx.stroke();
        }

        api.Sprites.drawStar(
          ctx,
          starPos.x,
          starPos.y,
          api.time,
          18
        );

        api.Sprites.drawPlayer(ctx, api.player);
        ctx.restore();

        // Indicador de progreso.
        const pct = Math.min(
          100,
          Math.floor((api.player.x / starPos.x) * 100)
        );

        ctx.fillStyle = "rgba(0,0,0,0.65)";
        ctx.fillRect(16, 14, 190, 18);

        ctx.fillStyle = "#ff7b1a";
        ctx.fillRect(18, 16, (186 * pct) / 100, 14);

        ctx.fillStyle = "#fff";
        ctx.font = "bold 11px Courier New";
        ctx.fillText(`META: ${pct}%`, 24, 27);

        // Nombre de la zona actual.
        let zoneName = "DESEMBARCO MARCIANO";

        if (api.player.x >= 1370) zoneName = "CAÑONES ROJOS";
        if (api.player.x >= 2630) zoneName = "TERRITORIO HOSTIL";
        if (api.player.x >= 4030) zoneName = "PRIMERA DEFENSA";
        if (api.player.x >= 5430) zoneName = "CAMPO DE VIGILANCIA";
        if (api.player.x >= 6830) zoneName = "RESISTENCIA MARCIANA";
        if (api.player.x >= 8230) zoneName = "APROXIMACIÓN FINAL";

        ctx.fillStyle = "rgba(0,0,0,0.5)";
        ctx.fillRect(api.W - 230, 14, 214, 18);

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 10px Courier New";
        ctx.textAlign = "right";
        ctx.fillText(zoneName, api.W - 23, 27);
        ctx.textAlign = "left";

        // Indicadores de poderes activos.
        let powerText = "";

        if (jetpackTimer > 0) {
          powerText += `JETPACK ${Math.ceil(jetpackTimer)}s  `;
        }

        if (spreadTimer > 0) {
          powerText += `MULTIPLE ${Math.ceil(spreadTimer)}s`;
        }

        if (stunTimer > 0) {
          powerText = "¡INMOVILIZADO!";
        }

        if (powerText) {
          ctx.fillStyle = "rgba(0,0,0,0.65)";
          ctx.fillRect(16, 39, 230, 18);

          ctx.fillStyle = stunTimer > 0 ? "#ff4b6e" : "#45f0ff";
          ctx.font = "bold 11px Courier New";
          ctx.fillText(powerText, 23, 52);
        }
      }
    };
  };

  /**
   * 1-2 Aventura submarina (Transformación en traje de pez)
   */
  F["1-2"] = function () {
    let scrollX = 0;
    const goalDist = 2600;
    let shootCd = 0;
    let spawnTimer = 0;
    let obstacles = [];
    let seaCreatures = [];
    let bubbles = [];

    return {
      init(api) {
        const p = api.player;
        p.x = 90;
        p.y = 220;
        p.w = 34;
        p.h = 26;
        scrollX = 0;
        obstacles = [];
        seaCreatures = [];

        bubbles = Array.from({ length: 24 }, (_, i) => ({
          x: (i * 47) % 800,
          y: (i * 83) % 480,
          r: 2 + (i % 4)
        }));

        for (let x = 420; x < goalDist - 250; x += 260) {
          const topH = 60 + ((x * 37) % 130);
          obstacles.push({ x, y: 0, w: 56, h: topH });
          obstacles.push({ x: x + 120, y: 480 - (60 + ((x * 53) % 130)), w: 56, h: 200 });
        }

        api.spawnPowerPickup(680, 230);
      },

      update(dt, api) {
        const p = api.player;
        const speed = 220;

        p.vx = 0;
        p.vy = 18;

        if (api.keys.left) { p.vx = -speed; p.facing = -1; }
        if (api.keys.right) { p.vx = speed; p.facing = 1; }
        if (api.keys.up) p.vy = -speed;
        if (api.keys.down) p.vy = speed;

        p.x = api.clamp(p.x + p.vx * dt, 16, 680);
        p.y = api.clamp(p.y + p.vy * dt, 16, api.H - p.h - 16);

        scrollX += 125 * dt;

        shootCd = Math.max(0, shootCd - dt);
        if (api.keys.shoot && shootCd <= 0) {
          shootCd = p.powerTimer > 0 ? 0.09 : 0.11;
          api.spawnPlayerBullet(p.x + p.w, p.y + p.h / 2 - 2, 470, 0, {
            color: "#45f0ff",
            w: 12,
            h: 6
          });
          api.AudioFX.shoot();
        }

        spawnTimer -= dt;
        if (spawnTimer <= 0 && scrollX < goalDist - 300) {
          spawnTimer = 1.15;
          seaCreatures.push({
            x: 830,
            y: 60 + Math.random() * 340,
            w: 30,
            h: 24,
            vx: -155 - Math.random() * 65,
            amp: 30 + Math.random() * 30,
            phase: Math.random() * 6,
            hp: 2
          });
        }

        for (const ob of obstacles) {
          const sx = ob.x - scrollX;
          if (sx > -80 && sx < 820) {
            const box = { x: sx, y: ob.y, w: ob.w, h: ob.h };
            if (api.rectsOverlap(p, box)) {
              api.damagePlayer(1, "Chocaste contra los arrecifes submarinos.");
            }
          }
        }

        for (let i = seaCreatures.length - 1; i >= 0; i--) {
          const c = seaCreatures[i];
          c.x += c.vx * dt;
          c.y += Math.sin(api.time * 4 + c.phase) * c.amp * dt;

          if (c.x < -60) {
            seaCreatures.splice(i, 1);
            continue;
          }

          for (let j = api.bullets.length - 1; j >= 0; j--) {
            const b = api.bullets[j];

            if (api.rectsOverlap(b, c)) {
              api.bullets.splice(j, 1);
              c.hp -= b.dmg;
              api.AudioFX.hit();

              if (c.hp <= 0) {
                api.burst(c.x + 15, c.y + 12, "#45f0ff", 10);
                api.addScore(100);
                seaCreatures.splice(i, 1);
                break;
              }
            }
          }

          if (seaCreatures[i] && api.rectsOverlap(p, seaCreatures[i])) {
            api.damagePlayer(1, "Una criatura abisal te atrapó.");
          }
        }

        for (const b of bubbles) {
          b.y -= 35 * dt;
          b.x -= 40 * dt;
          if (b.y < 0) b.y = 480;
          if (b.x < 0) b.x = 800;
        }

        if (scrollX >= goalDist) {
          api.winLevel("¡Has atravesado el océano subterráneo de Marte!");
        }
      },

      draw(ctx, api) {
        const g = ctx.createLinearGradient(0, 0, 0, 480);
        g.addColorStop(0, "#093654");
        g.addColorStop(1, "#041629");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 800, 480);

        ctx.strokeStyle = "rgba(150, 240, 255, 0.4)";
        for (const b of bubbles) {
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.stroke();
        }

        for (const ob of obstacles) {
          const sx = ob.x - scrollX;
          if (sx > -80 && sx < 820) {
            ctx.fillStyle = "#8c2b48";
            ctx.fillRect(sx, ob.y, ob.w, ob.h);
            ctx.fillStyle = "#e05375";
            ctx.fillRect(sx + 6, ob.y, ob.w - 12, ob.h);
          }
        }

        for (const c of seaCreatures) {
          ctx.fillStyle = "#ff6b9d";
          ctx.fillRect(c.x, c.y, c.w, c.h);
          ctx.fillStyle = "#ffd447";
          ctx.fillRect(c.x + 4, c.y + 6, 7, 6);
          ctx.fillStyle = "#c92a63";
          ctx.fillRect(c.x + c.w, c.y + 4, 8, 4);
          ctx.fillRect(c.x + c.w, c.y + 14, 8, 4);
        }

        if (goalDist - scrollX < 750) {
          api.Sprites.drawStar(ctx, Math.max(660, goalDist - scrollX + 120), 240, api.time, 20);
        }

        api.Sprites.drawPlayer(ctx, api.player);

        const pct = Math.min(100, Math.floor((scrollX / goalDist) * 100));
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        ctx.fillRect(16, 14, 180, 18);
        ctx.fillStyle = "#45f0ff";
        ctx.fillRect(18, 16, (176 * pct) / 100, 14);
        ctx.fillStyle = "#fff";
        ctx.font = "bold 11px Courier New";
        ctx.fillText(`TRAMO: ${pct}%`, 24, 27);
      }
    };
  };

  /**
   * 1-3 Ascenso a la montaña (Plataformas verticales estilo Ninja NES)
   */
  F["1-3"] = function () {
    const worldH = 1800;
    let camY = worldH - 480;
    let shootCd = 0;
    let ledges = [];
    let drones = [];
    let boulders = [];
    let rockTimer = 0;
    let wallClimbTimer = 0;

    const summitStar = { x: 400, y: 108 };

    return {
      init(api) {
        const p = api.player;
        p.x = 380;
        p.y = worldH - 80;
        p.w = 26;
        p.h = 34;
        p.vx = 0;
        p.vy = 0;
        camY = worldH - 480;
        wallClimbTimer = 0;

        ledges = [
          { x: 40, y: worldH - 40, w: 720, h: 40 },
          { x: 140, y: worldH - 135, w: 200, h: 18 },
          { x: 430, y: worldH - 220, w: 210, h: 18 },
          { x: 180, y: worldH - 315, w: 210, h: 18 },
          { x: 470, y: worldH - 410, w: 200, h: 18 },
          { x: 210, y: worldH - 505, w: 220, h: 18 },
          { x: 460, y: worldH - 600, w: 210, h: 18 },
          { x: 160, y: worldH - 695, w: 220, h: 18 },
          { x: 420, y: worldH - 790, w: 220, h: 18 },
          { x: 180, y: worldH - 885, w: 220, h: 18 },
          { x: 450, y: worldH - 980, w: 210, h: 18 },
          { x: 190, y: worldH - 1075, w: 230, h: 18 },
          { x: 430, y: worldH - 1170, w: 210, h: 18 },
          { x: 170, y: worldH - 1265, w: 230, h: 18 },
          { x: 390, y: worldH - 1360, w: 220, h: 18 },
          { x: 180, y: worldH - 1455, w: 220, h: 18 },
          { x: 320, y: worldH - 1550, w: 220, h: 18 },
          { x: 260, y: 150, w: 280, h: 22 }
        ];

        drones = [
          { x: 220, y: worldH - 545, w: 28, h: 22, vx: 90, minX: 160, maxX: 560, hp: 2 },
          { x: 440, y: worldH - 920, w: 28, h: 22, vx: -100, minX: 180, maxX: 600, hp: 2 },
          { x: 300, y: worldH - 1300, w: 28, h: 22, vx: 115, minX: 160, maxX: 620, hp: 2 }
        ];

        boulders = [];
        rockTimer = 0;
        shootCd = 0;
        api.spawnPowerPickup(490, worldH - 640);
      },

      update(dt, api) {
        const p = api.player;
        const speed = 240;

        if (api.keys.left) { p.vx = -speed; p.facing = -1; }
        else if (api.keys.right) { p.vx = speed; p.facing = 1; }
        else { p.vx *= 0.72; }

        const nearWall = p.x <= 48 || p.x + p.w >= 752;
        const wasOnGround = p.onGround;

        if (api.justPressed.jump && (wasOnGround || nearWall)) {
          p.vy = -525;
          p.onGround = false;

          if (!wasOnGround && nearWall) {
            p.vx = p.x <= 48 ? 250 : -250;
          }

          api.AudioFX.jump();
        }

        if (nearWall && api.keys.up && wallClimbTimer < 0.65) {
          p.vy = Math.min(p.vy, -160);
          wallClimbTimer += dt;
        }

        if (!nearWall) {
          wallClimbTimer = 0;
        }

        p.vy = Math.min(680, p.vy + 1220 * dt);
        p.x = api.clamp(p.x + p.vx * dt, 40, 760 - p.w);
        p.y += p.vy * dt;
        p.onGround = false;

        for (const ld of ledges) {
          if (p.x + p.w > ld.x && p.x < ld.x + ld.w) {
            if (p.vy >= 0 && p.y + p.h >= ld.y && p.y + p.h - p.vy * dt <= ld.y + 12) {
              p.y = ld.y - p.h;
              p.vy = 0;
              p.onGround = true;
            }
          }
        }

        if (p.onGround) {
          wallClimbTimer = 0;
        }

        camY = api.clamp(p.y - 240, 0, worldH - 480);
        api.setCamera(0, camY);

        shootCd = Math.max(0, shootCd - dt);
        if (api.keys.shoot && shootCd <= 0) {
          shootCd = p.powerTimer > 0 ? 0.09 : 0.11;
          const vy = api.keys.up ? -480 : 0;
          const vx = api.keys.up ? 0 : p.facing * 480;

          api.spawnPlayerBullet(
            p.x + p.w / 2,
            p.y - camY + 12,
            vx,
            vy,
            { color: "#ffae42" }
          );

          api.AudioFX.shoot();
        }

        rockTimer -= dt;
        if (rockTimer <= 0) {
          rockTimer = 1.6;
          boulders.push({
            x: 90 + Math.random() * 600,
            y: camY - 24,
            w: 22,
            h: 22,
            vy: 210
          });
        }

        for (let i = boulders.length - 1; i >= 0; i--) {
          const r = boulders[i];
          r.y += r.vy * dt;

          if (r.y > camY + 520) {
            boulders.splice(i, 1);
            continue;
          }

          if (api.rectsOverlap(p, r)) {
            boulders.splice(i, 1);
            api.damagePlayer(1, "Una roca de la montaña te golpeó.");
          }
        }

        for (let i = drones.length - 1; i >= 0; i--) {
          const d = drones[i];
          d.x += d.vx * dt;

          if (d.x < d.minX || d.x > d.maxX) d.vx *= -1;

          for (let j = api.bullets.length - 1; j >= 0; j--) {
            const b = api.bullets[j];
            const bWorld = { x: b.x, y: b.y + camY, w: b.w, h: b.h };

            if (api.rectsOverlap(bWorld, d)) {
              api.bullets.splice(j, 1);
              d.hp -= b.dmg;
              api.AudioFX.hit();

              if (d.hp <= 0) {
                api.addScore(120);
                api.burst(d.x + 14, d.y - camY + 11, "#ff7b1a", 12);
                drones.splice(i, 1);
                break;
              }
            }
          }

          if (drones[i] && api.rectsOverlap(p, drones[i])) {
            api.damagePlayer(1, "Un dron de la montaña te derribó.");
          }
        }

        if (Math.hypot((p.x + p.w / 2) - summitStar.x, (p.y + p.h / 2) - summitStar.y) < 36) {
          api.winLevel("¡Has alcanzado la cima de la montaña marciana!");
        }
      },

      draw(ctx, api) {
        const g = ctx.createLinearGradient(0, 0, 0, 480);
        g.addColorStop(0, "#140924");
        g.addColorStop(1, "#5c1b1b");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 800, 480);

        ctx.fillStyle = "#3a1518";
        ctx.fillRect(0, 0, 40, 480);
        ctx.fillRect(760, 0, 40, 480);

        ctx.save();
        ctx.translate(0, -camY);

        for (const ld of ledges) {
          ctx.fillStyle = "#913322";
          ctx.fillRect(ld.x, ld.y, ld.w, ld.h);
          ctx.fillStyle = "#ff7b1a";
          ctx.fillRect(ld.x, ld.y, ld.w, 5);
        }

        for (const r of boulders) {
          ctx.fillStyle = "#7c584c";
          ctx.fillRect(r.x, r.y, r.w, r.h);
          ctx.fillStyle = "#b08272";
          ctx.fillRect(r.x + 4, r.y + 4, 8, 8);
        }

        for (const d of drones) {
          ctx.fillStyle = "#ff3b5c";
          ctx.fillRect(d.x, d.y, d.w, d.h);
          ctx.fillStyle = "#ffd447";
          ctx.fillRect(d.x + 8, d.y + 6, 12, 6);
        }

        api.Sprites.drawStar(ctx, summitStar.x, summitStar.y, api.time, 18);
        api.Sprites.drawPlayer(ctx, api.player);
        ctx.restore();

        const altPct = Math.min(
          100,
          Math.max(0, Math.floor(((worldH - api.player.y) / (worldH - 120)) * 100))
        );

        ctx.fillStyle = "rgba(0,0,0,0.55)";
        ctx.fillRect(50, 14, 170, 18);
        ctx.fillStyle = "#ffae42";
        ctx.fillRect(52, 16, (166 * altPct) / 100, 14);
        ctx.fillStyle = "#fff";
        ctx.font = "bold 11px Courier New";
        ctx.fillText(`ALTURA: ${altPct}%`, 58, 27);
      }
    };
  };

  /**
   * 1-4 Combate espacial (Gradius) + Jefe Marciano
   */
  F["1-4"] = function () {
    let phase = "waves";
    let waveTimer = 0;
    let spawnTimer = 0;
    let shootCd = 0;
    let enemies = [];
    let boss = null;

    return {
      init(api) {
        const p = api.player;
        p.x = 75;
        p.y = 225;
        p.w = 36;
        p.h = 26;

        phase = "waves";
        waveTimer = 0;
        spawnTimer = 0.4;
        shootCd = 0;
        enemies = [];
        boss = null;

        api.spawnPowerPickup(400, 220);
      },

      update(dt, api) {
        const p = api.player;
        const spd = 265;

        if (api.keys.left) p.x -= spd * dt;
        if (api.keys.right) p.x += spd * dt;
        if (api.keys.up) p.y -= spd * dt;
        if (api.keys.down) p.y += spd * dt;

        p.x = api.clamp(p.x, 12, 740);
        p.y = api.clamp(p.y, 20, api.H - p.h - 20);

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

        if (phase === "waves") {
          waveTimer += dt;
          spawnTimer -= dt;

          if (spawnTimer <= 0 && waveTimer < 16) {
            spawnTimer = 0.85;
            enemies.push({
              x: 820,
              y: 50 + Math.random() * 360,
              w: 32,
              h: 24,
              vx: -195 - Math.random() * 60,
              hp: 2,
              fireCd: 1.0 + Math.random()
            });
          }

          if (waveTimer >= 18 && enemies.length === 0) {
            phase = "boss";
            boss = {
              x: 820,
              y: 165,
              w: 96,
              h: 120,
              vy: 110,
              hp: 38,
              maxHp: 38,
              fireCd: 1.2,
              flash: 0
            };

            api.setObjective("¡Derrota al Jefe Marciano disparando a su núcleo central!");
          }
        }

        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];
          e.x += e.vx * dt;
          e.fireCd -= dt;

          if (e.fireCd <= 0) {
            e.fireCd = 1.6;
            api.spawnEnemyBullet(e.x, e.y + 12, -260, 0, 5, "#ff4b6e");
          }

          if (e.x < -50) {
            enemies.splice(i, 1);
            continue;
          }

          for (let j = api.bullets.length - 1; j >= 0; j--) {
            const b = api.bullets[j];

            if (api.rectsOverlap(b, e)) {
              api.bullets.splice(j, 1);
              e.hp -= b.dmg;
              api.AudioFX.hit();

              if (e.hp <= 0) {
                api.burst(e.x + 16, e.y + 12, "#ff7b1a", 12);
                api.addScore(100);
                enemies.splice(i, 1);
                break;
              }
            }
          }

          if (enemies[i] && api.rectsOverlap(p, enemies[i])) {
            api.damagePlayer(1, "Tu nave colisionó con un caza marciano.");
          }
        }

        if (phase === "boss" && boss) {
          if (boss.x > 630) {
            boss.x -= 130 * dt;
          } else {
            boss.y += boss.vy * dt;
            if (boss.y < 55 || boss.y + boss.h > 440) {
              boss.vy *= -1;
            }
          }

          if (boss.flash > 0) boss.flash -= dt;

          boss.fireCd -= dt;
          if (boss.fireCd <= 0) {
            boss.fireCd = 1.05;

            [-95, 0, 95].forEach((vy) => {
              api.spawnEnemyBullet(
                boss.x + 10,
                boss.y + boss.h / 2,
                -280,
                vy,
                6,
                "#ffae42"
              );
            });
          }

          for (let j = api.bullets.length - 1; j >= 0; j--) {
            if (api.rectsOverlap(api.bullets[j], boss)) {
              const dmg = api.bullets[j].dmg;
              api.bullets.splice(j, 1);

              boss.hp -= dmg;
              boss.flash = 0.08;
              api.AudioFX.hit();
              api.burst(boss.x + 18, boss.y + boss.h / 2, "#ffd447", 5);

              if (boss.hp <= 0) {
                api.burst(boss.x + 48, boss.y + 60, "#ff7b1a", 34);
                api.AudioFX.explode();
                api.addScore(600);
                boss = null;

                api.winLevel("¡Has derrotado al Jefe Marciano y obtenido un nuevo Power-Up!");
                return;
              }
            }
          }

          if (boss && api.rectsOverlap(p, boss)) {
            api.damagePlayer(1);
          }
        }
      },

      draw(ctx, api) {
        api.Sprites.drawSpaceBackdrop(ctx, api.time, 0, api.time * 140);

        for (const e of enemies) {
          ctx.fillStyle = "#d9384a";
          ctx.fillRect(e.x, e.y + 6, e.w, 12);
          ctx.fillStyle = "#8ff7a7";
          ctx.fillRect(e.x + 8, e.y, 16, 8);
        }

        if (boss) {
          ctx.fillStyle = boss.flash > 0 ? "#ffffff" : "#8c1d34";
          ctx.fillRect(boss.x, boss.y, boss.w, boss.h);

          ctx.fillStyle = "#ff7b1a";
          ctx.fillRect(boss.x - 10, boss.y + 20, 18, 22);
          ctx.fillRect(boss.x - 10, boss.y + boss.h - 42, 18, 22);

          api.Sprites.drawWeakPoint(
            ctx,
            boss.x + 28,
            boss.y + boss.h / 2,
            14,
            api.time,
            true
          );

          api.Sprites.drawBossBar(
            ctx,
            "JEFE MARCIANO - ACORAZADO ROJO",
            boss.hp,
            boss.maxHp
          );
        } else if (phase === "waves") {
          ctx.fillStyle = "rgba(0,0,0,0.5)";
          ctx.fillRect(16, 14, 190, 18);
          ctx.fillStyle = "#ff3b5c";
          ctx.fillRect(18, 16, Math.min(186, (waveTimer / 18) * 186), 14);
          ctx.fillStyle = "#fff";
          ctx.font = "bold 11px Courier New";
          ctx.fillText("APROXIMACIÓN AL JEFE", 24, 27);
        }

        api.Sprites.drawPlayer(ctx, api.player);
      }
    };
  };
})(window.DW = window.DW || {});
