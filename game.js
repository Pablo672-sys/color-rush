
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// =============================================
// COLOR RUSH - COMPLETE GAME
// =============================================

const root = document.querySelector('#game');
const menu = document.querySelector('#menu');
const over = document.querySelector('#over');
const playButton = document.querySelector('#play');
const againButton = document.querySelector('#again');
const homeButton = document.querySelector('#home');
const scoreEl = document.querySelector('#score');
const bestEl = document.querySelector('#best');
const finalScoreEl = document.querySelector('#finalScore');
const recordMsg = document.querySelector('#recordMsg');

if (!root || !menu || !over || !playButton || !againButton || !homeButton) {
  throw new Error('COLOR RUSH: elementos HTML obrigatórios não encontrados.');
}

// =============================================
// AUDIO MP3 - OPTIONAL UNTIL FILES ARE UPLOADED
// =============================================

function createAudio(src, volume, loop = false) {
  const sound = new Audio(src);
  sound.volume = volume;
  sound.loop = loop;
  sound.preload = 'auto';

  sound.addEventListener('error', () => {
    console.warn('COLOR RUSH: áudio não encontrado:', src);
  });

  return sound;
}

const sounds = {
  music: createAudio('./audio/background.mp3', 0.35, true),
  gem: createAudio('./audio/gem.mp3', 0.8),
  crash: createAudio('./audio/crash.mp3', 0.9),
  powerup: createAudio('./audio/powerup.mp3', 0.8)
};

let soundEnabled = true;

function playSound(name) {
  if (!soundEnabled) return;

  const sound = sounds[name];
  if (!sound) return;

  try {
    sound.pause();
    sound.currentTime = 0;

    const promise = sound.play();

    if (promise) {
      promise.catch(() => {});
    }
  } catch (error) {
    console.warn('Falha ao tocar áudio:', error);
  }
}

function startMusic() {
  if (!soundEnabled) return;

  sounds.music.currentTime = 0;
  sounds.music.play().catch(() => {});
}

function stopMusic() {
  sounds.music.pause();
  sounds.music.currentTime = 0;
}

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
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

root.appendChild(renderer.domElement);

// =============================================
// LIGHTING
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

const grid = new THREE.GridHelper(9, 18, 0x00dffb, 0x24345b);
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
} catch {}

bestEl.textContent = 'RECORDE: ' + best;

// =============================================
// OBSTACLES
// =============================================

function block(x, z) {
  const geo = Math.random() < 0.35
    ? new THREE.ConeGeometry(0.72, 1.5, 4)
    : new THREE.BoxGeometry(1.25, 1.35, 1.1);

  const material = mat(
    Math.random() < 0.5 ? 0xff287f : 0x8b4dff
  );

  const obstacle = new THREE.Mesh(geo, material);

  obstacle.position.set(x, 0.55, z);
  obstacle.castShadow = true;

  scene.add(obstacle);
  obstacles.push(obstacle);
}

// =============================================
// GEMS
// =============================================

function gem(x, z) {
  const material = mat(0xffd52a);

  const mesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.38),
    material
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
  for (const obstacle of obstacles) {
    scene.remove(obstacle);
    obstacle.geometry.dispose();
    obstacle.material.dispose();
  }

  for (const currentGem of gems) {
    scene.remove(currentGem);
    currentGem.geometry.dispose();
    currentGem.material.dispose();
  }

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
  stopMusic();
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
    } catch {}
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

  const nextLane = Math.max(0, Math.min(2, lane + direction));

  if (nextLane === lane) return;

  lane = nextLane;
  targetX = lanes[lane];
}

// =============================================
// TOUCH SWIPE
// =============================================

let startX = 0;
let startY = 0;

renderer.domElement.addEventListener('touchstart', event => {
  const touch = event.changedTouches[0];

  startX = touch.clientX;
  startY = touch.clientY;
}, { passive: true });

renderer.domElement.addEventListener('touchend', event => {
  const touch = event.changedTouches[0];

  const dx = touch.clientX - startX;
  const dy = touch.clientY - startY;

  if (Math.abs(dx) > 22 && Math.abs(dx) > Math.abs(dy)) {
    move(dx > 0 ? 1 : -1);
  }
}, { passive: true });

// =============================================
// KEYBOARD
// =============================================

addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') {
    move(-1);
  }

  if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') {
    move(1);
  }
});

// =============================================
// GAME LOOP
// =============================================

function animate(time) {
  requestAnimationFrame(animate);

  const dt = Math.min((time - last) / 1000, 0.04) || 0;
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

    // OBSTACLE SPAWNING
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

    // GEM SPAWNING
    gemSpawn -= dt;

    if (gemSpawn <= 0) {
      const selectedLane = Math.floor(Math.random() * 3);

      gem(lanes[selectedLane], -40);
      gemSpawn = 2.4 + Math.random() * 1.5;
    }

    // OBSTACLE UPDATE
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const obstacle = obstacles[i];

      obstacle.position.z += speed * dt;
      obstacle.rotation.y += dt * 0.8;

      const collision =
        Math.abs(obstacle.position.z - ball.position.z) < 0.8 &&
        Math.abs(obstacle.position.x - ball.position.x) < 0.9;

      if (collision) {
        end();
        break;
      }

      if (obstacle.position.z > 8) {
        scene.remove(obstacle);
        obstacle.geometry.dispose();
        obstacle.material.dispose();
        obstacles.splice(i, 1);
      }
    }

    // GEM UPDATE
    for (let i = gems.length - 1; i >= 0; i--) {
      const currentGem = gems[i];

      currentGem.position.z += speed * dt;
      currentGem.rotation.y += dt * 2;

      const collected =
        Math.abs(currentGem.position.z - ball.position.z) < 0.8 &&
        Math.abs(currentGem.position.x - ball.position.x) < 0.8;

      if (collected) {
        score += 25;
        playSound('gem');

        scene.remove(currentGem);
        currentGem.geometry.dispose();
        currentGem.material.dispose();

        gems.splice(i, 1);
        continue;
      }

      if (currentGem.position.z > 8) {
        scene.remove(currentGem);
        currentGem.geometry.dispose();
        currentGem.material.dispose();
        gems.splice(i, 1);
      }
    }

    // TRACK MOVEMENT
    grid.position.z = ((grid.position.z + speed * dt) % 5) - 35;
  }

  // CAMERA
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
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
});

// =============================================
// SERVICE WORKER
// =============================================

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker
    .register('./service-worker.js')
    .catch(error => console.warn('Service Worker:', error));
}
