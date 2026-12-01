const slider = document.querySelector("#wind");
const windValue = document.querySelector("#wind-value");
const heightValue = document.querySelector("#height-value");
const periodValue = document.querySelector("#period-value");
const heightChart = document.querySelector("#height");
const periodChart = document.querySelector("#period");
const gravity = 9.81;

function waveHeight(mph) {
  const metersPerSecond = mph * 0.44704;
  return 0.22 * metersPerSecond ** 2 / gravity;
}

function wavePeriod(mph) {
  const windAt195Meters = mph * 0.44704 * 1.026;
  return 2 * Math.PI * windAt195Meters / (0.877 * gravity);
}

function drawPlot(canvas, speed, calculate, ticks, unit, showWindLabel) {
  const { width, height } = canvas.getBoundingClientRect();
  const pixelRatio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  const context = canvas.getContext("2d");
  context.scale(pixelRatio, pixelRatio);

  const left = 37;
  const right = width - 16;
  const top = 14;
  const bottom = height - (showWindLabel ? 47 : 29);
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
  if (showWindLabel) context.fillText("Wind speed (mph)", (left + right) / 2, bottom + 34);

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
  drawPlot(heightChart, speed, waveHeight, [0, 4, 8, 12, 16], "m", false);
  drawPlot(periodChart, speed, wavePeriod, [0, 5, 10, 15, 20], "s", true);
}

slider.disabled = false;
slider.addEventListener("input", update);
new ResizeObserver(update).observe(heightChart);
update();
