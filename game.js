"use strict";

const $ = id => document.getElementById(id);
const storageKey = "org-brain-ring-v1";
const defaults = ["Команда 1", "Команда 2", "Команда 3", "Команда 4"];
const newState = () => ({ teams: [...defaults], round: 0, index: 0, revealed: false,
  finished: false, awards: {}, history: [] });
function readState() {
  try {
    const s = JSON.parse(localStorage.getItem(storageKey));
    if (s && Array.isArray(s.teams) && s.teams.length >= 2 && s.teams.length <= 6 &&
        s.teams.every(name => typeof name === "string") &&
        questions[s.round]?.[s.index] && s.awards && Array.isArray(s.history)) return s;
  } catch { /* Storage is optional when the browser restricts it. */ }
  return newState();
}

let state = readState();
let seconds = rounds[state.round].time;
let deadline = null;
let buzzOpen = false;
let active = null;
let tried = new Set();

function element(tag, value, className) {
  const node = document.createElement(tag);
  if (value) node.textContent = value;
  if (className) node.className = className;
  return node;
}
function button(label, className, action, disabled = false) {
  const b = element("button", label, className);
  b.type = "button";
  b.disabled = disabled;
  b.addEventListener("click", action);
  return b;
}
const current = () => questions[state.round][state.index];
const key = () => state.round + ":" + state.index;
const scores = () => state.teams.map((_, i) => Object.values(state.awards)
  .reduce((a, v) => a + (v[i] || 0), 0));

function save() {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch {}
}
function clearTimer() {
  deadline = null;
  seconds = rounds[state.round].time;
  buzzOpen = false;
  active = null;
  tried = new Set();
}
function navigate(round, index) {
  state.round = round;
  state.index = index;
  state.revealed = false;
  state.finished = false;
  clearTimer();
  save();
  render();
}
function go(step) {
  if (state.finished) { if (step < 0) navigate(2, 9); return; }
  const i = state.round * 10 + state.index + step;
  if (i < 0) return;
  if (i >= 30) {
    state.finished = true;
    clearTimer();
    save();
    render();
  } else navigate(Math.floor(i / 10), i % 10);
}

function renderVisual(data) {
  const slot = $("visual");
  slot.replaceChildren();
  slot.hidden = !data;
  if (!data) return;
  if (data.type === "photo") {
    const img = element("img", "", state.round === 0 ? "warmup-photo" : "");
    img.decoding = "async";
    img.src = data.src;
    img.alt = data.alt;
    slot.append(img);
    return;
  }
  if (data.caption) slot.append(element("p", data.caption, "visual-caption"));
  if (data.type === "sequence") {
    const sequence = element("div", "", "sequence");
    data.items.forEach((v) => sequence.append(element("span", v)));
    slot.append(sequence);
    if (data.extra) slot.append(element("p", data.extra, "visual-extra"));
    return;
  }
  const table = element("table");
  const head = table.createTHead().insertRow();
  data.head.forEach(v => { const th = element("th", v); th.scope = "col"; head.append(th); });
  const body = table.createTBody();
  data.rows.forEach(row => row.forEach((v, i) => {
    const rowNode = i === 0 ? body.insertRow() : body.rows[body.rows.length - 1];
    rowNode.insertCell().textContent = v;
  }));
  slot.append(table);
}

function addPoints(team, count) {
  if (!state.revealed || state.finished) return;
  const k = key();
  const bucket = state.awards[k] || {};
  if (state.round === 1 && ((active !== null && active !== team) ||
      Object.keys(bucket).some(i => Number(i) !== team && bucket[i] > 0))) return;
  const previous = bucket[team] || 0;
  if (previous + count > rounds[state.round].points) return;
  state.history.push({ key: k, team, previous });
  bucket[team] = previous + count;
  state.awards[k] = bucket;
  save();
  renderTeams();
}
function undo() {
  const last = state.history.pop();
  if (!last) return;
  state.awards[last.key][last.team] = last.previous;
  save();
  render();
}
function activate(team) {
  if (state.round !== 1 || state.revealed || state.finished || !buzzOpen ||
      active !== null || tried.has(team)) return;
  active = team;
  buzzOpen = false;
  seconds = 15;
  deadline = Date.now() + 15000;
  paintTimer();
  renderTeams();
}
function pass() {
  if (active === null || state.revealed) return;
  tried.add(active);
  active = null;
  seconds = rounds[1].time;
  deadline = tried.size < state.teams.length ? Date.now() + seconds * 1000 : null;
  buzzOpen = deadline !== null;
  paintTimer();
  renderTeams();
}
function toggleTimer() {
  if (state.finished) return;
  if (state.revealed) {
    state.revealed = false;
    clearTimer();
    save();
    render();
  }
  if (deadline !== null) {
    deadline = null;
    buzzOpen = false;
  } else if (active !== null) {
    seconds ||= 15;
    deadline = Date.now() + seconds * 1000;
  } else if (tried.size < state.teams.length) {
    seconds ||= rounds[state.round].time;
    deadline = Date.now() + seconds * 1000;
    buzzOpen = state.round === 1;
  }
  paintTimer();
  renderTeams();
}
function reveal() {
  if (state.finished) return;
  state.revealed = !state.revealed;
  deadline = null;
  buzzOpen = false;
  save();
  render();
}
function tick() {
  if (deadline === null) return;
  const next = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  if (next === seconds) return;
  seconds = next;
  if (!seconds) {
    deadline = null;
    buzzOpen = false;
    renderTeams();
  }
  paintTimer();
}

function paintTimer() {
  $("time").textContent = (seconds === 60 ? "01:" : "00:") +
    String(seconds % 60).padStart(2, "0");
  $("time-label").textContent = active === null ? "на обсуждение" : "на ответ";
  $("progress").style.width = (seconds / (active === null ? rounds[state.round].time : 15) * 100) + "%";
  $("clock").classList.toggle("urgent", seconds <= 5 && !state.finished);
  $("clock").hidden = state.finished;
  $("timer").disabled = state.finished || (!state.revealed && tried.size === state.teams.length);
  $("timer").textContent = state.revealed && !state.finished ? "Скрыть ответ и запустить" :
    deadline !== null ? "Пауза" :
    state.round === 1 && active === null ? "Открыть сигналы" : "Старт таймера";
  $("status").textContent = state.finished ? "Игра завершена" : state.revealed ? "Начислите баллы за ответ." :
    !seconds ? "Время вышло." : active !== null ? "Отвечает " + state.teams[active] :
    buzzOpen ? "Сигналы открыты" : deadline !== null ? "Время пошло." : "За вопрос: до " + rounds[state.round].points + " " +
    (rounds[state.round].points === 1 ? "балла" : "баллов");
  $("pass").disabled = active === null || state.revealed || state.finished;
}

function renderTeams() {
  const list = $("teams");
  list.replaceChildren();
  const totals = scores();
  const bucket = state.awards[key()] || {};
  state.teams.forEach((name, i) => {
    const row = element("div", "", "team" + (active === i ? " active" : ""));
    const title = element("div", "", "team-name");
    const ring = state.round === 1 && !state.finished && !state.revealed;
    if (ring) {
      const buzz = button(name, "team-signal", () => activate(i),
        !buzzOpen || active !== null || tried.has(i));
      buzz.setAttribute("aria-label", "Сигнал: " + name);
      buzz.prepend(element("kbd", String(i + 1)));
      title.append(buzz);
    } else title.textContent = name;
    row.append(title, element("strong", String(totals[i]), "team-score"));
    if (state.revealed && !state.finished) {
      const cap = rounds[state.round].points;
      const used = bucket[i] || 0;
      const locked = state.round === 1 && ((active !== null && active !== i) ||
        Object.keys(bucket).some(j => Number(j) !== i && bucket[j] > 0));
      const grade = element("div", "", "grade");
      for (let n = 1; n <= cap; n++) {
        const b = button("+" + n, "quiet small", () => addPoints(i, n), locked || used + n > cap);
        b.setAttribute("aria-label", name + ": начислить " + n);
        grade.append(b);
      }
      if (used) grade.append(element("span", "За вопрос: " + used));
      row.append(grade);
    }
    list.append(row);
  });
  $("buzz-panel").hidden = state.round !== 1 || state.revealed || state.finished;
  $("undo").disabled = !state.history.length;
}

function render() {
  const r = rounds[state.round];
  const q = current();
  $("rounds").replaceChildren(...rounds.map((v, i) => {
    const b = button(v.title, "round", () => {
      if (i !== state.round || state.finished) navigate(i, 0);
    });
    if (i === state.round && !state.finished) b.setAttribute("aria-current", "step");
    return b;
  }));
  $("question-number").textContent = state.finished ? "Итоги" : "Вопрос " + (state.index + 1) + " из 10";
  $("theme").textContent = state.finished ? "Три раунда · 30 вопросов" : themes[q.theme];
  $("round-rule").textContent = state.finished ? "" : r.rule;
  $("prev").disabled = !state.finished && state.round === 0 && state.index === 0;
  $("next").textContent = state.round === 2 && state.index === 9 ? "Подвести итоги" : "Следующий";
  $("next").disabled = state.finished;
  $("reveal").textContent = state.revealed ? "Скрыть ответ" : "Показать ответ";
  $("reveal").disabled = state.finished;
  $("progress").parentElement.hidden = state.finished;
  if (state.finished) {
    const total = scores();
    const max = Math.max(...total);
    const winners = state.teams.filter((_, i) => total[i] === max);
    $("prompt").textContent = max === 0 ? "Квиз завершён" :
      (winners.length === 1 ? "Победитель: " : "Ничья: ") + winners.join(", ");
    renderVisual(null);
  } else {
    $("prompt").textContent = q.prompt;
    renderVisual(state.revealed && q.answerVisual ? q.answerVisual : q.visual);
  }
  $("answer").hidden = !state.revealed || state.finished;
  $("answer-text").textContent = q.answer;
  $("criterion").textContent = q.criterion;
  paintTimer();
  renderTeams();
}

$("prev").onclick = () => go(-1);
$("next").onclick = () => go(1);
$("timer").onclick = toggleTimer;
$("reveal").onclick = reveal;
$("pass").onclick = pass;
$("undo").onclick = undo;
$("qr-open")?.addEventListener("click", () => $("qr-dialog").showModal());
$("fullscreen").hidden = !document.fullscreenEnabled;
$("fullscreen").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { $("status").textContent = "Полноэкранный режим недоступен."; }
};
document.addEventListener("fullscreenchange", () => {
  $("fullscreen").textContent = document.fullscreenElement ? "Выйти из полноэкранного режима" : "Во весь экран";
});
document.addEventListener("keydown", event => {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey ||
      $("setup").open || $("qr-dialog")?.open ||
      event.target.matches("input, textarea, select, [contenteditable]")) return;
  if (/^[1-6]$/.test(event.key) && Number(event.key) <= state.teams.length) activate(Number(event.key) - 1);
});

$("setup-open").onclick = () => {
  $("setup-error").textContent = "";
  $("team-inputs").replaceChildren(...Array.from({ length: 6 }, (_, i) => {
    const label = element("label", String(i + 1));
    const input = element("input");
    input.value = state.teams[i] || "";
    input.maxLength = 32;
    input.placeholder = "Название команды";
    input.autocomplete = "off";
    label.append(input);
    return label;
  }));
  $("setup").showModal();
};
$("setup-close").onclick = () => $("setup").close();
$("setup-form").onsubmit = event => {
  event.preventDefault();
  const names = [...$("team-inputs").querySelectorAll("input")].map(x => x.value.trim()).filter(Boolean);
  if (names.length < 2) {
    $("setup-error").textContent = "Введите хотя бы два названия.";
    return;
  }
  if (names.length !== state.teams.length && Object.values(state.awards).some(row => Object.values(row).some(Boolean))) {
    $("setup-error").textContent = "Чтобы изменить число команд после начисления баллов, начните новую игру.";
    return;
  }
  if (names.length !== state.teams.length) clearTimer();
  state.teams = names;
  save();
  $("setup").close();
  render();
};
$("new-game").onclick = () => {
  if (!window.confirm("Начать заново и обнулить счёт?")) return;
  state = { ...newState(), teams: state.teams };
  clearTimer();
  save();
  $("setup").close();
  render();
};
setInterval(tick, 100);
render();
