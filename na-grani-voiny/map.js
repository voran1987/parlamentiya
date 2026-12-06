const hub = [
  [302, 155],
  [455, 155],
  [529, 283],
  [396, 399],
  [265, 281],
];
const rim = [
  [226, 29],
  [578, 27],
  [715, 278],
  [501, 446],
  [130, 390],
];
const coast = [
  [
    [328, 17],
    [437, 23],
  ],
  [
    [657, 65],
    [685, 145],
  ],
  [
    [695, 331],
    [626, 384],
    [578, 408],
  ],
  [
    [375, 457],
    [247, 444],
  ],
  [
    [76, 317],
    [89, 218],
    [137, 137],
    [166, 79],
  ],
];
const ring = [0, 1, 2, 5, 4];
const center = [
  [242, 104],
  [550, 108],
  [591, 326],
  [399, 327],
  [166, 300],
  [355, 415],
];
const cities = [
  [224, 121],
  [547, 123],
  [608, 302],
  [358, 270],
  [158, 262],
  [387, 425],
];
const edgePoints = {
  '0-1': [389, 115],
  '0-3': [365, 161],
  '0-4': [244, 199],
  '1-2': [558, 230],
  '1-3': [479, 207],
  '2-3': [472, 325],
  '2-5': [506, 381],
  '3-4': [282, 236],
  '3-5': [340, 355],
  '4-5': [221, 386],
};
const relief = [
  [
    [128, 156],
    [175, 133],
    [207, 151],
    [258, 142],
    [284, 164],
  ],
  [
    [125, 179],
    [171, 156],
    [219, 175],
    [252, 168],
  ],
  [
    [509, 93],
    [560, 77],
    [596, 100],
    [623, 137],
  ],
  [
    [542, 64],
    [592, 63],
    [634, 100],
  ],
  [
    [528, 322],
    [572, 339],
    [607, 316],
    [641, 323],
  ],
  [
    [500, 344],
    [549, 363],
    [596, 350],
  ],
  [
    [170, 324],
    [223, 306],
    [246, 325],
    [259, 355],
  ],
  [
    [146, 340],
    [195, 325],
    [238, 349],
  ],
];
export function mapDraw(canvas, s, last, agreements, round) {
  const markers = [];
  const disruption = last?.choices[2]?.tension >= 3 && last?.choices[3]?.tension >= 3;
  const c = canvas.getContext('2d');
  if (!c) return;
  c.setTransform(canvas.width / 790, 0, 0, canvas.height / 530, 0, 0);
  const line = (points, color, width = 1, fill = null) => {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    if (fill) {
      c.closePath();
      c.fillStyle = fill;
      c.fill();
    }
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  };
  const dot = (x, y, r, fill, stroke = null) => {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
    if (stroke) {
      c.lineWidth = 1.5;
      c.strokeStyle = stroke;
      c.stroke();
    }
  };
  const label = (text, x, y, size, color = '#24453c', align = 'center', family = 'Arial', weight = 500) => {
    c.font = weight + ' ' + size + 'px ' + family;
    c.textAlign = align;
    c.fillStyle = color;
    c.fillText(text, x, y);
  };
  c.fillStyle = '#dce6e6';
  c.fillRect(0, 0, 790, 530);
  for (let x = 28; x < 790; x += 30) for (let y = 19; y < 530; y += 30) dot(x, y, 0.8, '#adc0c0');
  label('С', 747, 58, 18, '#24453c');
  line(
    [
      [747, 64],
      [737, 86],
      [747, 81],
      [757, 86],
      [747, 64],
    ],
    '#24453c',
    1,
    '#24453c',
  );
  ring.forEach((country, i) => {
    const next = (i + 1) % 5;
    line(
      [hub[i], rim[i], ...coast[i], rim[next], hub[next]],
      '#46575a',
      1.8,
      s.countries[country].color + '72',
    );
  });
  line(hub, '#46575a', 1.8, s.countries[3].color + '82');
  c.globalAlpha = 0.44;
  for (const terrace of relief) line(terrace, '#677f70', 0.9);
  c.globalAlpha = 1;
  c.setLineDash([6, 5]);
  line(
    [
      [177, 260],
      [273, 270],
      [358, 270],
      [445, 280],
      [573, 307],
      [603, 389],
      [679, 437],
    ],
    disruption ? '#a64b37' : '#456d63',
    disruption ? 3 : 2,
  );
  line(
    [
      [224, 121],
      [282, 192],
      [358, 270],
      [386, 374],
      [387, 425],
      [422, 477],
    ],
    '#456d63',
    2,
  );
  c.setLineDash([]);
  if (round >= 2) {
    c.setLineDash([3, 5]);
    dot(476, 302, 31, '#c24b2520', '#a8533e');
    c.setLineDash([]);
  }
  if (round >= 4) dot(272, 87, 28, '#b8452525', '#a8533e');
  label('Плато Рейн', 485, 276, 12, '#713e2e');
  label('Пролив', 544, 429, 12, '#486961');
  for (const [x, y, text] of [
    [272, 87, 'База Ардаля'],
    [217, 282, 'Рудный узел'],
    [470, 302, 'Водохранилище'],
    [440, 390, 'Релейная станция'],
  ]) {
    c.fillStyle = '#f6f7ed';
    c.fillRect(x - 7, y - 7, 14, 14);
    c.fillStyle = '#63513d';
    c.fillRect(x - 5, y - 5, 10, 10);
    label(text, x + 8, y + 5, 10, '#4e4b37', 'left');
  }
  for (const pact of agreements) {
    for (const member of pact.members.filter((i) => i !== pact.from)) {
      line([cities[pact.from], cities[member]], '#286a57', 2.7);
    }
  }
  for (const [a, b] of s.borders) {
    const key = a + '-' + b;
    const point = edgePoints[key];
    if (!point || !last) continue;
    const movers = [a, b].filter((i) => last.choices[i].tension >= 3);
    const delta = last.trust[key] - last.trustBefore[key];
    if (!movers.length && delta >= 0) continue;
    if (movers.length === 2) {
      for (const i of movers) {
        const [cx, cy] = cities[i];
        const distance = Math.hypot(cx - point[0], cy - point[1]);
        if (!distance) continue;
        const x = point[0] + ((cx - point[0]) * 25) / distance;
        const y = point[1] + ((cy - point[1]) * 25) / distance;
        line(
          [
            [x, y - 6],
            [x + 7, y + 6],
            [x - 7, y + 6],
          ],
          '#fff9ef',
          1.3,
          '#993d28',
        );
      }
    }
    markers.push({ key, point, teams: [a, b], movers, delta, disruption: disruption && key === '2-3' });
  }
  s.countries.forEach((country, i) => {
    const [x, y] = center[i],
      [cx, cy] = cities[i];
    label(country.name, x, y - 13, 19, '#193630', 'center', 'Georgia', 700);
    dot(cx, cy, 4, '#1c3732', '#fff');
    label(country.capital, cx + 8, cy + 4, 11, '#1c3732', 'left');
  });
  label('М О Р Е   Л И Р Ы', 628, 477, 14, '#547773');
  return markers;
}
