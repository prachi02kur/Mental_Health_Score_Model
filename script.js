const API_URL = "https://mental-health-score-model-2-1p8y.onrender.com/predict";

// Values must match the Literal types in the backend exactly.
const OPTIONS = {
  gender: ["Male", "Female"],
  country: ["India", "USA", "Canada", "Australia", "UK", "Germany", "Mexico", "Turkey", "France", "Other"],
  academic_level: ["High School", "Undergraduate", "Graduate"],
  most_used_platform: ["Facebook", "LinkedIn", "Instagram", "Snapchat", "Twitter", "YouTube", "TikTok", "LINE", "KakaoTalk", "VKontakte", "WhatsApp", "WeChat"],
  purpose_of_use: ["Networking", "Education", "Entertainment", "News"],
  stress_level: ["Low", "Medium", "High", "Very High"],
};
const HOURS = [
  ["avg_daily_usage_hours", "Social media", "--social"],
  ["study_hours", "Study", "--study"],
  ["physical_activity_hours", "Activity", "--active"],
  ["sleep_hours_per_night", "Sleep", "--sleep"],
];
const NUMBERS = ["age", "daily_unlocks", ...HOURS.map(([name]) => name)];

const $ = (id) => document.getElementById(id);
const form = $("form");
let version = 0; // goes up on every edit, to spot outdated results

for (const [name, values] of Object.entries(OPTIONS)) {
  form.elements[name].add(new Option("Select…", ""));
  values.forEach((v) => form.elements[name].add(new Option(v, v)));
}

function show(state) {
  ["empty", "loading", "success", "error"].forEach((id) => ($(id).hidden = id !== state));
}

function updateDay() {
  const hours = HOURS.map(([name]) => Math.max(0, Number(form.elements[name].value) || 0));
  const total = hours.reduce((a, b) => a + b, 0);
  const scale = Math.max(24, total);
  $("bar").innerHTML = HOURS.map(([, , color], i) =>
    `<span style="width:${(hours[i] / scale) * 100}%;background:var(${color})"></span>`).join("");
  const legend = HOURS.map(([, label, color]) => `<b style="background:var(${color})"></b>${label}`).join("");
  const note = total > 24
    ? `${+total.toFixed(1)} hours listed. That is over 24, so check for overlap.`
    : `${+(24 - total).toFixed(1)} hours left for everything else.`;
  $("dayText").innerHTML = `${legend}<br>${note}`;
}

function setError(field, message) {
  field.parentElement.querySelector(".msg")?.remove();
  field.toggleAttribute("aria-invalid", Boolean(message));
  if (!message) return;
  field.setAttribute("aria-invalid", "true");
  const span = document.createElement("span");
  span.className = "msg";
  span.textContent = message;
  field.parentElement.append(span);
}

function validate() {
  const fields = [...form.querySelectorAll("input, select")];
  fields.forEach((f) => {
    let message = "";
    if (f.validity.valueMissing || f.validity.badInput) {
      message = f.tagName === "SELECT" ? "Choose an option." : "Enter a number.";
    } else if (f.validity.rangeUnderflow || f.validity.rangeOverflow) {
      message = f.max ? `Use a value from ${f.min} to ${f.max}.` : `Use ${f.min} or more.`;
    } else if (f.validity.stepMismatch) {
      message = "Use a whole number.";
    }
    setError(f, message);
  });
  const firstBad = fields.find((f) => f.hasAttribute("aria-invalid"));
  firstBad?.focus();
  return !firstBad;
}

// Turns FastAPI's 422 response into readable lines and marks the fields.
function describeApiError(status, body) {
  if (status === 422 && Array.isArray(body?.detail)) {
    return body.detail.map((item) => {
      const name = item.loc.at(-1);
      const field = form.elements[name];
      if (field) setError(field, item.msg);
      return `${name}: ${item.msg}`;
    }).join("\n");
  }
  return `The server returned error ${status}. Check the uvicorn terminal for details.`;
}

form.addEventListener("input", (e) => {
  version++;
  setError(e.target, "");
  updateDay();
  if (!$("success").hidden) $("stale").hidden = false;
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!validate()) return;

  const data = Object.fromEntries(new FormData(form));
  NUMBERS.forEach((name) => (data[name] = Number(data[name])));

  const sentVersion = version;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  $("submit").disabled = true;
  show("loading");
  if (window.innerWidth <= 800) $("result").scrollIntoView({ behavior: "smooth" });

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      signal: controller.signal,
    });
    const body = await response.json().catch(() => null);
    if (!response.ok) throw new Error(describeApiError(response.status, body));

    const score = body?.predicted_mental_health_score;
    if (typeof score !== "number") throw new Error("The server reply had no score in it.");

    $("score").textContent = score.toFixed(2);
    $("ring").style.setProperty("--p", Math.min(100, Math.max(0, score * 10)));
    $("stale").hidden = version === sentVersion;
    show("success");
  } catch (error) {
    let message = error.message;
    if (error.name === "AbortError") message = "The server took over 15 seconds. Try again.";
    else if (error instanceof TypeError) {
      message = "Could not get a reply from the API. Check that uvicorn is running on port 8000. If it is, look for a traceback in its terminal.";
    }
    $("errorText").textContent = message;
    show("error");
  } finally {
    clearTimeout(timeout);
    $("submit").disabled = false;
  }
});

updateDay();
