"use strict";

(() => {
  const api = "https://logzbhhftwvqsrqvmnik.supabase.co/functions/v1/org-brain-ring-lobby";
  const hostStorage = "org-quiz-host-room-v1";
  const roomId = new URLSearchParams(location.hash.slice(1)).get("room");
  const byId = id => document.getElementById(id);
  const read = key => {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  };
  const write = (key, value) => {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
    } catch { /* The room can still be used while this page is open. */ }
  };
  const endpoint = (action, room) => api + "/" + action + (room ? "?room=" + encodeURIComponent(room) : "");
  async function request(action, room, options) {
    const response = await fetch(endpoint(action, room), { cache: "no-store", ...options });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = Error(data.error || "Не удалось связаться с комнатой.");
      error.status = response.status;
      throw error;
    }
    return data;
  }
  function post(body) {
    return { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
  }

  if (roomId !== null) {
    document.body.classList.add("join-mode");
    byId("join-view").hidden = false;
    const message = byId("join-status");
    const form = byId("join-form");
    const name = byId("join-name");
    const team = byId("join-team");
    const submit = byId("join-submit");
    const storage = "org-quiz-member-v1:" + roomId;
    let member = read(storage);
    if (!member) {
      member = { device: crypto.randomUUID() };
      write(storage, member);
    }
    const answerForm = byId("player-answer-form");
    const answerInput = byId("player-answer");
    const answerNotice = byId("player-answer-status");
    const answerButton = answerForm.querySelector("button");
    let sending = false;
    let answerQuestion = "";
    let registeredAnswer = false;
    let playerActive = false;
    let lastPlay = null;
    let visualKey = "";
    async function refreshPlayer() {
      if (document.hidden) return;
      try {
        const { play } = await request("play", roomId);
        lastPlay = play;
        const questionKey = play ? play.round + ":" + play.index : "";
        if (questionKey !== answerQuestion) {
          answerQuestion = questionKey;
          answerInput.value = "";
          registeredAnswer = false;
          answerNotice.textContent = "";
        }
        byId("player-round").textContent = play && !play.finished ? play.title + " · Вопрос " + (play.index + 1) + " из 10" : "";
        byId("player-question").textContent = !play ? "Ждём начала игры…" : play.finished ? "Игра завершена" : play.prompt;
        byId("player-status").textContent = play?.revealed && !play.finished ? "Ведущий обсуждает ответ." : "";
        const key = play && !play.finished ? play.round + ":" + play.index : "";
        if (key !== visualKey) {
          visualKey = key;
          drawPlayerVisual(key ? play.visual : null);
        }
        updatePlayerClock();
      } catch (error) {
        byId("player-status").textContent = error.message;
        if (error.status === 404) {
          lastPlay = null;
          byId("player-question").textContent = "Комната закрыта";
          byId("player-round").textContent = "";
          byId("player-visual").replaceChildren();
          updatePlayerClock();
        }
      }
    }
    function drawPlayerVisual(visual) {
      const area = byId("player-visual");
      area.replaceChildren();
      if (!visual) return;
      if (visual.type === "photo") {
        const image = document.createElement("img");
        image.src = visual.src;
        image.alt = visual.alt;
        area.append(image);
        return;
      }
      if (visual.caption) {
        const caption = document.createElement("p");
        caption.textContent = visual.caption;
        area.append(caption);
      }
      if (visual.type === "table") {
        const table = document.createElement("table");
        for (const [i, values] of [visual.head, ...visual.rows].entries()) {
          const row = table.insertRow();
          for (const value of values) {
            const cell = document.createElement(i ? "td" : "th");
            if (!i) cell.scope = "col";
            cell.textContent = value;
            row.append(cell);
          }
        }
        area.append(table);
      }
      if (visual.type === "sequence") {
        const sequence = document.createElement("ol");
        for (const value of [...visual.items, ...(visual.extra ? [visual.extra] : [])]) {
          const item = document.createElement("li");
          item.textContent = value;
          sequence.append(item);
        }
        area.append(sequence);
      }
    }
    function updatePlayerClock() {
      const time = lastPlay && !lastPlay.finished && !lastPlay.revealed
        ? (lastPlay.deadline ? Math.max(0, Math.ceil((lastPlay.deadline - Date.now()) / 1000)) : lastPlay.seconds)
        : null;
      byId("player-clock").textContent = time === null ? "" : "Время: " + time + " с";
      const open = time > 0 && Boolean(lastPlay?.deadline);
      answerForm.hidden = !lastPlay || lastPlay.finished;
      answerInput.disabled = !open;
      answerButton.disabled = !open || sending;
      if (!sending) {
        answerNotice.textContent = registeredAnswer
          ? open ? "Ответ принят. Его можно уточнить до конца отсчёта." : "Ответ принят."
          : !open ? "Отправка доступна во время отсчёта." : answerNotice.textContent === "Отправка доступна во время отсчёта." ? "" : answerNotice.textContent;
      }
    }
    answerForm.addEventListener("submit", async event => {
      event.preventDefault();
      if (answerButton.disabled || !lastPlay) return;
      const key = answerQuestion;
      const answer = answerInput.value.trim();
      if (!answer) {
        answerNotice.textContent = "Введите ответ команды.";
        return;
      }
      sending = true;
      answerButton.disabled = true;
      try {
        await request("answer", roomId, post({
          device: member.device, round: lastPlay.round, index: lastPlay.index, answer
        }));
        if (key === answerQuestion) registeredAnswer = true;
      } catch (error) {
        if (key === answerQuestion) {
          registeredAnswer = false;
          answerNotice.textContent = error.message;
        }
      } finally {
        sending = false;
        updatePlayerClock();
      }
    });
    function showPlayer() {
      form.hidden = true;
      message.hidden = true;
      byId("player-view").hidden = false;
      byId("player-team").textContent = member.name + " · " + team.selectedOptions[0].textContent;
      if (playerActive) return;
      playerActive = true;
      refreshPlayer();
      setInterval(refreshPlayer, 1500);
      setInterval(updatePlayerClock, 250);
      document.addEventListener("visibilitychange", refreshPlayer);
    }
    message.textContent = "Загружаем команды…";
    request("room", roomId).then(({ teams }) => {
      team.replaceChildren(new Option("Выберите команду", ""), ...teams.map((title, i) => new Option(title, i + 1)));
      name.value = member.name || "";
      team.value = teams[member.team - 1] ? member.team : "";
      form.hidden = false;
      if (team.value && member.name) showPlayer();
      else message.textContent = "";
    }).catch(error => { message.textContent = error.message; });

    form.addEventListener("submit", async event => {
      event.preventDefault();
      submit.disabled = true;
      const selection = { device: member.device, name: name.value.trim(), team: Number(team.value) };
      try {
        await request("join", roomId, post(selection));
        member = selection;
        write(storage, member);
        showPlayer();
      } catch (error) {
        message.textContent = error.message;
      } finally {
        submit.disabled = false;
      }
    });
    return;
  }

  let room = window.quizHostRoom || read(hostStorage);
  if (room && room.teams.some((name, i) => name !== state.teams[i])) {
    state.teams = [...room.teams];
    save();
    render();
  }
  const message = byId("lobby-status");
  const create = byId("lobby-create");
  const close = byId("lobby-close");
  const roster = byId("lobby-roster");
  const answersPanel = byId("host-answers");
  const qr = byId("quiz-qr");
  const qrLink = byId("qr-link");
  const originalQr = qr.getAttribute("src");
  const originalLink = qrLink.href;
  let polling = false;
  let publishing = false;
  let startedRoom = room?.play ? room.id : null;
  let posted = "";
  async function sharePlay() {
    if (!room || publishing || document.hidden) return;
    if (deadline !== null) startedRoom = room.id;
    if (startedRoom !== room.id) return;
    const play = { round: state.round, index: state.index, deadline,
      seconds: deadline === null ? seconds : null, revealed: state.revealed, finished: state.finished };
    const signature = JSON.stringify([room.id, play]);
    if (signature === posted) return;
    publishing = true;
    try {
      const options = post(play);
      options.headers["x-host-key"] = room.host_key;
      await request("play", room.id, options);
      posted = signature;
    } catch (error) {
      message.textContent = "Не удалось обновить экран участников. " + error.message;
    } finally {
      publishing = false;
    }
  }

  function showRoom() {
    create.hidden = Boolean(room);
    close.hidden = !room;
    roster.hidden = !room;
    answersPanel.hidden = !room;
    byId("setup-open").disabled = Boolean(room);
    qr.src = room ? endpoint("qr", room.id) : originalQr;
    qrLink.href = room ? originalLink + "#room=" + room.id : originalLink;
    qrLink.textContent = room ? "Ссылка для участников" : "Ссылка на игру";
    byId("qr-instructions").textContent = room
      ? "Участники сканируют код, вводят имя и выбирают команду."
      : "Наведите камеру телефона, чтобы открыть брейн-ринг.";
    message.textContent = room
      ? "Комната открыта. Участники появятся здесь после входа."
      : "Откройте комнату, чтобы участники выбрали команды с телефонов.";
    if (!room) roster.replaceChildren();
  }

  function showMembers(teams, members) {
    roster.replaceChildren(...teams.map((name, i) => {
      const section = document.createElement("section");
      const heading = document.createElement("h3");
      const list = document.createElement("p");
      heading.textContent = name;
      list.textContent = members.filter(member => member.team === i + 1)
        .map(member => member.display_name).join(", ") || "Пока нет участников";
      section.append(heading, list);
      return section;
    }));
    message.textContent = "Участников в комнате: " + members.length;
  }

  async function refresh() {
    if (!room || polling || document.hidden) return;
    polling = true;
    const current = room;
    try {
      const data = await request("roster", current.id, { headers: { "x-host-key": current.host_key } });
      if (room === current) {
        showMembers(current.teams, data.members);
        const answers = data.question?.round === state.round && data.question?.index === state.index ? data.answers : [];
        byId("host-answer-empty").hidden = Boolean(answers?.length);
        byId("host-answer-list").replaceChildren(...(answers || []).map(result => {
          const item = document.createElement("li");
          const team = document.createElement("strong");
          team.textContent = current.teams[result.team - 1] + " · " + result.submitted_by;
          const answer = document.createElement("p");
          answer.textContent = result.answer;
          item.append(team, answer);
          return item;
        }));
      }
    } catch (error) {
      if (room !== current) return;
      if (error.status === 404) {
        room = null;
        write(hostStorage, null);
        showRoom();
      }
      message.textContent = error.message;
    } finally {
      polling = false;
    }
  }

  byId("qr-open").addEventListener("click", event => {
    if (room) return;
    event.stopImmediatePropagation();
    create.click();
  }, { capture: true });
  create.addEventListener("click", async () => {
    create.disabled = true;
    try {
      const options = post({ teams: state.teams });
      options.headers["x-quiz-access"] = window.quizHostAccess || "";
      room = await request("create", null, options);
      write(hostStorage, room);
      showRoom();
      byId("qr-dialog").showModal();
      await refresh();
    } catch (error) {
      message.textContent = error.message;
    } finally {
      create.disabled = false;
    }
  });
  close.addEventListener("click", async () => {
    if (!room || !confirm("Закрыть комнату и очистить список её участников?")) return;
    close.disabled = true;
    try {
      await request("close", room.id, { method: "POST", headers: { "x-host-key": room.host_key } });
      room = null;
      write(hostStorage, null);
      showRoom();
    } catch (error) {
      message.textContent = error.message;
    } finally {
      close.disabled = false;
    }
  });
  showRoom();
  refresh();
  setInterval(refresh, 3000);
  setInterval(sharePlay, 500);
  byId("timer").addEventListener("click", sharePlay);
  document.addEventListener("visibilitychange", refresh);
})();
