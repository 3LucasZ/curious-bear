const tideTime = document.querySelector("#tide-time");
const tideReadout = document.querySelector("#tide-readout");
const tideCurve = document.querySelector("#tide-curve");
const tideCursor = document.querySelector("#tide-cursor");
const tidePoint = document.querySelector("#tide-point");
const beachPosition = document.querySelector("#tide-beach-position");
const beachAngleReadout = document.querySelector("#tide-beach-angle");
const componentPanel = document.querySelector("#tide-components");
const componentCursor = document.querySelector("#tide-component-cursor");

// NOAA 9413450, December 1, 2026, 00:00–23:54 PST.
// Preliminary six-minute water levels in feet relative to MLLW.
const waterLevels = [
  2.674, 2.772, 2.953, 3.038, 3.14, 3.271, 3.373, 3.425, 3.596, 3.675, 3.839, 3.914,
  3.999, 4.039, 4.203, 4.311, 4.439, 4.59, 4.626, 4.747, 4.856, 4.964, 5.03, 5.161,
  5.302, 5.305, 5.315, 5.518, 5.584, 5.709, 5.709, 5.758, 5.843, 5.928, 5.984, 6.135,
  6.135, 6.161, 6.217, 6.207, 6.316, 6.437, 6.44, 6.394, 6.407, 6.434, 6.499, 6.503,
  6.427, 6.499, 6.522, 6.493, 6.486, 6.506, 6.46, 6.473, 6.447, 6.391, 6.263, 6.293,
  6.227, 6.227, 6.138, 6.132, 5.997, 6.007, 5.909, 5.814, 5.84, 5.791, 5.745, 5.61,
  5.561, 5.463, 5.499, 5.4, 5.217, 5.256, 5.075, 5.085, 5.108, 5.046, 4.934, 4.82,
  4.754, 4.675, 4.587, 4.58, 4.485, 4.439, 4.386, 4.419, 4.308, 4.291, 4.111, 4.094,
  4.131, 3.976, 4.045, 3.999, 3.98, 3.967, 3.94, 3.901, 3.786, 3.802, 3.766, 3.783,
  3.76, 3.809, 3.789, 3.789, 3.829, 3.816, 3.822, 3.747, 3.776, 3.907, 3.901, 3.937,
  3.953, 3.99, 4.055, 4.111, 4.026, 4.075, 4.062, 4.173, 4.255, 4.341, 4.406, 4.344,
  4.442, 4.459, 4.505, 4.61, 4.616, 4.678, 4.767, 4.8, 4.898, 4.954, 4.898, 4.882,
  5.01, 5.079, 5.128, 5.197, 5.262, 5.217, 5.285, 5.295, 5.318, 5.381, 5.41, 5.43,
  5.472, 5.479, 5.492, 5.571, 5.433, 5.446, 5.482, 5.561, 5.489, 5.499, 5.512, 5.417,
  5.426, 5.466, 5.39, 5.338, 5.308, 5.285, 5.328, 5.246, 5.207, 5.131, 5.007, 4.977,
  4.984, 4.938, 4.849, 4.757, 4.711, 4.639, 4.577, 4.531, 4.426, 4.291, 4.262, 4.18,
  4.114, 4.045, 3.934, 3.914, 3.822, 3.681, 3.648, 3.501, 3.471, 3.419, 3.34, 3.291,
  3.166, 3.159, 3.018, 2.953, 2.874, 2.825, 2.749, 2.713, 2.697, 2.644, 2.605, 2.523,
  2.467, 2.343, 2.388, 2.336, 2.362, 2.283, 2.303, 2.336, 2.264, 2.205, 2.201, 2.287,
  2.241, 2.192, 2.254, 2.224, 2.329, 2.333, 2.32, 2.31, 2.365, 2.454, 2.523, 2.487,
];

const sampleInterval = 6;
const plotLeft = 48;
const plotWidth = 288;
const minutesPerDay = 24 * 60;
const plotX = (index) => plotLeft + plotWidth * index * sampleInterval / minutesPerDay;
const plotY = (height) => 105 - 10 * height;
const componentY = (height) => 50 - 17.5 * height;

// JPL Horizons Moon hour angles at NOAA's Santa Cruz station (36.9583°, −122.017°),
// every three hours beginning Dec. 1, 2026, at midnight PST (08:00 UTC).
// Angles are in degrees and unwrapped so the dot travels continuously.
const moonAngleInterval = 3 * 60;
const moonAngles = [-93.6808, -49.8871, -5.7519, 38.433, 82.3517, 125.8541, 169.0269, 212.1295, 255.4576];

function lunarHourAngle(minutesSinceMidnight) {
  const sample = minutesSinceMidnight / moonAngleInterval;
  const start = Math.floor(sample);
  return moonAngles[start] + (moonAngles[start + 1] - moonAngles[start]) * (sample - start);
}

// NOAA 9413450 M2 and S2 harmonics at midnight PST (08:00 UTC), Dec. 1, 2026.
// The Greenwich phase lag is subtracted from the astronomical argument.
// Astronomical arguments and nodal corrections follow uptide (Schwiderski
// and Kowalik & Luick): https://github.com/stephankramer/uptide
const tideComponents = [
  { id: "lunar", label: "Moon", amplitude: 1.562495, phase: 253.745056, degreesPerHour: 28.984104 },
  { id: "solar", label: "Sun", amplitude: 0.427, phase: 59.9, degreesPerHour: 30 },
].map(({ id, label, amplitude, phase, degreesPerHour }) => ({
  label,
  curve: document.querySelector("#tide-" + id + "-curve"),
  point: document.querySelector("#tide-" + id + "-point"),
  value: document.querySelector("#tide-" + id + "-value"),
  levels: waterLevels.map((_, index) => {
    const hours = index * sampleInterval / 60;
    return amplitude * Math.cos((phase + degreesPerHour * hours) * Math.PI / 180);
  }),
}));

function drawTideCurve(curve, levels, y) {
  const samples = levels.map((height, index) => {
    return [plotX(index), y(height)].map((value) => value.toFixed(2)).join(",");
  });
  curve.setAttribute("points", samples.join(" "));
}

function formatComponent(height) {
  const rounded = Number(height.toFixed(2));
  const sign = rounded > 0 ? "+" : rounded < 0 ? "−" : "";
  return sign + Math.abs(rounded).toFixed(2) + " ft";
}

drawTideCurve(tideCurve, waterLevels, plotY);
for (const component of tideComponents) {
  drawTideCurve(component.curve, component.levels, componentY);
}

function updateTide() {
  const index = Number(tideTime.value);
  const minutesSinceMidnight = index * sampleInterval;
  const hour = Math.floor(minutesSinceMidnight / 60);
  const minute = String(minutesSinceMidnight % 60).padStart(2, "0");
  const clock = (hour % 12 || 12) + ":" + minute + (hour < 12 ? " AM" : " PM");
  const readout = clock + " PST · " + waterLevels[index].toFixed(2) + " ft";
  const moonAngle = lunarHourAngle(minutesSinceMidnight);
  // Earth rotates counterclockwise viewed from above the North Pole.
  beachPosition.setAttribute("transform", "rotate(" + (-moonAngle).toFixed(3) + " 128 78)");
  const angleFromMoon = Math.round(Math.abs((moonAngle + 180) % 360 - 180));
  beachAngleReadout.textContent = angleFromMoon + "°";
  const beachReadout = "Santa Cruz about " + angleFromMoon + " degrees from the Moon-facing meridian";

  const cursorPosition = "translate(" + plotX(index) + " 0)";
  tideCursor.setAttribute("transform", cursorPosition);
  tidePoint.setAttribute("cy", plotY(waterLevels[index]));
  componentCursor.setAttribute("transform", cursorPosition);
  const componentReadouts = tideComponents.map((component) => {
    const height = component.levels[index];
    component.point.setAttribute("cy", componentY(height));
    component.value.textContent = formatComponent(height);
    return component.label + " " + component.value.textContent;
  });
  tideReadout.textContent = readout;
  tideTime.setAttribute("aria-valuetext", [readout, beachReadout, ...componentReadouts].join(" · "));
}

tideTime.max = waterLevels.length - 1;
tideTime.addEventListener("input", updateTide);
updateTide();
tideCursor.removeAttribute("visibility");
componentPanel.hidden = false;
tideTime.disabled = false;
