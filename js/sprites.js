/* js/sprites.js - Dibujado pixel-art procedural para el protagonista, formas, enemigos, fondos y efectos */
(function (DW) {
  "use strict";

  const PAL = {
    blueDark: "#0e225c",
    blueMid: "#1d4ed8",
    blueLight: "#4b82ff",
    orange: "#ff7b1a",
    orangeBright: "#ffae42",
    visor: "#45f0ff",
    white: "#f4f8ff",
    gold: "#ffd447",
    red: "#ff3b5c",
    green: "#38e58d"
  };

  /** Dibuja un rectángulo alineado a píxeles. */
  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  /**
   * Dibuja al protagonista según su transformación actual.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} p - Objeto jugador {x, y, w, h, facing, form, anim, invuln, powerTimer}
   */
  function drawPlayer(ctx, p) {
    if (p.invuln > 0 && Math.floor(p.invuln * 16) % 2 === 0) return;

    ctx.save();
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2;

    // Aura de Power-Up activo
    if (p.powerTimer > 0) {
      ctx.strokeStyle = Math.floor(p.anim * 12) % 2 === 0 ? PAL.visor : PAL.gold;
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x - 4, p.y - 4, p.w + 8, p.h + 8);
    }

    const dir = p.facing >= 0 ? 1 : -1;
    const step = Math.sin(p.anim * 12) * 3;

    switch (p.form) {
      case "fish": {
        // Guerrero transformado con traje de pez azul oscuro y naranja
        ctx.translate(cx, cy);
        ctx.scale(dir, 1);
        px(ctx, -14, -10, 24, 20, PAL.blueDark);
        px(ctx, -10, -7, 16, 14, PAL.blueMid);
        // Aleta dorsal y cola naranja
        px(ctx, -18, -7, 6, 14, PAL.orange);
        px(ctx, -4, -15, 10, 5, PAL.orange);
        // Visor burbuja
        px(ctx, 2, -6, 10, 9, PAL.visor);
        px(ctx, 8, -4, 3, 3, PAL.white);
        // Propulsor burbuja
        px(ctx, -12, 6, 8, 4, PAL.orangeBright);
        break;
      }

      case "ninja": {
        // Guerrero ninja escalador (azul oscuro + banda naranja)
        ctx.translate(cx, cy);
        ctx.scale(dir, 1);
        // Cinta ninja ondeando
        px(ctx, -15, -13 + step * 0.4, 8, 4, PAL.orange);
        // Casco y armadura
        px(ctx, -8, -15, 16, 12, PAL.blueDark);
        px(ctx, -2, -12, 9, 5, PAL.visor);
        px(ctx, -9, -3, 18, 12, PAL.blueMid);
        px(ctx, -9, 1, 18, 3, PAL.orange);
        // Piernas
        px(ctx, -7, 9, 6, 8 + step * 0.5, PAL.blueDark);
        px(ctx, 1, 9, 6, 8 - step * 0.5, PAL.blueDark);
        px(ctx, 6, -2, 8, 4, PAL.orangeBright);
        break;
      }

      case "ship": {
        // Nave espacial azul oscuro con alas y detalles naranjas
        ctx.translate(cx, cy);
        ctx.scale(dir, 1);
        px(ctx, -18, -5, 30, 10, PAL.blueDark);
        px(ctx, -12, -11, 16, 22, PAL.blueMid);
        px(ctx, 4, -4, 14, 8, PAL.visor);
        px(ctx, -16, -13, 10, 5, PAL.orange);
        px(ctx, -16, 8, 10, 5, PAL.orange);
        px(ctx, -22, -3, 6, 6, PAL.orangeBright);
        break;
      }

      case "bomber": {
        // Explorador vista cenital para laberintos tipo Bomberman
        ctx.translate(cx, cy);
        px(ctx, -11, -13, 22, 14, PAL.blueDark);
        px(ctx, -8, -10, 16, 7, PAL.visor);
        px(ctx, -10, 1, 20, 10, PAL.blueMid);
        px(ctx, -12, 3, 24, 4, PAL.orange);
        px(ctx, -9, 10, 7, 4 + step * 0.3, PAL.orangeBright);
        px(ctx, 2, 10, 7, 4 - step * 0.3, PAL.orangeBright);
        break;
      }

      case "tank": {
        // Tanque espacial terrestre
        ctx.translate(cx, cy);
        ctx.scale(dir, 1);
        // Orugas
        px(ctx, -18, 4, 36, 10, "#1d263d");
        px(ctx, -16, 6, 32, 6, PAL.orange);
        // Chasis azul oscuro
        px(ctx, -15, -6, 30, 11, PAL.blueDark);
        px(ctx, -9, -13, 18, 8, PAL.blueMid);
        // Visor y cañón
        px(ctx, 1, -11, 7, 4, PAL.visor);
        px(ctx, 7, -11, 15, 5, PAL.orangeBright);
        break;
      }

      case "car": {
        // Automóvil espacial (City Connection)
        ctx.translate(cx, cy);
        ctx.scale(dir, 1);
        px(ctx, -18, -3, 36, 11, PAL.blueDark);
        px(ctx, -10, -11, 18, 9, PAL.blueMid);
        px(ctx, 1, -9, 7, 5, PAL.visor);
        px(ctx, -18, 1, 36, 3, PAL.orange);
        // Ruedas
        px(ctx, -14, 7, 9, 9, "#111");
        px(ctx, 5, 7, 9, 9, "#111");
        px(ctx, -11, 9, 3, 3, PAL.orangeBright);
        px(ctx, 8, 9, 3, 3, PAL.orangeBright);
        break;
      }

      case "robotplane": {
        // Robot-avión estilo Formation Z
        ctx.translate(cx, cy);
        ctx.scale(dir, 1);
        px(ctx, -14, -14, 14, 24, PAL.blueDark);
        px(ctx, -18, -6, 32, 10, PAL.blueMid);
        px(ctx, 4, -9, 10, 6, PAL.visor);
        px(ctx, -12, -16, 14, 5, PAL.orange);
        px(ctx, -20, -4, 6, 8, PAL.orangeBright);
        break;
      }

      case "surfer": {
        // Guerrero en tabla de surf intergaláctica
        ctx.translate(cx, cy);
        ctx.scale(dir, 1);
        // Tabla
        px(ctx, -20, 9, 40, 6, PAL.orange);
        px(ctx, -16, 11, 32, 2, PAL.visor);
        // Guerrero
        px(ctx, -7, -14, 14, 11, PAL.blueDark);
        px(ctx, 0, -11, 7, 4, PAL.visor);
        px(ctx, -8, -3, 16, 12, PAL.blueMid);
        px(ctx, -8, 1, 16, 3, PAL.orangeBright);
        break;
      }

      case "bear": {
        // Oso polar con hombreras de armadura azul y naranja
        ctx.translate(cx, cy);
        ctx.scale(dir, 1);
        px(ctx, -14, -12, 26, 24, "#eef5ff");
        px(ctx, -12, -17, 7, 6, "#d7e6ff");
        px(ctx, 4, -17, 7, 6, "#d7e6ff");
        // Armadura
        px(ctx, -14, -4, 26, 10, PAL.blueDark);
        px(ctx, -10, -2, 18, 4, PAL.orange);
        // Ojo y hocico
        px(ctx, 6, -10, 4, 4, "#142038");
        px(ctx, 10, -7, 6, 5, "#b7c9e8");
        // Patas
        px(ctx, -11, 12, 8, 6 + step * 0.4, "#dce9ff");
        px(ctx, 3, 12, 8, 6 - step * 0.4, "#dce9ff");
        break;
      }

      case "falcon": {
        // Halcón cibernético azul oscuro y naranja
        ctx.translate(cx, cy);
        ctx.scale(dir, 1);
        const flap = Math.sin(p.anim * 16) * 6;
        // Alas
        px(ctx, -14, -12 + flap, 18, 10, PAL.blueMid);
        px(ctx, -14, -12 + flap, 10, 4, PAL.orange);
        // Cuerpo
        px(ctx, -14, -4, 28, 10, PAL.blueDark);
        px(ctx, 8, -7, 10, 7, PAL.visor);
        px(ctx, 16, -4, 6, 4, PAL.gold);
        px(ctx, -20, -2, 7, 5, PAL.orangeBright);
        break;
      }

      default: {
        // Guerrero futurista estándar (armadura azul oscuro y detalles naranjas)
        ctx.translate(cx, cy);
        ctx.scale(dir, 1);
        // Casco y visor
        px(ctx, -8, -17, 16, 12, PAL.blueDark);
        px(ctx, -5, -19, 10, 3, PAL.orange);
        px(ctx, -1, -13, 9, 5, PAL.visor);
        // Torso y hombreras
        px(ctx, -10, -5, 20, 13, PAL.blueDark);
        px(ctx, -7, -3, 14, 8, PAL.blueMid);
        px(ctx, -12, -5, 5, 6, PAL.orange);
        px(ctx, 7, -5, 5, 6, PAL.orange);
        px(ctx, -8, 4, 16, 3, PAL.orangeBright);
        // Brazo cañón
        px(ctx, 5, -2, 11, 5, PAL.blueLight);
        px(ctx, 13, -2, 4, 5, PAL.orange);
        // Piernas
        px(ctx, -8, 8, 6, 9 + step * 0.5, PAL.blueDark);
        px(ctx, 2, 8, 6, 9 - step * 0.5, PAL.blueDark);
        px(ctx, -8, 14, 7, 3, PAL.orange);
        px(ctx, 2, 14, 7, 3, PAL.orange);
        break;
      }
    }

    ctx.restore();
  }

  /** Dibuja una estrella coleccionable rotando/brillando. */
  function drawStar(ctx, x, y, t, size = 14) {
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 4) * 4);
    ctx.fillStyle = PAL.gold;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? size : size * 0.45;
      const a = (Math.PI / 5) * i - Math.PI / 2 + Math.sin(t * 2) * 0.12;
      const sx = Math.cos(a) * r;
      const sy = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PAL.orange;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  /** Dibuja una cápsula de Power-Up. */
  function drawPowerCapsule(ctx, x, y, t) {
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 5) * 3);
    px(ctx, -10, -10, 20, 20, PAL.blueDark);
    ctx.strokeStyle = PAL.visor;
    ctx.lineWidth = 2;
    ctx.strokeRect(-10, -10, 20, 20);
    ctx.fillStyle = PAL.gold;
    ctx.font = "bold 13px Courier New";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("P", 0, 1);
    ctx.restore();
  }

  /** Dibuja barra de vida de jefe en la parte superior del Canvas. */
  function drawBossBar(ctx, name, hp, maxHp, color = "#ff3b5c") {
    const barW = 420;
    const barH = 14;
    const x = (800 - barW) / 2;
    const y = 14;
    ctx.fillStyle = "rgba(8, 12, 28, 0.86)";
    ctx.fillRect(x - 8, y - 6, barW + 16, 36);
    ctx.strokeStyle = "#4b82ff";
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 8, y - 6, barW + 16, 36);

    ctx.fillStyle = "#ffd447";
    ctx.font = "bold 11px Courier New";
    ctx.textAlign = "center";
    ctx.fillText(name, 400, y + 6);

    ctx.fillStyle = "#1b2444";
    ctx.fillRect(x, y + 12, barW, barH);
    const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
    ctx.fillStyle = color;
    ctx.fillRect(x + 2, y + 14, (barW - 4) * ratio, barH - 4);
  }

  /** Dibuja un punto débil parpadeante sobre un jefe. */
  function drawWeakPoint(ctx, x, y, r, t, active = true) {
    ctx.save();
    const pulse = active ? 1 + Math.sin(t * 14) * 0.2 : 0.7;
    ctx.beginPath();
    ctx.arc(x, y, r * pulse, 0, Math.PI * 2);
    ctx.fillStyle = active ? "#ff2e55" : "#495370";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = active ? "#ffd447" : "#222";
    ctx.stroke();
    if (active) {
      ctx.beginPath();
      ctx.arc(x, y, r * 0.4, 0, Math.PI * 2);
      ctx.fillStyle = "#fff";
      ctx.fill();
    }
    ctx.restore();
  }

  /** Dibuja fondo espacial con estrellas parallax según paleta del mundo. */
  function drawSpaceBackdrop(ctx, t, worldIdx, scrollX = 0) {
    const grads = [
      ["#1a080c", "#3b1116"], // Marte
      ["#140d28", "#2d1a47"], // Júpiter
      ["#080d22", "#13214a"], // Saturno
      ["#051629", "#0b2e4f"]  // Neptuno
    ];
    const [top, bot] = grads[worldIdx] || grads[0];
    const g = ctx.createLinearGradient(0, 0, 0, 480);
    g.addColorStop(0, top);
    g.addColorStop(1, bot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 800, 480);

    // Estrellas determinísticas
    for (let i = 0; i < 65; i++) {
      const speed = (i % 3) + 1;
      const sx = ((i * 137 - scrollX * 0.15 * speed) % 800 + 800) % 800;
      const sy = (i * 73) % 440;
      const sz = i % 5 === 0 ? 3 : 2;
      ctx.fillStyle = i % 7 === 0 ? "#ffd447" : "rgba(220,235,255,0.7)";
      ctx.fillRect(Math.floor(sx), sy, sz, sz);
    }
  }

  DW.Sprites = {
    PAL,
    px,
    drawPlayer,
    drawStar,
    drawPowerCapsule,
    drawBossBar,
    drawWeakPoint,
    drawSpaceBackdrop
  };
})(window.DW = window.DW || {});
