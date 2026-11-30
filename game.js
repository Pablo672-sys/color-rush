
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// ==================== CENA ====================
const root = document.querySelector('#game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080b18);
scene.fog = new THREE.Fog(0x080b18, 18, 62);

const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .1, 120);
camera.position.set(0, 6.8, 10.5);
camera.lookAt(0, 0, -5);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
root.appendChild(renderer.domElement);

// ==================== ILUMINAÇÃO ====================
scene.add(new THREE.HemisphereLight(0x9ddfff, 0x17102f, 2));

const light = new THREE.DirectionalLight(0xffffff, 2.2);
light.position.set(-4, 9, 5);
light.castShadow = true;
scene.add(light);

const glow = new THREE.PointLight(0x00eaff, 22, 28);
glow.position.set(-5, 3, -8);
scene.add(glow);

const pinkLight = new THREE.PointLight(0xff2bd6, 18, 25);
pinkLight.position.set(5, 3, -15);
scene.add(pinkLight);

// ==================== MATERIAIS ====================
const mat = c => new THREE.MeshStandardMaterial({
  color: c,
  emissive: c,
  emissiveIntensity: .65,
  metalness: .35,
  roughness: .28
});

// ==================== PISTA ====================
const floor = new THREE.Mesh(
  new THREE.BoxGeometry(9, .5, 100),
  new THREE.MeshStandardMaterial({ color: 0x111a31, metalness: .55, roughness: .4 })
);
floor.position.set(0, -.48, -35);
scene.add(floor);

const grid = new THREE.GridHelper(9, 18, 0x00dffb, 0x24345b);
grid.position.set(0, -.21, -35);
grid.scale.set(1, 1, 11);
scene.add(grid);

for (const x of [-4.35, 4.35]) {
  const rail = new THREE.Mesh(new THREE.BoxGeometry(.12, .22, 100), mat(0x00dffb));
  rail.position.set(x, -.1, -35);
  scene.add(rail);
}

// ==================== JOGADOR ====================
const ball = new THREE.Mesh(
  new THREE.SphereGeometry(.48, 32, 24),
  new THREE.MeshStandardMaterial({
    color: 0x00eaff,
    emissive: 0x00bfff,
    emissiveIntensity: 1.3,
    metalness: .4,
    roughness: .18
  })
);
ball.position.set(0, .45, 2);
scene.add(ball);

const halo = new THREE.Mesh(new THREE.TorusGeometry(.65, .035, 8, 48), mat(0x00f5ff));
halo.rotation.x = Math.PI / 2;
halo.position.y = .08;
scene.add(halo);

// ==================== SISTEMA DE SOM ====================
let audioContext = null;
let masterGain = null;
let musicGain = null;
let musicTimer = null;
let musicStep = 0;
let soundEnabled = true;
let musicEnabled = true;
let soundVolume = 0.65;
let musicVolume = 0.22;

function initAudio() {
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    audioContext = new AudioContextClass();

    masterGain = audioContext.createGain();
    masterGain.gain.value = soundVolume;
    masterGain.connect(audioContext.destination);

    musicGain = audioContext.createGain();
    musicGain.gain.value = musicEnabled ? musicVolume : 0;
    musicGain.connect(masterGain);
  }

  if (audioContext.state === 'suspended') {
    audioContext.resume();
  }
}

function tone(frequency, duration, type = 'sine', volume = .2, destination = masterGain, slide = 0) {
  if (!audioContext || !destination) return;

  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, audioContext.currentTime);

  if (slide) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, frequency + slide),
      audioContext.currentTime + duration
    );
  }

  gain.gain.setValueAtTime(.001, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(Math.max(.001, volume), audioContext.currentTime + .015);
  gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);

  osc.connect(gain);
  gain.connect(destination);

  osc.start();
  osc.stop(audioContext.currentTime + duration + .03);
}

function collectSound() {
  if (!soundEnabled) return;
  tone(660, .12, 'sine', .22);
  setTimeout(() => tone(990, .18, 'sine', .18), 65);
  setTimeout(() => tone(1320, .22, 'sine', .13), 115);
}

function crashSound() {
  if (!soundEnabled) return;
  tone(180, .35, 'sawtooth', .3, masterGain, -130);
  tone(90, .4, 'triangle', .25);
}

function startSound() {
  if (!soundEnabled) return;
  tone(440, .12, 'sine', .2);
  setTimeout(() => tone(660, .14, 'sine', .2), 110);
  setTimeout(() => tone(880, .22, 'sine', .2), 220);
}

function buttonSound() {
  if (!soundEnabled) return;
  tone(520, .07, 'sine', .12);
}

function startMusic() {
  if (!audioContext || !musicEnabled || musicTimer) return;

  const notes = [
    130.81, 164.81, 196, 164.81,
    146.83, 174.61, 220, 174.61,
    130.81, 164.81, 196, 261.63,
    146.83, 174.61, 220, 196
  ];

  musicStep = 0;

  musicTimer = setInterval(() => {
    if (!running || !musicEnabled || !audioContext) return;

    const note = notes[musicStep % notes.length];

    tone(note, .20, 'triangle', .13, musicGain);
    tone(note * 2, .09, 'sine', .045, musicGain);

    if (musicStep % 4 === 0) {
      tone(65.41, .13, 'sine', .15, musicGain);
    }

    musicStep++;
  }, 210);
}

function stopMusic() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}

function updateAudioControls() {
  if (masterGain) masterGain.gain.value = soundEnabled ? soundVolume : 0;
  if (musicGain) musicGain.gain.value = musicEnabled ? musicVolume : 0;
}

function createAudioPanel() {
  const panel = document.createElement('div');

  panel.id = 'audioPanel';
  panel.innerHTML = `
    <button id="audioToggle" type="button">🔊 SOM</button>
    <button id="musicToggle" type="button">🎵 MÚSICA</button>
  `;

  Object.assign(panel.style, {
    position: 'fixed',
    top: '12px',
    right: '12px',
    zIndex: '100',
    display: 'flex',
    gap: '7px'
  });

  panel.querySelectorAll('button').forEach(button => {
    Object.assign(button.style, {
      border: '1px solid #00eaff',
      background: 'rgba(8,11,24,.88)',
      color: 'white',
      borderRadius: '12px',
      padding: '10px 12px',
      fontWeight: 'bold',
      fontSize: '11px',
      cursor: 'pointer'
    });
  });

  root.appendChild(panel);

  document.querySelector('#audioToggle').onclick = () => {
    soundEnabled = !soundEnabled;
    initAudio();
    updateAudioControls();
    document.querySelector('#audioToggle').textContent = soundEnabled ? '🔊 SOM' : '🔇 SOM';
  };

  document.querySelector('#musicToggle').onclick = () => {
    musicEnabled = !musicEnabled;
    initAudio();
    updateAudioControls();

    document.querySelector('#musicToggle').textContent = musicEnabled ? '🎵 MÚSICA' : '🎵 MUDO';

    if (musicEnabled && running) startMusic();
    else stopMusic();
  };
}

createAudioPanel();

// ==================== JOGO ====================
const lanes = [-2.65, 0, 2.65];

let lane = 1;
let targetX = 0;
let obstacles = [];
let gems = [];
let running = false;
let score = 0;
let best = Number(localStorage.getItem('crBest') || 0);
let speed = 15;
let spawn = 0;
let gemSpawn = 0;
let last = 0;

const scoreEl = document.querySelector('#score');
const bestEl = document.querySelector('#best');

bestEl.textContent = 'RECORDE: ' + best;

function block(x, z) {
  const geo = Math.random() < .35
    ? new THREE.ConeGeometry(.72, 1.5, 4)
    : new THREE.BoxGeometry(1.25, 1.35, 1.1);

  const m = new THREE.Mesh(geo, mat(Math.random() < .5 ? 0xff287f : 0x8b4dff));
  m.position.set(x, .55, z);
  scene.add(m);
  obstacles.push(m);
}

function gem(x, z) {
  const m = new THREE.Mesh(new THREE.OctahedronGeometry(.38), mat(0xffd52a));
  m.position.set(x, .65, z);
  scene.add(m);
  gems.push(m);
}

function reset() {
  obstacles.forEach(o => scene.remove(o));
  gems.forEach(g => scene.remove(g));

  obstacles = [];
  gems = [];
  lane = 1;
  targetX = 0;
  ball.position.x = 0;
  score = 0;
  speed = 15;
  spawn = .7;
  gemSpawn = 1.4;
  scoreEl.textContent = '0';
}

function start() {
  initAudio();
  buttonSound();
  stopMusic();
  reset();

  running = true;

  document.querySelector('#menu').classList.add('hidden');
  document.querySelector('#over').classList.add('hidden');

  startSound();
  startMusic();
}

function end() {
  if (!running) return;

  running = false;
  stopMusic();
  crashSound();

  if (score > best) {
    best = score;
    localStorage.setItem('crBest', best);
  }

  bestEl.textContent = 'RECORDE: ' + best;
  document.querySelector('#finalScore').textContent = Math.floor(score);
  document.querySelector('#recordMsg').textContent =
    score >= best ? 'NOVO RECORDE!' : 'SEU RECORDE: ' + best;

  document.querySelector('#over').classList.remove('hidden');
}

document.querySelector('#play').onclick = start;
document.querySelector('#again').onclick = start;

document.querySelector('#home').onclick = () => {
  buttonSound();
  stopMusic();
  running = false;
  document.querySelector('#over').classList.add('hidden');
  document.querySelector('#menu').classList.remove('hidden');
};

// ==================== MOVIMENTO ====================
function move(d) {
  if (running) {
    lane = Math.max(0, Math.min(2, lane + d));
    targetX = lanes[lane];
  }
}

let sx = 0;

renderer.domElement.addEventListener('touchstart', e => {
  sx = e.touches[0].clientX;
}, { passive: true });

renderer.domElement.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - sx;
  if (Math.abs(dx) > 22) move(dx > 0 ? 1 : -1);
}, { passive: true });

addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft' || e.key === 'a') move(-1);
  if (e.key === 'ArrowRight' || e.key === 'd') move(1);
});

let down = false;

renderer.domElement.addEventListener('pointerdown', e => {
  down = true;
  sx = e.clientX;
});

renderer.domElement.addEventListener('pointerup', e => {
  if (down && Math.abs(e.clientX - sx) > 25) {
    move(e.clientX > sx ? 1 : -1);
  }
  down = false;
});

// ==================== ANIMAÇÃO ====================
function animate(t) {
  requestAnimationFrame(animate);

  const dt = Math.min((t - last) / 1000, .04) || 0;
  last = t;

  if (running) {
    score += dt * 10;
    speed = Math.min(27, 15 + score / 180);
    scoreEl.textContent = Math.floor(score);

    ball.position.x += (targetX - ball.position.x) * Math.min(1, dt * 12);
    ball.rotation.z += (targetX - ball.position.x) * dt * 1.8;
    ball.rotation.x -= dt * speed * 1.4;

    halo.position.x = ball.position.x;
    halo.rotation.z += dt * 1.4;

    spawn -= dt;

    if (spawn <= 0) {
      const used = [];

      for (let i = 0, n = Math.random() < .22 ? 2 : 1; i < n; i++) {
        const l = Math.floor(Math.random() * 3);

        if (!used.includes(l)) {
          block(lanes[l], -42);
          used.push(l);
        }
      }

      spawn = Math.max(.48, 1.05 - (speed - 15) * .025);
    }

    gemSpawn -= dt;

    if (gemSpawn <= 0) {
      gem(lanes[Math.floor(Math.random() * 3)], -40);
      gemSpawn = 2.4 + Math.random() * 1.5;
    }

    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];

      o.position.z += speed * dt;
      o.rotation.y += dt * .8;

      if (
        Math.abs(o.position.z - ball.position.z) < .8 &&
        Math.abs(o.position.x - ball.position.x) < .9
      ) {
        end();
        break;
      }

      if (o.position.z > 8) {
        scene.remove(o);
        obstacles.splice(i, 1);
      }
    }

    for (let i = gems.length - 1; i >= 0; i--) {
      const g = gems[i];

      g.position.z += speed * dt;
      g.rotation.y += dt * 2;

      if (
        Math.abs(g.position.z - ball.position.z) < .8 &&
        Math.abs(g.position.x - ball.position.x) < .8
      ) {
        score += 25;
        collectSound();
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

  camera.position.x += (ball.position.x * .12 - camera.position.x) * dt * 2;
  camera.lookAt(ball.position.x * .1, 0, -5);

  renderer.render(scene, camera);
}

requestAnimationFrame(animate);

// ==================== REDIMENSIONAMENTO ====================
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// ==================== SERVICE WORKER ====================
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./service-worker.js').catch(() => {});
}
