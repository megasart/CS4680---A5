(() => {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const TAU = Math.PI * 2;
  const STORAGE_KEY = 'neon-drift-high-scores-v1';
  const MAX_SCORES = 10;

  const COLORS = {
    ink: '#f3f7ff',
    cyan: '#62f6ff',
    cyanSoft: '#2fb6d9',
    violet: '#b886ff',
    violetSoft: '#6847b9',
    orange: '#ffb45e',
    coral: '#ff6d91',
    red: '#ff587a',
    lime: '#b7ff82',
    muted: '#8293b8',
    panel: '#0a1230',
    panelLight: '#101c42'
  };

  const input = new Set();
  let scores = loadScores();
  let stars = createStars();
  let bullets = [];
  let asteroids = [];
  let enemies = [];
  let enemyBullets = [];
  let particles = [];
  let player = null;
  let score = 0;
  let finalScore = 0;
  let level = 1;
  let lives = 3;
  let screen = 'title';
  let showScores = false;
  let levelClearTimer = 0;
  let respawnTimer = 0;
  let pendingGameOver = false;
  let initials = '';
  let time = 0;
  let lastFrame = performance.now();

  class AudioManager {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.muted = false;
      this.musicTimer = null;
      this.musicStep = 0;
    }

    unlock() {
      if (!this.ctx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        this.ctx = new AudioContextClass();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.18;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    }

    tone(frequency, duration, type = 'sine', volume = 0.04, slideTo = null) {
      if (this.muted) return;
      this.unlock();
      if (!this.ctx || !this.master) return;
      const now = this.ctx.currentTime;
      const oscillator = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, now);
      if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      oscillator.connect(gain);
      gain.connect(this.master);
      oscillator.start(now);
      oscillator.stop(now + duration + 0.02);
    }

    noise(duration = 0.18, volume = 0.04) {
      if (this.muted) return;
      this.unlock();
      if (!this.ctx || !this.master) return;
      const length = Math.floor(this.ctx.sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = this.ctx.createBufferSource();
      const gain = this.ctx.createGain();
      source.buffer = buffer;
      gain.gain.setValueAtTime(volume, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);
      source.connect(gain);
      gain.connect(this.master);
      source.start();
    }

    shoot() {
      this.tone(780, 0.07, 'square', 0.028, 290);
    }

    hit() {
      this.tone(180, 0.11, 'triangle', 0.045, 70);
    }

    enemyFire() {
      this.tone(260, 0.12, 'sawtooth', 0.018, 160);
    }

    explode(big = false) {
      this.tone(big ? 110 : 165, big ? 0.42 : 0.18, 'sawtooth', big ? 0.065 : 0.038, 35);
      this.noise(big ? 0.42 : 0.16, big ? 0.055 : 0.025);
    }

    levelUp() {
      this.tone(392, 0.12, 'sine', 0.035);
      window.setTimeout(() => this.tone(523, 0.12, 'sine', 0.035), 90);
      window.setTimeout(() => this.tone(784, 0.23, 'sine', 0.035), 180);
    }

    startMusic() {
      this.unlock();
      if (this.musicTimer || !this.ctx) return;
      const notes = [146.83, 174.61, 220, 261.63, 220, 174.61, 130.81, 174.61];
      this.musicStep = 0;
      this.musicTimer = window.setInterval(() => {
        if (this.muted) return;
        const note = notes[this.musicStep % notes.length];
        this.tone(note, 0.38, 'sine', 0.009, note * 0.99);
        if (this.musicStep % 4 === 0) this.tone(note / 2, 0.5, 'triangle', 0.006, note / 2.02);
        this.musicStep += 1;
      }, 510);
    }

    stopMusic() {
      if (this.musicTimer) window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.master) this.master.gain.value = this.muted ? 0 : 0.18;
      return this.muted;
    }
  }

  const audio = new AudioManager();

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function random(min, max) {
    return min + Math.random() * (max - min);
  }

  function wrap(value, max) {
    if (value < 0) return value + max;
    if (value >= max) return value - max;
    return value;
  }

  function wrapDelta(a, b, max) {
    let delta = a - b;
    if (delta > max / 2) delta -= max;
    if (delta < -max / 2) delta += max;
    return delta;
  }

  function distanceSq(a, b) {
    const dx = wrapDelta(a.x, b.x, W);
    const dy = wrapDelta(a.y, b.y, H);
    return dx * dx + dy * dy;
  }

  function collides(a, b, extra = 0) {
    const radius = (a.radius || 0) + (b.radius || 0) + extra;
    return distanceSq(a, b) < radius * radius;
  }

  function createStars() {
    return Array.from({ length: 145 }, () => ({
      x: random(0, W),
      y: random(0, H),
      size: random(0.5, 2.1),
      alpha: random(0.2, 0.85),
      twinkle: random(0.7, 2.7),
      hue: Math.random() < 0.2 ? 190 : 220
    }));
  }

  function createPlayer() {
    return {
      x: W / 2,
      y: H / 2,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      radius: 15,
      cooldown: 0,
      invuln: 2.5,
      thrusting: false
    };
  }

  function safeSpawnPoint(minDistance = 190) {
    let point;
    do {
      point = { x: random(50, W - 50), y: random(55, H - 50) };
    } while (Math.hypot(wrapDelta(point.x, W / 2, W), wrapDelta(point.y, H / 2, H)) < minDistance);
    return point;
  }

  function makeAsteroid(x, y, size, velocity = null) {
    const radius = size === 'large' ? 48 : size === 'medium' ? 31 : 18;
    const sides = size === 'large' ? 11 : size === 'medium' ? 9 : 8;
    const vertices = Array.from({ length: sides }, (_, index) => ({
      angle: (index / sides) * TAU,
      radius: radius * random(0.72, 1.22)
    }));
    const direction = random(0, TAU);
    const speed = velocity ? Math.hypot(velocity.vx, velocity.vy) : random(25, 62) + level * 3;
    return {
      x,
      y,
      vx: velocity ? velocity.vx : Math.cos(direction) * speed,
      vy: velocity ? velocity.vy : Math.sin(direction) * speed,
      radius,
      size,
      vertices,
      rotation: random(0, TAU),
      spin: random(-1.1, 1.1),
      hue: Math.random() < 0.5 ? COLORS.violet : COLORS.cyanSoft
    };
  }

  function makeEnemy(type) {
    const point = safeSpawnPoint(245);
    return {
      type,
      x: point.x,
      y: point.y,
      vx: random(-35, 35),
      vy: random(-35, 35),
      radius: type === 'hunter' ? 17 : 20,
      angle: random(0, TAU),
      phase: random(0, TAU),
      cooldown: random(0.8, 2.3),
      spin: random(-1, 1)
    };
  }

  function populateLevel() {
    bullets = [];
    enemyBullets = [];
    asteroids = [];
    enemies = [];
    const asteroidCount = Math.min(10, 3 + level);
    for (let i = 0; i < asteroidCount; i += 1) {
      const point = safeSpawnPoint(220);
      asteroids.push(makeAsteroid(point.x, point.y, 'large'));
    }
    const hunters = Math.min(4, Math.floor((level + 1) / 2));
    const sentries = Math.min(3, Math.floor(level / 3));
    for (let i = 0; i < hunters; i += 1) enemies.push(makeEnemy('hunter'));
    for (let i = 0; i < sentries; i += 1) enemies.push(makeEnemy('sentry'));
  }

  function startGame() {
    audio.unlock();
    audio.startMusic();
    score = 0;
    level = 1;
    lives = 3;
    finalScore = 0;
    initials = '';
    player = createPlayer();
    respawnTimer = 0;
    pendingGameOver = false;
    populateLevel();
    screen = 'playing';
    showScores = false;
  }

  function endRun() {
    finalScore = score;
    initials = '';
    player = null;
    audio.stopMusic();
    screen = 'initials';
  }

  function loadScores() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((entry) => entry && typeof entry.name === 'string' && Number.isFinite(entry.score))
        .map((entry) => ({ name: entry.name.slice(0, 3).toUpperCase(), score: Math.max(0, Math.floor(entry.score)) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, MAX_SCORES);
    } catch (error) {
      return [];
    }
  }

  function saveScore(name, value) {
    scores.push({ name: name.slice(0, 3).toUpperCase(), score: Math.max(0, Math.floor(value)) });
    scores.sort((a, b) => b.score - a.score);
    scores = scores.slice(0, MAX_SCORES);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(scores));
    } catch (error) {
      // Private browsing or a locked-down file origin can disable storage.
    }
  }

  function fireBullet() {
    if (!player || player.cooldown > 0) return;
    const noseX = player.x + Math.cos(player.angle) * 19;
    const noseY = player.y + Math.sin(player.angle) * 19;
    bullets.push({
      x: noseX,
      y: noseY,
      vx: player.vx + Math.cos(player.angle) * 545,
      vy: player.vy + Math.sin(player.angle) * 545,
      radius: 3,
      life: 0.9
    });
    player.cooldown = 0.16;
    createBurst(noseX, noseY, COLORS.cyan, 3, 32, 0.16);
    audio.shoot();
  }

  function shootEnemyBullet(enemy) {
    if (!player) return;
    const dx = wrapDelta(player.x, enemy.x, W);
    const dy = wrapDelta(player.y, enemy.y, H);
    const angle = Math.atan2(dy, dx);
    const speed = 215 + Math.min(level, 6) * 8;
    enemyBullets.push({
      x: enemy.x + Math.cos(angle) * 18,
      y: enemy.y + Math.sin(angle) * 18,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 4,
      life: 4.2
    });
    audio.enemyFire();
  }

  function createBurst(x, y, color, count = 12, speed = 120, life = 0.45) {
    for (let i = 0; i < count; i += 1) {
      const angle = random(0, TAU);
      const velocity = random(speed * 0.35, speed);
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        life: random(life * 0.55, life),
        maxLife: life,
        size: random(1, 3.8),
        color
      });
    }
  }

  function destroyPlayer() {
    if (!player || player.invuln > 0 || respawnTimer > 0) return;
    const { x, y } = player;
    createBurst(x, y, COLORS.coral, 30, 190, 0.9);
    createBurst(x, y, COLORS.orange, 18, 110, 0.55);
    audio.explode(true);
    lives -= 1;
    player = null;
    respawnTimer = 1.15;
    pendingGameOver = lives <= 0;
  }

  function respawnPlayer() {
    if (pendingGameOver) {
      endRun();
      return;
    }
    player = createPlayer();
    createBurst(player.x, player.y, COLORS.cyan, 17, 85, 0.7);
    audio.tone(440, 0.18, 'sine', 0.025, 660);
  }

  function splitAsteroid(asteroid) {
    const nextSize = asteroid.size === 'large' ? 'medium' : asteroid.size === 'medium' ? 'small' : null;
    if (!nextSize) return;
    const count = 2;
    const speed = asteroid.size === 'large' ? 85 : 125;
    for (let i = 0; i < count; i += 1) {
      const angle = random(0, TAU);
      asteroids.push(makeAsteroid(asteroid.x, asteroid.y, nextSize, {
        vx: asteroid.vx * 0.45 + Math.cos(angle) * speed,
        vy: asteroid.vy * 0.45 + Math.sin(angle) * speed
      }));
    }
  }

  function asteroidPoints(size) {
    return size === 'large' ? 100 : size === 'medium' ? 50 : 25;
  }

  function updatePlayer(dt) {
    if (!player) return;
    const turnLeft = input.has('ArrowLeft') || input.has('KeyA');
    const turnRight = input.has('ArrowRight') || input.has('KeyD');
    const thrust = input.has('ArrowUp') || input.has('KeyW');
    if (turnLeft) player.angle -= 3.9 * dt;
    if (turnRight) player.angle += 3.9 * dt;
    player.thrusting = thrust;
    if (thrust) {
      player.vx += Math.cos(player.angle) * 195 * dt;
      player.vy += Math.sin(player.angle) * 195 * dt;
      if (Math.random() < dt * 30) createBurst(player.x - Math.cos(player.angle) * 15, player.y - Math.sin(player.angle) * 15, COLORS.orange, 2, 55, 0.25);
      if (Math.random() < dt * 10) audio.tone(80, 0.055, 'sawtooth', 0.008, 46);
    }
    const speed = Math.hypot(player.vx, player.vy);
    const maxSpeed = 305;
    if (speed > maxSpeed) {
      player.vx = (player.vx / speed) * maxSpeed;
      player.vy = (player.vy / speed) * maxSpeed;
    }
    const drag = Math.pow(0.992, dt * 60);
    player.vx *= drag;
    player.vy *= drag;
    player.x = wrap(player.x + player.vx * dt, W);
    player.y = wrap(player.y + player.vy * dt, H);
    player.cooldown -= dt;
    player.invuln -= dt;
    if (input.has('Space')) fireBullet();
  }

  function updateBullets(dt) {
    for (let i = bullets.length - 1; i >= 0; i -= 1) {
      const bullet = bullets[i];
      bullet.x = wrap(bullet.x + bullet.vx * dt, W);
      bullet.y = wrap(bullet.y + bullet.vy * dt, H);
      bullet.life -= dt;
      if (bullet.life <= 0) bullets.splice(i, 1);
    }
    for (let i = enemyBullets.length - 1; i >= 0; i -= 1) {
      const bullet = enemyBullets[i];
      bullet.x = wrap(bullet.x + bullet.vx * dt, W);
      bullet.y = wrap(bullet.y + bullet.vy * dt, H);
      bullet.life -= dt;
      if (bullet.life <= 0) enemyBullets.splice(i, 1);
    }
  }

  function updateAsteroids(dt) {
    for (const asteroid of asteroids) {
      asteroid.x = wrap(asteroid.x + asteroid.vx * dt, W);
      asteroid.y = wrap(asteroid.y + asteroid.vy * dt, H);
      asteroid.rotation += asteroid.spin * dt;
    }
  }

  function updateEnemies(dt) {
    for (const enemy of enemies) {
      enemy.phase += dt;
      enemy.cooldown -= dt;
      if (player) {
        const dx = wrapDelta(player.x, enemy.x, W);
        const dy = wrapDelta(player.y, enemy.y, H);
        const targetAngle = Math.atan2(dy, dx);
        if (enemy.type === 'hunter') {
          enemy.angle = targetAngle;
          enemy.vx += Math.cos(targetAngle) * (45 + level * 3) * dt;
          enemy.vy += Math.sin(targetAngle) * (45 + level * 3) * dt;
          if (enemy.cooldown <= 0 && Math.hypot(dx, dy) < 360) {
            shootEnemyBullet(enemy);
            enemy.cooldown = Math.max(2.4, 3.5 - level * 0.12);
          }
        } else {
          const orbitAngle = targetAngle + Math.sin(enemy.phase * 1.7) * 0.85 + Math.PI / 2;
          enemy.angle = orbitAngle;
          enemy.vx += Math.cos(orbitAngle) * 26 * dt;
          enemy.vy += Math.sin(orbitAngle) * 26 * dt;
          if (enemy.cooldown <= 0 && Math.hypot(dx, dy) < 520) {
            shootEnemyBullet(enemy);
            enemy.cooldown = Math.max(1.25, 2.25 - level * 0.08);
          }
        }
      }
      const maxSpeed = enemy.type === 'hunter' ? 132 + level * 5 : 95 + level * 3;
      const speed = Math.hypot(enemy.vx, enemy.vy);
      if (speed > maxSpeed) {
        enemy.vx = (enemy.vx / speed) * maxSpeed;
        enemy.vy = (enemy.vy / speed) * maxSpeed;
      }
      enemy.vx *= Math.pow(0.997, dt * 60);
      enemy.vy *= Math.pow(0.997, dt * 60);
      enemy.x = wrap(enemy.x + enemy.vx * dt, W);
      enemy.y = wrap(enemy.y + enemy.vy * dt, H);
    }
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const particle = particles[i];
      particle.x = wrap(particle.x + particle.vx * dt, W);
      particle.y = wrap(particle.y + particle.vy * dt, H);
      particle.vx *= Math.pow(0.94, dt * 60);
      particle.vy *= Math.pow(0.94, dt * 60);
      particle.life -= dt;
      if (particle.life <= 0) particles.splice(i, 1);
    }
  }

  function handleCollisions() {
    for (let i = bullets.length - 1; i >= 0; i -= 1) {
      const bullet = bullets[i];
      let didHit = false;
      for (let j = asteroids.length - 1; j >= 0; j -= 1) {
        const asteroid = asteroids[j];
        if (!collides(bullet, asteroid)) continue;
        bullets.splice(i, 1);
        asteroids.splice(j, 1);
        score += asteroidPoints(asteroid.size);
        createBurst(asteroid.x, asteroid.y, asteroid.hue, asteroid.size === 'small' ? 9 : 17, asteroid.size === 'small' ? 95 : 135, 0.5);
        splitAsteroid(asteroid);
        audio.hit();
        didHit = true;
        break;
      }
      if (didHit) continue;
      for (let j = enemies.length - 1; j >= 0; j -= 1) {
        const enemy = enemies[j];
        if (!collides(bullet, enemy)) continue;
        bullets.splice(i, 1);
        enemies.splice(j, 1);
        score += enemy.type === 'hunter' ? 200 : 350;
        createBurst(enemy.x, enemy.y, enemy.type === 'hunter' ? COLORS.red : COLORS.violet, 24, 155, 0.65);
        audio.explode(false);
        break;
      }
    }

    if (!player || player.invuln > 0 || respawnTimer > 0) return;
    for (const asteroid of asteroids) {
      if (collides(player, asteroid, -4)) {
        destroyPlayer();
        return;
      }
    }
    for (const enemy of enemies) {
      if (collides(player, enemy, -4)) {
        destroyPlayer();
        return;
      }
    }
    for (let i = enemyBullets.length - 1; i >= 0; i -= 1) {
      if (collides(player, enemyBullets[i])) {
        enemyBullets.splice(i, 1);
        destroyPlayer();
        return;
      }
    }
  }

  function beginLevelClear() {
    screen = 'levelClear';
    levelClearTimer = 1.55;
    score += level * 500;
    bullets = [];
    enemyBullets = [];
    createBurst(W / 2, H / 2, COLORS.cyan, 55, 220, 1.15);
    audio.levelUp();
  }

  function advanceLevel() {
    level += 1;
    populateLevel();
    if (!player) player = createPlayer();
    player.x = W / 2;
    player.y = H / 2;
    player.vx = 0;
    player.vy = 0;
    player.invuln = 2.4;
    screen = 'playing';
  }

  function update(dt) {
    time += dt;
    updateParticles(dt);
    if (screen === 'playing') {
      if (respawnTimer > 0) {
        respawnTimer -= dt;
        if (respawnTimer <= 0) {
          if (pendingGameOver) endRun();
          else respawnPlayer();
        }
      }
      updatePlayer(dt);
      updateBullets(dt);
      updateAsteroids(dt);
      updateEnemies(dt);
      handleCollisions();
      if (respawnTimer <= 0 && asteroids.length === 0 && enemies.length === 0) beginLevelClear();
    } else if (screen === 'levelClear') {
      levelClearTimer -= dt;
      if (levelClearTimer <= 0) advanceLevel();
    }
  }

  function roundedRect(x, y, width, height, radius = 10) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }

  function text(value, x, y, size, color = COLORS.ink, align = 'left', weight = 700, font = 'Segoe UI, system-ui, sans-serif') {
    ctx.save();
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
    ctx.restore();
  }

  function glowText(value, x, y, size, color, align = 'center', weight = 800) {
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = size * 0.42;
    text(value, x, y, size, color, align, weight, 'Trebuchet MS, Segoe UI, sans-serif');
    ctx.restore();
  }

  function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, H);
    gradient.addColorStop(0, '#070d27');
    gradient.addColorStop(0.52, '#050a1c');
    gradient.addColorStop(1, '#08051b');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);
    const nebula = ctx.createRadialGradient(W * 0.72, H * 0.2, 0, W * 0.72, H * 0.2, 350);
    nebula.addColorStop(0, 'rgba(93, 54, 178, .14)');
    nebula.addColorStop(1, 'rgba(93, 54, 178, 0)');
    ctx.fillStyle = nebula;
    ctx.fillRect(0, 0, W, H);
    for (const star of stars) {
      const alpha = clamp(star.alpha + Math.sin(time * star.twinkle) * 0.12, 0.08, 0.95);
      ctx.fillStyle = `hsla(${star.hue}, 100%, 84%, ${alpha})`;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.strokeStyle = 'rgba(98, 246, 255, .045)';
    ctx.lineWidth = 1;
    for (let y = 72; y < H; y += 80) {
      ctx.beginPath();
      ctx.moveTo(0, y + Math.sin(time * 0.2 + y) * 2);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
  }

  function drawPlayer() {
    if (!player) return;
    if (player.invuln > 0 && Math.floor(time * 12) % 2 === 0) return;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);
    ctx.shadowColor = COLORS.cyan;
    ctx.shadowBlur = 15;
    ctx.strokeStyle = COLORS.cyan;
    ctx.fillStyle = 'rgba(98, 246, 255, .09)';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(21, 0);
    ctx.lineTo(-14, -12);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-14, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-4, -7);
    ctx.lineTo(9, 0);
    ctx.lineTo(-4, 7);
    ctx.stroke();
    if (player.thrusting) {
      ctx.shadowColor = COLORS.orange;
      ctx.shadowBlur = 12;
      ctx.strokeStyle = COLORS.orange;
      ctx.beginPath();
      ctx.moveTo(-11, -5);
      ctx.lineTo(-23 - Math.random() * 7, 0);
      ctx.lineTo(-11, 5);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawAsteroid(asteroid) {
    ctx.save();
    ctx.translate(asteroid.x, asteroid.y);
    ctx.rotate(asteroid.rotation);
    ctx.strokeStyle = asteroid.hue;
    ctx.fillStyle = 'rgba(68, 49, 130, .18)';
    ctx.lineWidth = asteroid.size === 'small' ? 1.35 : 1.8;
    ctx.shadowColor = asteroid.hue;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    asteroid.vertices.forEach((vertex, index) => {
      const x = Math.cos(vertex.angle) * vertex.radius;
      const y = Math.sin(vertex.angle) * vertex.radius;
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(243, 247, 255, .22)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-asteroid.radius * 0.35, -asteroid.radius * 0.45);
    ctx.lineTo(asteroid.radius * 0.18, -asteroid.radius * 0.15);
    ctx.lineTo(-asteroid.radius * 0.05, asteroid.radius * 0.3);
    ctx.stroke();
    ctx.restore();
  }

  function drawEnemy(enemy) {
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    ctx.rotate(enemy.angle + Math.PI / 2);
    const color = enemy.type === 'hunter' ? COLORS.red : COLORS.violet;
    ctx.strokeStyle = color;
    ctx.fillStyle = enemy.type === 'hunter' ? 'rgba(255, 88, 122, .13)' : 'rgba(184, 134, 255, .14)';
    ctx.lineWidth = 2;
    ctx.shadowColor = color;
    ctx.shadowBlur = 13;
    ctx.beginPath();
    if (enemy.type === 'hunter') {
      ctx.moveTo(0, -18);
      ctx.lineTo(15, 11);
      ctx.lineTo(0, 7);
      ctx.lineTo(-15, 11);
    } else {
      ctx.moveTo(0, -19);
      ctx.lineTo(17, 0);
      ctx.lineTo(0, 19);
      ctx.lineTo(-17, 0);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, 3.5 + Math.sin(time * 8) * 1.1, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawProjectiles() {
    ctx.save();
    for (const bullet of bullets) {
      ctx.strokeStyle = COLORS.cyan;
      ctx.shadowColor = COLORS.cyan;
      ctx.shadowBlur = 12;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(bullet.x - bullet.vx * 0.018, bullet.y - bullet.vy * 0.018);
      ctx.lineTo(bullet.x, bullet.y);
      ctx.stroke();
    }
    for (const bullet of enemyBullets) {
      ctx.fillStyle = COLORS.orange;
      ctx.shadowColor = COLORS.orange;
      ctx.shadowBlur = 11;
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, bullet.radius, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawParticles() {
    ctx.save();
    for (const particle of particles) {
      ctx.globalAlpha = clamp(particle.life / particle.maxLife, 0, 1);
      ctx.fillStyle = particle.color;
      ctx.shadowColor = particle.color;
      ctx.shadowBlur = 9;
      ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
    }
    ctx.restore();
  }

  function drawHud() {
    ctx.fillStyle = 'rgba(4, 7, 20, .72)';
    ctx.fillRect(0, 0, W, 56);
    ctx.strokeStyle = 'rgba(98, 246, 255, .23)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(24, 55.5);
    ctx.lineTo(W - 24, 55.5);
    ctx.stroke();
    labelValue('SCORE', String(score).padStart(6, '0'), 28, 18, COLORS.cyan);
    labelValue('LEVEL', String(level).padStart(2, '0'), 200, 18, COLORS.violet);
    labelValue('LIVES', '◆'.repeat(Math.max(0, lives)) || '—', 338, 18, COLORS.coral);
    labelValue('BEST', scores.length ? String(scores[0].score).padStart(6, '0') : '------', W - 230, 18, COLORS.orange);
    text(audio.muted ? 'MUTED' : 'AUDIO ON', W - 28, 20, 10, audio.muted ? COLORS.coral : COLORS.muted, 'right', 700);
    if (respawnTimer > 0 && !pendingGameOver) {
      text(`RESPAWNING ${Math.max(0, respawnTimer).toFixed(1)}`, W / 2, H - 30, 12, COLORS.orange, 'center', 800);
    }
  }

  function labelValue(label, value, x, y, color) {
    text(label, x, y, 9, COLORS.muted, 'left', 800);
    text(value, x, y + 20, 17, color, 'left', 800, 'Consolas, monospace');
  }

  function drawPanel(x, y, width, height, fill = COLORS.panel) {
    ctx.save();
    roundedRect(x, y, width, height, 12);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = 'rgba(98, 246, 255, .26)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function drawTitle() {
    drawPanel(92, 76, 776, 488, 'rgba(8, 15, 43, .92)');
    glowText('NEON', W / 2, 145, 60, COLORS.cyan);
    glowText('DRIFT', W / 2, 205, 72, COLORS.violet);
    text('ASTEROID COMMAND', W / 2, 241, 13, COLORS.muted, 'center', 800);
    ctx.strokeStyle = 'rgba(98, 246, 255, .35)';
    ctx.beginPath();
    ctx.moveTo(275, 264);
    ctx.lineTo(685, 264);
    ctx.stroke();
    text('DEEP SPACE // WAVE RUN', W / 2, 292, 12, COLORS.orange, 'center', 800);
    const left = 145;
    text('MISSION CONTROL', left, 332, 10, COLORS.cyan, 'left', 800);
    text('SURVIVE THE FIELD. CLEAR EVERY WAVE.', left, 358, 13, COLORS.ink, 'left', 700);
    text('Asteroids split. Hunters chase. Sentries fire.', left, 382, 12, COLORS.muted, 'left', 500);
    text('ENTER', 175, 438, 18, COLORS.cyan, 'center', 800, 'Consolas, monospace');
    text('LAUNCH RUN', 235, 438, 11, COLORS.ink, 'left', 800);
    text('H', 175, 468, 18, COLORS.violet, 'center', 800, 'Consolas, monospace');
    text('HIGH SCORES', 235, 468, 11, COLORS.ink, 'left', 800);
    text('M', 175, 498, 18, COLORS.orange, 'center', 800, 'Consolas, monospace');
    text('TOGGLE AUDIO', 235, 498, 11, COLORS.ink, 'left', 800);
    drawScores(600, 322, 285, 178, showScores ? 'TOP 10 // PERSISTENT' : 'BEST RUNS');
    text('ARROWS / WASD  FLY     SPACE  FIRE     P  PAUSE', W / 2, 540, 10, COLORS.muted, 'center', 700);
  }

  function drawScores(x, y, width, height, heading = 'BEST RUNS') {
    drawPanel(x, y, width, height, 'rgba(14, 24, 57, .82)');
    text(heading, x + 18, y + 18, 10, COLORS.cyan, 'left', 800);
    if (scores.length === 0) {
      text('NO FLIGHT RECORDS', x + width / 2, y + 84, 12, COLORS.muted, 'center', 700);
      text('BE THE FIRST PILOT', x + width / 2, y + 108, 10, COLORS.violet, 'center', 700);
      return;
    }
    const visible = showScores ? scores.slice(0, 10) : scores.slice(0, 5);
    visible.forEach((entry, index) => {
      const rowY = y + 43 + index * 13.1;
      text(String(index + 1).padStart(2, '0'), x + 18, rowY, 10, index === 0 ? COLORS.orange : COLORS.muted, 'left', 700, 'Consolas, monospace');
      text(entry.name, x + 57, rowY, 10, COLORS.ink, 'left', 800, 'Consolas, monospace');
      text(String(entry.score).padStart(6, '0'), x + width - 18, rowY, 10, index === 0 ? COLORS.orange : COLORS.cyan, 'right', 700, 'Consolas, monospace');
    });
  }

  function drawPause() {
    overlay();
    drawPanel(300, 224, 360, 176, 'rgba(8, 15, 43, .96)');
    glowText('PAUSED', W / 2, 276, 36, COLORS.cyan);
    text('YOUR DRIFT IS STABLE', W / 2, 318, 12, COLORS.muted, 'center', 700);
    text('PRESS P TO RESUME', W / 2, 360, 13, COLORS.ink, 'center', 800);
  }

  function drawLevelClear() {
    overlay();
    drawPanel(260, 216, 440, 208, 'rgba(8, 15, 43, .9)');
    glowText(`WAVE ${String(level).padStart(2, '0')} CLEAR`, W / 2, 275, 31, COLORS.cyan);
    text('NAVIGATION ROUTE UPDATED', W / 2, 316, 12, COLORS.muted, 'center', 700);
    text(`BONUS +${level * 500}`, W / 2, 354, 18, COLORS.orange, 'center', 800, 'Consolas, monospace');
    text('NEXT FIELD INCOMING', W / 2, 392, 11, COLORS.violet, 'center', 800);
  }

  function drawInitials() {
    overlay();
    drawPanel(235, 170, 490, 300, 'rgba(8, 15, 43, .97)');
    glowText('RUN COMPLETE', W / 2, 220, 33, COLORS.coral);
    text('FINAL SCORE', W / 2, 263, 10, COLORS.muted, 'center', 800);
    text(String(finalScore).padStart(6, '0'), W / 2, 294, 31, COLORS.orange, 'center', 800, 'Consolas, monospace');
    text('ENTER THREE-CHARACTER CALLSIGN', W / 2, 337, 11, COLORS.cyan, 'center', 800);
    const shown = initials.padEnd(3, '_');
    shown.split('').forEach((character, index) => {
      const x = W / 2 - 72 + index * 72;
      ctx.fillStyle = index < initials.length ? 'rgba(98, 246, 255, .16)' : 'rgba(130, 147, 184, .1)';
      ctx.strokeStyle = index === initials.length ? COLORS.orange : 'rgba(98, 246, 255, .38)';
      ctx.lineWidth = index === initials.length ? 2 : 1;
      ctx.fillRect(x - 22, 363, 44, 48);
      ctx.strokeRect(x - 22, 363, 44, 48);
      text(character, x, 388, 26, index < initials.length ? COLORS.ink : COLORS.muted, 'center', 800, 'Consolas, monospace');
    });
    text(initials.length === 3 ? 'PRESS ENTER TO SAVE FLIGHT RECORD' : 'TYPE A 3-LETTER CALLSIGN', W / 2, 444, 11, initials.length === 3 ? COLORS.lime : COLORS.muted, 'center', 800);
    text('BACKSPACE  EDIT     M  AUDIO', W / 2, 505, 10, COLORS.muted, 'center', 700);
  }

  function overlay() {
    ctx.fillStyle = 'rgba(3, 5, 18, .66)';
    ctx.fillRect(0, 0, W, H);
  }

  function draw() {
    drawBackground();
    if (screen === 'title') {
      drawTitle();
      return;
    }
    if (screen === 'playing' || screen === 'paused' || screen === 'levelClear') {
      asteroids.forEach(drawAsteroid);
      enemies.forEach(drawEnemy);
      drawProjectiles();
      drawPlayer();
      drawParticles();
      drawHud();
      if (screen === 'paused') drawPause();
      if (screen === 'levelClear') drawLevelClear();
      return;
    }
    if (screen === 'initials') {
      drawParticles();
      drawInitials();
    }
  }

  function handleKeyDown(event) {
    const key = event.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    audio.unlock();
    if (screen === 'initials') {
      if (/^[a-zA-Z]$/.test(key) && initials.length < 3) {
        initials += key.toUpperCase();
        audio.tone(440 + initials.length * 90, 0.06, 'square', 0.018, 520 + initials.length * 100);
      } else if (key === 'Backspace') {
        initials = initials.slice(0, -1);
      } else if (event.code === 'Enter' && initials.length === 3) {
        saveScore(initials, finalScore);
        screen = 'title';
        showScores = true;
        audio.tone(660, 0.15, 'sine', 0.03, 990);
      } else if (event.code === 'KeyM') {
        audio.toggleMute();
      }
      return;
    }
    if (event.code === 'KeyM') {
      audio.toggleMute();
      return;
    }
    if (event.code === 'KeyH' && screen === 'title') {
      showScores = !showScores;
      return;
    }
    if (event.code === 'Enter' && screen === 'title') {
      startGame();
      return;
    }
    if (event.code === 'KeyP' && (screen === 'playing' || screen === 'paused')) {
      screen = screen === 'playing' ? 'paused' : 'playing';
      if (screen === 'paused') audio.stopMusic();
      else audio.startMusic();
      return;
    }
    input.add(event.code);
  }

  function handleKeyUp(event) {
    input.delete(event.code);
  }

  canvas.addEventListener('click', () => {
    audio.unlock();
    if (screen === 'title') startGame();
  });
  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', () => input.clear());

  function frame(now) {
    const dt = Math.min(0.035, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    update(dt);
    draw();
    window.requestAnimationFrame(frame);
  }

  window.requestAnimationFrame(frame);
})();
