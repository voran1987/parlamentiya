import { mapDraw } from './map.js?v=atlas2';

const endpoint = 'https://logzbhhftwvqsrqvmnik.supabase.co/functions/v1/na-grani-voiny';
const $ = (id) => document.getElementById(id);
const esc = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  );
const signed = (n) => (n > 0 ? '+' + n : String(n));
const fmtTime = (n) => new Date(n).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
const params = new URLSearchParams(location.search);
const hash = new URLSearchParams(location.hash.slice(1));
let room = params.get('room');
const mode = params.get('mode') ?? 'host';
const invite = hash.get('invite');
const storageKey = (id, as) => 'na-grani/' + id + '/' + as;
let token = room ? (localStorage.getItem(storageKey(room, mode === 'host' ? 'host' : 'player')) ?? '') : '';
if (mode === 'host' && hash.get('host')) {
  token = hash.get('host');
  if (room) localStorage.setItem(storageKey(room, 'host'), token);
}
let current = null,
  busy = false,
  polling = false,
  formsKey = '',
  decisionKey = '',
  lobbyReady = false,
  editingJoin = false;
const lastRoom = localStorage.getItem('na-grani/latest-host');
if (!room && lastRoom && localStorage.getItem(storageKey(lastRoom, 'host'))) {
  const resume = new URL(location.href);
  resume.searchParams.set('room', lastRoom);
  $('resume').href = resume.href;
  $('resume').hidden = false;
}
const makeToken = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('');

function link(as, key, team) {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set('room', room);
  if (as !== 'host') url.searchParams.set('mode', as);
  if (team !== undefined) url.searchParams.set('team', team);
  url.hash = new URLSearchParams({ [as === 'host' ? 'host' : 'invite']: key });
  return url.href;
}
async function request(payload, retry = false) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room, token, ...payload }),
        signal: AbortSignal.timeout(12000),
      });
      const value = await response.json();
      if (!response.ok)
        throw Object.assign(new Error(value.error ?? 'Сервер отклонил запрос.'), { http: response.status });
      return value;
    } catch (error) {
      if (retry && attempt < 2 && (!error.http || error.http === 503)) {
        await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
        continue;
      }
      if (!error.http) throw new Error('Нет связи с сервером. Проверьте подключение и повторите действие.');
      throw error;
    }
  }
}
function notice(text, error = false) {
  $('status').hidden = !text;
  $('status').classList.toggle('error', error);
  $('status').textContent = text;
}
const phaseName = {
  lobby: 'Подключение команд',
  open: 'Раунд открыт',
  review: 'Подведение итогов раунда',
  finished: 'Игра завершена',
};
const pactState = {
  pending: 'Ожидает подтверждений',
  active: 'Действует',
  expired: 'Истёк',
  declined: 'Отклонён',
  fulfilled: 'Выполнен',
  breached: 'Нарушен',
};
const kinds = { note: 'Сообщение', request: 'Запрос информации', intel: 'Разведсводка' };
const metricNames = {
  security: 'Безопасность',
  economy: 'Экономика',
  military: 'Военный потенциал',
  points: 'Баллы',
  trust: 'Доверие',
};
function updateStatus(value) {
  if (value.waiting) {
    if (editingJoin) return;
    $('landing').hidden = true;
    $('lobby').hidden = false;
    const label = 'Ожидаем подтверждения ведущего';
    if ($('lobby').dataset.state !== 'waiting') {
      $('lobby').dataset.state = 'waiting';
      $('lobby').innerHTML =
        '<div class="eyebrow">Подключение к комнате</div><h1>' +
        label +
        '</h1><p>Кабинет делегации откроется после одобрения заявки.</p><button class="compact" id="backJoin">Изменить заявку</button>';
      $('backJoin').onclick = () => {
        editingJoin = true;
        showJoin();
      };
    }
    $('connection').textContent = 'На связи';
    return;
  }
  if (!value.countries) return;
  if (current && value.revision < current.revision) return;
  const refresh = !current || value.revision !== current.revision;
  current = value;
  $('landing').hidden = true;
  $('lobby').hidden = true;
  $('dashboard').hidden = false;
  $('connection').textContent = 'На связи';
  $('qrButton').hidden = value.role !== 'host' && !value.teamInvite;
  if (refresh) render(value);
  else if (value.role === 'host') {
    $('countries').innerHTML = tableCountries(value);
    adaptTables($('countries'));
  }
  clock();
}
async function mutate(action, extra = {}, success = '', origin = null) {
  if (busy) return false;
  busy = true;
  const button = origin?.querySelector('button[type=submit]');
  if (button) button.disabled = true;
  const result = origin?.querySelector('.form-result');
  const feedback = (message, error = false) => {
    if (result?.isConnected) {
      result.textContent = message;
      result.classList.toggle('error', error);
    } else notice(message, error);
  };
  if (result) feedback('');
  else notice('');
  try {
    const payload = { action, round: current?.round, ...extra };
    const pendingKey = 'na-grani/requests/' + room + '/' + mode;
    let pending = JSON.parse(sessionStorage.getItem(pendingKey) ?? '{}');
    const fingerprint = JSON.stringify(payload);
    const id = pending[fingerprint] ?? crypto.randomUUID();
    pending[fingerprint] = id;
    sessionStorage.setItem(pendingKey, JSON.stringify(pending));
    let value;
    try {
      value = await request({ ...payload, request: id }, true);
    } catch (error) {
      if (!error.http || error.http === 503) throw error;
      delete pending[fingerprint];
      sessionStorage.setItem(pendingKey, JSON.stringify(pending));
      throw error;
    }
    delete pending[fingerprint];
    sessionStorage.setItem(pendingKey, JSON.stringify(pending));
    updateStatus(value);
    if (success) feedback(success);
    return true;
  } catch (error) {
    feedback(error.message, true);
    return false;
  } finally {
    busy = false;
    if (button && button.isConnected) button.disabled = false;
  }
}
async function poll() {
  if (!room || (!token && mode !== 'board') || busy || polling) return;
  polling = true;
  try {
    updateStatus(await request(mode === 'board' ? { action: 'board', invite } : { action: 'get' }));
  } catch (error) {
    if (error.http === 403 && invite && mode !== 'host' && mode !== 'board' && !current) {
      if ($('lobby').dataset.state === 'waiting')
        notice('Ведущий отклонил заявку. Можно отправить новую.', true);
      if (!lobbyReady || $('lobby').dataset.state === 'waiting') await showJoin();
    } else {
      $('connection').textContent = 'Нет связи';
      if (!current) notice(error.message, true);
    }
  } finally {
    polling = false;
  }
}
async function showJoin() {
  $('landing').hidden = true;
  $('lobby').hidden = false;
  $('lobby').dataset.state = 'join';
  lobbyReady = true;
  if (!invite) {
    notice('Нужна полная ссылка или QR-код ведущего.', true);
    return;
  }
  try {
    const team = params.get('team');
    const data = await request({ action: 'lobby', invite, team: team === null ? null : Number(team) });
    const choices = data.countries
      .map(
        (c, i) =>
          '<option value="' +
          i +
          '" ' +
          (String(i) === team ? 'selected ' : '') +
          (mode === 'join' && data.taken.includes(i) ? 'disabled' : '') +
          '>' +
          esc(c.name) +
          (mode === 'join' && data.taken.includes(i) ? ' · занято' : '') +
          '</option>',
      )
      .join('');
    $('lobby').innerHTML =
      '<div class="eyebrow">Игровая комната</div><h1>Подключение</h1><p class="muted">' +
      (mode === 'team'
        ? 'Откройте общий кабинет вашей делегации.'
        : 'Выберите делегацию. Ведущий подтвердит заявку.') +
      '</p><form id="joinForm" class="field-stack compact"><label>Делегация <select name="team" required ' +
      (mode === 'team' ? 'disabled' : '') +
      '><option value="">Выберите страну</option>' +
      choices +
      '</select></label>' +
      (mode === 'join' ? '<label>Имя для ведущего <input name="name" required maxlength="48"></label>' : '') +
      '<div><button type="submit" class="primary">' +
      (mode === 'join' ? 'Отправить заявку' : 'Подключиться') +
      '</button></div><p class="form-result" role="status"></p></form>';
    $('joinForm').onsubmit = (event) => {
      event.preventDefault();
      const f = event.currentTarget;
      const fields = new FormData(f);
      editingJoin = false;
      if (!token) {
        token = makeToken();
        localStorage.setItem(storageKey(room, 'player'), token);
      }
      mutate(
        'join',
        { invite, team: Number(mode === 'team' ? team : fields.get('team')), name: fields.get('name') },
        '',
        f,
      );
    };
  } catch (error) {
    notice(error.message, true);
    $('lobby').innerHTML = '<button id="retryJoin">Повторить подключение</button>';
    $('retryJoin').onclick = showJoin;
  }
}
$('create').onclick = async () => {
  $('create').disabled = true;
  room = room ?? crypto.randomUUID();
  token = token || makeToken();
  localStorage.setItem(storageKey(room, 'host'), token);
  try {
    const value = await request({ action: 'create' }, true);
    history.replaceState(null, '', link('host', token));
    localStorage.setItem('na-grani/latest-host', room);
    updateStatus(value);
    notice('Комната создана. Откройте «Подключение», чтобы показать QR-код.');
  } catch (error) {
    notice(error.message, true);
  } finally {
    $('create').disabled = false;
  }
};
function clock() {
  const target = $('timer');
  if (!target) return;
  if (!current?.deadline) {
    target.textContent = '—';
    return;
  }
  const seconds = Math.max(0, Math.ceil((current.deadline - Date.now()) / 1000));
  target.textContent =
    String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
  target.classList.toggle('elevated', !seconds);
}
function options(s, skip = -1) {
  return s.countries
    .map((c, i) => (i === skip ? '' : '<option value="' + i + '">' + esc(c.name) + '</option>'))
    .join('');
}

// Мобильная версия: каждая строка таблицы превращается в компактную карточку.
// Подписи берутся из заголовков самой таблицы и сохраняются при обновлении комнаты.
function adaptTables(root = document) {
  for (const table of root.querySelectorAll('.scroll > table')) {
    const titles = [...table.querySelectorAll('thead th')].map((cell) => cell.textContent.trim());
    if (!titles.length) continue;
    table.classList.add('responsive-table');
    for (const tr of table.querySelectorAll('tbody tr')) {
      for (const [i, cell] of [...tr.children].entries()) {
        cell.dataset.label = titles[i] ?? '';
        if (table.closest('#trust') && cell.textContent.trim() === '—') {
          cell.classList.add('self-trust');
        }
      }
    }
  }
}

function tableCountries(s) {
  const last = s.results.at(-1);
  return (
    '<div class="scroll"><table><thead><tr><th>Государство</th><th>Безопасность</th><th>Экономика</th><th>Потенциал</th><th>Баллы</th>' +
    (s.role === 'host' ? '<th>Устройства</th><th>Решение</th>' : '') +
    '</tr></thead><tbody>' +
    s.countries
      .map(
        (c, i) =>
          '<tr><td><button class="score" data-profile="' +
          i +
          '"><span class="swatch" style="background:' +
          c.color +
          '"></span>' +
          esc(c.name) +
          '</button></td>' +
          ['security', 'economy', 'military']
            .map((metric) => {
              const delta = last ? last.after[i][metric] - last.before[i][metric] : 0;
              return (
                '<td>' +
                c[metric] +
                (delta
                  ? '<span class="delta ' + (delta < 0 ? 'neg' : '') + '">' + signed(delta) + '</span>'
                  : '') +
                '</td>'
              );
            })
            .join('') +
          '<td>' +
          (s.role === 'host' || s.role === i
            ? '<button class="score" data-score="' + i + '">' + c.points + '</button>'
            : c.points) +
          '</td>' +
          (s.role === 'host'
            ? '<td>' +
              s.connections[i] +
              '</td><td>' +
              (s.decisions[i] ? esc(s.decisions[i].label) : '—') +
              '</td>'
            : '') +
          '</tr>',
      )
      .join('') +
    '</tbody></table></div>'
  );
}
function render(s) {
  const host = s.role === 'host',
    board = s.role === 'board',
    own = s.countries[s.role];
  const unread = s.messages.filter((m) => m.to === s.role && !m.read).length;
  const toConfirm = s.agreements.filter(
    (a) => a.status === 'pending' && a.members.includes(s.role) && !a.accepted.includes(s.role),
  ).length;
  document.body.classList.toggle('board', board);
  $('timeline').innerHTML = s.rounds
    .map(
      (r, i) =>
        '<div class="step ' +
        (s.round === i + 1 ? 'current' : s.round > i + 1 ? 'done' : '') +
        '"><strong>' +
        esc(r.title) +
        '</strong>' +
        r.minutes +
        ' мин</div>',
    )
    .join('');
  $('overview').innerHTML =
    '<div><small>' +
    esc(phaseName[s.phase]) +
    '</small><strong class="phase">' +
    esc(own?.name ?? s.config?.title ?? (board ? 'Общий экран' : 'Ведущий')) +
    '</strong></div>' +
    '<div><small>Напряжённость</small><strong>' +
    s.tension +
    '<small>из 100</small></strong></div><div><small>Риск эскалации</small><strong class="' +
    (s.risk >= 65 ? 'elevated' : '') +
    '">' +
    s.risk +
    '<small>из 100</small></strong></div><div><small>До конца этапа</small><strong id="timer">—</strong></div>';
  $('briefing').innerHTML =
    '<div class="eyebrow">' +
    (s.round ? 'Раунд ' + s.round : 'Введение · 10 минут') +
    '</div><h2>' +
    esc(s.config?.title ?? (host ? 'Распределите роли' : 'Подготовка делегации')) +
    '</h2>' +
    '<p>' +
    esc(
      s.config?.brief ??
        (host
          ? 'Покажите QR-код и подтвердите заявки делегаций. Первый раунд начнётся по вашей команде.'
          : 'Прочитайте профиль страны и обсудите цели внутри команды.'),
    ) +
    '</p>' +
    (s.version>=3 && s.round<=1 ? '<details class="regional-history" open><summary>Предыстория конфликта</summary><p>'+esc(s.setting)+'</p></details>' : '') +
    (own
      ? '<div class="roles"><h3>' +
        esc(own.name) +
        '</h3><p>' +
        esc(own.profile) +
        '</p><p><strong>Восприятие угроз.</strong> ' +
        esc(own.threat) +
        '</p><p><strong>Открытая цель.</strong> ' +
        esc(own.goal) +
        '</p><p><strong>Конфиденциальная цель.</strong> ' +
        esc(s.own.goal) +
        '</p><div class="own-stats" aria-label="Показатели делегации">' +
        ['security', 'economy', 'military']
          .map((k) => '<div><small>' + metricNames[k] + '</small><strong>' + own[k] + '</strong></div>')
          .join('') +
        '</div></div><div class="inline compact"><a class="tag ' +
        (unread ? 'alert' : '') +
        '" href="#negotiations">Переговоры' +
        (unread ? ' · ' + unread + ' новых' : '') +
        '</a><a class="tag ' +
        (toConfirm ? 'alert' : '') +
        '" href="#pacts">Соглашения' +
        (toConfirm ? ' · к ответу ' + toConfirm : '') +
        '</a></div>'
      : '') +
    (s.own?.intel ? source(s.own.intel) : '');
  $('controls').innerHTML = host
    ? teacherControls(s)
    : s.phase === 'open'
      ? s.decisions[s.role]
        ? '<p class="tag">Решение зафиксировано</p>'
        : '<p class="muted">Подтвердите одно итоговое решение от всей делегации.</p>'
      : '';
  const submitted = !host && s.decisions[s.role];
  const key = [s.role, s.round, s.phase].join('/');
  const nextDecisionKey = key + '/' + Boolean(submitted);
  if (decisionKey !== nextDecisionKey) {
    decisionKey = nextDecisionKey;
    $('decision').innerHTML =
      !host && !board && s.phase === 'open' && !submitted
        ? decisionForm(s)
        : submitted && s.phase === 'open'
          ? '<p><strong>' +
            esc(s.config.options[s.decisions[s.role].action]?.label) +
            '</strong></p><p class="muted">' +
            esc(s.decisions[s.role].reason) +
            '</p>'
          : '';
    bindDecision();
  }
  if (formsKey !== key) {
    formsKey = key;
    $('compose').innerHTML = !host && !board && s.phase === 'open' ? composeForm(s) : '';
    $('proposal').innerHTML =
      !host && !board && s.phase === 'open' && [1, 3, 4].includes(s.round) ? proposalForm(s) : '';
    bindForms();
  }
  $('countries').innerHTML = tableCountries(s);
  renderBoard(s);
  renderMessages(s);
  renderAgreements(s);
  $('history').innerHTML = results(s);
  $('trust').innerHTML = trust(s);
  $('teacher').hidden = !host;
  if (host) {
    $('dossiers').innerHTML =
      s.dossiers
        .map(
          (d, i) =>
            '<details data-dossier="' +
            i +
            '" ' +
            (openDossiers.has(String(i)) ? 'open' : '') +
            '><summary>' +
            esc(s.countries[i].name) +
            '</summary><p class="compact">' +
            esc(d.goal) +
            '</p>' +
            (d.intel ? source(d.intel) : '') +
            (s.decisions[i]?.reason ? '<p class="muted">' + esc(s.decisions[i].reason) + '</p>' : '') +
            '</details>',
        )
        .join('') +
      (s.truth.length
        ? '<p class="compact"><strong>Проверенные факты.</strong> ' + esc(s.truth.join(' ')) + '</p>'
        : '');
    if (!$('adjustForm')) {
      $('adjust').innerHTML =
        '<form id="adjustForm" class="field-stack"><h3>Скорректировать баллы</h3><div class="inline"><label>Делегация <select name="team">' +
        options(s) +
        '</select></label><label>Баллы <input name="amount" type="number" min="-25" max="25" step="1" required></label></div><label>Причина <input name="reason" maxlength="160" required></label><div><button type="submit">Применить</button></div><p class="form-result" role="status"></p></form>';
      $('adjustForm').onsubmit = (e) => {
        e.preventDefault();
        const f = e.currentTarget,
          d = new FormData(f);
        mutate(
          'adjust',
          { team: Number(d.get('team')), amount: Number(d.get('amount')), reason: d.get('reason') },
          'Корректировка записана.',
          f,
        );
      };
    }
  }
  adaptTables($('dashboard'));
}
const openDossiers = new Set();
$('dossiers').addEventListener(
  'toggle',
  (event) => {
    if (event.target.matches('details[data-dossier]')) {
      if (event.target.open) openDossiers.add(event.target.dataset.dossier);
      else openDossiers.delete(event.target.dataset.dossier);
    }
  },
  true,
);
function source(info) {
  return (
    '<div class="source"><span class="tag">' +
    esc(info[2]) +
    '</span> <strong>' +
    esc(info[0]) +
    '</strong><p>' +
    esc(info[1]) +
    '</p></div>'
  );
}
function teacherControls(s) {
  const pending = s.pending
    .map(
      (p) =>
        '<div class="record"><strong>' +
        esc(p.name) +
        '</strong> · ' +
        esc(s.countries[p.team].name) +
        '<div class="inline"><button data-join="approve" data-id="' +
        p.id +
        '" ' +
        (s.taken.includes(p.team) ? 'disabled' : '') +
        '>Подтвердить</button><button data-join="reject" data-id="' +
        p.id +
        '">Отклонить</button></div></div>',
    )
    .join('');
  const button =
    s.phase === 'open'
      ? '<button class="primary" data-stage="close">Завершить раунд</button>'
      : s.phase === 'finished'
        ? ''
        : '<button class="primary" data-stage="start">Открыть раунд ' + (s.round + 1) + '</button>';
  return (
    '<div class="inline">' +
    button +
    (s.phase === 'open' ? '<span class="muted">' + s.submitted.length + ' из 6 решений</span>' : '') +
    '<button data-link>Ссылка ведущего</button><a class="tag" href="' +
    esc(link('board', s.joinInvite)) +
    '" target="_blank" rel="noopener">Общий экран</a></div>' +
    pending
  );
}
let archivedRound = null;
let boardMarkers = [];

const activePact = (a) => ['active', 'fulfilled'].includes(a.status);
const boardMarkup = new Map();
const replaceMarkup = (id, html) => {
  const target = $(id);
  if (!target || boardMarkup.get(id) === html) return;
  boardMarkup.set(id, html);
  target.innerHTML = html;
};

function renderBoard(s) {
  const archived = s.results.find((r) => r.round === archivedRound);
  const last = archived ?? s.results.at(-1);
  const agreements = archived
    ? s.agreements.filter(
        (a) =>
          a.round <= archived.round && (activePact(a) || (a.status === 'breached' && archived.round < 4)),
      )
    : s.agreements.filter(activePact);
  const rounds = [[0, 'Сейчас'], ...s.results.map((r) => [r.round, 'Раунд ' + r.round])];
  replaceMarkup(
    'mapRounds',
    rounds
      .map(
        ([round, label]) =>
          '<button data-map-round="' +
          round +
          '" aria-pressed="' +
          (round === (archived?.round ?? 0)) +
          '">' +
          label +
          '</button>',
      )
      .join(''),
  );

  boardMarkers = mapDraw($('map'), s, last, agreements, archived?.round ?? s.round);
  replaceMarkup(
    'mapMarkers',
    boardMarkers
      .map((marker) => {
        const name = marker.teams.map((id) => s.countries[id].name).join(' — ');
        const [x, y] = marker.point;
        return (
          '<button class="map-token" data-map-border="' +
          marker.key +
          '" style="--token-x:' +
          x / 10.4 +
          '%;--token-y:' +
          y / 7 +
          '%" aria-label="' +
          esc(name + (marker.disruption ? ' · Сбои транзита' : ' · Изменение на границе')) +
          '">' +
          (marker.disruption ? '!' : marker.movers.length ? '▲' : '−') +
          '</button>'
        );
      })
      .join(''),
  );

  const summary = last
    ? 'Напряжённость ' + last.tensionBefore + ' → ' + last.tension + ' · риск ' + last.risk + ' из 100'
    : 'Изменения появятся после раскрытия решений.';
  replaceMarkup(
    'mapNote',
    '<div class="board-caption"><strong>' +
      (last ? 'Раскрытие · раунд ' + last.round : 'Игровое поле') +
      '</strong><span>' +
      summary +
      '</span></div><p class="atlas-dispute"><strong>Плато Рейн принадлежит Гелиону.</strong> Восточный участок оспаривает Вестария. Дарвения и Евория заинтересованы в доступе к ресурсам и транзиту.</p>' +
      (boardMarkers.some((m) => m.disruption)
        ? '<p class="transit-alert"><strong>Сбои транзита на плато Рейн.</strong> Вестария, Гелион и Евория: −3 к экономике.</p>'
        : '') +
      (agreements.length
        ? '<div class="map-pacts inline">' +
          agreements
            .map(
              (a) =>
                '<button data-map-pact="' +
                esc(a.id) +
                '">Соглашение · ' +
                esc(s.terms[a.term].name) +
                '</button>',
            )
            .join('') +
          '</div>'
        : ''),
  );
}

function borderDetails(key) {
  const marker = boardMarkers.find((m) => m.key === key);
  if (!marker) return;
  const last = current.results.find((r) => r.round === archivedRound) ?? current.results.at(-1);
  const title = marker.teams.map((id) => current.countries[id].name).join(' — ');
  dialog(
    title,
    '<p><strong>Раунд ' +
      last.round +
      '.</strong> Доверие ' +
      last.trustBefore[key] +
      ' → ' +
      last.trust[key] +
      ' (' +
      signed(marker.delta) +
      ').</p>' +
      marker.teams
        .map((id) => '<p>' + esc(current.countries[id].name) + ' · ' + esc(last.choices[id].label) + '</p>')
        .join('') +
      (marker.disruption
        ? '<p class="transit-alert">Сбой транзита дал −3 к экономике Вестарии, Гелиона и Евории.</p>'
        : ''),
  );
}

function pactDetails(id) {
  const a = current.agreements.find((item) => item.id === id);
  if (!a) return;
  const historic = archivedRound !== null && archivedRound < 4;
  const terms = current.terms[a.term].actions
    .map(
      (action) =>
        ({
          ready: 'повысить готовность',
          hold: 'сохранить режим',
          limit: 'снизить готовность',
          disclose: 'обменяться информацией',
          mediate: 'выступить посредником',
          verify: 'допустить наблюдателей',
        })[action],
    )
    .join(', ');
  dialog(
    current.terms[a.term].name,
    '<p>' +
      (historic ? 'Действует' : pactState[a.status]) +
      ' · раунд ' +
      a.round +
      '</p>' +
      signatures(current, a) +
      (a.clause?'<p><strong>Согласованное обязательство.</strong> '+esc(a.clause)+'</p>':'') +
      '<p class="compact">Для исполнения каждый участник в четвёртом раунде должен выбрать одно из действий: ' +
      esc(terms) +
      '.</p>' +
      (!historic && a.breachedBy?.length
        ? '<p class="transit-alert">Нарушили: ' +
          a.breachedBy.map((i) => esc(current.countries[i].name)).join(', ') +
          '</p>'
        : ''),
  );
}

function decisionForm(s) {
  return (
    '<form id="decisionForm" class="field-stack"><h3>Решение делегации</h3>' +
    '<div class="move-deck">' +
    Object.entries(s.config.options)
      .map(
        ([id, o]) =>
          '<label class="option move-card"><input type="radio" name="choice" value="' +
          esc(id) +
          '" required><span class="move-content"><strong>' +
          esc(o.label) +
          '</strong><span class="move-effects">' +
          [
            ['security', 'Безопасность'],
            ['economy', 'Экономика'],
            ['military', 'Потенциал'],
            ['tension', 'Напряжённость'],
          ]
            .map(([key, title]) => '<span><small>' + title + '</small><b>' + signed(o[key]) + '</b></span>')
            .join('') +
          '</span>' +
          (s.round === 4 && o.category
            ? '<small>Для договора: ' + esc(s.config.options[o.category]?.label ?? o.category) + '</small>'
            : '') +
          '</span></label>',
      )
      .join('') +
    '</div>' +
    '<label>Обоснование <textarea name="reason" maxlength="240" rows="2" '+(s.version>=2?'required minlength="25" placeholder="Объясните, как решение влияет на угрозы и интересы вашей страны"':'')+'></textarea></label><div><button type="submit" class="primary">Зафиксировать решение</button></div><p class="form-result" role="status"></p></form>'
  );
}
function composeForm(s) {
  return (
    '<form id="messageForm" class="field-stack"><h3>Написать делегации</h3><div class="inline"><label>Кому <select name="to" required><option value="">Выберите</option>' +
    options(s, s.role) +
    '</select></label><label>Тип <select name="kind">' +
    Object.entries(kinds)
      .filter(([k]) => k !== 'intel' || s.own?.intel)
      .map(([k, v]) => '<option value="' + k + '">' + v + '</option>')
      .join('') +
    '</select></label></div><label id="messageText">Текст <textarea name="body" maxlength="500" rows="2" required></textarea></label><div><button type="submit">Отправить</button></div><p class="form-result" role="status"></p></form>'
  );
}
function proposalForm(s) {
  return (
    '<form id="pactForm" class="field-stack"><h3>Новый проект</h3><label>Тип <select name="term">' +
    Object.entries(s.terms)
      .filter(([k]) => s.round !== 1 || k === 'confidence')
      .map(([k, v]) => '<option value="' + k + '">' + esc(v.name) + '</option>')
      .join('') +
    '</select></label>' +
    '<p id="termRule" class="muted"></p><div class="checklist">' +
    s.countries
      .map((c, i) =>
        i === s.role
          ? ''
          : '<label><input name="members" type="checkbox" value="' + i + '"> ' + esc(c.name) + '</label>',
      )
      .join('') +
    '</div>' +
    (s.version>=3 ? '<label>Конкретное обязательство сторон <textarea name="clause" minlength="30" maxlength="240" rows="3" required placeholder="Например: участники заранее уведомляют друг друга о крупных учениях и допускают наблюдателей"></textarea></label><p class="muted">Условие видно всем участникам договора. Автоматическая проверка исполнения зависит от выбранного типа соглашения и итоговых действий в четвёртом раунде.</p>' : '') +
    '<div><button type="submit">Предложить соглашение</button></div><p class="form-result" role="status"></p></form>'
  );
}
function bindDecision() {
  $('decisionForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.currentTarget,
      d = new FormData(f);
    if (confirm('Зафиксировать итоговое решение делегации?'))
      mutate('decide', { choice: d.get('choice'), reason: d.get('reason') }, 'Решение принято сервером.', f);
  });
}
function bindForms() {
  const messenger = $('messageForm');
  if (messenger) {
    messenger.elements.kind.onchange = () => {
      const auto = messenger.elements.kind.value === 'intel';
      $('messageText').hidden = auto;
      messenger.elements.body.required = !auto;
    };
    messenger.onsubmit = async (e) => {
      e.preventDefault();
      const f = e.currentTarget,
        d = new FormData(f);
      if (
        await mutate(
          'message',
          { to: Number(d.get('to')), kind: d.get('kind'), body: d.get('body') },
          'Доставлено в кабинет получателя.',
          f,
        )
      )
        f.elements.body.value = '';
    };
  }
  const pact = $('pactForm');
  if (pact) {
    const actionLabels = {
      ready: 'повышение готовности',
      hold: 'сохранение режима',
      limit: 'снижение готовности',
      disclose: 'обмен информацией',
      mediate: 'посредничество',
      verify: 'допуск наблюдателей',
    };
    const update = () =>
      ($('termRule').textContent =
        'Для исполнения в четвёртом раунде каждый участник выбирает одно из действий: ' +
        current.terms[pact.elements.term.value].actions.map((a) => actionLabels[a]).join(', ') +
        '. Повторные договоры одного типа с участием той же страны не суммируются.');
    pact.elements.term.onchange = update;
    update();
    pact.onsubmit = (e) => {
      e.preventDefault();
      const f = e.currentTarget,
        d = new FormData(f);
      mutate(
        'propose',
        { term: d.get('term'), members: d.getAll('members').map(Number), clause: d.get('clause') ?? '' },
        'Проект доставлен всем участникам.',
        f,
      );
    };
  }
}
function renderMessages(s) {
  const count = s.messages.filter((m) => m.to === s.role && !m.read).length;
  $('unread').innerHTML = count
    ? '<span class="tag alert" aria-label="Непрочитанные сообщения">' + count + ' новых</span>'
    : '';
  const previous = $('messages').querySelector('.messages-scroll');
  const top = previous?.scrollTop ?? 0;
  $('messages').innerHTML = s.messages.length
    ? '<div class="messages-scroll">' +
      [...s.messages]
        .reverse()
        .map(
          (m) =>
            '<div class="record ' +
            (m.to === s.role && !m.read ? 'new' : '') +
            '"><div class="spread"><strong>' +
            esc(s.countries[m.from].name) +
            ' → ' +
            esc(s.countries[m.to].name) +
            '</strong><time class="muted">' +
            fmtTime(m.at) +
            '</time></div><div class="muted">Раунд ' +
            m.round +
            ' · ' +
            kinds[m.kind] +
            '</div><p>' +
            esc(m.body) +
            '</p>' +
            (m.to === s.role && !m.read
              ? '<button class="compact" data-read="' + m.id + '">Прочитано</button>'
              : m.from === s.role
                ? '<div class="muted">' + (m.read ? 'Прочитано получателем' : 'Доставлено') + '</div>'
                : '') +
            '</div>',
        )
        .join('') +
      '</div>'
    : '<p class="pad muted">Сообщений пока нет.</p>';
  const updated = $('messages').querySelector('.messages-scroll');
  if (updated) updated.scrollTop = top;
}
function signatures(s, a) {
  return (
    '<ul class="signatures" aria-label="Подтверждения делегаций">' +
    a.members
      .map((i) => {
        const confirmed = a.accepted.includes(i);
        return (
          '<li class="' +
          (confirmed ? 'signed' : '') +
          '"><strong>' +
          esc(s.countries[i].name) +
          '</strong><small>' +
          (confirmed ? 'Подтверждено' : 'Ожидает') +
          '</small></li>'
        );
      })
      .join('') +
    '</ul>'
  );
}
function renderAgreements(s) {
  const pending = s.agreements.filter(
    (a) => a.status === 'pending' && a.members.includes(s.role) && !a.accepted.includes(s.role),
  );
  $('agreements').innerHTML =
    (pending.length
      ? '<p class="record tag alert">' + pending.length + ' проектов ждут вашего ответа</p>'
      : '') +
    (s.agreements.length
      ? s.agreements
          .map(
            (a) =>
              '<div class="record pact-card"><div class="spread"><strong>' +
              esc(s.terms[a.term].name) +
              '</strong><span class="tag ' +
              (a.status === 'breached' ? 'alert' : '') +
              '">' +
              pactState[a.status] +
              '</span></div>' +
              (a.clause?'<p class="pact-clause"><strong>Условия:</strong> '+esc(a.clause)+'</p>':'') +
              signatures(s, a) +
              '<p class="muted">Подтверждения ' +
              a.accepted.length +
              ' / ' +
              a.members.length +
              (a.breachedBy?.length
                ? ' · Нарушили: ' + a.breachedBy.map((i) => esc(s.countries[i].name)).join(', ')
                : '') +
              '</p>' +
              (pending.includes(a)
                ? '<div class="inline"><button data-pact="accept" data-id="' +
                  a.id +
                  '">Подтвердить</button><button data-pact="decline" data-id="' +
                  a.id +
                  '">Отклонить</button></div>'
                : '') +
              '</div>',
          )
          .join('')
      : '<p class="pad muted">Соглашений пока нет.</p>');
}
function trust(s) {
  return (
    '<div class="scroll"><table><thead><tr><th>Государство</th>' +
    s.countries.map((c) => '<th>' + esc(c.name) + '</th>').join('') +
    '</tr></thead><tbody>' +
    s.countries
      .map(
        (c, i) =>
          '<tr><th scope="row">' +
          esc(c.name) +
          '</th>' +
          s.countries
            .map(
              (_, j) => '<td>' + (i === j ? '—' : s.trust[[i, j].sort((a, b) => a - b).join('-')]) + '</td>',
            )
            .join('') +
          '</tr>',
      )
      .join('') +
    '</tbody></table></div>'
  );
}
const openResults = new Set();
$('history').addEventListener(
  'toggle',
  (event) => {
    if (event.target.matches('details[data-result]')) {
      if (event.target.open) openResults.add(event.target.dataset.result);
      else openResults.delete(event.target.dataset.result);
    }
  },
  true,
);
function results(s) {
  if (!s.results.length) return '<p class="pad muted">Изменения появятся после закрытия первого раунда.</p>';
  const final =
    s.phase === 'finished'
      ? '<div class="pad"><h3>Итог кризиса: ' + esc(s.crisis?.name ?? 'Завершение противостояния') + '</h3><p>' + esc(s.crisis?.description ?? 'Оцените динамику риска и решений делегаций.') + '</p><h3>Итоговые баллы и цели</h3><div class="scroll"><table><thead><tr><th>Делегация</th><th>Баллы</th><th>Открытая цель</th><th>Конфиденциальная цель</th></tr></thead><tbody>' +
        s.countries
          .map((c, i) => ({ c, i }))
          .sort((a, b) => b.c.points - a.c.points)
          .map(
            ({ c, i }) =>
              '<tr><td>' +
              esc(c.name) +
              '</td><td>' +
              c.points +
              '</td><td>' +
              (s.outcomes[i].open ? 'Достигнута' : 'Не достигнута') +
              '</td><td>' +
              (Object.hasOwn(s.outcomes[i], 'confidential')
                ? s.outcomes[i].confidential
                  ? 'Достигнута'
                  : 'Не достигнута'
                : 'Доступна делегации и ведущему') +
              '</td></tr>',
          )
          .join('') +
        '</tbody></table></div><p class="compact muted">Обсудите, какие меры делали одну страну безопаснее, но увеличивали риск для соседей. Какие источники повлияли на решения и какие договоры команды смогли выполнить?</p></div>'
      : '';
  return (
    final +
    [...s.results]
      .reverse()
      .map(
        (r) =>
          '<details class="result-block" data-result="' +
          r.round +
          '" ' +
          (openResults.has(String(r.round)) ? 'open' : '') +
          '><summary>Раунд ' +
          r.round +
          ' · ' +
          esc(s.rounds[r.round - 1].title) +
          '</summary><p class="muted">Напряжённость ' +
          r.tensionBefore +
          ' → ' +
          r.tension +
          ' · риск ' +
          r.risk +
          ' из 100</p><button class="compact" data-map-round="' +
          r.round +
          '">Показать на карте</button><div class="scroll"><table><thead><tr><th>Делегация</th><th>Решение</th><th>Безопасность</th><th>Экономика</th><th>Потенциал</th></tr></thead><tbody>' +
          r.choices
            .map(
              (choice, i) =>
                '<tr><td>' +
                esc(s.countries[i].name) +
                '</td><td>' +
                esc(choice.label) +
                (choice.reason
                  ? '<small class="muted" style="display:block;white-space:normal">' +
                    esc(choice.reason) +
                    '</small>'
                  : '') +
                '</td>' +
                ['security', 'economy', 'military']
                  .map((k) => '<td>' + signed(r.after[i][k] - r.before[i][k]) + '</td>')
                  .join('') +
                '</tr>',
            )
            .join('') +
          '</tbody></table></div></details>',
      )
      .join('')
  );
}
function dialog(title, html) {
  $('modalTitle').textContent = title;
  $('modalBody').innerHTML = html;
  adaptTables($('modalBody'));
  if (!$('modal').open) $('modal').showModal();
}
function scoreDetails(i) {
  const s = current;
  const rows = s.notes.filter((n) => n.team === i);
  dialog(
    'История · ' + s.countries[i].name,
    rows.length
      ? '<div class="scroll"><table><thead><tr><th>Этап</th><th>Время</th><th>Показатель и причина</th><th>Изменение</th><th>Сумма</th></tr></thead><tbody>' +
          [...rows]
            .reverse()
            .map(
              (n) =>
                '<tr><td>' +
                (n.round ? 'Раунд ' + n.round : 'Введение') +
                '</td><td>' +
                fmtTime(n.at) +
                '</td><td><strong>' +
                esc(metricNames[n.metric]) +
                '</strong><div class="muted" style="white-space:normal">' +
                esc(n.reason) +
                '</div></td><td>' +
                signed(n.change) +
                '</td><td>' +
                n.total +
                '</td></tr>',
            )
            .join('') +
          '</tbody></table></div>'
      : '<p>Начислений и изменений пока нет. Стартовые показатели указаны в кабинете.</p>',
  );
}
function profileDetails(i) {
  const s = current,
    c = s.countries[i];
  const neighbors = s.borders
    .filter((b) => b.includes(i))
    .map((b) => {
      const j = b.find((k) => k !== i);
      return esc(s.countries[j].name) + ' · ' + s.trust[b.join('-')];
    });
  const special = s.role === 'host' ? s.dossiers[i] : s.role === i ? s.own : null;
  dialog(
    c.name,
    '<div class="field-stack"><p>' +
      esc(c.profile) +
      '</p><p><strong>Столица.</strong> ' +
      esc(c.capital) +
      '</p><p><strong>Восприятие угроз.</strong> ' +
      esc(c.threat) +
      '</p><p><strong>Открытая цель.</strong> ' +
      esc(c.goal) +
      '</p><p><strong>Доверие на границах.</strong> ' +
      neighbors.join(', ') +
      '</p>' +
      (special ? '<p><strong>Конфиденциальная цель.</strong> ' + esc(special.goal) + '</p>' : '') +
      '</div>',
  );
}
function linkDialog(type) {
  const s = current;
  const isHost = s.role === 'host';
  const url =
    type === 'host'
      ? link('host', token)
      : isHost
        ? link('join', s.joinInvite)
        : link('team', s.teamInvite, s.role);
  dialog(
    type === 'host' ? 'Ссылка ведущего' : isHost ? 'QR-код для делегаций' : 'Подключение команды',
    '<p class="muted">' +
      (type === 'host'
        ? 'Сохраните эту ссылку для восстановления управления комнатой.'
        : isHost
          ? 'Покажите QR-код студентам. После сканирования они выберут страну и отправят заявку.'
          : 'Поделитесь ссылкой с участниками вашей делегации.') +
      '</p>' +
      (type === 'host' ? '' : '<div class="qr" id="qr" aria-label="Код подключения"></div>') +
      '<div class="field-stack"><input id="shareLink" aria-label="Ссылка" readonly value="' +
      esc(url) +
      '"><div><button id="copy">Копировать ссылку</button></div><p id="copyResult" class="form-result" role="status"></p></div>',
  );
  if ($('qr') && window.QRCode)
    new window.QRCode($('qr'), {
      text: url,
      width: 222,
      height: 222,
      correctLevel: window.QRCode.CorrectLevel.M,
    });
  $('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(url);
      $('copyResult').textContent = 'Ссылка скопирована.';
    } catch {
      $('shareLink').select();
      $('copyResult').textContent = 'Выделенная ссылка готова к копированию.';
    }
  };
}
$('qrButton').onclick = () => linkDialog('qr');
document.addEventListener('click', (e) => {
  if (!current) return;
  const el = e.target.closest('button');
  if (!el) return;
  if (el.dataset.mapRound !== undefined) {
    archivedRound = Number(el.dataset.mapRound) || null;
    renderBoard(current);
    if (el.closest('#history')) $('mapRounds')?.scrollIntoView({ block: 'center' });
    $('mapRounds')?.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
  }
  if (el.dataset.mapBorder) borderDetails(el.dataset.mapBorder);
  if (el.dataset.mapPact) pactDetails(el.dataset.mapPact);
  if (el.dataset.score !== undefined) scoreDetails(Number(el.dataset.score));
  if (el.dataset.profile !== undefined) profileDetails(Number(el.dataset.profile));
  if (el.dataset.link !== undefined) linkDialog('host');
  if (el.dataset.join)
    mutate(
      el.dataset.join,
      { id: el.dataset.id },
      el.dataset.join === 'approve' ? 'Делегация подключена.' : 'Заявка отклонена.',
    );
  if (el.dataset.pact) mutate(el.dataset.pact, { id: el.dataset.id }, 'Ответ записан.');
  if (el.dataset.read) mutate('read', { ids: [el.dataset.read] });
  if (el.dataset.stage) {
    if (
      el.dataset.stage === 'close' &&
      current.submitted.length < 6 &&
      !confirm('Не все делегации подали решения. Закрыть раунд и применить решения по умолчанию?')
    )
      return;
    mutate(
      el.dataset.stage,
      {},
      el.dataset.stage === 'close' ? 'Раунд закрыт. Показатели пересчитаны.' : 'Раунд открыт.',
    );
  }
});
if (room) {
  $('landing').hidden = true;
  if (token || mode === 'board') poll();
  else if (mode !== 'host') showJoin();
  else notice('Откройте полную ссылку ведущего с ключом доступа.', true);
}
setInterval(poll, 3300);
setInterval(clock, 1000);
