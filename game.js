
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// ======================================================
// COLOR RUSH 2.0
// JOGO 3D + SISTEMA DE ÁUDIO
// ======================================================

// ==================== CENA ====================

const root = document.querySelector('#game');
const scene = new THREE.Scene();

scene.background = new THREE.Color(0x080b18);
scene.fog = new THREE.Fog(0x080b18, 18, 62);

const camera = new THREE.PerspectiveCamera(
  62, innerWidth / innerHeight, .1, 120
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

// ==================== LUZES ====================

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

const mat = color => new THREE.MeshStandardMaterial({
  color,
  emissive: color,
  emissiveIntensity: .65,
  metalness: .35,
  roughness: .28
});

// ==================== PISTA ====================

const floor = new THREE.Mesh(
  new THREE.BoxGeometry(9, .5, 100),
  new THREE.MeshStandardMaterial({
    color: 0x111a31,
    metalness: .55,
    roughness: .4
  })
);

floor.position.set(0, -.48, -35);
scene.add(floor);

const grid = new THREE.GridHelper(
  9, 18, 0x00dffb, 0x24345b
);

grid.position.set(0, -.21, -35);
grid.scale.set(1, 1, 11);
scene.add(grid);

for (const x of [-4.35, 4.35]) {
  const rail = new THREE.Mesh(
    new THREE.BoxGeometry(.12, .22, 100),
    mat(0x00dffb)
  );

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

const halo = new THREE.Mesh(
  new THREE.TorusGeometry(.65, .035, 8, 48),
  mat(0x00f5ff)
);

halo.rotation.x = Math.PI / 2;
halo.position.y = .08;
scene.add(halo);

// ==================== SISTEMA DE ÁUDIO ====================

let audioContext = null;
let masterGain = null;
let musicGain = null;

let musicTimer = null;
let musicStep = 0;

let soundEnabled = true;
let musicEnabled = true;

const soundVolume = .7;
const musicVolume = .24;

function initAudio() {
  try {
    if (!audioContext) {
      const AudioClass =
        window.AudioContext || window.webkitAudioContext;

      if (!AudioClass) {
        console.error('Web Audio não suportado.');
        return false;
      }

      audioContext = new AudioClass();

      masterGain = audioContext.createGain();
      masterGain.gain.value = soundEnabled ? soundVolume : 0;
      masterGain.connect(audioContext.destination);

      musicGain = audioContext.createGain();
      musicGain.gain.value = musicEnabled ? musicVolume : 0;
      musicGain.connect(masterGain);
    }

    if (audioContext.state !== 'running') {
      audioContext.resume();
    }

    return true;

  } catch (error) {
    console.error('Erro ao iniciar áudio:', error);
    return false;
  }
}

function playTone(
  frequency,
  duration,
  type = 'sine',
  volume = .2,
  destination = masterGain,
  slide = 0
) {
  if (!audioContext || !destination) return;

  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  const now = audioContext.currentTime;

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);

  if (slide !== 0) {
    oscillator.frequency.exponentialRampToValueAtTime(
      Math.max(20, frequency + slide),
      now + duration
    );
  }

  gain.gain.setValueAtTime(.001, now);

  gain.gain.exponentialRampToValueAtTime(
    Math.max(.001, volume),
    now + .015
  );

  gain.gain.exponentialRampToValueAtTime(
    .001,
    now + duration
  );

  oscillator.connect(gain);
  gain.connect(destination);

  oscillator.start(now);
  oscillator.stop(now + duration + .04);
}

// Som de coleta
function collectSound() {
  if (!soundEnabled || !initAudio()) return;

  playTone(660, .12, 'sine', .25);

  setTimeout(() => {
    playTone(990, .15, 'sine', .20);
  }, 65);

  setTimeout(() => {
    playTone(1320, .20, 'sine', .15);
  }, 120);
}

// Som de colisão
function crashSound() {
  if (!soundEnabled || !initAudio()) return;

  playTone(180, .35, 'sawtooth', .35, masterGain, -130);
  playTone(75, .4, 'triangle', .25);
}

// Som de início
function startSound() {
  if (!soundEnabled || !initAudio()) return;

  playTone(440, .13, 'sine', .22);

  setTimeout(() => {
    playTone(660, .15, 'sine', .22);
  }, 120);

  setTimeout(() => {
    playTone(880, .22, 'sine', .22);
  }, 240);
}

// Música eletrônica original sintetizada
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
    if (!running || !musicEnabled) return;

    const note = notes[musicStep % notes.length];

    playTone(note, .19, 'triangle', .15, musicGain);
    playTone(note * 2, .08, 'sine', .055, musicGain);

    if (musicStep % 4 === 0) {
      playTone(65.41, .14, 'sine', .16, musicGain);
    }

    musicStep++;
  }, 210);
}

function stopMusic() {
  if (musicTimer !== null) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}

function updateAudio() {
  if (masterGain) {
    masterGain.gain.setTargetAtTime(
      soundEnabled ? soundVolume : 0,
      audioContext.currentTime,
      .03
    );
  }

  if (musicGain) {
    musicGain.gain.setTargetAtTime(
      musicEnabled ? musicVolume : 0,
      audioContext.currentTime,
      .03
    );
  }

  if (musicEnabled && running) {
    startMusic();
  } else {
    stopMusic();
  }
}

// ==================== CONTROLES DE ÁUDIO ====================

function createAudioControls() {
  const panel = document.createElement('div');

  panel.id = 'audioPanel';

  panel.innerHTML = `
    <button id="soundButton">🔊 SOM</button>
    <button id="musicButton">🎵 MÚSICA</button>
  `;

  Object.assign(panel.style, {
    position: 'fixed',
    top: '12px',
    right: '12px',
    zIndex: '9999',
    display: 'flex',
    gap: '7px'
  });

  panel.querySelectorAll('button').forEach(button => {
    Object.assign(button.style, {
      border: '1px solid #00eaff',
      background: 'rgba(8,11,24,.92)',
      color: 'white',
      borderRadius: '12px',
      padding: '10px 12px',
      fontWeight: 'bold',
      fontSize: '11px',
      cursor: 'pointer'
    });
  });

  root.appendChild(panel);

  document.querySelector('#soundButton').onclick = () => {
    initAudio();

    soundEnabled = !soundEnabled;

    updateAudio();

    document.querySelector('#soundButton').textContent =
      soundEnabled ? '🔊 SOM' : '🔇 SOM';
  };

  document.querySelector('#musicButton').onclick = () => {
    initAudio();

    musicEnabled = !musicEnabled;

    updateAudio();

    document.querySelector('#musicButton').textContent =
      musicEnabled ? '🎵 MÚSICA' : '🎵 MUDO';
  };
}

createAudioControls();

// ==================== ELEMENTOS DO JOGO ====================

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

// ==================== OBSTÁCULOS ====================

function block(x, z) {
  const geometry = Math.random() < .35
    ? new THREE.ConeGeometry(.72, 1.5, 4)
    : new THREE.BoxGeometry(1.25, 1.35, 1.1);

  const obstacle = new THREE.Mesh(
    geometry,
    mat(Math.random() < .5 ? 0xff287f : 0x8b4dff)
  );

  obstacle.position.set(x, .55, z);

  scene.add(obstacle);
  obstacles.push(obstacle);
}

// ==================== GEMAS ====================

function gem(x, z) {
  const object = new THREE.Mesh(
    new THREE.OctahedronGeometry(.38),
    mat(0xffd52a)
  );

  object.position.set(x, .65, z);

  scene.add(object);
  gems.push(object);
}

// ==================== REINICIAR ====================

function reset() {
  obstacles.forEach(object => scene.remove(object));
  gems.forEach(object => scene.remove(object));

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

// ==================== INICIAR ====================

function start() {
  initAudio();

  reset();

  running = true;

  document.querySelector('#menu').classList.add('hidden');
  document.querySelector('#over').classList.add('hidden');

  if (audioContext) {
    audioContext.resume().then(() => {
      startSound();
      if (musicEnabled) startMusic();
    }).catch(error => {
      console.error('Não foi possível iniciar áudio:', error);
    });
  }
}

// ==================== FIM DE JOGO ====================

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

  document.querySelector('#finalScore').textContent =
    Math.floor(score);

  document.querySelector('#recordMsg').textContent =
    score >= best ? 'NOVO RECORDE!' : 'SEU RECORDE: ' + best;

  document.querySelector('#over').classList.remove('hidden');
}

// ==================== BOTÕES ====================

document.querySelector('#play').onclick = start;
document.querySelector('#again').onclick = start;

document.querySelector('#home').onclick = () => {
  stopMusic();

  running = false;

  document.querySelector('#over').classList.add('hidden');
  document.querySelector('#menu').classList.remove('hidden');
};

// ==================== MOVIMENTO ====================

function move(direction) {
  if (!running) return;

  lane = Math.max(0, Math.min(2, lane + direction));
  targetX = lanes[lane];
}

let sx = 0;

renderer.domElement.addEventListener('touchstart', event => {
  sx = event.touches[0].clientX;
}, { passive: true });

renderer.domElement.addEventListener('touchend', event => {
  const dx = event.changedTouches[0].clientX - sx;

  if (Math.abs(dx) > 22) {
    move(dx > 0 ? 1 : -1);
  }
}, { passive: true });

addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'a') move(-1);
  if (event.key === 'ArrowRight' || event.key === 'd') move(1);
});

// ==================== ANIMAÇÃO ====================

let down = false;

renderer.domElement.addEventListener('pointerdown', event => {
  down = true;
  sx = event.clientX;
});

renderer.domElement.addEventListener('pointerup', event => {
  if (down && Math.abs(event.clientX - sx) > 25) {
    move(event.clientX > sx ? 1 : -1);
  }

  down = false;
});

// ==================== LOOP PRINCIPAL ====================

function animate(time) {
  requestAnimationFrame(animate);

  const dt = Math.min((time - last) / 1000, .04) || 0;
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

    // Criar obstáculos
    spawn -= dt;

    if (spawn <= 0) {
      const used = [];

      for (let i = 0, count = Math.random() < .22 ? 2 : 1; i < count; i++) {
        const selectedLane = Math.floor(Math.random() * 3);

        if (!used.includes(selectedLane)) {
          block(lanes[selectedLane], -42);
          used.push(selectedLane);
        }
      }

      spawn = Math.max(.48, 1.05 - (speed - 15) * .025);
    }

    // Criar gemas
    gemSpawn -= dt;

    if (gemSpawn <= 0) {
      gem(lanes[Math.floor(Math.random() * 3)], -40);
      gemSpawn = 2.4 + Math.random() * 1.5;
    }

    // Atualizar obstáculos
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const obstacle = obstacles[i];

      obstacle.position.z += speed * dt;
      obstacle.rotation.y += dt * .8;

      if (
        Math.abs(obstacle.position.z - ball.position.z) < .8 &&
        Math.abs(obstacle.position.x - ball.position.x) < .9
      ) {
        end();
        break;
      }

      if (obstacle.position.z > 8) {
        scene.remove(obstacle);
        obstacles.splice(i, 1);
      }
    }

    // Atualizar gemas
    for (let i = gems.length - 1; i >= 0; i--) {
      const object = gems[i];

      object.position.z += speed * dt;
      object.rotation.y += dt * 2;

      if (
        Math.abs(object.position.z - ball.position.z) < .8 &&
        Math.abs(object.position.x - ball.position.x) < .8
      ) {
        score += 25;

        collectSound();

        scene.remove(object);
        gems.splice(i, 1);

        continue;
      }

      if (object.position.z > 8) {
        scene.remove(object);
        gems.splice(i, 1);
      }
    }

    grid.position.z =
      ((grid.position.z + speed * dt) % 5) - 35;
  }

  camera.position.x +=
    (ball.position.x * .12 - camera.position.x) * dt * 2;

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
  navigator.serviceWorker.register('./service-worker.js')
    .catch(error => console.error('Service Worker:', error));
}
