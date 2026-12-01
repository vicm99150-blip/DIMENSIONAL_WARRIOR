
/* game.js - Motor principal, pantallas, controles, progresión, colisiones y bucle de juego */
(function (DW) {
  "use strict";

  const CANVAS_W = 800;
  const CANVAS_H = 480;
  const SAVE_KEY = "dimensional_warrior_save_v1";

  // Configuración general de disparos
  const BULLET_DEFAULT_DAMAGE = 2;
  const POWER_BULLET_MULTIPLIER = 2;

  // Catálogo oficial de los 4 mundos y 16 subniveles según el Documento Maestro
  const WORLDS_META = [
    {
      index: 0,
      name: "1: MARTE",
      theme: "Planeta rojo, desiertos y montañas alienígenas",
      sublevels: [
        { id: "1-1", title: "Supervivencia marciana", form: "warrior", formLabel: "GUERRERO", obj: "Avanza, salta obstáculos y derrota marcianos hasta la Estrella." },
        { id: "1-2", title: "Aventura submarina", form: "fish", formLabel: "TRAJE PEZ", obj: "Nada por el océano marciano esquivando criaturas hasta la meta." },
        { id: "1-3", title: "Ascenso a la montaña", form: "ninja", formLabel: "NINJA", obj: "Escala la montaña saltando plataformas hasta la cima." },
        { id: "1-4", title: "Combate espacial + Jefe", form: "ship", formLabel: "NAVE ESPACIAL", obj: "Destruye naves marcianas y derrota al Jefe Marciano.", reward: "Power-Up: Escudo Dimensional (+1 carga inicial)" }
      ]
    },
    {
      index: 1,
      name: "2: JÚPITER",
      theme: "Nubes gigantes, ciudades suspendidas y Ganímedes",
      sublevels: [
        { id: "2-1", title: "Ciudad entre las nubes", form: "bomber", formLabel: "EXPLORADOR", obj: "Usa bombas [J] para destruir bloques, vencer enemigos y abrir el portal." },
        { id: "2-2", title: "Exploración urbana", form: "bomber", formLabel: "EXPLORADOR", obj: "Recoge los 3 núcleos de energía y alcanza el portal urbano." },
        { id: "2-3", title: "Ciudad en peligro", form: "bomber", formLabel: "EXPLORADOR", obj: "Esquiva trampas, elimina amenazas y cruza el portal de salida." },
        { id: "2-4", title: "Ganímedes + Hormiga León", form: "tank", formLabel: "TANQUE", obj: "Conduce el tanque y dispara al punto débil de la Hormiga León.", reward: "Power-Up: Cañón Nova (Disparo mejorado)" }
      ]
    },
    {
      index: 2,
      name: "3: SATURNO",
      theme: "Anillos planetarios, asteroides de hielo y Titán",
      sublevels: [
        { id: "3-1", title: "Los anillos de Saturno", form: "ship", formLabel: "NAVE ESPACIAL", obj: "Esquiva y destruye meteoritos de hielo entre los anillos." },
        { id: "3-2", title: "Carrera espacial", form: "car", formLabel: "AUTO ESPACIAL", obj: "Salta carriles [K], destruye marcianos y completa la ruta." },
        { id: "3-3", title: "Combate espacial", form: "ship", formLabel: "NAVE ESPACIAL", obj: "Sobrevive a las oleadas espaciales y derrota al escuadrón." },
        { id: "3-4", title: "Titán + Robot Araña", form: "robotplane", formLabel: "ROBOT-AVIÓN", obj: "Destruye platillos en Robot-Avión y vence al Robot Araña (3 puntos débiles).", reward: "Power-Up: Hiper-Pulso (+1 carga inicial)" }
      ]
    },
    {
      index: 3,
      name: "4: NEPTUNO",
      theme: "Océanos helados, cielos míticos y el Jefe Final",
      sublevels: [
        { id: "4-1", title: "Surf intergaláctico", form: "surfer", formLabel: "SURFISTA", obj: "Surfea olas, destruye naves y vence a los 3 Caballos Kelpies." },
        { id: "4-2", title: "El mundo congelado", form: "bear", formLabel: "OSO POLAR", obj: "Rompe bolas de nieve y vence al Tigre Dientes de Sable." },
        { id: "4-3", title: "El reino de los cielos", form: "falcon", formLabel: "HALCÓN", obj: "Surca los cielos contra ráfagas de viento y derrota a la Quimera." },
        { id: "4-4", title: "El jefe interdimensional", form: "bomber", formLabel: "EXPLORADOR", obj: "Supera el laberinto, el duelo en tanque y las máscaras con preguntas." }
      ]
    }
  ];

  // Registro de fábricas de niveles por id ("1-1" ... "4-4")
  DW.LevelFactories = DW.LevelFactories || {};

  // Referencias DOM
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const hudBar = document.getElementById("hud-bar");
  const screens = {
    title: document.getElementById("screen-title"),
    instructions: document.getElementById("screen-instructions"),
    select: document.getElementById("screen-world-select"),
    pause: document.getElementById("screen-pause"),
    win: document.getElementById("screen-level-win"),
    gameover: document.getElementById("screen-gameover"),
    quiz: document.getElementById("screen-quiz"),
    final: document.getElementById("screen-final-victory")
  };

  // Estado persistente de progreso
  const progress = {
    stars: {},
    unlockedRewards: [],
    score: 0,
    debugUnlockAll: false,
    selectedWorld: 0,
    selectedSub: 0
  };

  // Estado en tiempo real de la partida
  const state = {
    mode: "title",
    worldIdx: 0,
    subIdx: 0,
    activeLevel: null,
    powerCharges: 1,
    time: 0,
    bigBangTimer: 0,
    quizSelectedIdx: 0,
    quizCallbacks: null,
    quizData: null,
    player: null,
    bullets: [],
    enemyBullets: [],
    particles: [],
    pickups: [],
    shakeTimer: 0,
    camX: 0,
    camY: 0
  };

  // Estado de entradas por teclado oficial
  const keys = {
    up: false,
    down: false,
    left: false,
    right: false,
    shoot: false,
    jump: false,
    power: false
  };

  const justPressed = {
    shoot: false,
    jump: false,
    power: false,
    up: false,
    down: false,
    enter: false
  };

  /** Carga el progreso guardado en localStorage. */
  function loadProgress() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          progress.stars = parsed.stars || {};
          progress.unlockedRewards = parsed.unlockedRewards || [];
          progress.score = Number(parsed.score) || 0;
        }
      }
    } catch (_) {
      // Sin almacenamiento persistente disponible, continúa en memoria
    }
  }

  /** Guarda el progreso en localStorage. */
  function saveProgress() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        stars: progress.stars,
        unlockedRewards: progress.unlockedRewards,
        score: progress.score
      }));
    } catch (_) {
      // Ignorar si está restringido
    }
  }

  /** Devuelve cantidad total de estrellas obtenidas (0..16). */
  function countStars() {
    return Object.values(progress.stars).filter(Boolean).length;
  }

  /** Determina si un subnivel (w, s) está desbloqueado. */
  function isSublevelUnlocked(w, s) {
    if (progress.debugUnlockAll) return true;
    if (w === 0 && s === 0) return true;

    const prevW = s === 0 ? w - 1 : w;
    const prevS = s === 0 ? 3 : s - 1;
    const prevId = `${prevW + 1}-${prevS + 1}`;

    return Boolean(progress.stars[prevId]);
  }

  /** Muestra exclusivamente una pantalla overlay o ninguna durante gameplay. */
  function showScreen(name) {
    Object.entries(screens).forEach(([k, el]) => {
      el.classList.toggle("active", k === name);
    });

    const inGameHUD = ["playing", "paused", "win", "gameover", "quiz"].includes(state.mode);
    hudBar.classList.toggle("hidden", !inGameHUD);
  }

  /** Actualiza la barra HUD. */
  function updateHUD() {
    const wMeta = WORLDS_META[state.worldIdx];
    const sMeta = wMeta.sublevels[state.subIdx];

    document.getElementById("hud-world").textContent = wMeta.name;
    document.getElementById("hud-sublevel").textContent = `${sMeta.id} ${sMeta.title}`;
    document.getElementById("hud-form").textContent = state.player ? state.player.formLabel : sMeta.formLabel;
    document.getElementById("hud-stars").textContent = `★ ${countStars()}/16`;
    document.getElementById("hud-score").textContent = String(progress.score).padStart(5, "0");

    const pEl = document.getElementById("hud-powerup");

    if (state.player && state.player.powerTimer > 0) {
      pEl.textContent = `ACTIVO ${state.player.powerTimer.toFixed(1)}s`;
    } else {
      pEl.textContent = `x${state.powerCharges}`;
    }

    const hpWrap = document.getElementById("hud-hp");

    if (state.player) {
      let html = "";

      for (let i = 0; i < state.player.maxHp; i++) {
        const cls = i < state.player.hp
          ? (state.player.hp <= 2 ? "hp-pip low" : "hp-pip")
          : "hp-pip empty";

        html += `<span class="${cls}"></span>`;
      }

      hpWrap.innerHTML = html;
    }
  }

  /** Construye dinámicamente las tarjetas de los 4 mundos y 16 subniveles. */
  function renderWorldSelect() {
    const grid = document.getElementById("worlds-grid");
    grid.innerHTML = "";

    document.getElementById("select-stars-count").textContent = `★ ${countStars()} / 16 ESTRELLAS`;
    document.getElementById("chk-debug-unlock").checked = progress.debugUnlockAll;

    WORLDS_META.forEach((world, wIdx) => {
      const card = document.createElement("div");
      card.className = "world-card";
      card.innerHTML = `<div class="world-card-title">${world.name}</div><div class="world-card-theme">${world.theme}</div>`;

      world.sublevels.forEach((sub, sIdx) => {
        const unlocked = isSublevelUnlocked(wIdx, sIdx);
        const completed = Boolean(progress.stars[sub.id]);

        const btn = document.createElement("button");
        btn.className = "sublevel-btn";

        if (completed) btn.classList.add("completed");

        if (wIdx === progress.selectedWorld && sIdx === progress.selectedSub) {
          btn.classList.add("selected");
        }

        btn.disabled = !unlocked;

        const badge = completed ? "★" : unlocked ? "▶" : "🔒";
        btn.innerHTML = `<span>${sub.id} ${sub.title}</span><span class="sublevel-badge">${badge}</span>`;

        btn.addEventListener("click", () => {
          progress.selectedWorld = wIdx;
          progress.selectedSub = sIdx;
          renderWorldSelect();
        });

        btn.addEventListener("dblclick", () => {
          if (unlocked) startSublevel(wIdx, sIdx);
        });

        card.appendChild(btn);
      });

      grid.appendChild(card);
    });
  }

  /** Crea la API compartida que usan todos los subniveles. */
  function createLevelAPI() {
    return {
      W: CANVAS_W,
      H: CANVAS_H,
      keys,
      justPressed,

      get time() { return state.time; },
      get player() { return state.player; },
      get bullets() { return state.bullets; },
      get enemyBullets() { return state.enemyBullets; },
      get particles() { return state.particles; },
      get pickups() { return state.pickups; },

      AudioFX: DW.AudioFX,
      Sprites: DW.Sprites,

      clamp(v, min, max) {
        return Math.max(min, Math.min(max, v));
      },

      rectsOverlap(a, b) {
        return a.x < b.x + b.w &&
          a.x + a.w > b.x &&
          a.y < b.y + b.h &&
          a.y + a.h > b.y;
      },

      burst(x, y, color = "#ffae42", count = 12) {
        for (let i = 0; i < count; i++) {
          const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
          const spd = 45 + Math.random() * 140;

          state.particles.push({
            x,
            y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 0.35 + Math.random() * 0.25,
            maxLife: 0.6,
            size: 3 + Math.floor(Math.random() * 4),
            color
          });
        }
      },

      addScore(pts) {
        progress.score += pts;
        updateHUD();
      },

      setObjective(text) {
        document.getElementById("stage-objective").textContent = `Objetivo: ${text}`;
      },

      setCamera(x = 0, y = 0) {
        state.camX = x;
        state.camY = y;
      },

      setForm(formKey, formLabel) {
        if (!state.player) return;

        if (state.player.form !== formKey) {
          state.player.form = formKey;
          state.player.formLabel = formLabel;

          this.burst(
            state.player.x + state.player.w / 2,
            state.player.y + state.player.h / 2,
            "#45f0ff",
            18
          );

          DW.AudioFX.powerup();
          updateHUD();
        }
      },

      // Disparo de energía: daño normal 2 y daño potenciado 4.
      spawnPlayerBullet(x, y, vx, vy, opts = {}) {
        const empowered = state.player && state.player.powerTimer > 0;

        const requestedDamage = opts.dmg ?? BULLET_DEFAULT_DAMAGE;
        const baseDamage = Math.max(1, Number(requestedDamage) || BULLET_DEFAULT_DAMAGE);

        const dmg = baseDamage * (empowered ? POWER_BULLET_MULTIPLIER : 1);

        const color = empowered
          ? "#45f0ff"
          : (opts.color || "#ffd447");

        const w = opts.w || 10;
        const h = opts.h || 5;

        state.bullets.push({
          x,
          y,
          vx,
          vy,
          w,
          h,
          dmg,
          color,
          pierce: Boolean(opts.pierce)
        });

        // Disparos laterales adicionales durante el Power-Up.
        // Se conserva su daño individual para evitar triplicar excesivamente
        // el daño total contra los jefes.
        if (empowered && !opts.noSpread) {
          const spd = Math.hypot(vx, vy) || 420;
          const baseAng = Math.atan2(vy, vx);

          [-0.18, 0.18].forEach((offset) => {
            state.bullets.push({
              x,
              y,
              vx: Math.cos(baseAng + offset) * spd,
              vy: Math.sin(baseAng + offset) * spd,
              w,
              h,
              dmg: 1,
              color: "#ffae42",
              pierce: false
            });
          });
        }
      },

      spawnEnemyBullet(x, y, vx, vy, r = 5, color = "#ff4b6e") {
        state.enemyBullets.push({ x, y, vx, vy, r, color });
      },

      spawnPowerPickup(x, y) {
        state.pickups.push({ x, y, w: 20, h: 20, type: "power" });
      },

      healPlayer(amount = 1) {
        if (!state.player) return;

        state.player.hp = Math.min(state.player.maxHp, state.player.hp + amount);
        updateHUD();
      },

      damagePlayer(amount = 1, reason = "Tu energía dimensional se ha agotado.") {
        if (!state.player || state.mode !== "playing") return false;

        if (state.player.invuln > 0 || state.player.powerTimer > 0) return false;

        state.player.hp -= amount;
        state.player.invuln = 1.1;
        state.shakeTimer = 0.25;

        DW.AudioFX.hurt();

        this.burst(
          state.player.x + state.player.w / 2 - state.camX,
          state.player.y + state.player.h / 2 - state.camY,
          "#ff3b5c",
          14
        );

        updateHUD();

        if (state.player.hp <= 0) {
          this.gameOver(reason);
        }

        return true;
      },

      winLevel(customMsg) {
        if (state.mode !== "playing") return;

        const wMeta = WORLDS_META[state.worldIdx];
        const sMeta = wMeta.sublevels[state.subIdx];

        progress.stars[sMeta.id] = true;
        progress.score += 500;

        let rewardText = "";

        if (sMeta.reward && !progress.unlockedRewards.includes(sMeta.reward)) {
          progress.unlockedRewards.push(sMeta.reward);
          rewardText = `¡DESBLOQUEADO! ${sMeta.reward}`;
        } else if (sMeta.reward) {
          rewardText = `Mejora activa: ${sMeta.reward}`;
        }

        saveProgress();
        DW.AudioFX.star();

        state.mode = "win";

        document.getElementById("win-title").textContent = `${sMeta.id}: ${sMeta.title}`;
        document.getElementById("win-desc").textContent = customMsg || "¡Has obtenido la Estrella de este subnivel!";

        const rBox = document.getElementById("win-reward-box");

        if (rewardText) {
          rBox.textContent = rewardText;
          rBox.classList.remove("hidden");
        } else {
          rBox.classList.add("hidden");
        }

        const isLast = state.worldIdx === 3 && state.subIdx === 3;

        document.getElementById("btn-next-level").textContent =
          isLast ? "VER DESENLACE [ENTER]" : "SIGUIENTE SUBNIVEL [ENTER]";

        showScreen("win");
        updateHUD();
      },

      gameOver(reason) {
        if (state.mode === "gameover") return;

        state.mode = "gameover";
        DW.AudioFX.explode();

        document.getElementById("gameover-reason").textContent =
          reason || "Has sido derrotado. Puedes reintentar sin límite.";

        showScreen("gameover");
      },

      openQuiz(quizData, onCorrect, onWrong) {
        state.mode = "quiz";
        state.quizData = quizData;
        state.quizCallbacks = { onCorrect, onWrong };
        state.quizSelectedIdx = 0;

        document.getElementById("quiz-mask-title").textContent =
          quizData.title || "MÁSCARA DESTRUIDA";

        document.getElementById("quiz-question").textContent = quizData.question;

        renderQuizOptions();
        showScreen("quiz");
      },

      triggerBigBang() {
        const sMeta = WORLDS_META[3].sublevels[3];

        progress.stars[sMeta.id] = true;
        progress.score += 2000;

        saveProgress();

        state.mode = "bigbang";
        state.bigBangTimer = 0;

        showScreen("none");
        hudBar.classList.add("hidden");

        DW.AudioFX.bigbang();
        this.setObjective("¡Las 16 estrellas restauran el universo!");
      }
    };
  }

  function renderQuizOptions() {
    const wrap = document.getElementById("quiz-options");
    wrap.innerHTML = "";

    if (!state.quizData) return;

    state.quizData.options.forEach((opt, idx) => {
      const btn = document.createElement("button");
      btn.className = "quiz-opt-btn";

      if (idx === state.quizSelectedIdx) {
        btn.classList.add("selected");
      }

      const letter = ["A", "B", "C", "D"][idx];

      btn.textContent = `${letter}) ${opt}`;
      btn.addEventListener("click", () => submitQuizAnswer(idx));

      wrap.appendChild(btn);
    });
  }

  function submitQuizAnswer(idx) {
    if (state.mode !== "quiz" || !state.quizData) return;

    const isRight = idx === state.quizData.correctIndex;
    const cbs = state.quizCallbacks;

    state.quizData = null;
    state.quizCallbacks = null;

    if (isRight) {
      state.mode = "playing";
      showScreen("none");

      DW.AudioFX.powerup();

      if (cbs && cbs.onCorrect) {
        cbs.onCorrect();
      }
    } else {
      if (cbs && cbs.onWrong) {
        cbs.onWrong();
      }
    }
  }

  /** Inicia un subnivel específico (wIdx 0..3, sIdx 0..3). */
  function startSublevel(wIdx, sIdx) {
    const wMeta = WORLDS_META[wIdx];
    const sMeta = wMeta.sublevels[sIdx];
    const factory = DW.LevelFactories[sMeta.id];

    if (!factory) {
      alert(`Subnivel ${sMeta.id} aún no registrado.`);
      return;
    }

    state.worldIdx = wIdx;
    state.subIdx = sIdx;

    progress.selectedWorld = wIdx;
    progress.selectedSub = sIdx;

    // Cargas base de Power-Up según mejoras desbloqueadas.
    state.powerCharges = 1 + Math.min(3, progress.unlockedRewards.length);

    state.time = 0;
    state.bullets = [];
    state.enemyBullets = [];
    state.particles = [];
    state.pickups = [];
    state.shakeTimer = 0;
    state.camX = 0;
    state.camY = 0;

    state.player = {
      x: 80,
      y: 300,
      w: 28,
      h: 34,
      vx: 0,
      vy: 0,
      facing: 1,
      form: sMeta.form,
      formLabel: sMeta.formLabel,
      hp: 6,
      maxHp: 6,
      invuln: 0,
      powerTimer: 0,
      anim: 0,
      onGround: false
    };

    state.mode = "playing";
    showScreen("none");

    const api = createLevelAPI();

    api.setObjective(sMeta.obj);

    state.activeLevel = factory();
    state.activeLevel.init(api);

    updateHUD();
  }

  /** Avanza al siguiente subnivel desde la pantalla de victoria. */
  function advanceNextSublevel() {
    if (state.worldIdx === 3 && state.subIdx === 3) {
      showFinalVictory();
      return;
    }

    let nw = state.worldIdx;
    let ns = state.subIdx + 1;

    if (ns > 3) {
      ns = 0;
      nw += 1;
    }

    startSublevel(nw, ns);
  }

  /** Muestra pantalla final de victoria tras la animación Big Bang. */
  function showFinalVictory() {
    state.mode = "final";

    document.getElementById("final-stats").innerHTML = `
      <strong>Estrellas reunidas:</strong> ${countStars()} / 16<br/>
      <strong>Puntuación total:</strong> ${progress.score}<br/>
      <strong>Mejoras obtenidas:</strong> ${progress.unlockedRewards.length}
    `;

    showScreen("final");
  }

  /** Activa el Power-Up [L] si hay cargas disponibles. */
  function tryUsePowerUp(api) {
    if (!state.player || state.powerCharges <= 0 || state.player.powerTimer > 0) {
      return;
    }

    state.powerCharges -= 1;
    state.player.powerTimer = 6.5;

    api.healPlayer(1);

    api.burst(
      state.player.x + state.player.w / 2 - state.camX,
      state.player.y + state.player.h / 2 - state.camY,
      "#45f0ff",
      24
    );

    DW.AudioFX.powerup();
    updateHUD();
  }

  // API compartida reutilizable por frame.
  const frameAPI = createLevelAPI();

  /** Actualiza partículas, proyectiles y lógica del subnivel activo. */
  function updateGame(dt) {
    state.time += dt;

    if (state.mode === "bigbang") {
      state.bigBangTimer += dt;

      if (state.bigBangTimer >= 4.2) {
        showFinalVictory();
      }

      return;
    }

    if (state.mode !== "playing" || !state.activeLevel) return;

    const p = state.player;

    p.anim += dt;

    if (p.invuln > 0) {
      p.invuln = Math.max(0, p.invuln - dt);
    }

    if (p.powerTimer > 0) {
      p.powerTimer = Math.max(0, p.powerTimer - dt);

      if (Math.floor(state.time * 10) !== Math.floor((state.time - dt) * 10)) {
        updateHUD();
      }
    }

    if (state.shakeTimer > 0) {
      state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    }

    // Activación del Power-Up mediante L.
    if (justPressed.power) {
      tryUsePowerUp(frameAPI);
    }

    // Actualizar proyectiles del jugador.
    for (let i = state.bullets.length - 1; i >= 0; i--) {
      const b = state.bullets[i];

      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (
        b.x < -60 ||
        b.x > CANVAS_W + 60 ||
        b.y < -60 ||
        b.y > CANVAS_H + 60
      ) {
        state.bullets.splice(i, 1);
      }
    }

    // Actualizar proyectiles enemigos y colisión con jugador.
    for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
      const eb = state.enemyBullets[i];

      eb.x += eb.vx * dt;
      eb.y += eb.vy * dt;

      if (
        eb.x < -60 ||
        eb.x > CANVAS_W + 60 ||
        eb.y < -60 ||
        eb.y > CANVAS_H + 60
      ) {
        state.enemyBullets.splice(i, 1);
        continue;
      }

      const box = {
        x: eb.x - eb.r,
        y: eb.y - eb.r,
        w: eb.r * 2,
        h: eb.r * 2
      };

      if (frameAPI.rectsOverlap(box, p)) {
        state.enemyBullets.splice(i, 1);
        frameAPI.damagePlayer(1);
      }
    }

    // Actualizar pickups de Power-Up.
    for (let i = state.pickups.length - 1; i >= 0; i--) {
      const pk = state.pickups[i];

      if (frameAPI.rectsOverlap(pk, p)) {
        state.pickups.splice(i, 1);

        state.powerCharges += 1;

        frameAPI.healPlayer(1);
        frameAPI.addScore(100);

        DW.AudioFX.powerup();
        updateHUD();
      }
    }

    // Actualizar partículas.
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];

      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;

      if (pt.life <= 0) {
        state.particles.splice(i, 1);
      }
    }

    // Actualizar lógica propia del subnivel.
    state.activeLevel.update(dt, frameAPI);

    // Limpiar disparadores de un solo frame.
    justPressed.shoot = false;
    justPressed.jump = false;
    justPressed.power = false;
    justPressed.up = false;
    justPressed.down = false;
    justPressed.enter = false;
  }

  /** Renderiza la escena actual en Canvas. */
  function drawGame() {
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    if (state.mode === "bigbang") {
      drawBigBangScene(state.bigBangTimer);
      return;
    }

    if (!state.activeLevel || ["title", "instructions", "select"].includes(state.mode)) {
      DW.Sprites.drawSpaceBackdrop(ctx, state.time, 2, state.time * 40);
      return;
    }

    ctx.save();

    if (state.shakeTimer > 0) {
      ctx.translate(
        (Math.random() - 0.5) * 8,
        (Math.random() - 0.5) * 8
      );
    }

    state.activeLevel.draw(ctx, frameAPI);

    // Pickups.
    for (const pk of state.pickups) {
      DW.Sprites.drawPowerCapsule(
        ctx,
        pk.x + pk.w / 2 - state.camX,
        pk.y + pk.h / 2 - state.camY,
        state.time
      );
    }

    // Proyectiles del jugador: pulsos de energía con halo luminoso.
    for (const b of state.bullets) {
      const pulse = 0.85 + Math.sin(state.time * 24 + b.x * 0.04) * 0.15;

      ctx.save();

      ctx.globalAlpha = 0.55 * pulse;
      ctx.fillStyle = b.color;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 12;

      ctx.fillRect(
        Math.round(b.x - 2),
        Math.round(b.y - 2),
        b.w + 4,
        b.h + 4
      );

      ctx.globalAlpha = 1;
      ctx.shadowBlur = 7;
      ctx.fillStyle = b.color;

      ctx.fillRect(
        Math.round(b.x),
        Math.round(b.y),
        b.w,
        b.h
      );

      // Núcleo blanco para dar intensidad al pulso.
      ctx.shadowBlur = 3;
      ctx.fillStyle = "#ffffff";

      ctx.fillRect(
        Math.round(b.x + 2),
        Math.round(b.y + 1),
        Math.max(2, Math.floor(b.w * 0.45)),
        Math.max(1, Math.floor(b.h * 0.55))
      );

      ctx.restore();
    }

    // Balas enemigas.
    for (const eb of state.enemyBullets) {
      ctx.beginPath();
      ctx.arc(eb.x, eb.y, eb.r, 0, Math.PI * 2);

      ctx.fillStyle = eb.color;
      ctx.fill();

      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Partículas.
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;

      ctx.fillRect(
        Math.round(pt.x),
        Math.round(pt.y),
        pt.size,
        pt.size
      );
    }

    ctx.globalAlpha = 1;
    ctx.restore();
  }

  /** Cinemática del Big Bang final cuando se reúnen las 16 estrellas. */
  function drawBigBangScene(t) {
    ctx.fillStyle = "#040712";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    if (t < 2.2) {
      // 16 estrellas convergen al centro.
      const progressRatio = t / 2.2;
      const radius = (1 - progressRatio) * 230;

      for (let i = 0; i < 16; i++) {
        const ang = (Math.PI * 2 * i) / 16 + t * 3.5;
        const sx = 400 + Math.cos(ang) * radius;
        const sy = 240 + Math.sin(ang) * radius;

        DW.Sprites.drawStar(ctx, sx, sy, t + i, 12);
      }
    } else if (t < 3.1) {
      // Explosión de luz Big Bang.
      const r = (t - 2.2) * 700;

      const g = ctx.createRadialGradient(400, 240, 10, 400, 240, r);

      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.4, "#ffd447");
      g.addColorStop(0.75, "#45f0ff");
      g.addColorStop(1, "rgba(10,20,60,0)");

      ctx.fillStyle = g;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    } else {
      // Los 4 planetas restaurados con vida y armonía.
      DW.Sprites.drawSpaceBackdrop(ctx, t, 3, 0);

      const planets = [
        { x: 140, y: 240, r: 42, c1: "#34d399", c2: "#3b82f6", label: "MARTE VERDE" },
        { x: 315, y: 210, r: 52, c1: "#fbbf24", c2: "#60a5fa", label: "JÚPITER SERENO" },
        { x: 500, y: 250, r: 46, c1: "#a7f3d0", c2: "#f59e0b", label: "SATURNO PURO", ring: true },
        { x: 665, y: 220, r: 44, c1: "#38bdf8", c2: "#34d399", label: "NEPTUNO EN PAZ" }
      ];

      planets.forEach((pl) => {
        ctx.beginPath();
        ctx.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2);

        ctx.fillStyle = pl.c2;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(pl.x - 8, pl.y - 6, pl.r * 0.55, 0, Math.PI * 2);

        ctx.fillStyle = pl.c1;
        ctx.fill();

        if (pl.ring) {
          ctx.strokeStyle = "#fde68a";
          ctx.lineWidth = 4;

          ctx.beginPath();
          ctx.ellipse(pl.x, pl.y, pl.r * 1.6, 12, -0.2, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = "#fff";
        ctx.font = "bold 11px Courier New";
        ctx.textAlign = "center";
        ctx.fillText(pl.label, pl.x, pl.y + pl.r + 22);
      });
    }
  }

  /** Manejo centralizado de teclas oficiales y prevención de scroll/acciones del navegador. */
  function bindInputs() {
    const blockKeys = new Set([
      "KeyW", "KeyA", "KeyS", "KeyD",
      "KeyJ", "KeyK", "KeyL", "KeyP",
      "Enter", "Space",
      "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"
    ]);

    window.addEventListener("keydown", (e) => {
      if (blockKeys.has(e.code)) {
        e.preventDefault();
      }

      DW.AudioFX.ensureCtx();

      if (e.code === "KeyW") {
        if (!keys.up) justPressed.up = true;

        keys.up = true;

        if (state.mode === "quiz" && state.quizData) {
          state.quizSelectedIdx =
            (state.quizSelectedIdx + state.quizData.options.length - 1) %
            state.quizData.options.length;

          renderQuizOptions();
        }
      }

      if (e.code === "KeyS") {
        if (!keys.down) justPressed.down = true;

        keys.down = true;

        if (state.mode === "quiz" && state.quizData) {
          state.quizSelectedIdx =
            (state.quizSelectedIdx + 1) %
            state.quizData.options.length;

          renderQuizOptions();
        }
      }

      if (e.code === "KeyA") keys.left = true;
      if (e.code === "KeyD") keys.right = true;

      if (e.code === "KeyJ") {
        if (!keys.shoot) justPressed.shoot = true;
        keys.shoot = true;
      }

      if (e.code === "KeyK") {
        if (!keys.jump) justPressed.jump = true;
        keys.jump = true;
      }

      if (e.code === "KeyL") {
        if (!keys.power) justPressed.power = true;
        keys.power = true;
      }

      if (e.code === "KeyP" && !e.repeat) {
        if (state.mode === "playing") {
          state.mode = "paused";

          const wMeta = WORLDS_META[state.worldIdx];
          const sMeta = wMeta.sublevels[state.subIdx];

          document.getElementById("pause-stage-info").textContent =
            `${wMeta.name} — ${sMeta.id} ${sMeta.title}`;

          showScreen("pause");
        } else if (state.mode === "paused") {
          state.mode = "playing";
          showScreen("none");
        }
      }

      if (e.code === "Enter" && !e.repeat) {
        justPressed.enter = true;
        handleEnterAction();
      }
    });

    window.addEventListener("keyup", (e) => {
      if (e.code === "KeyW") keys.up = false;
      if (e.code === "KeyS") keys.down = false;
      if (e.code === "KeyA") keys.left = false;
      if (e.code === "KeyD") keys.right = false;
      if (e.code === "KeyJ") keys.shoot = false;
      if (e.code === "KeyK") keys.jump = false;
      if (e.code === "KeyL") keys.power = false;
    });

    window.addEventListener("blur", () => {
      Object.keys(keys).forEach((k) => {
        keys[k] = false;
      });
    });
  }

  /** Comportamiento contextual de la tecla Enter en pantallas y menús. */
  function handleEnterAction() {
    switch (state.mode) {
      case "title":
        state.mode = "select";
        renderWorldSelect();
        showScreen("select");
        break;

      case "instructions":
        state.mode = "title";
        showScreen("title");
        break;

      case "select":
        if (isSublevelUnlocked(progress.selectedWorld, progress.selectedSub)) {
          startSublevel(progress.selectedWorld, progress.selectedSub);
        }
        break;

      case "paused":
        state.mode = "playing";
        showScreen("none");
        break;

      case "win":
        advanceNextSublevel();
        break;

      case "gameover":
        startSublevel(state.worldIdx, state.subIdx);
        break;

      case "quiz":
        submitQuizAnswer(state.quizSelectedIdx);
        break;

      case "final":
        state.mode = "select";
        renderWorldSelect();
        showScreen("select");
        break;
    }
  }

  /** Conecta todos los botones de la interfaz. */
  function bindUIButtons() {
    document.getElementById("btn-start-game").addEventListener("click", () => {
      DW.AudioFX.ensureCtx();

      state.mode = "select";
      renderWorldSelect();
      showScreen("select");
    });

    document.getElementById("btn-instructions").addEventListener("click", () => {
      state.mode = "instructions";
      showScreen("instructions");
    });

    document.getElementById("btn-back-title").addEventListener("click", () => {
      state.mode = "title";
      showScreen("title");
    });

    document.getElementById("btn-select-back").addEventListener("click", () => {
      state.mode = "title";
      showScreen("title");
    });

    document.getElementById("btn-play-selected").addEventListener("click", () => {
      if (isSublevelUnlocked(progress.selectedWorld, progress.selectedSub)) {
        startSublevel(progress.selectedWorld, progress.selectedSub);
      }
    });

    document.getElementById("chk-debug-unlock").addEventListener("change", (e) => {
      progress.debugUnlockAll = e.target.checked;
      renderWorldSelect();
    });

    document.getElementById("btn-resume").addEventListener("click", () => {
      state.mode = "playing";
      showScreen("none");
    });

    document.getElementById("btn-restart-pause").addEventListener("click", () => {
      startSublevel(state.worldIdx, state.subIdx);
    });

    document.getElementById("btn-quit-select").addEventListener("click", () => {
      state.mode = "select";
      renderWorldSelect();
      showScreen("select");
    });

    document.getElementById("btn-next-level").addEventListener("click", advanceNextSublevel);

    document.getElementById("btn-win-select").addEventListener("click", () => {
      state.mode = "select";
      renderWorldSelect();
      showScreen("select");
    });

    document.getElementById("btn-retry-level").addEventListener("click", () => {
      startSublevel(state.worldIdx, state.subIdx);
    });

    document.getElementById("btn-gameover-select").addEventListener("click", () => {
      state.mode = "select";
      renderWorldSelect();
      showScreen("select");
    });

    document.getElementById("btn-final-worlds").addEventListener("click", () => {
      state.mode = "select";
      renderWorldSelect();
      showScreen("select");
    });

    document.getElementById("btn-final-title").addEventListener("click", () => {
      state.mode = "title";
      showScreen("title");
    });

    document.getElementById("btn-mute").addEventListener("click", (e) => {
      DW.AudioFX.muted = !DW.AudioFX.muted;
      e.target.textContent = DW.AudioFX.muted ? "🔇" : "🔊";
    });
  }

  let lastTs = 0;

  function loop(ts) {
    if (!lastTs) lastTs = ts;

    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    updateGame(dt);
    drawGame();

    requestAnimationFrame(loop);
  }

  // Exponer funciones útiles para depuración y pruebas.
  DW.Engine = {
    WORLDS_META,
    state,
    progress,
    startSublevel,
    showScreen,
    renderWorldSelect
  };

  // Inicialización principal.
  loadProgress();
  bindInputs();
  bindUIButtons();
  showScreen("title");

  requestAnimationFrame(loop);

})(window.DW = window.DW || {});
