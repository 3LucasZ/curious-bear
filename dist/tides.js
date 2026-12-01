const tideTime = document.querySelector("#tide-time");
const tideReadout = document.querySelector("#tide-readout");
const tideBeach = document.querySelector("#tide-beach");
const tideCurve = document.querySelector("#tide-curve");
const tideCursor = document.querySelector("#tide-cursor");
const tidePoint = document.querySelector("#tide-point");

const lunarDay = 1490;
const plotLeft = 49;
const plotWidth = 286;
const tideLevel = (minutes) => Math.cos(4 * Math.PI * minutes / lunarDay);
const plotY = (minutes) => 65 - 40 * tideLevel(minutes);

const samples = Array.from({ length: 161 }, (_, index) => {
  const fraction = index / 160;
  return [plotLeft + plotWidth * fraction, plotY(lunarDay * fraction)].map(value => value.toFixed(2)).join(",");
});
tideCurve.setAttribute("points", samples.join(" "));

function updateTide() {
  const minutes = Number(tideTime.value);
  const rotation = -360 * minutes / lunarDay;
  const x = plotLeft + plotWidth * minutes / lunarDay;
  const clock = Math.floor(minutes / 60) + "h " + String(minutes % 60).padStart(2, "0") + "m";
  const quarter = lunarDay / 4;
  const nearestTurn = Math.round(minutes / quarter);
  let state;
  if (Math.abs(minutes - nearestTurn * quarter) <= 4) {
    state = nearestTurn % 2 === 0 ? "High tide" : "Low tide";
  } else {
    state = Math.floor(minutes / quarter) % 2 === 0 ? "Falling tide" : "Rising tide";
  }

  tideBeach.setAttribute("transform", "rotate(" + rotation + " 122 72)");
  tideCursor.setAttribute("transform", "translate(" + x + " 0)");
  tidePoint.setAttribute("cy", plotY(minutes));
  tideReadout.textContent = clock + " · " + state;
  tideTime.setAttribute("aria-valuetext", tideReadout.textContent);
}

tideTime.addEventListener("input", updateTide);
tideTime.disabled = false;
updateTide();
