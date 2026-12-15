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
    message.textContent = "Загружаем команды…";
    request("room", roomId).then(({ teams }) => {
      team.replaceChildren(new Option("Выберите команду", ""), ...teams.map((title, i) => new Option(title, i + 1)));
      name.value = member.name || "";
      team.value = teams[member.team - 1] ? member.team : "";
      form.hidden = false;
      if (team.value) {
        message.textContent = "Вы в команде «" + teams[member.team - 1] + "».";
        submit.textContent = "Сохранить выбор";
      } else message.textContent = "";
    }).catch(error => { message.textContent = error.message; });

    form.addEventListener("submit", async event => {
      event.preventDefault();
      submit.disabled = true;
      const selection = { device: member.device, name: name.value.trim(), team: Number(team.value) };
      try {
        await request("join", roomId, post(selection));
        member = selection;
        write(storage, member);
        message.textContent = "Вы в команде «" + team.selectedOptions[0].textContent + "».";
        submit.textContent = "Сохранить выбор";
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
  const qr = byId("quiz-qr");
  const qrLink = byId("qr-link");
  const originalQr = qr.getAttribute("src");
  const originalLink = qrLink.href;
  let polling = false;

  function showRoom() {
    create.hidden = Boolean(room);
    close.hidden = !room;
    roster.hidden = !room;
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
      if (room === current) showMembers(current.teams, data.members);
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
  document.addEventListener("visibilitychange", refresh);
})();
