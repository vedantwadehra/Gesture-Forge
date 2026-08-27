import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";

const $ = (selector) => document.querySelector(selector);
const assetUrl = (path) => new URL(path, document.baseURI).href;

const els = {
  stage: $("#camera-stage"),
  video: $("#camera"),
  canvas: $("#overlay"),
  stageState: $("#stage-state"),
  stateTitle: $("#state-title"),
  stateCopy: $("#state-copy"),
  stateAction: $("#state-action"),
  railStatus: $("#rail-status"),
  stageLiveText: $("#stage-live-text"),
  toggleCamera: $("#toggle-camera"),
  toggleCameraLabel: $("#toggle-camera-label"),
  flipCamera: $("#flip-camera"),
  toggleLandmarks: $("#toggle-landmarks"),
  capture: $("#capture"),
  resolution: $("#stage-resolution"),
  stageFps: $("#stage-fps"),
  shape: $("#shape-display"),
  shapeDescription: $("#shape-description"),
  shapeIcon: $("#shape-icon"),
  confidence: $("#confidence-value"),
  confidenceFill: $("#confidence-fill"),
  landmarks: $("#landmark-count"),
  fps: $("#fps-value"),
  history: $("#history-list"),
  historyCount: $("#history-count"),
  time: $("#local-time"),
  session: $("#session-id"),
  toast: $("#toast"),
};

const state = {
  stream: null,
  landmarker: null,
  loadingModel: false,
  starting: false,
  running: false,
  mirrored: true,
  showLandmarks: true,
  rafId: null,
  lastVideoTime: -1,
  lastFrameAt: 0,
  fpsSamples: [],
  history: [],
  lastShape: "NO SIGNAL",
  toastTimer: null,
};

const CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
];

const SHAPE_META = {
  "OPEN PALM": { description: "Five points extended", icon: "[ ]" },
  FIST: { description: "Hand closed into a fist", icon: "#" },
  PEACE: { description: "Index and middle extended", icon: "V" },
  POINT: { description: "Index finger extended", icon: "->" },
  "THUMBS UP": { description: "Thumb extended upward", icon: "+1" },
  ILY: { description: "Thumb, index and pinky extended", icon: "🤟" },
  MIDDLE: { description: "Middle finger extended", icon: "🖕" },
  SHAKA: { description: "Thumb and pinky extended", icon: "🤙" },
  OK: { description: "Thumb and index touching", icon: "👌" },
  "THUMBS DOWN": { description: "Thumb extended downward", icon: "👎" },
  "CROSSED FINGERS": { description: "Index and middle fingers crossed", icon: "🤞" },
  "NO HAND": { description: "Move a hand into the frame", icon: "..." },
};

function setTime() {
  els.time.textContent = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(new Date());
}

function setState(mode, title, copy) {
  const isBusy = mode === "loading";
  els.stage.classList.toggle("is-live", mode === "live");
  els.railStatus.classList.toggle("is-live", mode === "live");
  els.railStatus.querySelector("span:last-child").textContent = mode === "live" ? "LIVE / TRACKING" : mode === "loading" ? "INITIALIZING" : mode === "error" ? "CAMERA ERROR" : "CAMERA OFF";
  els.stageLiveText.textContent = mode === "live" ? "LIVE / TRACKING" : mode === "loading" ? "INITIALIZING" : mode === "error" ? "ERROR" : "STANDBY";
  els.stateTitle.textContent = title;
  els.stateCopy.textContent = copy;
  els.stateAction.textContent = mode === "error" ? "TRY AGAIN  ->" : isBusy ? "LOADING..." : "START CAMERA  ->";
  els.stateAction.disabled = isBusy;
  els.toggleCamera.disabled = isBusy;
  els.toggleCameraLabel.textContent = mode === "live" ? "STOP CAMERA" : isBusy ? "LOADING..." : "START CAMERA";
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("is-visible");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => els.toast.classList.remove("is-visible"), 2500);
}

async function loadLandmarker() {
  if (state.landmarker || state.loadingModel) return state.landmarker;
  state.loadingModel = true;
  try {
    const vision = await FilesetResolver.forVisionTasks(assetUrl("wasm/"));
    const baseOptions = {
      modelAssetPath: assetUrl("models/hand_landmarker.task"),
    };
    const options = {
      baseOptions: { ...baseOptions, delegate: "GPU" },
      runningMode: "VIDEO",
      numHands: 2,
      minHandDetectionConfidence: 0.4,
      minHandPresenceConfidence: 0.4,
      minTrackingConfidence: 0.4,
    };
    try {
      state.landmarker = await HandLandmarker.createFromOptions(vision, options);
    } catch (gpuError) {
      console.warn("GPU hand tracking unavailable; retrying with CPU", gpuError);
      state.landmarker = await HandLandmarker.createFromOptions(vision, {
        ...options,
        baseOptions: { ...baseOptions, delegate: "CPU" },
      });
    }
    return state.landmarker;
  } catch (error) {
    console.error(error);
    showToast("The hand model could not load. Check your connection and try again.");
    throw error;
  } finally {
    state.loadingModel = false;
  }
}

async function startCamera() {
  if (state.running || state.starting) return;
  state.starting = true;
  if (!navigator.mediaDevices?.getUserMedia) {
    setState("error", "CAMERA NOT SUPPORTED", "Use a recent browser on localhost or HTTPS to access your camera.");
    state.starting = false;
    return;
  }
  setState("loading", "REQUESTING ACCESS", "Allow camera access, then hold your hand inside the frame.");
  state.lastVideoTime = -1;
  state.lastFrameAt = 0;
  state.fpsSamples = [];
  try {
    state.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } }, audio: false });
    els.video.srcObject = state.stream;
    await els.video.play();
    els.resolution.textContent = `${els.video.videoWidth || 1280} x ${els.video.videoHeight || 720}`;
    setState("loading", "LOADING HAND MODEL", "The camera is ready. Loading the local hand landmark model...");
    await loadLandmarker();
    state.running = true;
    setState("live", "LIVE / TRACKING", "Move your hand through the frame to register a shape.");
    requestAnimationFrame(detectFrame);
  } catch (error) {
    console.error(error);
    const modelFailed = Boolean(state.stream && state.landmarker === null);
    if (state.stream) state.stream.getTracks().forEach((track) => track.stop());
    state.stream = null;
    els.video.srcObject = null;
    setState("error", modelFailed ? "HAND MODEL UNAVAILABLE" : error?.name === "NotAllowedError" ? "CAMERA ACCESS BLOCKED" : "CAMERA UNAVAILABLE", modelFailed ? "The camera is ready, but the hand model could not start. Check your connection and try again." : error?.name === "NotAllowedError" ? "Allow camera access in your browser, then try again." : "Another app may be using the camera. Check your device and retry.");
  } finally {
    state.starting = false;
  }
}

function stopCamera() {
  state.running = false;
  if (state.rafId) cancelAnimationFrame(state.rafId);
  state.rafId = null;
  if (state.stream) state.stream.getTracks().forEach((track) => track.stop());
  state.stream = null;
  els.video.srcObject = null;
  state.lastVideoTime = -1;
  state.lastFrameAt = 0;
  state.fpsSamples = [];
  clearOverlay();
  resetReadout();
  setState("off", "ALLOW CAMERA ACCESS", "We will map your hand shapes in real time. Video is processed locally.");
}

function clearOverlay() {
  const context = els.canvas.getContext("2d");
  context.clearRect(0, 0, els.canvas.width, els.canvas.height);
}

function resetReadout() {
  els.shape.textContent = "NO SIGNAL";
  els.shapeDescription.textContent = "Start the camera to begin mapping";
  els.shapeIcon.textContent = "+";
  els.confidence.textContent = "0.0%";
  els.confidenceFill.style.width = "0%";
  els.landmarks.innerHTML = "0<span>/21</span>";
  els.fps.innerHTML = "0<span> FPS</span>";
  els.stageFps.textContent = "0 FPS";
  state.lastShape = "NO SIGNAL";
}

function distance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

function classifyHand(points) {
  const wrist = points[0];
  const fingerPairs = [[8, 6], [12, 10], [16, 14], [20, 18]];
  const extended = fingerPairs.map(([tip, pip]) => distance(points[tip], wrist) > distance(points[pip], wrist) * 1.12);
  const thumbExtended = distance(points[4], wrist) > distance(points[2], wrist) * 1.15;
  const openCount = extended.filter(Boolean).length + (thumbExtended ? 1 : 0);
  const index = extended[0], middle = extended[1], ring = extended[2], pinky = extended[3];
  const palmScale = Math.max(distance(points[0], points[9]), distance(points[5], points[17]), 0.001);
  const pinch = distance(points[4], points[8]) / palmScale < 0.3;
  const crossed = (points[5].x - points[9].x) * (points[8].x - points[12].x) < 0 && distance(points[8], points[12]) < palmScale * 0.7;
  const thumbUp = thumbExtended && points[4].y < points[3].y && points[4].y < wrist.y - 0.04 && !index && !middle && !ring && !pinky;
  const thumbDown = thumbExtended && points[4].y > points[3].y + 0.03 && points[4].y > points[2].y + 0.04 && !index && !middle && !ring && !pinky;
  let label = "NO HAND";
  if (crossed && index && middle && !ring && !pinky) label = "CROSSED FINGERS";
  else if (thumbExtended && index && pinky && !middle && !ring) label = "ILY";
  else if (thumbExtended && pinky && !index && !middle && !ring) label = "SHAKA";
  else if (pinch && middle && ring && pinky) label = "OK";
  else if (thumbDown) label = "THUMBS DOWN";
  else if (middle && !index && !ring && !pinky) label = "MIDDLE";
  else if (openCount >= 4) label = "OPEN PALM";
  else if (thumbUp) label = "THUMBS UP";
  else if (index && middle && !ring && !pinky) label = "PEACE";
  else if (index && !middle && !ring && !pinky) label = "POINT";
  else if (openCount <= 1) label = "FIST";
  const confidence = label === "OPEN PALM" ? Math.min(99, 77 + openCount * 4 + Math.round(distance(points[8], wrist) * 10)) : label === "NO HAND" ? 0 : Math.min(98, 68 + (label === "FIST" ? 22 : openCount * 8) + (pinch ? 4 : 0));
  return { label, confidence };
}

function drawHands(result) {
  const context = els.canvas.getContext("2d");
  const width = els.canvas.width = els.video.videoWidth || 1280;
  const height = els.canvas.height = els.video.videoHeight || 720;
  context.clearRect(0, 0, width, height);
  if (!result?.landmarks?.length) return;
  result.landmarks.forEach((points) => {
    if (state.showLandmarks) {
      context.lineWidth = Math.max(2, width / 620);
      context.strokeStyle = "rgba(216,255,79,.82)";
      context.fillStyle = "#ff7447";
      CONNECTIONS.forEach(([a, b]) => { context.beginPath(); context.moveTo(points[a].x * width, points[a].y * height); context.lineTo(points[b].x * width, points[b].y * height); context.stroke(); });
      points.forEach((point, index) => { context.beginPath(); context.arc(point.x * width, point.y * height, index === 0 ? 4 : 3, 0, Math.PI * 2); context.fill(); });
    }
  });
}

function updateReadout(result, fps) {
  const hand = result?.landmarks?.[0];
  els.landmarks.innerHTML = hand ? `${hand.length}<span>/21</span>` : "0<span>/21</span>";
  els.fps.innerHTML = `${fps}<span> FPS</span>`;
  els.stageFps.textContent = `${fps} FPS`;
  if (!hand) {
    els.shape.textContent = "NO HAND";
    els.shapeDescription.textContent = SHAPE_META["NO HAND"].description;
    els.shapeIcon.textContent = SHAPE_META["NO HAND"].icon;
    els.confidence.textContent = "0.0%";
    els.confidenceFill.style.width = "0%";
    if (state.lastShape !== "NO HAND") addHistory("NO HAND");
    state.lastShape = "NO HAND";
    return;
  }
  const detected = classifyHand(hand);
  const meta = SHAPE_META[detected.label] || SHAPE_META["NO HAND"];
  els.shape.textContent = detected.label;
  els.shapeDescription.textContent = meta.description;
  els.shapeIcon.textContent = meta.icon;
  els.confidence.textContent = `${detected.confidence.toFixed(1)}%`;
  els.confidenceFill.style.width = `${detected.confidence}%`;
  if (detected.label !== state.lastShape && detected.label !== "NO HAND") addHistory(detected.label);
  state.lastShape = detected.label;
}

function addHistory(label) {
  if (label === "NO HAND") return;
  state.history = [label, ...state.history.filter((item) => item !== label)].slice(0, 8);
  els.history.innerHTML = state.history.map((item) => `<span class="history-chip">${item}</span>`).join("");
  els.historyCount.textContent = `${state.history.length} / 8`;
}

function detectFrame(now) {
  if (!state.running) return;
  state.rafId = requestAnimationFrame(detectFrame);
  if (els.video.readyState < 2 || els.video.currentTime === state.lastVideoTime) return;
  state.lastVideoTime = els.video.currentTime;
  if (state.lastFrameAt) {
    state.fpsSamples.push(1000 / (now - state.lastFrameAt));
    if (state.fpsSamples.length > 12) state.fpsSamples.shift();
  }
  state.lastFrameAt = now;
  const fps = Math.round(state.fpsSamples.reduce((sum, value) => sum + value, 0) / (state.fpsSamples.length || 1));
  if (!state.landmarker) { updateReadout(null, fps); return; }
  try {
    const result = state.landmarker.detectForVideo(els.video, now);
    drawHands(result);
    updateReadout(result, fps);
  } catch (error) {
    console.warn("Detection frame skipped", error);
  }
}

function toggleCamera() { state.running ? stopCamera() : startCamera(); }
function toggleMirror() { state.mirrored = !state.mirrored; els.stage.classList.toggle("is-mirrored", state.mirrored); showToast(state.mirrored ? "Mirror on" : "Mirror off"); }
function toggleLandmarks() { state.showLandmarks = !state.showLandmarks; showToast(state.showLandmarks ? "Landmarks visible" : "Landmarks hidden"); }

function captureFrame() {
  if (!state.running) { showToast("Start the camera before capturing."); return; }
  const output = document.createElement("canvas");
  output.width = els.video.videoWidth; output.height = els.video.videoHeight;
  const context = output.getContext("2d");
  if (state.mirrored) { context.translate(output.width, 0); context.scale(-1, 1); }
  context.drawImage(els.video, 0, 0, output.width, output.height);
  const link = document.createElement("a");
  link.download = `gesture-forge-${Date.now()}.png`;
  link.href = output.toDataURL("image/png");
  link.click();
  showToast("Frame captured locally.");
}

els.toggleCamera.addEventListener("click", toggleCamera);
els.stateAction.addEventListener("click", toggleCamera);
els.flipCamera.addEventListener("click", toggleMirror);
els.toggleLandmarks.addEventListener("click", toggleLandmarks);
els.capture.addEventListener("click", captureFrame);
window.addEventListener("keydown", (event) => {
  if (event.target.matches("input, textarea, select")) return;
  if (event.code === "Space") { event.preventDefault(); toggleCamera(); }
  if (event.key.toLowerCase() === "f") toggleMirror();
  if (event.key.toLowerCase() === "l") toggleLandmarks();
});
window.addEventListener("resize", () => { if (state.running) drawHands(null); });
window.addEventListener("beforeunload", stopCamera);

els.session.textContent = `GF-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
els.stage.classList.add("is-mirrored");
setTime();
setInterval(setTime, 1000);
setState("off", "ALLOW CAMERA ACCESS", "We will map your hand shapes in real time. Video is processed locally.");
