
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// =============================================
// COLOR RUSH - COMPLETE GAME + AUDIO
// =============================================

const root = document.querySelector('#game');
const menu = document.querySelector('#menu');
const over = document.querySelector('#over');
const scoreEl = document.querySelector('#score');
const bestEl = document.querySelector('#best');
const finalScoreEl = document.querySelector('#finalScore');
const recordMsg = document.querySelector('#recordMsg');

if (!root || !menu || !over) {
  throw new Error('COLOR RUSH: HTML incompleto.');
}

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

function playSound(name) {
  if (!soundEnabled || !audioUnlocked) return;

  const sound = sounds[name];
  if (!sound) return;

  try {
    sound.currentTime = 0;
    sound.play().catch(error => {
      console.warn('Erro no efeito:', name, error);
    });
  } catch (error) {
    console.warn(error);
  }
}

function startMusic() {
  if (!soundEnabled || !audioUnlocked) return;

  sounds.music.play().catch(error => {
    console.warn('Música bloqueada pelo navegador:', error);
  });
}

function stopMusic() {
  sounds.music.pause();
  sounds.music.currentTime = 0;
}

// Tenta iniciar automaticamente.
// O navegador pode bloquear até a primeira interação.
function unlockAudio() {
  if (audioUnlocked) return;

  audioUnlocked = true;

  startMusic();
}

// Tenta reprodução automática ao carregar.
window.addEventListener('load', () => {
  startMusic();
});

// Libera o áudio na primeira interação,
// mesmo que a pessoa não aperte JOGAR.
document.addEventListener('pointerdown', unlockAudio, {
  once: true
});

document.addEventListener('touchstart', unlockAudio, {
  once: true,
  passive: true
});

document.addEventListener('keydown', unlockAudio, {
  once: true
});

// =============================================
// THREE.JS SCENE
// =============================================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080b18);
scene.fog = new THREE.Fog(0x080b18, 18, 62);

const camera = new THREE.PerspectiveCamera(
  62,
  innerWidth / innerHeight,
  0.1,
  120
);

camera.position.set(0, 6.8, 10.5);
camera.lookAt(0, 0, -5);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance'
});

renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
root.appendChild(renderer.domElement);

// =============================================
// LIGHTS
// =============================================

scene.add(
  new THREE.HemisphereLight(0x9ddfff, 0x17102f, 2)
);

const light = new THREE.DirectionalLight(0xffffff, 2.2);
light.position.set(-4, 9, 5);
light.castShadow = true;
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

let best = Number(localStorage.getItem('crBest') || 0);

bestEl.textContent = 'RECORDE: ' + best;

// =============================================
// OBSTACLES
// =============================================

function block(x, z) {
  const geo = Math.random() < 0.35
    ? new THREE.ConeGeometry(0.72, 1.5, 4)
    : new THREE.BoxGeometry(1.25, 1.35, 1.1);

  const mesh = new THREE.Mesh(
    geo,
    mat(Math.random() < 0.5 ? 0xff287f : 0x8b4dff)
  );

  mesh.position.set(x, 0.55, z);
  mesh.castShadow = true;

  scene.add(mesh);
  obstacles.push(mesh);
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
  mesh.castShadow = true;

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
    localStorage.setItem('crBest', best);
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

document.querySelector('#play').addEventListener('click', start);
document.querySelector('#again').addEventListener('click', start);

document.querySelector('#home').addEventListener('click', () => {
  running = false;
  stopMusic();

  over.classList.add('hidden');
  menu.classList.remove('hidden');

  startMusic();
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
// TOUCH
// =============================================

let sx = 0;
let sy = 0;

renderer.domElement.addEventListener('touchstart', e => {
  sx = e.changedTouches[0].clientX;
  sy = e.changedTouches[0].clientY;
}, { passive: true });

renderer.domElement.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - sx;
  const dy = e.changedTouches[0].clientY - sy;

  if (Math.abs(dx) > 22 && Math.abs(dx) > Math.abs(dy)) {
    move(dx > 0 ? 1 : -1);
  }
}, { passive: true });

// =============================================
// KEYBOARD
// =============================================

addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
    move(-1);
  }

  if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
    move(1);
  }
});

// =============================================
// GAME LOOP
// =============================================

function animate(t) {
  requestAnimationFrame(animate);

  const dt = Math.min((t - last) / 1000, 0.04) || 0;
  last = t;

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

    // OBSTACLES
    spawn -= dt;

    if (spawn <= 0) {
      const used = [];
      const amount = Math.random() < 0.22 ? 2 : 1;

      for (let i = 0; i < amount; i++) {
        const selectedLane = Math.floor(Math.random() * 3);

        if (!used.includes(selectedLane)) {
          block(lanes[selectedLane], -42);
          used.push(selectedLane);
        }
      }

      spawn = Math.max(0.48, 1.05 - (speed - 15) * 0.025);
    }

    // GEMS
    gemSpawn -= dt;

    if (gemSpawn <= 0) {
      gem(lanes[Math.floor(Math.random() * 3)], -40);
      gemSpawn = 2.4 + Math.random() * 1.5;
    }

    // UPDATE OBSTACLES
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];

      o.position.z += speed * dt;
      o.rotation.y += dt * 0.8;

      if (
        Math.abs(o.position.z - ball.position.z) < 0.8 &&
        Math.abs(o.position.x - ball.position.x) < 0.9
      ) {
        end();
        break;
      }

      if (o.position.z > 8) {
        scene.remove(o);
        obstacles.splice(i, 1);
      }
    }

    // UPDATE GEMS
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

    grid.position.z = ((grid.position.z + speed * dt) % 5) - 35;
  }

  camera.position.x +=
    (ball.position.x * 0.12 - camera.position.x) * dt * 2;

  camera.lookAt(ball.position.x * 0.1, 0, -5);

  renderer.render(scene, camera);
}

requestAnimationFrame(animate);

// =============================================
// RESIZE
// =============================================

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// =============================================
// SERVICE WORKER
// =============================================

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker
    .register('./service-worker.js')
    .catch(() => {});
}
