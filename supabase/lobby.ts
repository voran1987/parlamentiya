import QRCode from "npm:qrcode@1.5.4";
import bank from "./bank.ts";
const hostAccessHash = "__QUIZ_HOST_ACCESS_SHA256__";

const site = "https://org-brain-ring.halvednashi16.chatgpt.site";
const rest = Deno.env.get("SUPABASE_URL") + "/rest/v1/";
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, x-host-key, x-quiz-access",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

function reply(data: unknown, status = 200) {
  return Response.json(data, { status, headers: cors });
}
async function db(path: string, method = "GET", data?: unknown) {
  const response = await fetch(rest + path, {
    method,
    headers: {
      "apikey": serviceKey, "Authorization": "Bearer " + serviceKey,
      "Content-Type": "application/json", "Prefer": "return=representation",
    },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  if (!response.ok) throw Error("Database request failed: " + response.status);
  return response.status === 204 ? null : await response.json();
}

async function canHost(request: Request) {
  const credential = request.headers.get("x-quiz-access") ?? "";
  if (!/^[A-Za-z0-9_-]{32}$/.test(credential)) return false;
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(credential)));
  const hex = Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("");
  return hex === hostAccessHash;
}

Deno.serve(async request => {
  if (request.method === "OPTIONS") return new Response(null, { headers: cors });
  const url = new URL(request.url);
  const action = url.pathname.split("/").pop();
  const room = url.searchParams.get("room") ?? "";

  try {
    if ((action === "current" || action === "host-room") && request.method === "GET") {
      const host = action === "host-room";
      if (host && !(await canHost(request))) return reply({ error: "Нужен код доступа ведущего." }, 403);
      const fields = host ? "id,host_key,teams,play" : "id";
      const [current] = await db("org_quiz_rooms?expires_at=gt.now&order=expires_at.desc&limit=1&select=" + fields);
      return reply({ room: current || null });
    }
    if (action === "bank" && request.method === "GET") {
      return await canHost(request) ? reply(bank) : reply({ error: "Нужен код доступа ведущего." }, 403);
    }
    if (action === "create" && request.method === "POST") {
      if (!(await canHost(request))) return reply({ error: "Нужен код доступа ведущего." }, 403);
      const body = await request.json().catch(() => null);
      const teams: unknown = body?.teams;
      if (!Array.isArray(teams) || teams.length < 2 || teams.length > 6 ||
          teams.some(name => typeof name !== "string" || !name.trim() || name.length > 32)) {
        return reply({ error: "Укажите от двух до шести команд." }, 400);
      }
      const [created] = await db("org_quiz_rooms?select=id,host_key,teams", "POST", { teams });
      return reply(created, 201);
    }
    if (!uuid.test(room)) return reply({ error: "Неверная ссылка на комнату." }, 400);
    const currentRoom = "org_quiz_rooms?id=eq." + room + "&expires_at=gt.now";
    if (action === "play" && request.method === "GET") {
      const [open] = await db(currentRoom + "&select=play");
      if (!open) return reply({ error: "Комната закрыта." }, 404);
      const play = open.play;
      if (!play) return reply({ play: null });
      const question = bank.questions[play.round][play.index];
      return reply({ play: { ...play, title: bank.rounds[play.round].title,
        prompt: question.prompt, visual: question.visual ?? null } });
    }
    if (action === "play" && request.method === "POST") {
      const host = request.headers.get("x-host-key") ?? "";
      if (!uuid.test(host)) return reply({ error: "Нужен доступ ведущего." }, 403);
      const body = await request.json().catch(() => null);
      const { round, index, seconds, deadline, revealed, finished } = body ?? {};
      if (!Number.isInteger(round) || !Number.isInteger(index) || !bank.questions[round]?.[index] ||
          (seconds !== null && (!Number.isInteger(seconds) || seconds < 0 || seconds > 60)) ||
          (deadline !== null && (!Number.isSafeInteger(deadline) || deadline < 0)) ||
          typeof revealed !== "boolean" || typeof finished !== "boolean") {
        return reply({ error: "Неверное состояние игры." }, 400);
      }
      const result = await db(currentRoom + "&host_key=eq." + host + "&select=id", "PATCH",
        { play: { round, index, seconds, deadline, revealed, finished } });
      return result.length ? reply({ updated: true }) : reply({ error: "Комната недоступна." }, 404);
    }
    if (action === "join" && request.method === "POST") {
      const body = await request.json().catch(() => null);
      const name = typeof body?.name === "string" ? body.name.trim() : "";
      if (typeof body?.device !== "string" || !uuid.test(body.device) ||
          !name || name.length > 40 || !Number.isInteger(body.team) || body.team < 1 || body.team > 6) {
        return reply({ error: "Введите имя и выберите команду." }, 400);
      }
      const joined = await db("rpc/org_quiz_join", "POST", {
        p_room: room, p_device: body.device, p_name: name, p_team: body.team,
      });
      return joined ? reply({ joined }) : reply({ error: "Комната закрыта или команда недоступна." }, 404);
    }
    if (action === "answer" && request.method === "POST") {
      const body = await request.json().catch(() => null);
      const answer = typeof body?.answer === "string" ? body.answer.trim() : "";
      if (typeof body?.device !== "string" || !uuid.test(body.device) ||
          !Number.isInteger(body.round) || !Number.isInteger(body.index) ||
          !bank.questions[body.round]?.[body.index] || !answer || answer.length > 600) {
        return reply({ error: "Введите ответ длиной до 600 символов." }, 400);
      }
      const accepted = await db("rpc/org_quiz_submit_answer", "POST", {
        p_room: room, p_device: body.device, p_round: body.round,
        p_question: body.index, p_answer: answer,
      });
      return accepted ? reply({ accepted }) : reply({ error: "Приём ответов закрыт. Проверьте, что таймер запущен и вы в команде." }, 409);
    }
    if (action === "roster" || action === "close") {
      const host = request.headers.get("x-host-key") ?? "";
      if (!uuid.test(host)) return reply({ error: "Нужен доступ ведущего." }, 403);
      const authorized = currentRoom + "&host_key=eq." + host;
      if (action === "close" && request.method === "POST") {
        const closed = await db(authorized + "&select=id", "DELETE");
        return closed.length ? reply({ closed: true }) : reply({ error: "Комната недоступна." }, 404);
      }
      if (action === "roster" && request.method === "GET") {
        const [owned] = await db(authorized + "&select=id,play");
        if (!owned) return reply({ error: "Комната закрыта или срок её действия истёк." }, 404);
        const members = await db("org_quiz_members?select=display_name,team&room_id=eq." + room + "&order=display_name");
        const question = owned.play ? { round: owned.play.round, index: owned.play.index } : null;
        const answers = question ? await db(
          "org_quiz_answers?select=team,answer,submitted_by&room_id=eq." + room +
          "&round_index=eq." + question.round + "&question_index=eq." + question.index + "&order=team"
        ) : [];
        return reply({ members, question, answers });
      }
    }
    if (request.method === "GET" && (action === "room" || action === "qr")) {
      const [open] = await db(currentRoom + "&select=teams");
      if (!open) return reply({ error: "Комната закрыта или срок её действия истёк." }, 404);
      if (action === "room") return reply(open);
      const svg = await QRCode.toString(site + "/#room=" + room, { type: "svg", errorCorrectionLevel: "M" });
      return new Response(svg, { headers: { ...cors, "Content-Type": "image/svg+xml" } });
    }
    return reply({ error: "Страница не найдена." }, 404);
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Lobby operation failed");
    return reply({ error: "Комната временно недоступна. Попробуйте ещё раз." }, 503);
  }
});
