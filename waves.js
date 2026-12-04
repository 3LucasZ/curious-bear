const slider = document.querySelector("#wind");
const windValue = document.querySelector("#wind-value");
const heightValue = document.querySelector("#height-value");
const periodValue = document.querySelector("#period-value");
const heightChart = document.querySelector("#height");
const periodChart = document.querySelector("#period");
const wavePreview = document.querySelector("#wave-preview");
const waveCanvas = document.querySelector("#wave-surface");
const waveToggle = document.querySelector("#wave-playback");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const gravity = 9.81;
const fullTurn = 2 * Math.PI;

let waveSurface;
let waveAmplitude;
let waveWavelength;
let waveCycleSeconds;
let wavePhase = 0;
let wavePaused = reducedMotion.matches;
let waveInView = false;
let waveFrame = null;
let previousWaveFrame;

function waveHeight(mph) {
  const metersPerSecond = mph * 0.44704;
  return 0.22 * metersPerSecond ** 2 / gravity;
}

function wavePeriod(mph) {
  const windAt195Meters = mph * 0.44704 * 1.026;
  return fullTurn * windAt195Meters / (0.877 * gravity);
}

function fitCanvas(canvas) {
  const { width, height } = canvas.getBoundingClientRect();
  const pixelRatio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  const context = canvas.getContext("2d");
  context.scale(pixelRatio, pixelRatio);
  return { context, width, height };
}

function drawPlot(canvas, speed, calculate, ticks, unit) {
  const { context, width, height } = fitCanvas(canvas);

  const left = 37;
  const right = width - 16;
  const top = 14;
  const bottom = height - 47;
  const maxY = ticks.at(-1);
  const minWind = Number(slider.min);
  const maxWind = Number(slider.max);
  const x = (mph) => left + (mph - minWind) / (maxWind - minWind) * (right - left);
  const y = (value) => bottom - value / maxY * (bottom - top);

  context.font = "12px system-ui";
  context.fillStyle = "#3d5148";
  context.textAlign = "right";
  context.textBaseline = "middle";
  for (const tick of ticks) {
    context.strokeStyle = "#cdd8d1";
    context.beginPath();
    context.moveTo(left, y(tick));
    context.lineTo(right, y(tick));
    context.stroke();
    context.fillText(tick + " " + unit, left - 5, y(tick));
  }

  context.textAlign = "center";
  for (const tick of [10, 20, 30, 40, 50, 55]) {
    if (tick === 50 && width < 440) continue;
    context.fillText(tick, x(tick), bottom + 14);
  }
  context.fillText("Wind speed (mph)", (left + right) / 2, bottom + 34);

  context.save();
  context.strokeStyle = "#7b969e";
  context.setLineDash([4, 4]);
  context.beginPath();
  context.moveTo(x(speed), top);
  context.lineTo(x(speed), bottom);
  context.stroke();
  context.restore();

  context.strokeStyle = "#204e65";
  context.lineWidth = 2.5;
  context.beginPath();
  context.moveTo(x(minWind), y(calculate(minWind)));
  for (let mph = minWind + 1; mph <= maxWind; mph++) {
    context.lineTo(x(mph), y(calculate(mph)));
  }
  context.stroke();
  context.fillStyle = "#204e65";
  context.beginPath();
  context.arc(x(speed), y(calculate(speed)), 5, 0, 2 * Math.PI);
  context.fill();
}

function drawWave() {
  const { context, width, height } = waveSurface;
  const left = 38;
  const right = width - 24;
  const top = 12;
  const bottom = height - 26;
  const spanMeters = 600;
  const x = (distance) => left + distance / spanMeters * (right - left);
  const y = (elevation) => bottom - (elevation + 8) / 16 * (bottom - top);

  context.clearRect(0, 0, width, height);
  context.font = "12px system-ui";
  context.fillStyle = "#3d5148";
  context.textAlign = "right";
  context.textBaseline = "middle";
  for (const elevation of [-8, 0, 8]) {
    context.strokeStyle = elevation === 0 ? "#7b969e" : "#cdd8d1";
    context.beginPath();
    context.moveTo(left, y(elevation));
    context.lineTo(right, y(elevation));
    context.stroke();
    context.fillText(elevation + " m", left - 5, y(elevation));
  }

  context.textAlign = "center";
  for (const distance of [0, 200, 400, spanMeters]) {
    context.fillText(distance + " m", x(distance), bottom + 15);
  }

  const surface = new Path2D();
  const samples = Math.max(1, Math.ceil(right - left));
  for (let sample = 0; sample <= samples; sample++) {
    const distance = sample / samples * spanMeters;
    const elevation = waveAmplitude * Math.cos(fullTurn * (distance / waveWavelength - wavePhase));
    surface.lineTo(x(distance), y(elevation));
  }

  const water = new Path2D(surface);
  water.lineTo(right, bottom);
  water.lineTo(left, bottom);
  water.closePath();
  context.fillStyle = "#c7e3ef88";
  context.fill(water);
  context.strokeStyle = "#204e65";
  context.lineWidth = 2;
  context.stroke(surface);
  context.lineWidth = 1;
}

function animateWave(timestamp) {
  if (previousWaveFrame !== undefined) {
    const elapsedSeconds = (timestamp - previousWaveFrame) / 1000;
    wavePhase = (wavePhase + elapsedSeconds / waveCycleSeconds) % 1;
  }
  previousWaveFrame = timestamp;
  drawWave();
  waveFrame = requestAnimationFrame(animateWave);
}

function syncWavePlayback() {
  waveToggle.textContent = wavePaused ? "Play" : "Pause";
  if (wavePaused || !waveInView) {
    cancelAnimationFrame(waveFrame);
    waveFrame = null;
    previousWaveFrame = undefined;
  } else if (waveFrame === null) {
    waveFrame = requestAnimationFrame(animateWave);
  }
}

function update() {
  const speed = Number(slider.value);
  const height = waveHeight(speed);
  const period = wavePeriod(speed);
  windValue.textContent = speed + " mph";
  slider.setAttribute("aria-valuetext", speed + " miles per hour");
  heightValue.firstChild.textContent = height.toFixed(1) + " m ";
  heightValue.querySelector("small").textContent = "· " + (height / 0.3048).toFixed(1) + " ft";
  periodValue.firstChild.textContent = period.toFixed(1) + " s ";
  periodValue.querySelector("small").textContent = "· " + (1 / period).toFixed(3) + " Hz";
  drawPlot(heightChart, speed, waveHeight, [0, 4, 8, 12, 16], "m");
  drawPlot(periodChart, speed, wavePeriod, [0, 5, 10, 15, 20], "s");
  waveAmplitude = height / 2;
  waveCycleSeconds = period;
  // Deep-water dispersion gives the distance a crest travels in one period.
  waveWavelength = gravity * period ** 2 / fullTurn;
  waveCanvas.setAttribute("aria-label", "Traveling wave with a height of " + height.toFixed(1) +
    " meters and a period of " + period.toFixed(1) + " seconds.");
  drawWave();
}

wavePreview.hidden = false;
waveSurface = fitCanvas(waveCanvas);
waveToggle.addEventListener("click", () => {
  wavePaused = !wavePaused;
  syncWavePlayback();
});
reducedMotion.addEventListener("change", (event) => {
  if (event.matches) {
    wavePaused = true;
    syncWavePlayback();
  }
});
new IntersectionObserver(([entry]) => {
  waveInView = entry.isIntersecting;
  syncWavePlayback();
}).observe(waveCanvas);
new ResizeObserver(() => {
  waveSurface = fitCanvas(waveCanvas);
  drawWave();
}).observe(waveCanvas);

slider.disabled = false;
slider.addEventListener("input", update);
new ResizeObserver(update).observe(heightChart);
update();
syncWavePlayback();
