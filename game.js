
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// =============================================
// COLOR RUSH 2.0 - RANDOM CHALLENGES
// ANDROID + IPHONE + DESKTOP
// =============================================

const root = document.querySelector('#game');
const menu = document.querySelector('#menu');
const over = document.querySelector('#over');
const scoreEl = document.querySelector('#score');
const bestEl = document.querySelector('#best');
const finalScoreEl = document.querySelector('#finalScore');
const recordMsg = document.querySelector('#recordMsg');

const playButton = document.querySelector('#play');
const againButton = document.querySelector('#again');
const homeButton = document.querySelector('#home');

if (!root || !menu || !over || !playButton || !againButton || !homeButton) {
  throw new Error('COLOR RUSH: elementos HTML não encontrados.');
}

// =============================================
// MOBILE DETECTION
// =============================================

const isIOS =
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const isMobile =
  isIOS ||
  navigator.maxTouchPoints > 0 ||
  /Android/i.test(navigator.userAgent);

// =============================================
// AUDIO SYSTEM
// =============================================

const sounds = {
  music: new Audio('./audio/background.mp3'),
  gem: new Audio('./audio/gem.mp3'),
  crash: new Audio('./audio/crash.mp3'),
  powerup: new Audio('./audio/powerup.mp3')
};

sounds.music.loop = true;
sounds.music.volume = 0.45;

sounds.gem.volume = 0.85;
sounds.crash.volume = 0.9;
sounds.powerup.volume = 0.85;

Object.values(sounds).forEach(audio => {
  audio.preload = 'auto';
});

let audioUnlocked = false;
let soundEnabled = true;

function unlockAudio() {
  if (audioUnlocked) return;

  audioUnlocked = true;

  if (sounds.music.paused && soundEnabled) {
    sounds.music.play().catch(() => {});
  }
}

function playSound(name) {
  if (!soundEnabled || !audioUnlocked) return;

  const sound = sounds[name];
  if (!sound) return;

  try {
    sound.pause();
    sound.currentTime = 0;

    const result = sound.play();

    if (result && result.catch) {
      result.catch(error => {
        console.warn('Não foi possível tocar:', name, error);
      });
    }
  } catch (error) {
    console.warn(error);
  }
}

function startMusic() {
  if (!soundEnabled || !audioUnlocked) return;
  if (!sounds.music.paused) return;

  sounds.music.play().catch(error => {
    console.warn('Reprodução de música bloqueada:', error);
  });
}

function stopMusic() {
  sounds.music.pause();

  try {
    sounds.music.currentTime = 0;
  } catch (_) {}
}

function unlockAndPlayMusic() {
  unlockAudio();
  startMusic();
}

document.addEventListener('pointerdown', unlockAndPlayMusic, {
  once: true,
  passive: true
});

document.addEventListener('touchstart', unlockAndPlayMusic, {
  once: true,
  passive: true
});

document.addEventListener('keydown', unlockAndPlayMusic, {
  once: true
});

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && running) {
    startMusic();
  }
});

// =============================================
// THREE.JS SCENE
// =============================================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080b18);
scene.fog = new THREE.Fog(0x080b18, 18, 62);

const camera = new THREE.PerspectiveCamera(
  62,
  1,
  0.1,
  120
);

camera.position.set(0, 6.8, 10.5);
camera.lookAt(0, 0, -5);

const renderer = new THREE.WebGLRenderer({
  antialias: !isMobile,
  alpha: false,
  powerPreference: 'high-performance'
});

renderer.setPixelRatio(
  Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.8)
);

renderer.shadowMap.enabled = !isMobile;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

root.appendChild(renderer.domElement);

// =============================================
// RESPONSIVE RENDER SIZE
// =============================================

function getViewportSize() {
  const rect = root.getBoundingClientRect();

  const width = Math.max(
    1,
    Math.round(rect.width || window.innerWidth)
  );

  const height = Math.max(
    1,
    Math.round(rect.height || window.innerHeight)
  );

  return { width, height };
}

function resizeGame() {
  const { width, height } = getViewportSize();

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setSize(width, height, false);

  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
}

resizeGame();

window.addEventListener('resize', resizeGame);

window.addEventListener('orientationchange', () => {
  setTimeout(resizeGame, 150);
  setTimeout(resizeGame, 500);
});

if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', resizeGame);
}

// =============================================
// LIGHTS
// =============================================

scene.add(
  new THREE.HemisphereLight(0x9ddfff, 0x17102f, 2)
);

const light = new THREE.DirectionalLight(0xffffff, 2.2);

light.position.set(-4, 9, 5);
light.castShadow = !isMobile;

if (!isMobile) {
  light.shadow.mapSize.set(1024, 1024);
}

scene.add(light);

const glow = new THREE.PointLight(0x00eaff, 22, 28);
glow.position.set(-5, 3, -8);
scene.add(glow);

const pinkGlow = new THREE.PointLight(0xff2bd6, 18, 25);
pinkGlow.position.set(5, 0, -15);
scene.add(pinkGlow);

// =============================================
// MATERIALS
// =============================================

const mat = color => new THREE.MeshStandardMaterial({
  color,
  emissive: color,
  emissiveIntensity: 0.65,
  metalness: 0.35,
  roughness: 0.28
});

// =============================================
// TRACK
// =============================================

const floor = new THREE.Mesh(
  new THREE.BoxGeometry(9, 0.5, 100),
  new THREE.MeshStandardMaterial({
    color: 0x111a31,
    metalness: 0.55,
    roughness: 0.4
  })
);

floor.position.set(0, -0.48, -35);
scene.add(floor);

const grid = new THREE.GridHelper(
  9,
  18,
  0x00dffb,
  0x24345b
);

grid.position.set(0, -0.21, -35);
grid.scale.set(1, 1, 11);
scene.add(grid);

for (const x of [-4.35, 4.35]) {
  const rail = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.22, 100),
    mat(0x00dffb)
  );

  rail.position.set(x, -0.1, -35);
  scene.add(rail);
}

// =============================================
// PLAYER
// =============================================

const ball = new THREE.Mesh(
  new THREE.SphereGeometry(0.48, 32, 24),
  new THREE.MeshStandardMaterial({
    color: 0x00eaff,
    emissive: 0x00bfff,
    emissiveIntensity: 1.3,
    metalness: 0.4,
    roughness: 0.18
  })
);

ball.position.set(0, 0.45, 2);
scene.add(ball);

const halo = new THREE.Mesh(
  new THREE.TorusGeometry(0.65, 0.035, 8, 48),
  mat(0x00f5ff)
);

halo.rotation.x = Math.PI / 2;
halo.position.y = 0.08;
scene.add(halo);

// =============================================
// GAME STATE
// =============================================

const lanes = [-2.65, 0, 2.65];

let lane = 1;
let targetX = 0;

let obstacles = [];
let gems = [];

let running = false;
let score = 0;
let speed = 15;
let spawn = 0;
let gemSpawn = 0;
let last = 0;

let best = 0;

try {
  best = Number(localStorage.getItem('crBest') || 0);
} catch (_) {
  best = 0;
}

bestEl.textContent = 'RECORDE: ' + best;

// =============================================
// RANDOM OBSTACLE SYSTEM 2.0
// =============================================

function createObstacle(x, z, type) {
  const group = new THREE.Group();

  group.userData.type = type;
  group.userData.baseX = x;
  group.userData.phase = Math.random() * Math.PI * 2;
  group.userData.active = true;
  group.userData.hitRadius = 0.95;

  if (type === 'moving') {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 1.25, 0.65),
      mat(0xff287f)
    );

    body.position.y = 0.65;
    group.add(body);

    const top = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 0.08, 0.75),
      mat(0xff8ac0)
    );

    top.position.y = 1.28;
    group.add(top);

    group.userData.hitRadius = 0.95;
  }

  else if (type === 'laser') {
    const laserMaterial = new THREE.MeshStandardMaterial({
      color: 0xff1744,
      emissive: 0xff002f,
      emissiveIntensity: 2.5,
      transparent: true,
      opacity: 1
    });

    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(1.85, 0.16, 0.22),
      laserMaterial
    );

    beam.position.y = 0.95;
    group.add(beam);

    for (const side of [-0.82, 0.82]) {
      const support = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 1.4, 0.2),
        mat(0xff287f)
      );

      support.position.set(side, 0.65, 0);
      group.add(support);
    }

    group.userData.beam = beam;
    group.userData.laserMaterial = laserMaterial;
    group.userData.hitRadius = 1.05;
  }

  else if (type === 'spinner') {
    const center = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.35, 16),
      mat(0x9b4dff)
    );

    center.position.y = 0.75;
    group.add(center);

    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.2, 0.3),
      mat(0xe35cff)
    );

    arm.position.y = 0.75;
    group.add(arm);

    group.userData.hitRadius = 1.15;
  }

  else {
    const geometry = Math.random() < 0.35
      ? new THREE.ConeGeometry(0.72, 1.5, 4)
      : new THREE.BoxGeometry(1.25, 1.35, 1.1);

    const body = new THREE.Mesh(
      geometry,
      mat(Math.random() < 0.5 ? 0xff287f : 0x8b4dff)
    );

    body.position.y = 0.55;
    group.add(body);

    group.userData.hitRadius = 0.9;
  }

  group.position.set(x, 0, z);

  group.traverse(child => {
    if (child.isMesh) {
      child.castShadow = !isMobile;
    }
  });

  scene.add(group);
  obstacles.push(group);
}

function block(x, z) {
  const difficulty = Math.min(1, score / 1200);
  const roll = Math.random();

  let type = 'normal';

  if (roll < 0.18 + difficulty * 0.10) {
    type = 'moving';
  } else if (roll < 0.34 + difficulty * 0.12) {
    type = 'laser';
  } else if (roll < 0.49 + difficulty * 0.12) {
    type = 'spinner';
  }

  createObstacle(x, z, type);
}

// =============================================
// GEMS
// =============================================

function gem(x, z) {
  const mesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.38),
    mat(0xffd52a)
  );

  mesh.position.set(x, 0.65, z);
  mesh.castShadow = !isMobile;

  scene.add(mesh);
  gems.push(mesh);
}

// =============================================
// RESET
// =============================================

function reset() {
  obstacles.forEach(o => scene.remove(o));
  gems.forEach(g => scene.remove(g));

  obstacles = [];
  gems = [];

  lane = 1;
  targetX = 0;

  ball.position.set(0, 0.45, 2);
  ball.rotation.set(0, 0, 0);

  halo.position.set(0, 0.08, 0);
  halo.rotation.z = 0;

  score = 0;
  speed = 15;
  spawn = 0.7;
  gemSpawn = 1.4;

  scoreEl.textContent = '0';
}

// =============================================
// START
// =============================================

function start() {
  unlockAudio();

  reset();

  running = true;

  menu.classList.add('hidden');
  over.classList.add('hidden');

  startMusic();
}

// =============================================
// GAME OVER
// =============================================

function end() {
  if (!running) return;

  running = false;

  stopMusic();
  playSound('crash');

  const finalScore = Math.floor(score);
  const newRecord = finalScore > best;

  if (newRecord) {
    best = finalScore;

    try {
      localStorage.setItem('crBest', String(best));
    } catch (_) {}
  }

  bestEl.textContent = 'RECORDE: ' + best;
  finalScoreEl.textContent = finalScore;

  recordMsg.textContent = newRecord
    ? 'NOVO RECORDE!'
    : 'SEU RECORDE: ' + best;

  over.classList.remove('hidden');
}

// =============================================
// BUTTONS
// =============================================

playButton.addEventListener('click', start);
againButton.addEventListener('click', start);

homeButton.addEventListener('click', () => {
  running = false;

  stopMusic();

  over.classList.add('hidden');
  menu.classList.remove('hidden');
});

// =============================================
// MOVEMENT
// =============================================

function move(direction) {
  if (!running) return;

  lane = Math.max(0, Math.min(2, lane + direction));
  targetX = lanes[lane];
}

// =============================================
// TOUCH CONTROLS
// =============================================

let startX = 0;
let startY = 0;
let pointerActive = false;

const canvas = renderer.domElement;

canvas.addEventListener('pointerdown', event => {
  if (event.pointerType === 'mouse' && event.button !== 0) return;

  pointerActive = true;
  startX = event.clientX;
  startY = event.clientY;
}, { passive: true });

canvas.addEventListener('pointerup', event => {
  if (!pointerActive) return;

  pointerActive = false;

  const dx = event.clientX - startX;
  const dy = event.clientY - startY;

  if (Math.abs(dx) > 24 && Math.abs(dx) > Math.abs(dy)) {
    move(dx > 0 ? 1 : -1);
  }
}, { passive: true });

canvas.addEventListener('pointercancel', () => {
  pointerActive = false;
}, { passive: true });

if (!window.PointerEvent) {
  canvas.addEventListener('touchstart', event => {
    const touch = event.changedTouches[0];

    startX = touch.clientX;
    startY = touch.clientY;
  }, { passive: true });

  canvas.addEventListener('touchend', event => {
    const touch = event.changedTouches[0];

    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;

    if (Math.abs(dx) > 24 && Math.abs(dx) > Math.abs(dy)) {
      move(dx > 0 ? 1 : -1);
    }
  }, { passive: true });
}

// =============================================
// KEYBOARD
// =============================================

window.addEventListener('keydown', event => {
  const key = event.key.toLowerCase();

  if (key === 'arrowleft' || key === 'a') {
    event.preventDefault();
    move(-1);
  }

  if (key === 'arrowright' || key === 'd') {
    event.preventDefault();
    move(1);
  }
});

// =============================================
// RANDOM SPAWNER
// =============================================

function spawnRandomChallenges() {
  const used = [];

  const difficulty = Math.min(1, score / 1800);

  // Duas pistas podem receber obstáculos.
  // Pelo menos uma fica livre.
  const amount = Math.random() < 0.22 + difficulty * 0.18
    ? 2
    : 1;

  while (used.length < amount) {
    const selectedLane = Math.floor(Math.random() * 3);

    if (!used.includes(selectedLane)) {
      used.push(selectedLane);
      block(lanes[selectedLane], -42);
    }
  }
}

// =============================================
// UPDATE OBSTACLES
// =============================================

function updateObstacles(dt, time) {
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    const type = o.userData.type;

    o.position.z += speed * dt;

    // Barreiras que se movimentam.
    if (type === 'moving') {
      o.position.x =
        o.userData.baseX +
        Math.sin(time * 0.0025 + o.userData.phase) * 0.38;
    }

    // Lasers alternam entre ligados e desligados.
    if (type === 'laser') {
      const cycle =
        (time * 0.001 + o.userData.phase) % 2.8;

      const active = cycle > 0.85 && cycle < 2.25;

      o.userData.active = active;

      o.userData.beam.visible = active;

      o.userData.laserMaterial.emissiveIntensity =
        active ? 2.5 : 0.15;
    }

    // Braços giratórios.
    if (type === 'spinner') {
      o.rotation.y += dt * 4.5;
    }

    if (type === 'normal') {
      o.rotation.y += dt * 0.8;
    }

    const distanceZ = Math.abs(o.position.z - ball.position.z);
    const distanceX = Math.abs(o.position.x - ball.position.x);

    const laserIsDangerous =
      type !== 'laser' || o.userData.active;

    if (
      distanceZ < 0.85 &&
      distanceX < o.userData.hitRadius &&
      laserIsDangerous
    ) {
      end();
      break;
    }

    if (o.position.z > 8) {
      scene.remove(o);
      obstacles.splice(i, 1);
    }
  }
}

// =============================================
// UPDATE GEMS
// =============================================

function updateGems(dt) {
  for (let i = gems.length - 1; i >= 0; i--) {
    const g = gems[i];

    g.position.z += speed * dt;
    g.rotation.y += dt * 2;

    if (
      Math.abs(g.position.z - ball.position.z) < 0.8 &&
      Math.abs(g.position.x - ball.position.x) < 0.8
    ) {
      score += 25;

      playSound('gem');

      scene.remove(g);
      gems.splice(i, 1);
      continue;
    }

    if (g.position.z > 8) {
      scene.remove(g);
      gems.splice(i, 1);
    }
  }
}

// =============================================
// GAME LOOP
// =============================================

function animate(time) {
  requestAnimationFrame(animate);

  const dt = last
    ? Math.min((time - last) / 1000, 0.04)
    : 0;

  last = time;

  if (running) {
    score += dt * 10;

    speed = Math.min(27, 15 + score / 180);

    scoreEl.textContent = Math.floor(score);

    ball.position.x +=
      (targetX - ball.position.x) * Math.min(1, dt * 12);

    ball.rotation.z +=
      (targetX - ball.position.x) * dt * 1.8;

    ball.rotation.x -= dt * speed * 1.4;

    halo.position.x = ball.position.x;
    halo.rotation.z += dt * 1.4;

    // SPAWN RANDOM CHALLENGES
    spawn -= dt;

    if (spawn <= 0) {
      spawnRandomChallenges();

      const difficulty = Math.min(1, score / 1800);

      spawn = Math.max(
        0.78,
        1.25 - (speed - 15) * 0.022 - difficulty * 0.12
      );
    }

    // SPAWN GEMS
    gemSpawn -= dt;

    if (gemSpawn <= 0) {
      gem(lanes[Math.floor(Math.random() * 3)], -40);

      gemSpawn = 2.4 + Math.random() * 1.5;
    }

    // UPDATE WORLD
    updateObstacles(dt, time);
    updateGems(dt);

    grid.position.z =
      ((grid.position.z + speed * dt) % 5) - 35;
  }

  camera.position.x +=
    (ball.position.x * 0.12 - camera.position.x) * dt * 2;

  camera.lookAt(ball.position.x * 0.1, 0, -5);

  renderer.render(scene, camera);
}

requestAnimationFrame(animate);

// =============================================
// SERVICE WORKER
// =============================================

if (
  'serviceWorker' in navigator &&
  location.protocol.startsWith('http')
) {
  navigator.serviceWorker
    .register('./service-worker.js')
    .catch(error => {
      console.warn('Service Worker:', error);
    });
}
