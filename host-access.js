"use strict";

(async () => {
  const settings = document.currentScript.dataset;
  const params = new URLSearchParams(location.hash.slice(1));
  const body = document.body;
  const get = id => document.getElementById(id);
  const credentials = "org-quiz-host-access-v1";

  function load(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.onload = resolve;
      script.onerror = () => reject(Error("Не удалось загрузить игру. Обновите страницу."));
      document.head.append(script);
    });
  }

  let stored = "";
  try { stored = sessionStorage.getItem(credentials) || ""; } catch {}
  const code = params.get("host") || stored;
  if (params.has("host")) history.replaceState(null, "", location.pathname + location.search);
  if (params.has("room") || !code) {
    body.classList.remove("access-mode");
    body.classList.add("join-mode");
    get("join-view").hidden = false;
    if (!params.has("room")) {
      const message = get("join-status");
      message.textContent = "Ищем открытую комнату…";
      async function waitForRoom() {
        try {
          const response = await fetch(settings.current, { cache: "no-store" });
          const { room } = await response.json();
          if (room?.id) {
            history.replaceState(null, "", location.pathname + location.search + "#room=" + room.id);
            await load(settings.lobby);
            return;
          }
          message.textContent = "Ожидаем, когда ведущий откроет комнату.";
        } catch {
          message.textContent = "Не удалось связаться с игрой. Повторяем подключение…";
        }
        setTimeout(waitForRoom, 4000);
      }
      await waitForRoom();
    } else await load(settings.lobby);
    return;
  }
  const form = get("access-form");
  const input = get("access-code");
  const notice = get("access-status");
  async function signIn(value) {
    if (!value) return;
    notice.textContent = "Проверяем доступ…";
    try {
      const response = await fetch(settings.bank, {
        headers: { "x-quiz-access": value },
        cache: "no-store",
      });
      if (response.status === 403) throw Error("Неверный код доступа ведущего.");
      if (!response.ok) throw Error("Игра временно недоступна. Попробуйте ещё раз.");
      const bank = await response.json();
      window.themes = bank.themes;
      window.rounds = bank.rounds;
      window.questions = bank.questions;
      window.quizHostAccess = value;
      try { sessionStorage.setItem(credentials, value); } catch {}
      const hostRoom = await fetch(settings.hostRoom, {
        headers: { "x-quiz-access": value },
        cache: "no-store",
      });
      if (hostRoom.ok) window.quizHostRoom = (await hostRoom.json()).room;
      await load(settings.game);
      await load(settings.lobby);
      body.classList.remove("access-mode");
    } catch (error) {
      notice.textContent = error.message;
    }
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    signIn(input.value.trim());
  });
  await signIn(code);
})();
