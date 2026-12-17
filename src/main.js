import * as THREE from "three";
import { sfx } from "./audio.js";
import {
  LEVEL1,
  generateLevel1,
  generateExtraQuestion,
  questionKey,
  mulberry32,
} from "./questions.js";

const TOTAL = LEVEL1.totalGates;
const TIMER_SECONDS = LEVEL1.timer;
const FIRST_GATE_Z = 12;
const GATE_SPACING = 12;
const STOP_OFFSET = 3.6;
const RUN_SPEED = 8;
const PASS_SPEED = 9;
const VISUAL_CROWD_MAX = 40;
const MAX_CROWD_SIZE = 40;
const START_CROWD = 10;

// ---------- DOM ----------
const $ = (id) => document.getElementById(id);
const canvas = $("game");
const hud = $("hud");
const hudGate = $("hud-gate");
const hudCrowd = $("hud-crowd");
const hudCoins = $("hud-coins");
const voiceBtn = $("voice-btn");
const startScreen = $("start-screen");
const startBtn = $("start-btn");
const questionOverlay = $("question-overlay");
const timerEl = $("timer");
const timerNum = $("timer-num");
const timerFill = $("timer-fill");
const qProgress = $("q-progress");
const questionHi = $("question-hi");
const questionEn = $("question-en");
const visualEl = $("visual");
const optionsEl = $("options");
const feedbackEl = $("feedback");
const choiceOverlay = $("choice-overlay");
const choiceLeft = $("choice-left");
const choiceRight = $("choice-right");
const resultOverlay = $("result-overlay");
const resultStars = $("result-stars");
const resultAccuracy = $("result-accuracy");
const resultGates = $("result-gates");
const resultCoins = $("result-coins");
const replayBtn = $("replay-btn");
const fxLayer = $("fx");
const hudStreak = $("hud-streak");
const resultStreak = $("result-streak");

// ---------- Renderer / Scene ----------
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance",
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8fd3ff);
scene.fog = new THREE.Fog(0xbfe8ff, 55, 145);

const camera = new THREE.PerspectiveCamera(
  58,
  window.innerWidth / Math.max(1, window.innerHeight),
  0.1,
  500
);

scene.add(new THREE.HemisphereLight(0xffffff, 0x4a7a3a, 1.25));
const sun = new THREE.DirectionalLight(0xfff3d1, 1.5);
sun.position.set(-10, 20, -8);
scene.add(sun);

// Ground + road
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(140, 1400),
  new THREE.MeshLambertMaterial({ color: 0x6fc24a })
);
ground.rotation.x = -Math.PI / 2;
ground.position.set(0, -0.03, 520);
scene.add(ground);

const road = new THREE.Mesh(
  new THREE.PlaneGeometry(6.6, 1400),
  new THREE.MeshLambertMaterial({ color: 0xd9b382 })
);
road.rotation.x = -Math.PI / 2;
road.position.set(0, 0, 520);
scene.add(road);

// Road edge lines
const edgeMat = new THREE.MeshBasicMaterial({ color: 0xf5e6c8 });
const edgeGeo = new THREE.PlaneGeometry(0.16, 1400);
for (const x of [-3.2, 3.2]) {
  const edge = new THREE.Mesh(edgeGeo, edgeMat);
  edge.rotation.x = -Math.PI / 2;
  edge.position.set(x, 0.012, 520);
  scene.add(edge);
}

// Road dashes (only along the play path)
const dashGeo = new THREE.PlaneGeometry(0.18, 2.4);
const dashMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const dashCount = Math.floor(540 / 8);
const dashes = new THREE.InstancedMesh(dashGeo, dashMat, dashCount);
const dummy = new THREE.Object3D();
for (let i = 0; i < dashCount; i++) {
  dummy.position.set(0, 0.014, i * 8 + 2);
  dummy.rotation.x = -Math.PI / 2;
  dummy.updateMatrix();
  dashes.setMatrixAt(i, dummy.matrix);
}
scene.add(dashes);

// Mango trees on both sides (Mango Village theme)
const treeRng = mulberry32(777);
const trunkGeo = new THREE.CylinderGeometry(0.22, 0.3, 2.2, 6);
const canopyGeo = new THREE.SphereGeometry(1.5, 8, 6);
const trunkMat = new THREE.MeshLambertMaterial({ color: 0x8b5a2b });
const canopyMats = [
  new THREE.MeshLambertMaterial({ color: 0x2e9e4f }),
  new THREE.MeshLambertMaterial({ color: 0x3fb95f }),
  new THREE.MeshLambertMaterial({ color: 0x4fbf4a }),
];
const mangoMat = new THREE.MeshLambertMaterial({ color: 0xffb703 });
const mangoGeo = new THREE.SphereGeometry(0.16, 6, 5);

for (let i = 0; i < 44; i++) {
  const side = i % 2 === 0 ? -1 : 1;
  const z = -6 + Math.floor(i / 2) * 24 + treeRng() * 6;
  const dist = 6.5 + treeRng() * 7;
  const scale = 0.8 + treeRng() * 0.7;
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = 1.1;
  const canopy = new THREE.Mesh(canopyGeo, canopyMats[i % canopyMats.length]);
  canopy.position.y = 2.9;
  canopy.scale.set(1, 0.85, 1);
  tree.add(trunk, canopy);
  for (let m = 0; m < 4; m++) {
    const mango = new THREE.Mesh(mangoGeo, mangoMat);
    const a = treeRng() * Math.PI * 2;
    const r = 1.15 + treeRng() * 0.25;
    mango.position.set(Math.cos(a) * r, 2.6 + treeRng() * 0.7, Math.sin(a) * r);
    tree.add(mango);
  }
  tree.position.set(side * dist, 0, z);
  tree.scale.setScalar(scale);
  scene.add(tree);
}

// Gates
const gates = [];
const gateColors = [0xffb703, 0x38bdf8, 0xfb7185, 0x8b5cf6];
const postGeo = new THREE.BoxGeometry(0.3, 3.5, 0.3);
const beamGeo = new THREE.BoxGeometry(6.2, 0.34, 0.34);
const barrierGeo = new THREE.PlaneGeometry(5.6, 3.15);

for (let i = 0; i < TOTAL; i++) {
  const z = FIRST_GATE_Z + i * GATE_SPACING;
  const g = new THREE.Group();
  g.position.set(0, 0, z);
  const mat = new THREE.MeshLambertMaterial({ color: gateColors[i % gateColors.length] });
  const leftPost = new THREE.Mesh(postGeo, mat);
  leftPost.position.set(-2.95, 1.75, 0);
  const rightPost = new THREE.Mesh(postGeo, mat);
  rightPost.position.set(2.95, 1.75, 0);
  const beam = new THREE.Mesh(beamGeo, mat);
  beam.position.set(0, 3.5, 0);
  const barrierMat = new THREE.MeshBasicMaterial({
    color: 0x7bdff2,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const barrier = new THREE.Mesh(barrierGeo, barrierMat);
  barrier.position.set(0, 1.68, 0);
  g.add(leftPost, rightPost, beam, barrier);
  scene.add(g);
  gates.push({ group: g, barrier, z, open: false });
}

// Crowd
const crowd = new THREE.Group();
scene.add(crowd);

const memberBodyGeo = new THREE.CapsuleGeometry(0.2, 0.42, 3, 8);
const memberHeadGeo = new THREE.SphereGeometry(0.17, 10, 8);
const skinMats = [0xf1c27d, 0xd9a066, 0xc68642, 0x8d5524].map(
  (c) => new THREE.MeshLambertMaterial({ color: c })
);
const shirtMats = [0xef476f, 0xffd166, 0x06d6a0, 0x118ab2, 0xf78c6b, 0x8338ec, 0x2ec4b6].map(
  (c) => new THREE.MeshLambertMaterial({ color: c })
);

function makeMember(i) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(memberBodyGeo, shirtMats[i % shirtMats.length]);
  body.position.y = 0.55;
  const head = new THREE.Mesh(memberHeadGeo, skinMats[i % skinMats.length]);
  head.position.y = 0.99;
  g.add(body, head);
  g.userData.phase = i * 1.7;
  return g;
}

function layoutMember(g, index) {
  const col = index % 5;
  const row = Math.floor(index / 5);
  g.position.x = (col - 2) * 0.52;
  g.position.z = row * 0.5;
}

function setCrowdSize(size) {
  const visible = Math.min(size, VISUAL_CROWD_MAX);
  while (crowd.children.length < visible) {
    const i = crowd.children.length;
    const m = makeMember(i);
    layoutMember(m, i);
    crowd.add(m);
  }
  while (crowd.children.length > visible) {
    crowd.remove(crowd.children[crowd.children.length - 1]);
  }
}

// ---------- State ----------
const state = {
  phase: "start", // start | run | question | opening | choice | passing | done
  gateIndex: 0,
  crowdSize: START_CROWD,
  firstTryCorrect: 0,
  attemptsThisGate: 0,
  coins: 0,
  question: null,
  timerEnd: 0,
  timerLeft: TIMER_SECONDS,
  timerHandle: null,
  voiceOn: true,
  busy: false,
  choices: null,
  passSide: 0,
  passTargetZ: 0,
  levelQuestions: [],
  usedKeys: new Set(),
  extraSeq: 0,
  extraRng: mulberry32(99173),
  elapsed: 0,
  streak: 0,
  bestStreak: 0,
  cheer: 0,
  shake: 0,
  lastTickSec: Infinity,
};

const CONFETTI_COLORS = ["#ffb703", "#fb7185", "#38bdf8", "#22c55e", "#a855f7", "#f97316", "#facc15"];

function burstConfetti(count = 40) {
  if (!fxLayer) return;
  for (let i = 0; i < count; i++) {
    const p = document.createElement("span");
    p.className = "confetti";
    p.style.left = `${Math.random() * 100}%`;
    p.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    p.style.animationDuration = `${1.1 + Math.random() * 1.1}s`;
    p.style.animationDelay = `${Math.random() * 0.25}s`;
    p.style.setProperty("--rot", `${Math.random() * 720 - 360}deg`);
    p.style.width = `${6 + Math.random() * 8}px`;
    p.style.height = `${10 + Math.random() * 10}px`;
    p.addEventListener("animationend", () => p.remove());
    fxLayer.appendChild(p);
  }
}

// ---------- Helpers ----------
function stopTimer() {
  if (state.timerHandle) {
    clearInterval(state.timerHandle);
    state.timerHandle = null;
  }
}

function updateTimerUI() {
  const left = Math.max(0, state.timerLeft);
  const secs = Math.ceil(left);
  timerNum.textContent = String(secs);
  const pct = (left / TIMER_SECONDS) * 100;
  timerFill.style.width = `${pct}%`;
  const low = left <= 5;
  timerEl.classList.toggle("low", low);
  timerFill.classList.toggle("low", low);
}

function startTimer() {
  stopTimer();
  state.timerLeft = TIMER_SECONDS;
  state.lastTickSec = Infinity;
  state.timerEnd = performance.now() + TIMER_SECONDS * 1000;
  updateTimerUI();
  state.timerHandle = setInterval(() => {
    if (state.phase !== "question") return;
    state.timerLeft = Math.max(0, (state.timerEnd - performance.now()) / 1000);
    updateTimerUI();
    const sec = Math.ceil(state.timerLeft);
    if (state.timerLeft > 0 && state.timerLeft <= 5 && sec !== state.lastTickSec) {
      state.lastTickSec = sec;
      sfx.tick();
    }
    if (state.timerLeft <= 0) {
      stopTimer();
      handleTimeout();
    }
  }, 100);
}

function speak(text) {
  if (!state.voiceOn || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "hi-IN";
    u.rate = 0.88;
    u.pitch = 1.05;
    window.speechSynthesis.speak(u);
  } catch {
    // TTS is optional.
  }
}

function stopSpeaking() {
  try {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

function updateHUD() {
  hudGate.textContent = `Gate ${Math.min(state.gateIndex + 1, TOTAL)}/${TOTAL}`;
  hudCrowd.textContent = `👥 ${state.crowdSize}`;
  hudCoins.textContent = `🪙 ${state.coins}`;
  voiceBtn.textContent = state.voiceOn ? "🔊" : "🔇";
  if (hudStreak) {
    hudStreak.textContent = `🔥 ${state.streak}`;
    hudStreak.classList.toggle("hidden", state.streak < 2);
  }
}

function setOptionsDisabled(disabled) {
  for (const b of optionsEl.querySelectorAll("button")) b.disabled = disabled;
}

// ---------- Game flow ----------
function resetGame() {
  stopTimer();
  stopSpeaking();
  state.phase = "start";
  state.gateIndex = 0;
  state.crowdSize = START_CROWD;
  state.firstTryCorrect = 0;
  state.attemptsThisGate = 0;
  state.coins = 0;
  state.question = null;
  state.busy = false;
  state.choices = null;
  state.elapsed = 0;
  state.streak = 0;
  state.bestStreak = 0;
  state.cheer = 0;
  state.shake = 0;
  state.lastTickSec = Infinity;
  state.extraSeq = 0;
  state.extraRng = mulberry32(99173 + Date.now() % 1000);

  state.levelQuestions = generateLevel1();
  state.usedKeys = new Set(state.levelQuestions.map(questionKey));

  crowd.position.set(0, 0, 0);
  setCrowdSize(state.crowdSize);
  for (const gate of gates) {
    gate.open = false;
    gate.barrier.position.y = 1.68;
    gate.barrier.material.opacity = 0.55;
  }

  questionOverlay.classList.add("hidden");
  choiceOverlay.classList.add("hidden");
  resultOverlay.classList.add("hidden");
  feedbackEl.textContent = "";
  optionsEl.innerHTML = "";
  updateHUD();
}

function startGame() {
  sfx.init();
  resetGame();
  startScreen.classList.add("hidden");
  hud.classList.remove("hidden");
  state.phase = "run";
  updateHUD();
}

function showQuestionForGate() {
  const q = state.levelQuestions[state.gateIndex];
  state.question = q;
  state.attemptsThisGate = 0;
  state.busy = false;
  state.phase = "question";
  displayQuestion(q);
}

function displayQuestion(q) {
  feedbackEl.textContent = "";
  feedbackEl.className = "feedback";
  qProgress.textContent = `Gate ${state.gateIndex + 1} / ${TOTAL}`;
  questionHi.textContent = q.question_hi;
  questionEn.textContent = q.question_en;

  visualEl.innerHTML = "";
  q.visual.items.forEach((emoji, i) => {
    const span = document.createElement("span");
    span.textContent = emoji;
    span.style.animationDelay = `${Math.min(i * 0.04, 0.4)}s`;
    visualEl.appendChild(span);
  });

  optionsEl.innerHTML = "";
  q.options.forEach((opt) => {
    const btn = document.createElement("button");
    btn.className = "option-btn";
    btn.type = "button";
    btn.textContent = String(opt);
    btn.addEventListener("click", () => handleAnswer(opt, btn));
    optionsEl.appendChild(btn);
  });

  questionOverlay.classList.remove("hidden");
  updateTimerUI();
  startTimer();
  sfx.pop();
  speak(q.question_hi);
}

function handleAnswer(value, btn) {
  if (state.busy || state.phase !== "question") return;
  const q = state.question;
  if (!q) return;

  if (value === q.answer) {
    stopTimer();
    state.busy = true;
    setOptionsDisabled(true);
    btn.classList.add("correct");
    if (state.attemptsThisGate === 0) {
      state.firstTryCorrect++;
      state.streak++;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
    }
    const bonus = state.streak >= 2 ? Math.min(state.streak - 1, 5) : 0;
    state.coins += 5 + bonus;
    state.cheer = 1.0;
    updateHUD();
    sfx.correct();
    if (bonus > 0) {
      sfx.streak();
      feedbackEl.textContent = `🔥 ${state.streak} lagatar sahi! +${5 + bonus} coins`;
    } else {
      feedbackEl.textContent = "Sahi jawab! Gate khul raha hai 🎉";
    }
    feedbackEl.className = "feedback good";
    stopSpeaking();
    setTimeout(openGate, 650);
  } else {
    stopTimer();
    state.busy = true;
    setOptionsDisabled(true);
    btn.classList.add("wrong");
    state.attemptsThisGate++;
    state.streak = 0;
    updateHUD();
    sfx.wrong();
    feedbackEl.textContent = "Oops! Galat jawab. Naya sawaal aa raha hai...";
    feedbackEl.className = "feedback bad";
    stopSpeaking();
    setTimeout(nextQuestionAfterMiss, 850);
  }
}

function handleTimeout() {
  if (state.busy || state.phase !== "question") return;
  state.busy = true;
  state.attemptsThisGate++;
  state.streak = 0;
  updateHUD();
  sfx.wrong();
  setOptionsDisabled(true);
  feedbackEl.textContent = "Time up! Naya sawaal aa raha hai...";
  feedbackEl.className = "feedback bad";
  stopSpeaking();
  updateTimerUI();
  setTimeout(nextQuestionAfterMiss, 850);
}

function nextQuestionAfterMiss() {
  if (state.phase !== "question") return;
  state.extraSeq++;
  const q = generateExtraQuestion(
    state.extraRng,
    state.usedKeys,
    `${state.gateIndex}_${state.extraSeq}`
  );
  state.question = q;
  state.busy = false;
  displayQuestion(q);
}

function openGate() {
  questionOverlay.classList.add("hidden");
  const gate = gates[state.gateIndex];
  gate.open = true;
  state.phase = "opening";
  state.cheer = 1.3;
  state.shake = 0.22;
  sfx.gateOpen();
  burstConfetti(34);
  updateHUD();
  setTimeout(showChoice, 750);
}

function buildChoices(n) {
  const defs = [
    { label: "+1", apply: (v) => v + 1, valid: () => true },
    { label: "+2", apply: (v) => v + 2, valid: () => true },
    { label: "+3", apply: (v) => v + 3, valid: () => true },
    { label: "−1", apply: (v) => v - 1, valid: (v) => v - 1 >= 1 },
    { label: "−2", apply: (v) => v - 2, valid: (v) => v - 2 >= 1 },
    { label: "×2", apply: (v) => v * 2, valid: (v) => v * 2 <= MAX_CROWD_SIZE },
  ];
  const valid = defs
    .filter((d) => d.valid(n))
    .map((d) => ({ label: d.label, apply: d.apply, result: d.apply(n) }))
    .filter((d) => d.result >= 1 && d.result <= MAX_CROWD_SIZE);

  // Shuffle, prefer two different results.
  const pool = valid.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  let left = pool[0];
  let right = pool.find((d) => d !== left && d.result !== left.result) || pool.find((d) => d !== left);
  if (!right) right = pool[0];
  return { left, right };
}

function showChoice() {
  if (state.phase !== "opening") return;
  state.choices = buildChoices(state.crowdSize);
  choiceLeft.textContent = `⬅️ ${state.choices.left.label}`;
  choiceRight.textContent = `${state.choices.right.label} ➡️`;
  choiceOverlay.classList.remove("hidden");
  state.phase = "choice";
}

function applyChoice(side) {
  if (state.phase !== "choice" || !state.choices) return;
  const picked = state.choices[side];
  state.crowdSize = Math.min(MAX_CROWD_SIZE, Math.max(1, picked.result));
  setCrowdSize(state.crowdSize);
  state.passSide = side === "left" ? -1 : 1;
  state.passTargetZ = gates[state.gateIndex].z + STOP_OFFSET + 0.4;
  state.phase = "passing";
  choiceOverlay.classList.add("hidden");
  sfx.whoosh();
  updateHUD();
}

function finishLevel() {
  stopTimer();
  stopSpeaking();
  state.phase = "done";
  const accuracy = state.firstTryCorrect / TOTAL;
  const stars = accuracy >= 0.9 ? 3 : accuracy >= 0.75 ? 2 : 1;
  resultStars.textContent = "⭐".repeat(stars) + "☆".repeat(3 - stars);
  resultAccuracy.textContent = `${Math.round(accuracy * 100)}%`;
  resultGates.textContent = `${TOTAL}/${TOTAL}`;
  resultCoins.textContent = String(state.coins);
  if (resultStreak) resultStreak.textContent = `🔥 ${state.bestStreak}`;
  resultOverlay.classList.remove("hidden");
  sfx.win();
  burstConfetti(100);
}

// ---------- Update loop ----------
function updateGates(dt) {
  for (const gate of gates) {
    const targetY = gate.open ? 4.9 : 1.68;
    const targetO = gate.open ? 0 : 0.55;
    gate.barrier.position.y += (targetY - gate.barrier.position.y) * Math.min(1, dt * 9);
    gate.barrier.material.opacity += (targetO - gate.barrier.material.opacity) * Math.min(1, dt * 9);
  }
}

function updateCrowdBounce(t) {
  const cheer = state.cheer > 0;
  const moving = state.phase === "run" || state.phase === "passing";
  const amp = cheer ? 0.46 : moving ? 0.11 : 0.035;
  const speed = cheer ? 17 : moving ? 11 : 3;
  for (const m of crowd.children) {
    m.position.y = Math.abs(Math.sin(t * speed + m.userData.phase)) * amp;
  }
}

function update(dt, t) {
  state.elapsed += dt;
  if (state.cheer > 0) state.cheer = Math.max(0, state.cheer - dt);

  if (state.phase === "run") {
    crowd.position.z += RUN_SPEED * dt;
    crowd.position.x += (0 - crowd.position.x) * Math.min(1, dt * 5);
    const stopZ = gates[state.gateIndex].z - STOP_OFFSET;
    if (crowd.position.z >= stopZ) {
      crowd.position.z = stopZ;
      showQuestionForGate();
    }
  } else if (state.phase === "passing") {
    crowd.position.z += PASS_SPEED * dt;
    const targetX = state.passSide * 1.6;
    crowd.position.x += (targetX - crowd.position.x) * Math.min(1, dt * 8);
    if (crowd.position.z >= state.passTargetZ) {
      crowd.position.z = state.passTargetZ;
      state.coins += 2;
      sfx.coin();
      state.gateIndex++;
      if (state.gateIndex >= TOTAL) {
        updateHUD();
        finishLevel();
      } else {
        updateHUD();
        state.phase = "run";
      }
    }
  }

  updateCrowdBounce(t);
  updateGates(dt);

  // Camera follows the crowd slightly behind.
  const cz = crowd.position.z;
  const cx = crowd.position.x;
  camera.position.set(cx * 0.35, 4.9, cz - 8.8);
  if (state.shake > 0) {
    state.shake = Math.max(0, state.shake - dt);
    camera.position.x += (Math.random() - 0.5) * state.shake * 1.1;
    camera.position.y += (Math.random() - 0.5) * state.shake * 1.1;
  }
  camera.lookAt(cx * 0.55, 1.5, cz + 7.6);
}

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  update(dt, t);
  renderer.render(scene, camera);
}

// ---------- Events ----------
startBtn.addEventListener("click", startGame);
replayBtn.addEventListener("click", startGame);
choiceLeft.addEventListener("click", () => applyChoice("left"));
choiceRight.addEventListener("click", () => applyChoice("right"));
voiceBtn.addEventListener("click", () => {
  sfx.init();
  state.voiceOn = !state.voiceOn;
  voiceBtn.textContent = state.voiceOn ? "🔊" : "🔇";
  if (!state.voiceOn) stopSpeaking();
});

window.addEventListener("resize", () => {
  const w = window.innerWidth;
  const h = Math.max(1, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
});

document.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });

// ---------- Init ----------
resetGame();
animate();
