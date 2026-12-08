/* Тактическая доска для футбола на электроколясках */
(() => {
  'use strict';

  /* ============================ helpers ============================ */
  const $ = (s) => document.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const uid = () => 'p' + Math.random().toString(36).slice(2, 8);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const normA = (a) => ((a % 360) + 360) % 360;
  const lerpAngle = (a, b, t) => {
    let d = ((b - a + 540) % 360) - 180;
    return a + d * t;
  };

  /* ============================ constants ============================ */
  const FW = 28, FH = 15; // площадка FIPFA, метры (25–30 × 14–18)
  const M = 1.0;          // запас за аутами, метры
  const BENCH = 2.4;      // полоса запасных над полем, метры
  const WORLD_TOP = -(M + BENCH);          // верх доски, метры
  const WW = FW + 2 * M, WH = FH + 2 * M + BENCH; // размер доски
  const px = (x) => ((x + M) / WW) * 100;
  const py = (y) => ((y - WORLD_TOP) / WH) * 100;

  const COLORS = [
    { id: 'yellow', name: 'Жёлтый', accent: '#E8A600' },
    { id: 'blue', name: 'Синий', accent: '#2159C9' },
    { id: 'red', name: 'Красный', accent: '#C81E2C' },
    { id: 'green', name: 'Зелёный', accent: '#178A56' },
  ];
  const CHAIR_COLORS = {
    yellow: { hi: '#FFD34D', a: '#E8A600', b: '#BE8400', c: '#8C6000' },
    blue: { hi: '#5B8CF0', a: '#2159C9', b: '#17409A', c: '#0E2C6E' },
    red: { hi: '#EE4E5C', a: '#C81E2C', b: '#9C1220', c: '#6E0A15' },
    green: { hi: '#41C288', a: '#178A56', b: '#0F6A41', c: '#0A4A2D' },
    grey: { hi: '#AEB6C0', a: '#7A828E', b: '#5C636D', c: '#3F454D' },
    white: { hi: '#FFFFFF', a: '#DDE3EA', b: '#B9C1CB', c: '#8D959F' },
    graphite: { hi: '#7C8798', a: '#4A5464', b: '#333B48', c: '#20262F' },
  };
  const TEAM_COLOR = { us: 'yellow', them: 'blue' };
  const colorById = (id) => COLORS.find((c) => c.id === id) || COLORS[0];

  const ARROW_STYLE = {
    'pass': { color: '#FFD54A', width: 9, dash: '28 18', head: 40 },
    'move': { color: '#DCE7F7', width: 7, dash: '3 18', head: 30, dotted: true },
    'shot-front': { color: '#FF6B4A', width: 12, dash: '', head: 48 },
    'shot-side': { color: '#FF9F43', width: 12, dash: '', head: 48, bar: true },
    'shot-spin': { color: '#FF5C8A', width: 12, dash: '', head: 48, curve: true },
  };

  const TOOLS = [
    { id: 'select', title: 'Выбор и перемещение (V)', svg: '<path d="M6 3.2 19 11.4l-6.1 1.3L9.6 19z" fill="currentColor"/>' },
    { sep: true },
    { id: 'pass', title: 'Пас (P)', svg: '<path d="M4 19.5 18.5 5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="3.5 3"/><path d="M11.5 4.2h7.8v7.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' },
    { id: 'move', title: 'Ведение / перемещение (D)', svg: '<path d="M4.5 19.5 19 5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="0.1 5.6"/>' },
    { id: 'shot-front', title: 'Удар передним бампером (1)', svg: '<path d="M13 4h7v7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M20 4 6.5 17.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><rect x="3.2" y="17.4" width="5.4" height="3.2" rx="1.1" fill="currentColor"/>' },
    { id: 'shot-side', title: 'Удар боковым бампером (2)', svg: '<path d="M13 4h7v7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M20 4 8 16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M4 12l8 8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>' },
    { id: 'shot-spin', title: 'Удар с разворота (3)', svg: '<path d="M4 18c7.5 1.5 12.5-3.5 9.2-9.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M9.6 3.4h5.6v5.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' },
  ];

  /* ============================ presets ============================ */
  const R = (id, team, num) => ({ id, team, num, name: '', color: TEAM_COLOR[team], gk: num === 1 });

  // заготовки нарисованы в сетке 30×20 — пересчитываем в 28×15 (FIPFA)
  const KX = 28 / 30, KY = 15 / 20;

  function S(posMap, ball, arrows) {
    const pos = {};
    for (const k in posMap) pos[k] = { x: posMap[k][0] * KX, y: posMap[k][1] * KY, a: posMap[k][2] };
    return {
      pos,
      ball: { x: ball[0] * KX, y: ball[1] * KY },
      arrows: (arrows || []).map((a) => ({ t: a[0], x1: a[1] * KX, y1: a[2] * KY, x2: a[3] * KX, y2: a[4] * KY })),
    };
  }
  // недописанные позиции наследуются от предыдущего шага (с копированием!)
  function chain(steps) {
    for (let i = 1; i < steps.length; i++) {
      const merged = {};
      for (const k in steps[i - 1].pos) merged[k] = { ...steps[i - 1].pos[k] };
      for (const k in steps[i].pos) merged[k] = { ...steps[i].pos[k] };
      steps[i].pos = merged;
    }
    // стрелки описывают действие, которое ПРИВЕЛО к шагу → переносим на шаг вперёд
    for (let i = steps.length - 1; i >= 0; i--) {
      const ar = steps[i].arrows || [];
      if (ar.length && i + 1 < steps.length) {
        steps[i + 1].arrows = ar;
        steps[i].arrows = [];
      }
    }
    return steps;
  }

  const PRESETS = {
    aut: () => ({
      roster: [R('u1', 'us', 1), R('u7', 'us', 7), R('u9', 'us', 9), R('u10', 'us', 10),
               R('o1', 'them', 1), R('o5', 'them', 5), R('o8', 'them', 8), R('o3', 'them', 3)],
      steps: chain([
        S({ u1: [3, 10, 90], u7: [18, -0.85, 180], u9: [16.5, 8, 90], u10: [14.5, 4.5, 90],
            o1: [27.5, 10, 270], o5: [17, 3.2, 270], o8: [14, 7.5, 270], o3: [20, 5.5, 270] }, [18, 0.12]),
        S({ u9: [15.4, 9.4, 90], u10: [14.9, 4.6, 90], o5: [16.2, 3.6, 270] }, [15.5, 4.6],
          [['pass', 18, 0.6, 15.4, 4.3]]),
        S({ u9: [15.6, 9.5, 90], o3: [21, 6.2, 270] }, [16.2, 9.5],
          [['pass', 15.4, 5.1, 15.7, 9.1]]),
        S({ o3: [21.6, 6.8, 270] }, [27.7, 10.2],
          [['shot-front', 16.4, 9.55, 27.4, 10.2]]),
      ]),
    }),

    goalkick: () => ({
      roster: [R('u1', 'us', 1), R('u7', 'us', 7), R('u9', 'us', 9), R('u10', 'us', 10),
               R('o1', 'them', 1), R('o5', 'them', 5), R('o8', 'them', 8), R('o3', 'them', 3)],
      steps: chain([
        S({ u1: [1.4, 10, 90], u7: [7, 4.5, 90], u9: [9, 15.5, 90], u10: [9, 10, 90],
            o1: [28, 10, 270], o5: [7.5, 7.5, 270], o8: [9.5, 13, 270], o3: [15, 11, 270] }, [2.6, 10]),
        S({ u7: [8.2, 5.0, 90], u10: [11.6, 9.6, 90], o3: [15.4, 11.4, 270] }, [8.8, 5.0],
          [['pass', 3.0, 9.9, 8.1, 5.4]]),
        S({ u10: [12.6, 9.8, 90], o3: [16.2, 10.6, 270] }, [13.2, 9.8],
          [['pass', 8.8, 5.3, 12.7, 9.4]]),
        S({ o3: [17.2, 11.2, 270] }, [27.6, 10.1],
          [['shot-front', 13.4, 9.9, 27.4, 10.1]]),
      ]),
    }),

    corner: () => ({
      roster: [R('u1', 'us', 1), R('u7', 'us', 7), R('u9', 'us', 9), R('u10', 'us', 10),
               R('o1', 'them', 1), R('o5', 'them', 5), R('o8', 'them', 8), R('o3', 'them', 3)],
      steps: [
        // подача с правого верхнего угла поля соперника
        S({ u1: [3.6, 7.5, 90], u7: [27.35, 1.8, 205], u9: [24.6, 6.4, 270], u10: [25.6, 3.4, 270],
            o1: [26.8, 7.5, 270], o5: [25.0, 4.8, 270], o8: [24.0, 7.6, 270], o3: [22.8, 9.6, 270] }, [27.7, 0.45]),
      ],
    }),

    // защита своего верхнего угла: подают соперники
    cornerDef: () => ({
      roster: [R('u1', 'us', 1), R('u7', 'us', 7), R('u9', 'us', 9), R('u10', 'us', 10),
               R('o1', 'them', 1), R('o5', 'them', 5), R('o8', 'them', 8), R('o3', 'them', 3)],
      steps: [
        S({ u1: [1.7, 7.5, 90], u7: [2.4, 3.2, 0], u9: [3.0, 6.6, 0], u10: [4.3, 4.9, 0],
            o1: [26.6, 7.5, 270], o5: [0.95, 1.9, 205], o8: [3.4, 4.0, 270], o3: [4.7, 7.3, 270] }, [0.45, 0.45]),
      ],
    }),

    // удар от ворот соперника: их вратарь вводит, мы прессингуем
    goalkickDef: () => ({
      roster: [R('u1', 'us', 1), R('u7', 'us', 7), R('u9', 'us', 9), R('u10', 'us', 10),
               R('o1', 'them', 1), R('o5', 'them', 5), R('o8', 'them', 8), R('o3', 'them', 3)],
      steps: [
        S({ u1: [3.5, 7.5, 90], u7: [19.6, 4.4, 90], u9: [19.6, 10.8, 90], u10: [23.0, 7.8, 90],
            o1: [26.2, 7.5, 270], o5: [24.5, 4.2, 270], o8: [24.5, 10.9, 270], o3: [21.4, 7.5, 270] }, [25.0, 7.5]),
      ],
    }),

    combo: () => ({
      roster: [R('u1', 'us', 1), R('u7', 'us', 7), R('u9', 'us', 9), R('u10', 'us', 10),
               R('o1', 'them', 1), R('o5', 'them', 5), R('o8', 'them', 8), R('o3', 'them', 3)],
      steps: [
        S({ u1: [3, 10, 90], u7: [12, 6, 90], u9: [12, 14, 90], u10: [17, 10, 90],
            o1: [28, 10, 270], o5: [20, 7, 270], o8: [20, 13, 270], o3: [23, 10, 270] }, [17.7, 10]),
      ],
    }),

    freekick: () => ({
      roster: [R('u1', 'us', 1), R('u7', 'us', 7), R('u9', 'us', 9), R('u10', 'us', 10),
               R('o1', 'them', 1), R('o5', 'them', 5), R('o8', 'them', 8), R('o3', 'them', 3)],
      steps: [
        S({ u1: [4, 10, 90], u7: [16, 6.5, 90], u9: [16, 13.5, 90], u10: [19.2, 10.3, 90],
            o1: [28, 10, 270], o5: [22.6, 8, 270], o8: [22.6, 12, 270], o3: [24.2, 10, 270] }, [20, 10]),
      ],
    }),

    blank: () => ({
      roster: [R('u1', 'us', 1), R('u7', 'us', 7), R('u9', 'us', 9), R('u10', 'us', 10),
               R('o1', 'them', 1), R('o5', 'them', 5), R('o8', 'them', 8), R('o3', 'them', 3)],
      steps: [
        S({ u1: [2, 10, 90], u7: [8, 5, 90], u9: [8, 15, 90], u10: [11, 10, 90],
            o1: [28, 10, 270], o5: [22, 5, 270], o8: [22, 15, 270], o3: [21, 10, 270] }, [15, 10]),
      ],
    }),
  };

  const SCENARIOS = [
    { id: 'aut', name: 'Розыгрыш из аута' },
    { id: 'goalkick', name: 'Удар от ворот' },
    { id: 'corner', name: 'Угловой удар' },
    { id: 'combo', name: 'Комбинации с игры' },
    { id: 'freekick', name: 'Штрафной / свободный' },
    { id: 'blank', name: 'Пустая доска' },
  ];

  /* ============================ state ============================ */
  const state = {
    scenario: 'aut',
    variant: null,
    comboId: null,
    comboName: '',
    modalType: 'aut',
    step: 0,
    roster: [],
    steps: [],
    sel: null,
    tool: 'select',
    showNames: true,
    speed: 1,
    recording: false,
    recLast: 0,
    recBase: null,
    recFirst: false,
    dirId: null,
    dirBefore: null,
    dirStart: null,
    heldId: null,
    heldBefore: null,
    heldMoved: false,
    heldFrom: null,
    bundles: [],
    mode: 'free',
  };

  let DB = {};
  const LS_KEY = 'skorpiony.board.v1';

  /* ============================ dom ============================ */
  const board = $('#board');
  const playersLayer = $('#players');
  const arrowsEl = $('#arrows');
  const aimEl = $('#aim');
  const ballEl = $('#ball');
  const toastEl = $('#toast');
  const playerEls = {};

  /* ============================ icon ============================ */
  const ICON_HEX = { blue: '#1F49AC', yellow: '#E8A600', red: '#C81E2C', green: '#178A56' };
  let gkSeq = 0;
  function bodyMarkup(c, isGk) {
    if (!isGk) {
      return `<rect x="80" y="350" width="140" height="108" rx="50" fill="${c}" stroke="#1B1F24" stroke-width="12"/>`;
    }
    const id = 'gk' + ++gkSeq;
    return `<clipPath id="${id}"><rect x="80" y="350" width="140" height="108" rx="50"/></clipPath>` +
      `<rect x="80" y="350" width="140" height="108" rx="50" fill="${c}" stroke="#1B1F24" stroke-width="12"/>` +
      `<rect x="80" y="350" width="70" height="108" fill="#FFFFFF" clip-path="url(#${id})"/>`;
  }
  function chairSVG(p) {
    const c = ICON_HEX[p.color] || ICON_HEX.blue;
    const gk = p.gk === true || (p.gk === undefined && Number(p.num) === 1);
    return (window.SIMPLE_TEMPLATE || '').split('__C__').join(c).split('__BODY__').join(bodyMarkup(c, gk));
  }

  /* ============================ pitch ============================ */
  function parquetPattern() {
    const woods = ['#C08A51', '#BA8349', '#C99761', '#AF7A44', '#C48E56', '#B9854C'];
    const H = 34, TW = 720, TH = H * 4;
    let r = '';
    for (let row = 0; row < 4; row++) {
      const y = row * H;
      let x = -((row * 137) % TW);
      let i = 0;
      while (x < TW) {
        const w = 150 + ((row * 53 + i * 41) % 5) * 42;
        const c = woods[(row * 3 + i * 2) % woods.length];
        r += `<rect x="${x}" y="${y}" width="${w}" height="${H}" fill="${c}"/>`;
        r += `<rect x="${x}" y="${y}" width="${w}" height="${H}" fill="none" stroke="#7A5631" stroke-width="1.3" stroke-opacity=".55"/>`;
        r += `<line x1="${x + 6}" y1="${y + H * 0.34}" x2="${x + w - 6}" y2="${y + H * 0.34}" stroke="#8B6239" stroke-width="1" stroke-opacity=".26"/>`;
        r += `<line x1="${x + 10}" y1="${y + H * 0.68}" x2="${x + w - 10}" y2="${y + H * 0.68}" stroke="#8B6239" stroke-width="1" stroke-opacity=".2"/>`;
        x += w;
        i++;
      }
    }
    return `<pattern id="parq" width="${TW}" height="${TH}" patternUnits="userSpaceOnUse">${r}</pattern>`;
  }

  function buildPitch() {
    const pitch = $('#pitch');
    const vb = `${-M * 100} ${WORLD_TOP * 100} ${WW * 100} ${WH * 100}`;
    pitch.setAttribute('viewBox', vb);
    arrowsEl.setAttribute('viewBox', vb);
    aimEl.setAttribute('viewBox', vb);
    // площадка 28 × 15 м (2800 × 1500 единиц), разметка баскетбольная
    const CXm = 1400, CYm = 750;
    const keyW = 490, keyL = 580, ftR = 180;
    const tpR = 675, tpX = 157.5, cornerY = 90;
    const tpCut = tpX + Math.sqrt(tpR * tpR - (CYm - cornerY) * (CYm - cornerY));
    pitch.innerHTML = `
<defs>
  ${parquetPattern()}
  <linearGradient id="sheen" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#FFFFFF" stop-opacity=".12"/>
    <stop offset=".42" stop-color="#FFFFFF" stop-opacity="0"/>
    <stop offset="1" stop-color="#000000" stop-opacity=".14"/>
  </linearGradient>
  <radialGradient id="vig" cx=".5" cy=".45" r=".72">
    <stop offset=".55" stop-color="#000000" stop-opacity="0"/>
    <stop offset="1" stop-color="#000000" stop-opacity=".22"/>
  </radialGradient>
</defs>
<rect x="${-M * 100}" y="${WORLD_TOP * 100}" width="${WW * 100}" height="${WH * 100}" fill="#B8834A"/>
<rect x="${-M * 100}" y="${WORLD_TOP * 100}" width="${WW * 100}" height="${WH * 100}" fill="url(#parq)"/>
<rect x="${-M * 100}" y="${WORLD_TOP * 100}" width="${WW * 100}" height="${WH * 100}" fill="url(#sheen)"/>
<rect x="${-M * 100}" y="${WORLD_TOP * 100}" width="${WW * 100}" height="${-WORLD_TOP * 100 - M * 100}" fill="#000000" opacity=".28"/>
<line x1="${-M * 100}" y1="${-M * 100}" x2="${(FW + M) * 100}" y2="${-M * 100}" stroke="#FFFFFF" stroke-width="3" opacity=".28"/>
<text x="${8}" y="${WORLD_TOP * 100 + 34}" fill="#FFFFFF" opacity=".4" font-size="30" font-family="system-ui, sans-serif" font-weight="600">ЗАПАСНЫЕ</text>
<path d="M${-M * 100} ${-M * 100} H${(FW + M) * 100} V${(FH + M) * 100} H${-M * 100} Z
         M0 0 H${FW * 100} V${FH * 100} H0 Z" fill="#000000" opacity=".16" fill-rule="evenodd"/>
<g fill="#A87A47" opacity=".30">
  <rect x="6" y="${CYm - keyW / 2}" width="${keyL}" height="${keyW}"/>
  <rect x="${2800 - 6 - keyL}" y="${CYm - keyW / 2}" width="${keyL}" height="${keyW}"/>
</g>
<g stroke="#F7F2E8" stroke-width="9" fill="none" opacity=".92" stroke-linecap="round">
  <rect x="6" y="6" width="2788" height="1488"/>
  <line x1="${CXm}" y1="6" x2="${CXm}" y2="1494"/>
  <circle cx="${CXm}" cy="${CYm}" r="${ftR}"/>
  <rect x="6" y="${CYm - keyW / 2}" width="${keyL}" height="${keyW}"/>
  <rect x="${2800 - 6 - keyL}" y="${CYm - keyW / 2}" width="${keyL}" height="${keyW}"/>
  <circle cx="${6 + keyL}" cy="${CYm}" r="${ftR}"/>
  <circle cx="${2800 - 6 - keyL}" cy="${CYm}" r="${ftR}"/>
  <path d="M${tpCut} ${cornerY} A${tpR} ${tpR} 0 0 1 ${tpCut} ${1500 - cornerY}"/>
  <path d="M${2800 - tpCut} ${cornerY} A${tpR} ${tpR} 0 0 0 ${2800 - tpCut} ${1500 - cornerY}"/>
  <line x1="6" y1="${cornerY}" x2="${tpCut}" y2="${cornerY}"/>
  <line x1="6" y1="${1500 - cornerY}" x2="${tpCut}" y2="${1500 - cornerY}"/>
  <line x1="${2800 - tpCut}" y1="${cornerY}" x2="2794" y2="${cornerY}"/>
  <line x1="${2800 - tpCut}" y1="${1500 - cornerY}" x2="2794" y2="${1500 - cornerY}"/>
  <line x1="120" y1="${CYm - 60}" x2="120" y2="${CYm + 60}"/>
  <line x1="2680" y1="${CYm - 60}" x2="2680" y2="${CYm + 60}"/>
  <circle cx="${tpX}" cy="${CYm}" r="22"/>
  <circle cx="${2800 - tpX}" cy="${CYm}" r="22"/>
  <path d="M106 6 A100 100 0 0 1 6 106"/>
  <path d="M2694 6 A100 100 0 0 0 2794 106"/>
  <path d="M6 1394 A100 100 0 0 1 106 1494"/>
  <path d="M2794 1394 A100 100 0 0 0 2694 1494"/>
</g>
<!-- штрафная площадь FIPFA 8 × 5 м — тонкий контур -->
<g stroke="#F7F2E8" stroke-width="4" fill="none" opacity=".75">
  <rect x="6" y="${CYm - 400}" width="494" height="800"/>
  <rect x="2300" y="${CYm - 400}" width="494" height="800"/>
</g>
<!-- ворота: две стойки в 6 м друг от друга -->
<g fill="#D9482F" stroke="#2A1D12" stroke-width="3">
  <circle cx="6" cy="${CYm - 300}" r="24"/>
  <circle cx="6" cy="${CYm + 300}" r="24"/>
  <circle cx="2794" cy="${CYm - 300}" r="24"/>
  <circle cx="2794" cy="${CYm + 300}" r="24"/>
</g>
<circle cx="${CXm}" cy="${CYm}" r="9" fill="#F7F2E8"/>
<rect x="${-M * 100}" y="${WORLD_TOP * 100}" width="${WW * 100}" height="${WH * 100}" fill="url(#vig)"/>`;
  }

  /* ============================ render ============================ */
  function cur() { return state.steps[state.step]; }

  const NUM_CX = 120, NUM_CY = 258.1;

  // номер — в задней части коляски, поворачивается вместе с ней
  function placeBadge(el, a) {
    const b = el.querySelector('.pnum');
    if (!b) return;
    const rad = (a * Math.PI) / 180;
    const R = 42; // % высоты иконки
    b.style.left = (50 - R * Math.sin(rad) * (560 / 300)) + '%';
    b.style.top = (50 + R * Math.cos(rad)) + '%';
  }

  function place(id, x, y, a) {
    const el = playerEls[id];
    if (!el) return;
    el.style.left = px(x) + '%';
    el.style.top = py(y) + '%';
    const ico = el.querySelector('.ico');
    if (ico) ico.style.transform = 'rotate(' + a + 'deg)';
    const t = el.querySelector('.num');
    if (t) t.setAttribute('transform', `rotate(${-a} ${NUM_CX} ${NUM_CY})`);
    placeBadge(el, a);
  }

  function renderPlayers() {
    const st = cur();
    playersLayer.innerHTML = '';
    for (const k in playerEls) delete playerEls[k];
    if (!st) return;
    // запасные всегда стоят в своих слотах по порядку — один игрок на слот
    const benchIdx = new Map();
    let ui = 0, ti = 0;
    state.roster.forEach((p) => {
      if (!p.bench) return;
      benchIdx.set(p.id, p.team === 'us' ? ui++ : ti++);
    });
    const benchCount = { us: ui, them: ti };
    for (const p of state.roster) {
      const modelPos = st.pos[p.id];
      const pos = p.bench ? benchSlot(p.team, benchIdx.get(p.id) || 0, benchCount[p.team]) : modelPos;
      if (!pos) continue;
      const el = document.createElement('div');
      el.className = 'player' + (state.sel === p.id ? ' sel' : '');
      el.dataset.pid = p.id;
      el.style.left = px(pos.x) + '%';
      el.style.top = py(pos.y) + '%';
      const name = state.showNames && p.name ? `<div class="pname">${esc(p.name)}</div>` : '';
      const accent = (CHAIR_COLORS[p.color] || CHAIR_COLORS.yellow).a;
      const badge = `<div class="pnum" style="--ring:${accent}">${esc(String(p.num))}</div>`;
      el.innerHTML =
        `<div class="ico" style="transform:rotate(${pos.a}deg)">${chairSVG(p)}<div class="dir" title="Направление взгляда"></div></div>` +
        `${badge}${name}`;
      const t = el.querySelector('.num');
      if (t) t.setAttribute('transform', `rotate(${-pos.a} ${NUM_CX} ${NUM_CY})`);
      playersLayer.appendChild(el);
      playerEls[p.id] = el;
      placeBadge(el, pos.a);
    }
  }

  // коляски не должны накладываться друг на друга (проверяем при отпускании)
  const MIN_GAP = 0.85; // метры между центрами
  function separate(id, x, y) {
    const st = cur();
    const others = state.roster.filter((p) => p.id !== id && !p.bench && st.pos[p.id]);
    let nx = x, ny = y;
    const lo = -M + 0.3;
    for (let iter = 0; iter < 12; iter++) {
      let blocker = null, bd = 1e9;
      for (const p of others) {
        const q = st.pos[p.id];
        const d = Math.hypot(nx - q.x, ny - q.y);
        if (d < MIN_GAP && d < bd) { bd = d; blocker = { q, d }; }
      }
      if (!blocker) break;
      const { q, d } = blocker;
      const ux = d > 1e-4 ? (nx - q.x) / d : 1;
      const uy = d > 1e-4 ? (ny - q.y) / d : 0;
      const cands = [
        [q.x + ux * MIN_GAP, q.y + uy * MIN_GAP],
        [q.x, q.y + MIN_GAP],
        [q.x, q.y - MIN_GAP],
        [q.x + MIN_GAP, q.y],
        [q.x - MIN_GAP, q.y],
      ];
      let best = null;
      for (const c of cands) {
        const bx = clamp(c[0], lo, FW + M - 0.3);
        const by = clamp(c[1], lo, FH + M - 0.3);
        const ok = others.every((p2) => {
          const q2 = st.pos[p2.id];
          return Math.hypot(bx - q2.x, by - q2.y) >= MIN_GAP - 0.02;
        });
        if (ok) { best = [bx, by]; break; }
      }
      if (!best) best = [clamp(q.x + MIN_GAP, lo, FW + M - 0.3), clamp(q.y, lo, FH + M - 0.3)];
      nx = best[0];
      ny = best[1];
    }
    return { x: clamp(nx, lo, FW + M - 0.3), y: clamp(ny, lo, FH + M - 0.3) };
  }

  let ballSpin = 0;
  let ballSpinPrev = null;
  const BALL_R = 0.24; // радиус мяча в метрах

  function applyBallSpin() {
    const svgEl = ballEl.querySelector('svg');
    if (svgEl) svgEl.style.transform = 'rotate(' + ballSpin.toFixed(1) + 'deg)';
  }

  // мяч «катится»: рисунок доворачивается по пройденному пути и направлению
  function rollBall(x, y) {
    const prev = ballSpinPrev;
    ballSpinPrev = { x, y };
    if (!prev) return;
    const dx = x - prev.x, dy = y - prev.y;
    const d = Math.hypot(dx, dy);
    if (d < 1e-4) return;
    const sign = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : Math.sign(dy);
    ballSpin = (ballSpin + (d / BALL_R) * (180 / Math.PI) * (sign || 1)) % 360;
    applyBallSpin();
  }

  function setBallPos(x, y) {
    ballEl.style.left = px(x) + '%';
    ballEl.style.top = py(y) + '%';
    rollBall(x, y);
  }

  function resetBallSpin() {
    ballSpin = 0;
    ballSpinPrev = null;
    applyBallSpin();
  }

  function renderBall() {
    const st = cur();
    if (!st) return;
    ballSpinPrev = null; // при переходе между шагами мяч не «катится», а переносится
    setBallPos(st.ball.x, st.ball.y);
  }

  function arrowMarkup(a, i) {
    const st = ARROW_STYLE[a.t];
    if (!st) return '';
    const x1 = a.x1 * 100, y1 = a.y1 * 100, x2 = a.x2 * 100, y2 = a.y2 * 100;
    const dx = x2 - x1, dy = y2 - y1;
    const L = Math.hypot(dx, dy);
    if (L < 16) return '';
    let d, ang, midX, midY;
    if (st.curve) {
      const off = L * 0.24;
      const cx = (x1 + x2) / 2 - (dy / L) * off;
      const cy = (y1 + y2) / 2 + (dx / L) * off;
      d = `M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`;
      ang = Math.atan2(y2 - cy, x2 - cx);
      midX = (x1 + 2 * cx + x2) / 4;
      midY = (y1 + 2 * cy + y2) / 4;
    } else {
      d = `M${x1} ${y1} L${x2} ${y2}`;
      ang = Math.atan2(dy, dx);
      midX = (x1 + x2) / 2;
      midY = (y1 + y2) / 2;
    }
    const hx = Math.cos(ang), hy = Math.sin(ang);
    const head = Math.min(st.head, L * 0.42);
    const bx = x2 - hx * head, by = y2 - hy * head;
    const nx = -hy * head * 0.54, ny = hx * head * 0.54;
    const pts = `${x2},${y2} ${bx + nx},${by + ny} ${bx - nx},${by - ny}`;
    const dash = st.dash ? ` stroke-dasharray="${st.dash}"` : '';
    const cap = st.dotted ? 'round' : 'butt';
    let extra = '';
    if (st.bar) {
      extra = `<line x1="${x1 - hy * 26}" y1="${y1 + hx * 26}" x2="${x1 + hy * 26}" y2="${y1 - hx * 26}" stroke="${st.color}" stroke-width="${st.width + 2}" stroke-linecap="round"/>`;
    }
    if (a.t === 'shot-spin') {
      extra += `<circle cx="${x1}" cy="${y1}" r="11" fill="none" stroke="${st.color}" stroke-width="4" opacity=".9"/>`;
    }
    const del = i === undefined ? '' :
      `<g class="adel" data-del="${i}">
        <circle cx="${midX}" cy="${midY}" r="21"/>
        <line x1="${midX - 10}" y1="${midY}" x2="${midX + 10}" y2="${midY}"/>
      </g>`;
    return `<g>
<path class="hit" d="${d}" fill="none" stroke="transparent" stroke-width="34" stroke-linecap="round"/>
<path d="${d}" fill="none" stroke="rgba(4,8,13,.5)" stroke-width="${st.width + 7}" stroke-linecap="${cap}"${dash}/>
<path d="${d}" fill="none" stroke="${st.color}" stroke-width="${st.width}" stroke-linecap="${cap}"${dash}/>
<polygon points="${pts}" fill="${st.color}"/>${extra}${del}
</g>`;
  }

  function renderArrowList(list, draft) {
    if (state.mode !== 'combo') { arrowsEl.innerHTML = ''; return; }
    const out = (list || []).map((a, i) => arrowMarkup(a, i));
    if (draft) out.push(arrowMarkup(draft));
    arrowsEl.innerHTML = out.join('');
  }

  // линия от игрока к курсору — при выборе направления взгляда
  function renderAim(m) {
    if (!aimEl) return;
    const id = state.dirId;
    const st = cur();
    const q = id && st && st.pos[id];
    if (!q || !m) { aimEl.innerHTML = ''; return; }
    const x1 = q.x * 100, y1 = q.y * 100, x2 = m.x * 100, y2 = m.y * 100;
    aimEl.innerHTML =
      `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#F5B301" stroke-width="6" stroke-dasharray="16 14" opacity=".75"/>` +
      `<circle cx="${x2}" cy="${y2}" r="15" fill="none" stroke="#F5B301" stroke-width="6" opacity=".9"/>` +
      `<circle cx="${x1}" cy="${y1}" r="8" fill="#F5B301" opacity=".9"/>`;
  }

  function renderArrows(draft) {
    const st = cur();
    if (!st) { arrowsEl.innerHTML = ''; return; }
    renderArrowList(st.arrows, draft);
  }

  function renderTimeline() {
    const box = $('#chips');
    box.innerHTML = state.steps.map((s, i) => {
      const label = i === 0 ? 'Старт' : 'Шаг ' + (i + 1);
      const marks = [];
      if (s.arrows && s.arrows.length) marks.push('<span style="opacity:.65">↗</span>');
      if (bundlesOf(i).length) marks.push('<span style="opacity:.8">⇄</span>');
      const mark = marks.length ? ' ' + marks.join('') : '';
      return `<button class="chip${i === state.step ? ' active' : ''}" data-i="${i}"><b>${i + 1}</b>${label}${mark}</button>`;
    }).join('');
    const act = box.querySelector('.chip.active');
    if (act) act.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  }

  function renderTabs() {
    $('#tabs').innerHTML = SCENARIOS.map((s) => {
      const caret = VARIANTS[s.id] ? ' <span class="caret">▾</span>' : '';
      return `<button class="tab${s.id === state.scenario ? ' active' : ''}" data-sc="${s.id}">${s.name}${caret}</button>`;
    }).join('');
  }

  let tabMenuT = null;
  function hideTabMenu() {
    const m = $('#tabMenu');
    if (m) m.hidden = true;
  }
  function showTabMenu(btn, type) {
    const menu = $('#tabMenu');
    if (!menu) return;
    menu.innerHTML = VARIANTS[type].map((v) => `<button data-variant="${v.id}">${v.name}</button>`).join('');
    menu.querySelectorAll('[data-variant]').forEach((el) => {
      el.onclick = () => {
        hideTabMenu();
        if (state.mode === 'free') loadFormationData(type, el.dataset.variant);
        else switchComboType(type);
      };
    });
    menu.hidden = false;
    const r = btn.getBoundingClientRect();
    const w = menu.offsetWidth || 210;
    menu.style.left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8)) + 'px';
    menu.style.top = Math.round(r.bottom + 6) + 'px';
  }

  function updateTransport() {
    $('#counter').textContent = (state.step + 1) + ' / ' + state.steps.length;
    $('#btnPlay').textContent = playing ? '❚❚' : '▶';
    $('#btnPlay').classList.toggle('playing', playing);
    $('#btnPrev').disabled = state.step === 0;
    $('#btnNext').disabled = state.step >= state.steps.length - 1;
    const rec = $('#btnRec');
    if (rec) {
      rec.classList.toggle('on', state.recording);
      rec.textContent = state.recording ? '■' : '●';
      rec.title = state.recording ? 'Остановить запись (R)' : 'Запись комбинации (R)';
    }
  }

  function renderInspector() {
    const box = $('#inspector');
    const p = state.roster.find((r) => r.id === state.sel);
    if (state.mode === 'combo') { renderStepsPanel(box); return; }
    if (!p && state.mode === 'free') { renderTeamsPanel(box); return; }
    if (!p) {
      box.innerHTML = `
<div class="ins-title">Сценарий</div>
<div class="row"><button class="btn-ghost" id="iReset">Сбросить к примеру</button></div>
<div class="ins-block">
  <div class="ins-title">Доска</div>
  <label class="check row"><input type="checkbox" id="iNames" ${state.showNames ? 'checked' : ''}> Показывать имена</label>
  <button class="btn-ghost" id="iSwap">Поменять стороны</button>
</div>
<div class="ins-block">
  <div class="ins-title">Игроки</div>
  <div class="row-2">
    <button class="btn-ghost" data-add="us" ${teamCount('us') >= MAX_PER_TEAM ? 'disabled' : ''}>+ Свой</button>
    <button class="btn-ghost" data-add="them" ${teamCount('them') >= MAX_PER_TEAM ? 'disabled' : ''}>+ Соперник</button>
  </div>
  <p class="hint-txt" style="margin-top:10px">Нажмите на игрока на поле, чтобы поменять номер, имя и цвет. Жёлтая ручка над коляской — поворот.</p>
</div>
<div class="ins-block">
  <div class="ins-title">Подсказки</div>
  <p class="hint-txt">
    <span class="kbd">V</span> выбор · <span class="kbd">P</span> пас · <span class="kbd">D</span> ведение<br>
    <span class="kbd">1</span> передний удар · <span class="kbd">2</span> боковой · <span class="kbd">3</span> с разворота<br>
    <span class="kbd">Space</span> проиграть · <span class="kbd">F</span> режим показа
  </p>
</div>`;
      bindInspector();
      return;
    }

    const st = cur();
    const pos = st.pos[p.id] || { a: 0 };
    box.innerHTML = `
<div class="ins-title">Игрок</div>
<div class="row"><span class="lbl">Команда</span>
  <div class="seg">
    <button data-team="us" class="${p.team === 'us' ? 'on' : ''}">Свои</button>
    <button data-team="them" class="${p.team === 'them' ? 'on them' : ''}">Соперник</button>
  </div>
</div>
<div class="row-2">
  <div class="row"><span class="lbl">Номер</span><input type="number" id="iNum" min="1" max="99" value="${p.num}"></div>
</div>
<div class="row"><span class="lbl">Имя</span><input type="text" id="iName" maxlength="16" placeholder="например, Максим" value="${esc(p.name)}"></div>
<label class="check row"><input type="checkbox" id="iGk" ${p.gk ? 'checked' : ''}> Вратарь (белая половина)</label>
<div class="row"><span class="lbl">Цвет</span>
  <div class="swatches">${COLORS.map(
    (c) => `<button class="sw${p.color === c.id ? ' on' : ''}" data-color="${c.id}" title="${c.name}" style="background:${c.accent}"></button>`
  ).join('')}</div>
</div>
<div class="ins-block">
  <div class="row"><button class="btn-danger" id="iDel">Удалить игрока</button></div>
</div>
<div class="ins-block">
  <div class="ins-title">Доска</div>
  <label class="check row"><input type="checkbox" id="iNames" ${state.showNames ? 'checked' : ''}> Показывать имена</label>
</div>`;
    bindInspector();
  }

  function bindInspector() {
    const box = $('#inspector');
    const p = state.roster.find((r) => r.id === state.sel);

    const names = box.querySelector('#iNames');
    if (names) names.onchange = () => { state.showNames = names.checked; renderPlayers(); save(); };

    const reset = box.querySelector('#iReset');
    if (reset) reset.onclick = () => resetScenario();

    const swap = box.querySelector('#iSwap');
    if (swap) swap.onclick = () => swapSides();

    box.querySelectorAll('[data-add]').forEach((b) => {
      b.onclick = () => addPlayer(b.dataset.add);
    });

    if (!p) return;

    box.querySelectorAll('[data-team]').forEach((b) => {
      b.onclick = () => {
        const before = snap();
        p.team = b.dataset.team;
        p.color = TEAM_COLOR[p.team];
        renderPlayers(); renderInspector(); commitUndo(before); save();
      };
    });

    const num = box.querySelector('#iNum');
    if (num) num.oninput = () => {
      p.num = clamp(parseInt(num.value, 10) || 1, 1, 99);
      const el = playerEls[p.id];
      if (el) {
        const t = el.querySelector('.num');
        if (t) {
          t.textContent = String(p.num);
          t.setAttribute('font-size', String(p.num).length > 1 ? 10.5 : 13);
        }
      }
      save();
    };

    const name = box.querySelector('#iName');
    if (name) name.oninput = () => { p.name = name.value; renderPlayers(); save(); };

    const gkEl = box.querySelector('#iGk');
    if (gkEl) gkEl.onchange = () => {
      p.gk = gkEl.checked;
      renderPlayers();
      renderInspector();
      save();
    };

    box.querySelectorAll('[data-color]').forEach((b) => {
      b.onclick = () => {
        p.color = b.dataset.color;
        renderPlayers(); renderInspector(); save();
      };
    });

    const del = box.querySelector('#iDel');
    if (del) del.onclick = () => removePlayer(p.id);
  }

  // страховка: без дублей и ровно по 4 игрока на поле у каждой команды
  function normalizeRoster() {
    const seen = new Set();
    state.roster = state.roster.filter((p) => {
      if (seen.has(p.id)) return false;
      seen.add(p.id);
      return true;
    });
    for (const team of ['us', 'them']) {
      const list = state.roster.filter((p) => p.team === team);
      if (!list.length) continue;
      const field = list.filter((p) => !p.bench);
      if (field.length > MAX_PER_TEAM) {
        field.slice(MAX_PER_TEAM).forEach((p) => { p.bench = true; });
      } else if (field.length < MAX_PER_TEAM && list.length > field.length) {
        const need = Math.min(MAX_PER_TEAM, list.length) - field.length;
        list.filter((p) => p.bench).slice(0, need).forEach((p) => {
          p.bench = false;
          const slot = freeRoleSlot(p);
          state.steps.forEach((s) => { s.pos[p.id] = { x: slot.x, y: slot.y, a: slot.a }; });
        });
      }
    }
  }

  function renderAll() {
    renderTabs();
    normalizeRoster();
    relayoutBench(); // у запасных всегда свои слоты — без наложений
    renderPlayers();
    renderBall();
    renderArrows();
    renderTimeline();
    renderInspector();
    updateTransport();
    fit();
  }

  /* ============================ sizing ============================ */
  function fit() {
    const wrap = $('#boardWrap');
    if (!wrap) return;
    const ASPECT = WW / WH;
    const w = wrap.clientWidth, h = wrap.clientHeight;
    const W = Math.max(300, Math.min(w, h * ASPECT));
    board.style.width = W + 'px';
    board.style.height = W / ASPECT + 'px';
    // 1,30 м в масштабе доски (ширина доски = WW метров) — реальный размер коляски
    const chairH = (W / WW) * 1.30 * (560 / 524);
    board.style.setProperty('--chairH', chairH.toFixed(1) + 'px');
    board.style.setProperty('--chairW', ((chairH * 300) / 560).toFixed(1) + 'px');
    board.style.setProperty('--fs', Math.max(11, chairH * 0.18).toFixed(2));
  }

  /* ============================ steps ============================ */
  function setStep(i) {
    state.step = clamp(i, 0, state.steps.length - 1);
    state.dirId = null;
    renderAim(null);
    renderPlayers();
    renderBall();
    renderArrows();
    renderTimeline();
    renderInspector();
    updateTransport();
  }

  /* ============================ запись ============================ */
  function toggleRec() {
    if (state.recording) {
      state.recording = false;
      state.recLast = 0;
      const n = state.steps.length;
      toast(n > 1 ? 'Запись остановлена · шагов: ' + n + ' · ▶ проиграть' : 'Запись остановлена');
    } else {
      state.steps = state.steps.slice(0, state.step + 1);
      state.recording = true;
      state.recLast = 0;
      state.recBase = structuredClone(cur());
      state.recFirst = true;
      toast('● Запись: двигайте игроков и мяч — шаги добавятся сами');
    }
    renderTimeline();
    updateTransport();
    renderInspector();
    save();
  }

  function recCapture() {
    const st = cur();
    const pos = {};
    for (const p of state.roster) {
      const q = st.pos[p.id];
      if (q) pos[p.id] = { x: q.x, y: q.y, a: q.a };
    }
    const ball = { x: st.ball.x, y: st.ball.y };
    const now = performance.now();
    const first = state.recFirst;
    // первый кадр записи — возвращаем исходное состояние шага (до первого движения),
    // чтобы мяч и игроки остались там, где были в момент старта записи
    if (first) {
      if (state.recBase) state.steps[state.step] = structuredClone(state.recBase);
      state.recFirst = false;
    }
    const merge = !first && state.step === state.steps.length - 1 && now - (state.recLast || 0) < 1800;
    if (merge) {
      st.pos = pos;
      st.ball = ball;
    } else {
      state.steps.splice(state.step + 1, 0, { id: uid(), pos, ball, arrows: [] });
      setStep(state.step + 1);
    }
    state.recLast = now;
    renderTimeline();
    updateTransport();
    save();
  }

  function addStep() {
    const before = snap();
    const copy = structuredClone(cur());
    copy.id = uid();
    copy.arrows = [];
    state.steps.splice(state.step + 1, 0, copy);
    setStep(state.step + 1);
    commitUndo(before);
    save();
    toast('Шаг добавлен — расставьте игроков и нарисуйте стрелки');
  }

  function delStep() {
    if (state.steps.length <= 1) { toast('Должен остаться хотя бы один шаг'); return; }
    const before = snap();
    const goneId = stepIdByIndex(state.step);
    state.steps.splice(state.step, 1);
    if (goneId) {
      state.bundles = (state.bundles || [])
        .map((b) => b.filter((id) => id !== goneId))
        .filter((b) => b.length > 1);
    }
    setStep(Math.min(state.step, state.steps.length - 1));
    commitUndo(before);
    save();
  }

  /* ============================ замены ============================ */
  function animateSwap(id1, pos1, id2, pos2) {
    return new Promise((resolve) => {
      const e1 = playerEls[id1], e2 = playerEls[id2];
      if (!e1 || !e2) { resolve(); return; }
      e1.classList.add('swap-anim');
      e2.classList.add('swap-anim');
      e1.style.left = px(pos2.x) + '%';
      e1.style.top = py(pos2.y) + '%';
      e2.style.left = px(pos1.x) + '%';
      e2.style.top = py(pos1.y) + '%';
      setTimeout(() => {
        e1.classList.remove('swap-anim');
        e2.classList.remove('swap-anim');
        resolve();
      }, 520);
    });
  }

  function swapPlayers(fieldId, benchId) {
    const f = state.roster.find((r) => r.id === fieldId);
    const b = state.roster.find((r) => r.id === benchId);
    if (!f || !b || !f.bench === !b.bench) return;
    const st = cur();
    const fp = st.pos[fieldId];
    const bp = st.pos[benchId];
    if (!fp || !bp) return;
    const before = snap();
    animateSwap(fieldId, fp, benchId, bp).then(() => {
      f.bench = true;
      b.bench = false;
      st.pos[fieldId] = { x: bp.x, y: bp.y, a: bp.a };
      st.pos[benchId] = { x: fp.x, y: fp.y, a: fp.a };
      state.sel = b.id;
      renderPlayers();
      renderInspector();
      commitUndo(before);
      save();
      toast(b.name ? b.name + ' вышел на поле' : 'Замена сделана');
    });
  }

  /* ============================ players ============================ */
  const MAX_PER_TEAM = 4;
  const teamCount = (team) => state.roster.filter((r) => r.team === team).length;

  // на поле не больше четырёх игроков одной команды
  // слот запасного в полосе над полем — лицом вниз, к полю
  function benchSlot(team, index, count) {
    const y = WORLD_TOP + BENCH * 0.58;
    // компактный ряд; при большом составе шаг сжимается, ряды сторон не пересекаются
    const n = Math.max(1, count || 1);
    const step = n > 1 ? Math.min(2.1, 11.2 / (n - 1)) : 2.1;
    const x = team === 'us' ? 2.3 + index * step : FW - 2.3 - index * step;
    return { x, y, a: 180 };
  }

  function enforceTeamLimit() {
    for (const team of ['us', 'them']) {
      const list = state.roster.filter((r) => r.team === team);
      if (!list.length) continue;
      list.forEach((p) => { if (!p.role) p.role = p.gk ? 'gk' : 'free'; });
      if (list.every((p) => p.bench === undefined)) {
        list.forEach((p, i) => { p.bench = i >= MAX_PER_TEAM; });
      } else {
        let cnt = 0;
        for (const p of list) {
          if (!p.bench) cnt++;
          if (cnt > MAX_PER_TEAM) p.bench = true;
        }
      }
      let bi = 0;
      for (const p of list) {
        if (!p.bench) continue;
        const slot = benchSlot(team, bi++);
        state.steps.forEach((s) => { s.pos[p.id] = { ...slot }; });
      }
    }
  }

  function addPlayer(team) {
    const before = snap();
    const used = new Set(state.roster.filter((r) => r.team === team).map((r) => r.num));
    let n = 2;
    while (used.has(n)) n++;
    const onField = state.roster.filter((r) => r.team === team && !r.bench).length;
    const bench = onField >= MAX_PER_TEAM;
    const p = { id: uid(), team, num: n, name: '', color: TEAM_COLOR[team], gk: false, bench };
    state.roster.push(p);
    const a = team === 'us' ? 90 : 270;
    if (bench) {
      const idx = state.roster.filter((r) => r.team === team && r.bench).length - 1;
      const slot = benchSlot(team, Math.max(0, idx));
      state.steps.forEach((s) => { s.pos[p.id] = { ...slot }; });
    } else {
      state.steps.forEach((s) => { s.pos[p.id] = { x: team === 'us' ? 16 : 14, y: 8, a }; });
      const sp = separate(p.id, team === 'us' ? 16 : 14, 8);
      state.steps.forEach((s) => { s.pos[p.id] = { x: sp.x, y: sp.y, a }; });
    }
    state.sel = p.id;
    renderPlayers(); renderInspector(); commitUndo(before); save();
    if (bench) toast('Игрок добавлен в запасные');
  }

  function removePlayer(id) {
    const before = snap();
    state.roster = state.roster.filter((r) => r.id !== id);
    state.steps.forEach((s) => { delete s.pos[id]; });
    if (state.sel === id) state.sel = null;
    renderPlayers(); renderInspector(); commitUndo(before); save();
  }

  function swapSides() {
    const before = snap();
    state.steps.forEach((s) => {
      for (const k in s.pos) {
        s.pos[k].x = FW - s.pos[k].x;
        s.pos[k].a = normA(180 - s.pos[k].a);
      }
      s.ball.x = FW - s.ball.x;
      s.arrows.forEach((a) => {
        a.x1 = FW - a.x1; a.x2 = FW - a.x2;
      });
    });
    renderAll();
    commitUndo(before);
    save();
    toast('Стороны поменяны');
  }

  /* ============================ undo / save ============================ */
  const undoStack = [];
  function snap() { return JSON.stringify({ roster: state.roster, steps: state.steps, step: state.step }); }
  function commitUndo(before) {
    if (!before || before === snap()) return;
    undoStack.push(before);
    if (undoStack.length > 60) undoStack.shift();
  }
  function undo() {
    if (!undoStack.length) return;
    const s = JSON.parse(undoStack.pop());
    state.roster = s.roster;
    state.steps = s.steps;
    state.step = clamp(s.step, 0, s.steps.length - 1);
    state.sel = null;
    renderAll();
    save();
  }

  let saveT = null;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(persist, 350);
  }
  function persist() {
    try {
      if (state.comboId) {
        DB.combos = DB.combos || {};
        const list = (DB.combos[state.scenario] = DB.combos[state.scenario] || []);
        const data = { roster: state.roster, steps: state.steps, bundles: state.bundles, updated: Date.now() };
        const c = list.find((x) => x.id === state.comboId);
        if (c) Object.assign(c, data);
        else list.push(Object.assign({ id: state.comboId, name: state.comboName || 'Комбинация' }, data));
        DB.current = DB.current || {};
        DB.current[state.scenario] = state.comboId;
      } else {
        DB.free = { scenario: state.scenario, variant: state.variant, roster: state.roster, steps: state.steps };
      }
      DB.last = state.scenario;
      DB.showNames = state.showNames;
      localStorage.setItem(LS_KEY, JSON.stringify(DB));
    } catch (e) { /* приватный режим — работаем без сохранения */ }
  }

  /* ============================ комбинации ============================ */
  const SC_NAME = {};
  SCENARIOS.forEach((s) => { SC_NAME[s.id] = s.name; });
  const comboList = (type) => (DB.combos && DB.combos[type]) || [];
  const newComboId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

  // у каждого шага свой id — связки ссылаются на них, а не на номера
  function ensureStepIds(steps) {
    (steps || []).forEach((s) => { if (!s.id) s.id = uid(); });
  }

  function migrateCombos() {
    DB.combos = DB.combos || {};
    DB.current = DB.current || {};
    SCENARIOS.forEach((s) => { if (!Array.isArray(DB.combos[s.id])) DB.combos[s.id] = []; });
    const sc = DB.scenarios || {};
    for (const id in sc) {
      if (!PRESETS[id] || comboList(id).length) continue;
      const d = sc[id];
      if (!d || !d.roster || !d.steps) continue;
      const c = { id: newComboId(), name: 'Комбинация 1', roster: d.roster, steps: d.steps, updated: Date.now() };
      DB.combos[id].push(c);
      if (!DB.current[id]) DB.current[id] = c.id;
    }
  }

  function renderTag() {
    const el = $('#comboTag');
    if (!el) return;
    const t = esc(SC_NAME[state.scenario] || '');
    const vn = state.variant ? esc(variantName(state.scenario, state.variant)) : '';
    el.innerHTML = state.comboId
      ? t + ' · <b>' + esc(state.comboName || 'Без названия') + '</b>'
      : '<b>' + t + (vn ? ' · ' + vn : '') + '</b>';
  }

  // подмена состава комбинации на выбранные команды (позиции шагов сохраняются)
  function rebindSides() {
    ['us', 'them'].forEach((side) => {
      const tid = DB.sideTeams && DB.sideTeams[side];
      const t = tid ? teamById(tid) : null;
      if (!t) return;
      const old = state.roster.filter((r) => r.team === side);
      if (!old.length) return;
      // запоминаем позиции старых игроков по всем шагам
      const oldPos = old.map((r) => state.steps.map((s) => (s.pos[r.id] ? { ...s.pos[r.id] } : null)));
      const oldIds = old.map((r) => r.id);
      state.roster = state.roster.filter((r) => r.team !== side);
      state.steps.forEach((s) => oldIds.forEach((id) => delete s.pos[id]));
      const taken = new Set();
      const pairs = [];
      old.forEach((op, oi) => {
        let idx = t.players.findIndex((pl, i) => !taken.has(i) && ((pl.role === 'gk') === !!op.gk));
        if (idx < 0) idx = t.players.findIndex((pl, i) => !taken.has(i));
        if (idx < 0) return;
        taken.add(idx);
        pairs.push({ idx, oi });
      });
      pairs.forEach(({ idx, oi }) => {
        const pl = t.players[idx];
        const np = {
          id: uid(), team: side, num: pl.num, name: pl.name || '', color: t.color,
          gk: pl.role === 'gk', role: pl.role || 'free', bench: !!old[oi].bench, teamIdx: idx,
        };
        state.steps.forEach((s, si) => {
          const p = oldPos[oi][si];
          s.pos[np.id] = p ? { ...p } : { ...benchSlot(side, 0) };
        });
        state.roster.push(np);
      });
      let bi = state.roster.filter((r) => r.team === side && r.bench).length;
      t.players.forEach((pl, i) => {
        if (taken.has(i)) return;
        const np = {
          id: uid(), team: side, num: pl.num, name: pl.name || '', color: t.color,
          gk: pl.role === 'gk', role: pl.role || 'free', bench: true, teamIdx: i,
        };
        state.steps.forEach((s) => { s.pos[np.id] = { ...benchSlot(side, bi) }; });
        bi += 1;
        state.roster.push(np);
      });
    });
    relayoutBench();
  }

  // Приводим состав на доске к выбранным командам.
  // Работает для любой загруженной доски (свободно, расстановка, комбинация):
  // позиции сохраняются, если игрок уже был, иначе — слот роли или запас.
  function syncRosterToTeams() {
    ['us', 'them'].forEach((side) => {
      const tid = DB.sideTeams && DB.sideTeams[side];
      const t = tid ? teamById(tid) : null;
      const old = state.roster.filter((r) => r.team === side);
      if (!t) {
        if (side === 'us') {
          const ids = old.map((r) => r.id);
          state.roster = state.roster.filter((r) => r.team !== side);
          state.steps.forEach((s) => ids.forEach((id) => delete s.pos[id]));
          if (state.sel && ids.includes(state.sel)) state.sel = null;
        }
        return;
      }
      const oldPos = old.map((r) => state.steps.map((s) => (s.pos[r.id] ? { ...s.pos[r.id] } : null)));
      const oldIds = old.map((r) => r.id);
      state.roster = state.roster.filter((r) => r.team !== side);
      state.steps.forEach((s) => oldIds.forEach((id) => delete s.pos[id]));
      const usedOld = new Set();
      const plan = t.players.map((pl, idx) => {
        let oi = old.findIndex((op, k) => !usedOld.has(k) && op.teamIdx === idx);
        if (oi < 0) oi = old.findIndex((op, k) => !usedOld.has(k) && (!!op.gk === (pl.role === 'gk')));
        if (oi < 0) oi = old.findIndex((op, k) => !usedOld.has(k));
        if (oi >= 0) usedOld.add(oi);
        return { pl, idx, oi };
      });
      // ровно MAX_PER_TEAM игроков на поле: сначала те, кто и был на поле
      const fieldSet = new Set();
      plan.forEach(({ idx, oi }) => {
        if (oi >= 0 && !old[oi].bench && fieldSet.size < MAX_PER_TEAM) fieldSet.add(idx);
      });
      plan.forEach(({ idx }) => { if (fieldSet.size < MAX_PER_TEAM) fieldSet.add(idx); });
      let bi = 0;
      plan.forEach(({ pl, idx, oi }) => {
        const onField = fieldSet.has(idx);
        const oldP = oi >= 0 ? oldPos[oi] : null;
        const np = {
          id: uid(), team: side, num: pl.num, name: pl.name || '', color: t.color,
          gk: pl.role === 'gk', role: pl.role || 'free', bench: !onField, teamIdx: idx,
        };
        let slot = null;
        if (onField && !oldP) slot = freeRoleSlot(np);
        state.steps.forEach((s, si) => {
          const p = onField && oldP ? oldP[si] : null;
          s.pos[np.id] = p ? { ...p } : { ...(slot || benchSlot(side, bi)) };
        });
        if (!onField) bi += 1;
        state.roster.push(np);
      });
    });
    relayoutBench();
    spreadStepPositions();
  }

  // слегка расталкиваем игроков на поле, чтобы иконки не прятались друг под другом
  function spreadStepPositions() {
    const ids = state.roster.filter((r) => !r.bench).map((r) => r.id);
    const MIN = 0.75;
    state.steps.forEach((s) => {
      for (let i = 1; i < ids.length; i += 1) {
        const id = ids[i];
        let p = s.pos[id];
        if (!p) continue;
        for (let j = 0; j < i; j += 1) {
          const q = s.pos[ids[j]];
          if (!q) continue;
          const dx = p.x - q.x, dy = p.y - q.y;
          const d = Math.hypot(dx, dy);
          if (d < MIN) {
            const ux = d > 1e-4 ? dx / d : 1;
            const uy = d > 1e-4 ? dy / d : 0;
            p = {
              x: clamp(q.x + ux * MIN, -M + 0.3, FW + M - 0.3),
              y: clamp(q.y + uy * MIN, -M + 0.3, FH + M - 0.3),
              a: p.a,
            };
          }
        }
        s.pos[id] = p;
      }
    });
  }

  function openCombo(type, id) {
    const c = comboList(type).find((x) => x.id === id);
    if (!c) return;
    state.scenario = type;
    state.comboId = id;
    state.comboName = c.name;
    state.roster = structuredClone(c.roster);
    state.roster.forEach((p) => { if (p.gk === undefined) p.gk = Number(p.num) === 1; });
    state.steps = structuredClone(c.steps);
    ensureStepIds(state.steps);
    state.bundles = structuredClone(c.bundles || []);
    enforceTeamLimit();
    syncRosterToTeams();
    state.step = 0;
    state.sel = null;
    state.dirId = null;
    undoStack.length = 0;
    DB.current = DB.current || {};
    DB.current[type] = id;
    renderAll();
    renderTag();
    save();
  }

  // заготовка новой комбинации — текущая доска свободного режима (те же команды и расстановка)
  function freeSeed() {
    const f = DB.free;
    if (f && Array.isArray(f.roster) && f.roster.length && Array.isArray(f.steps) && f.steps.length) {
      return { roster: structuredClone(f.roster), steps: structuredClone(f.steps) };
    }
    return null;
  }

  function isFreshCombo(c) {
    const st = c.steps || [];
    if (st.length > 1) return false;
    if (st[0] && (st[0].arrows || []).length) return false;
    if ((c.bundles || []).length) return false;
    return true;
  }

  function seedFreshCombo(c) {
    const seed = freeSeed();
    if (!seed) return false;
    c.roster = seed.roster;
    c.steps = seed.steps;
    ensureStepIds(c.steps);
    return true;
  }

  function createCombo(type, name, silent) {
    const base = freeSeed() || (PRESETS[type] || PRESETS.blank)();
    ensureStepIds(base.steps);
    const id = newComboId();
    const c = {
      id,
      name: (name || '').trim() || 'Комбинация',
      roster: structuredClone(base.roster),
      steps: structuredClone(base.steps),
      bundles: [],
      updated: Date.now(),
    };
    DB.combos = DB.combos || {};
    (DB.combos[type] = DB.combos[type] || []).push(c);
    openCombo(type, id);
    closeCombos();
    if (!silent) toast('Комбинация «' + c.name + '» создана');
  }

  /* --- расстановки по умолчанию для свободного режима --- */
  /* --- варианты расстановок (выпадающее меню у вкладок) --- */
  const VARIANTS = {
    aut: [
      { id: 'left', name: 'Аут слева' },
      { id: 'right', name: 'Аут справа' },
    ],
    goalkick: [
      { id: 'own', name: 'От наших ворот' },
      { id: 'opp', name: 'От ворот соперника' },
    ],
    corner: [
      { id: 'own-left', name: 'У наших ворот слева' },
      { id: 'own-right', name: 'У наших ворот справа' },
      { id: 'opp-left', name: 'У ворот соперника слева' },
      { id: 'opp-right', name: 'У ворот соперника справа' },
    ],
  };
  const variantName = (type, id) => {
    const v = (VARIANTS[type] || []).find((x) => x.id === id);
    return v ? v.name : '';
  };
  // отражения: mx — по горизонтали (наши/их ворота), my — по вертикали (лево/право)
  function variantMirror(type, variant) {
    if (type === 'aut') return { mx: false, my: variant === 'right' };
    if (type === 'goalkick') return { mx: false, my: false };
    if (type === 'corner') return { mx: false, my: variant === 'own-right' || variant === 'opp-right' };
    return { mx: false, my: false };
  }

  function transformFormation(base, mx, my) {
    const out = structuredClone(base);
    const px = (x) => (mx ? FW - x : x);
    const py = (y) => (my ? FH - y : y);
    const pa = (a) => {
      let r = a;
      if (mx) r = 180 - r;
      if (my) r = 360 - r;
      return Math.round(((r % 360) + 360) % 360);
    };
    out.steps = (out.steps || []).map((s) => {
      const pos = {};
      for (const k in s.pos) {
        const q = s.pos[k];
        pos[k] = { x: px(q.x), y: py(q.y), a: pa(q.a) };
      }
      const arrows = (s.arrows || []).map((ar) => ({
        ...ar, x1: px(ar.x1), y1: py(ar.y1), x2: px(ar.x2), y2: py(ar.y2),
      }));
      return { ...s, pos, ball: { x: px(s.ball.x), y: py(s.ball.y) }, arrows };
    });
    return out;
  }

  // ставим выбранные команды на позиции примера (логичная расстановка розыгрыша)
  function applyTeamsToPreset() {
    for (const side of ['us', 'them']) {
      const tid = DB.sideTeams && DB.sideTeams[side];
      const t = tid ? teamById(tid) : null;
      // соперник по умолчанию остаётся из примера
      if (side === 'them' && !t) continue;
      const sidePlayers = state.roster.filter((r) => r.team === side);
      const st = cur();
      const slots = sidePlayers.map((p) => ({
        gk: !!p.gk,
        pos: st && st.pos[p.id] ? { x: st.pos[p.id].x, y: st.pos[p.id].y, a: st.pos[p.id].a } : null,
      }));
      const ids = sidePlayers.map((p) => p.id);
      ids.forEach((id) => state.steps.forEach((s) => { delete s.pos[id]; }));
      state.roster = state.roster.filter((r) => !ids.includes(r.id));
      if (!t) continue;
      const taken = new Set();
      const placed = [];
      slots.forEach((slot) => {
        let idx = t.players.findIndex((pl, i) => !taken.has(i) && ((pl.role === 'gk') === slot.gk));
        if (idx < 0) idx = t.players.findIndex((pl, i) => !taken.has(i));
        if (idx < 0) return;
        taken.add(idx);
        placed.push({ idx, pos: slot.pos });
      });
      t.players.forEach((pl, i) => { if (!taken.has(i)) placed.push({ idx: i, pos: null }); });
      let bi = 0;
      placed.forEach((item) => {
        const pl = t.players[item.idx];
        const onField = !!item.pos;
        const np = {
          id: uid(), team: side, num: pl.num, name: pl.name || '', color: t.color,
          gk: pl.role === 'gk', role: pl.role || 'free', bench: !onField, teamIdx: item.idx,
        };
        const pos = item.pos || benchSlot(side, bi++);
        state.steps.forEach((s) => { s.pos[np.id] = { ...pos }; });
        state.roster.push(np);
      });
    }
    relayoutBench();
    renderAll();
  }

  function loadFormationData(type, variant) {
    // у розыгрыша с вариантами всегда есть конкретный вариант (иначе ключи не совпадут)
    if (!variant && VARIANTS[type]) variant = VARIANTS[type][0].id;
    state.scenario = type;
    state.variant = variant || null;
    state.comboId = null;
    const key = variant ? type + ':' + variant : type;
    const f = (DB.formations || {})[key] || (DB.formations || {})[type];
    let roster, steps;
    const usedFormation = !!(f && f.roster && f.pos);
    if (usedFormation) {
      roster = structuredClone(f.roster);
      steps = [{ id: uid(), pos: structuredClone(f.pos), ball: structuredClone(f.ball || { x: FW / 2, y: FH / 2 }), arrows: [] }];
    } else {
      // для «своих» углов и удара от ворот соперника — отдельная логичная расстановка
      let preset = type;
      if (type === 'corner' && (variant === 'own-left' || variant === 'own-right')) preset = 'cornerDef';
      if (type === 'goalkick' && variant === 'opp') preset = 'goalkickDef';
      const base = (PRESETS[preset] || PRESETS[type] || PRESETS.blank)();
      const mir = variantMirror(type, variant);
      const shaped = transformFormation(base, mir.mx, mir.my);
      roster = structuredClone(shaped.roster);
      steps = structuredClone(shaped.steps);
    }
    state.roster = roster;
    state.roster.forEach((p) => { if (p.gk === undefined) p.gk = Number(p.num) === 1; });
    state.steps = steps;
    ensureStepIds(state.steps);
    enforceTeamLimit();
    state.step = 0;
    state.sel = null;
    state.dirId = null;
    undoStack.length = 0;
    renderAll();
    renderTag();
    try {
      if (usedFormation) {
        // сохранённая расстановка — позиции игроков команд из неё
        syncRosterToTeams();
      } else {
        // примера нет — расставляем команды по логике розыгрыша
        applyTeamsToPreset();
      }
    } catch (e) { /* ignore */ }
    save();
  }

  function saveFormation() {
    const st = cur();
    if (!st) return;
    const pos = {};
    for (const p of state.roster) {
      const q = st.pos[p.id];
      if (q) pos[p.id] = { x: q.x, y: q.y, a: q.a };
    }
    DB.formations = DB.formations || {};
    const key = state.variant ? state.scenario + ':' + state.variant : state.scenario;
    DB.formations[key] = {
      roster: structuredClone(state.roster),
      pos,
      ball: { x: st.ball.x, y: st.ball.y },
    };
    persist();
    renderInspector();
    toast('Расстановка сохранена');
  }

  // выравниваем запасных по слотам
  function relayoutBench() {
    for (const team of ['us', 'them']) {
      const list = state.roster.filter((r) => r.team === team && r.bench);
      list.forEach((p, i) => {
        const slot = benchSlot(team, i, list.length);
        state.steps.forEach((s) => { s.pos[p.id] = { ...slot }; });
      });
    }
  }

  // все игроки — на скамейку, чтобы расставить их заново
  function clearFormation() {
    const before = snap();
    let ui = 0, ti = 0;
    for (const p of state.roster) {
      p.bench = true;
      const slot = benchSlot(p.team, p.team === 'us' ? ui++ : ti++);
      state.steps.forEach((s) => { s.pos[p.id] = { ...slot }; });
    }
    state.sel = null;
    renderAll();
    commitUndo(before);
    save();
    toast('Все игроки в запасе — перетащите их на поле');
  }

  // слоты ролей для стороны
  function roleSlots(side) {
    return ROLES.map((r) => ({
      id: r.id,
      x: side === 'us' ? r.x : FW - r.x,
      y: r.y,
      a: side === 'us' ? 90 : 270,
    }));
  }

  function takenRoleSlots(side, exceptId, allSides) {
    const slots = roleSlots(side);
    const taken = new Set();
    const st = cur();
    for (const q of state.roster) {
      if (q.id === exceptId || q.bench) continue;
      if (!allSides && q.team !== side) continue;
      const pos = st.pos[q.id];
      if (!pos) continue;
      let best = null, bd = 1e9;
      for (const s of slots) {
        const d = Math.hypot(pos.x - s.x, pos.y - s.y);
        if (d < bd) { bd = d; best = s; }
      }
      if (best && bd < 2.6) taken.add(best.id);
    }
    return taken;
  }

  // свободный слот: свой по роли, иначе любой незанятый (с учётом обеих команд)
  function freeRoleSlot(p) {
    const slots = roleSlots(p.team);
    const taken = takenRoleSlots(p.team, p.id, true);
    const own = slots.find((s) => s.id === (p.role || 'free') && !taken.has(s.id));
    if (own) return own;
    return slots.find((s) => !taken.has(s.id)) || slots[0];
  }

  function resetFormation() {
    const key = state.variant ? state.scenario + ':' + state.variant : state.scenario;
    if (DB.formations) delete DB.formations[key];
    persist();
    loadFormationData(state.scenario, state.variant);
    toast('Возвращён пример розыгрыша');
  }

  function deleteCombo(type, id) {
    const list = comboList(type);
    const i = list.findIndex((c) => c.id === id);
    if (i < 0) return;
    list.splice(i, 1);
    if (state.comboId === id) {
      const next = list[Math.min(i, list.length - 1)];
      if (next) openCombo(type, next.id);
      else createCombo(type, 'Комбинация 1');
    }
    save();
    renderCombos();
  }

  function openCombos(type) {
    state.modalType = type;
    renderCombos();
    const modal = $('#comboModal');
    if (modal) modal.hidden = false;
    const inp = $('#comboName');
    if (inp) { inp.value = ''; setTimeout(() => inp.focus(), 60); }
  }

  function closeCombos() {
    const m = $('#comboModal');
    if (m) m.hidden = true;
  }

  function renderCombos() {
    const type = state.modalType || state.scenario;
    const title = $('#comboTitle');
    if (title) title.textContent = SC_NAME[type] || 'Комбинации';
    const list = comboList(type);
    const box = $('#comboList');
    if (!box) return;
    if (!list.length) {
      box.innerHTML = '<div class="prof-empty">Пока нет комбинаций этого розыгрыша. Введите название и нажмите «Создать» — доска начнётся с примера этого розыгрыша.</div>';
      return;
    }
    box.innerHTML = list.map((c) => {
      const d = c.updated ? new Date(c.updated).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' }) : '';
      const cur = c.id === state.comboId ? ' · открыта' : '';
      return `<div class="prof-row"><span class="nm">${esc(c.name)}</span><span class="cnt">${d}${cur}</span>
        <button data-open="${c.id}">Открыть</button><button class="del" data-del="${c.id}">Удалить</button></div>`;
    }).join('');
    box.querySelectorAll('[data-open]').forEach((b) => {
      b.onclick = () => { openCombo(type, b.dataset.open); closeCombos(); };
    });
    box.querySelectorAll('[data-del]').forEach((b) => {
      b.onclick = () => deleteCombo(type, b.dataset.del);
    });
  }

  /* ============================ scenarios ============================ */
  function resetScenario() {
    const before = snap();
    const data = PRESETS[state.scenario]();
    state.roster = structuredClone(data.roster);
    state.roster.forEach((p) => { if (p.gk === undefined) p.gk = Number(p.num) === 1; });
    state.steps = structuredClone(data.steps);
    ensureStepIds(state.steps);
    state.bundles = [];
    enforceTeamLimit();
    state.step = 0;
    state.sel = null;
    renderAll();
    commitUndo(before);
    save();
    toast('Комбинация сброшена к примеру розыгрыша');
  }

  /* ============================ toolbar ============================ */
  function buildRail() {
    const rail = $('#rail');
    rail.innerHTML = TOOLS.map((t) => {
      if (t.sep) return '<div class="tool-sep"></div>';
      return `<button class="tool${state.tool === t.id ? ' active' : ''}" data-tool="${t.id}" title="${t.title}">
        <svg viewBox="0 0 24 24" fill="none">${t.svg}</svg></button>`;
    }).join('');
    rail.querySelectorAll('[data-tool]').forEach((b) => {
      b.onclick = () => setTool(b.dataset.tool);
    });
    const brand = $('#brandIco');
    brand.innerHTML = `<svg viewBox="0 0 64 64" width="32" height="32" aria-hidden="true">
      <rect x="1.5" y="1.5" width="61" height="61" rx="15" fill="#0F1826" stroke="#F5B301" stroke-width="3"/>
      <rect x="10" y="12" width="44" height="40" rx="3" fill="none" stroke="#33445C" stroke-width="2"/>
      <line x1="32" y1="12" x2="32" y2="52" stroke="#33445C" stroke-width="2"/>
      <circle cx="22" cy="22" r="4" fill="#F5B301"/>
      <circle cx="22" cy="42" r="4" fill="#F5B301"/>
      <circle cx="46" cy="32" r="4" fill="#5B8CF0"/>
      <path d="M26 39 L40 26" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="4 3"/>
      <path d="M35 24 h7 v7" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }

  function setTool(id) {
    state.tool = id;
    document.querySelectorAll('.tool').forEach((b) => b.classList.toggle('active', b.dataset.tool === id));
    board.style.cursor = id === 'select' ? 'default' : id === 'erase' ? 'not-allowed' : 'crosshair';
    if (id !== 'select') select(null);
  }

  function select(id) {
    state.sel = id;
    document.querySelectorAll('.player').forEach((el) => el.classList.toggle('sel', el.dataset.pid === id));
    renderInspector();
  }

  /* ============================ pointer ============================ */
  let drag = null;
  let drawing = null;

  function toMeters(e) {
    const r = board.getBoundingClientRect();
    return {
      x: clamp(((e.clientX - r.left) / r.width) * WW - M, -M, FW + M),
      y: clamp(((e.clientY - r.top) / r.height) * WH + WORLD_TOP, WORLD_TOP, FH + M),
    };
  }

  function capture(e) {
    try { board.setPointerCapture(e.pointerId); } catch (_) { /* синтетические события */ }
  }

  function boardDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    // клик по самому круговому меню обрабатывается его кнопками
    if (e.target.closest && e.target.closest('#radial')) return;
    // клик мимо — меню пропадает
    if (state.radialId) closeRadial();
    // режим действия: клик задаёт точку/партнёра для нового шага
    if (state.pending) {
      const pEl2 = e.target.closest && e.target.closest('.player');
      const tid = pEl2 ? pEl2.dataset.pid : null;
      finishAction(toMeters(e), tid && tid !== state.pending.pid ? tid : null);
      e.preventDefault();
      return;
    }
    if (playing) stopPlay();
    const m = toMeters(e);
    const st = cur();

    // клик ставит «взятого» игрока на место
    if (state.heldId) {
      const id = state.heldId;
      const before = state.heldBefore;
      const pos = st.pos[id];
      const tgt = e.target.closest('.player');
      const onSelf = !!(tgt && tgt.dataset.pid === id);
      const onOther = (tgt && tgt.dataset.pid !== id) || !!e.target.closest('.ball');
      const onDir = !!e.target.closest('.dir');
      // нажали на стрелочку своего же игрока — отпускаем и входим в режим направления
      if (onDir && onSelf) {
        state.heldId = null;
        state.heldMoved = false;
        state.heldBefore = null;
        document.querySelectorAll('.player.dragging').forEach((el) => el.classList.remove('dragging'));
        if (before && before !== snap()) commitUndo(before);
      } else {
      // просто сняли выделение, не двигая игрока
      if (!onOther && !onSelf && !state.heldMoved) {
        state.heldId = null;
        state.heldMoved = false;
        state.heldBefore = null;
        document.querySelectorAll('.player.dragging').forEach((el) => el.classList.remove('dragging'));
        renderPlayers();
        select(null);
        save();
        e.preventDefault();
        return;
      }
      if (!onOther && pos) {
        const sp = separate(id, m.x, m.y);
        pos.x = sp.x;
        pos.y = sp.y;
        place(id, pos.x, pos.y, pos.a);
      }
      state.heldId = null;
      state.heldMoved = false;
      state.heldBefore = null;
      document.querySelectorAll('.player.dragging').forEach((el) => el.classList.remove('dragging'));
      if (before) commitUndo(before);
      renderPlayers();
      if (!onOther) {
        renderInspector();
        save();
        e.preventDefault();
        return;
      }
      save();
      // клик по другому игроку/мячу просто отпускает текущего и обрабатывается дальше
      }
    }

    // выбор направления взгляда: клик фиксирует поворот
    if (state.dirId) {
      finishDir();
      e.preventDefault();
      return;
    }

    if (state.tool !== 'select') {
      if (state.mode !== 'combo') {
        toast('Стрелки доступны в режиме «Комбинация»');
        return;
      }
      if (state.tool === 'erase') { tryErase(m); return; }
      // ищем игрока рядом с началом — для создания шага по стрелке
      let srcPid = null;
      let bestD = 1.6;
      const stD = cur();
      if (stD) {
        for (const p of state.roster) {
          const q = stD.pos[p.id];
          if (!q || p.bench) continue;
          const d = Math.hypot(q.x - m.x, q.y - m.y);
          if (d < bestD) { bestD = d; srcPid = p.id; }
        }
      }
      drawing = { t: state.tool, x1: m.x, y1: m.y, x2: m.x, y2: m.y, pid: srcPid };
      renderArrows(drawing);
      capture(e);
      e.preventDefault();
      return;
    }

    const pEl = e.target.closest('.player');
    const bEl = e.target.closest('.ball');

    if (pEl) {
      const id = pEl.dataset.pid;
      const thisP = state.roster.find((r) => r.id === id);
      const selP = state.roster.find((r) => r.id === state.sel);
      // кликнули запасного, когда выбран игрок поля — меняем их местами
      if (thisP && thisP.bench && selP && !selP.bench && selP.id !== id) {
        swapPlayers(selP.id, id);
        e.preventDefault();
        return;
      }
      if (state.sel !== id) select(id);
      const pos = st.pos[id];
      const before = snap();
      if (e.target.classList.contains('dir')) {
        // нажали на стрелочку на бампере — крутим игрока за курсором
        state.dirId = id;
        state.dirBefore = before;
        state.dirStart = { x: e.clientX, y: e.clientY };
        pEl.classList.add('dragging');
        capture(e);
        e.preventDefault();
        return;
      } else {
        // клик «берёт» игрока: он следует за курсором без удержания кнопки
        state.heldId = id;
        state.heldBefore = before;
        state.heldMoved = false;
        state.heldFrom = { x: m.x, y: m.y };
        pEl.classList.add('dragging');
      }
      capture(e);
      e.preventDefault();
    } else if (bEl) {
      const b = st.ball;
      drag = { mode: 'ball', dx: b.x - m.x, dy: b.y - m.y, before: snap() };
      capture(e);
      e.preventDefault();
    } else {
      select(null);
    }
  }

  function updateArrowHover(m) {
    if (!arrowsEl) return;
    const st = cur();
    const groups = arrowsEl.children;
    let best = -1, bestD = 0.7;
    ((st && st.arrows) || []).forEach((a, i) => {
      const d = distToArrow(m.x, m.y, a);
      if (d < bestD) { bestD = d; best = i; }
    });
    for (let i = 0; i < groups.length; i++) groups[i].classList.toggle('hov', i === best);
  }

  // поворот игрока за курсором в режиме выбора направления
  const DIR_RELEASE_PX = 190; // «оттянули ползунок» (≈5 см) — поворот фиксируется сам
  function finishDir() {
    if (!state.dirId) return;
    state.dirId = null;
    state.dirStart = null;
    if (state.dirBefore) { commitUndo(state.dirBefore); state.dirBefore = null; }
    document.querySelectorAll('.player.dragging').forEach((el) => el.classList.remove('dragging'));
    renderAim(null);
    renderInspector();
    save();
  }

  function updateDir(m, e) {
    const id = state.dirId;
    const st = cur();
    const pos = st && st.pos[id];
    if (!pos) return;
    const ang = (Math.atan2(m.y - pos.y, m.x - pos.x) * 180) / Math.PI + 90;
    pos.a = Math.round((ang + 360) % 360);
    place(id, pos.x, pos.y, pos.a);
    renderAim(m);
    if (e && state.dirStart) {
      const d = Math.hypot(e.clientX - state.dirStart.x, e.clientY - state.dirStart.y);
      if (d > DIR_RELEASE_PX) finishDir();
    }
  }

  function boardMove(e) {
    const m = toMeters(e);
    if (!drag && !state.heldId && !state.dirId && !drawing && state.mode === 'combo') updateArrowHover(m);
    if (state.dirId && !drag) { updateDir(m, e); return; }
    // «взятый» игрок следует за курсором без удержания кнопки
    if (state.heldId && !drag) {
      const st = cur();
      const pos = st && st.pos[state.heldId];
      if (pos) {
        const hp = state.roster.find((r) => r.id === state.heldId);
        // запасного можно вести вдоль полосы запасных и вытащить на поле
        if (hp && hp.bench && m.y < -M + 0.15) {
          pos.x = clamp(m.x, -M + 0.3, FW + M - 0.3);
          pos.y = clamp(m.y, WORLD_TOP + 0.5, -M + 0.5);
        } else {
          // во время перетаскивания силуэт идёт свободно, без расталкивания
          pos.x = clamp(m.x, -M + 0.3, FW + M - 0.3);
          pos.y = clamp(m.y, -M + 0.3, FH + M - 0.3);
        }
        place(state.heldId, pos.x, pos.y, pos.a);
        const f = state.heldFrom;
        if (f && Math.hypot(m.x - f.x, m.y - f.y) > 0.25) state.heldMoved = true;
      }
      return;
    }
    if (drag) {
      const st = cur();
      if (drag.mode === 'move') {
        const pos = st.pos[drag.id];
        pos.x = clamp(m.x + drag.dx, -M + 0.3, FW + M - 0.3);
        pos.y = clamp(m.y + drag.dy, -M + 0.3, FH + M - 0.3);
        place(drag.id, pos.x, pos.y, pos.a);
      } else if (drag.mode === 'ball') {
        st.ball.x = clamp(m.x + drag.dx, -M + 0.1, FW + M - 0.1);
        st.ball.y = clamp(m.y + drag.dy, -M + 0.1, FH + M - 0.1);
        setBallPos(st.ball.x, st.ball.y);
      }
      return;
    }
    if (drawing) {
      drawing.x2 = m.x;
      drawing.y2 = m.y;
      renderArrows(drawing);
    }
  }

  function boardUp(e) {
    // в режиме комбинации клик по игроку открывает круговое меню удара
    if (state.mode === 'combo' && state.heldId && !state.heldMoved && !drag) {
      const id = state.heldId;
      const hp = state.roster.find((r) => r.id === id);
      state.heldId = null;
      state.heldMoved = false;
      state.heldBefore = null;
      document.querySelectorAll('.player.dragging').forEach((el) => el.classList.remove('dragging'));
      renderPlayers();
      if (hp && !hp.bench) openRadial(id);
      e.preventDefault();
      return;
    }
    // клик по запасному без движения — просто выделяем, за курсором не тащим
    if (state.heldId && !state.heldMoved && !drag) {
      const hp = state.roster.find((r) => r.id === state.heldId);
      if (hp && hp.bench) {
        state.heldId = null;
        state.heldMoved = false;
        state.heldBefore = null;
        document.querySelectorAll('.player.dragging').forEach((el) => el.classList.remove('dragging'));
        renderPlayers();
        save();
        return;
      }
    }
    // режим направления: отпускание мыши ничего не меняет — поворот живёт до движения/клика
    if (state.dirId && !drag) return;
    // если игрока «взяли» и реально тащили — отпускание ставит его на место
    if (state.heldId && state.heldMoved && !drag) {
      const id = state.heldId;
      const before = state.heldBefore;
      const hp = state.roster.find((r) => r.id === id);
      const pos = cur().pos[id];
      state.heldId = null;
      state.heldMoved = false;
      state.heldBefore = null;
      document.querySelectorAll('.player.dragging').forEach((el) => el.classList.remove('dragging'));
      if (hp && pos) {
        if (hp.bench) {
          const fieldCount = state.roster.filter((r) => r.team === hp.team && !r.bench).length;
          if (pos.y > -M * 0.5 && fieldCount < MAX_PER_TEAM) {
            // вытащили на поле — встаёт на свою роль или свободную
            const slot = freeRoleSlot(hp);
            hp.bench = false;
            pos.x = slot.x;
            pos.y = slot.y;
            pos.a = slot.a;
            toast((hp.name || 'Игрок') + ' на поле');
          } else {
            if (pos.y > -M * 0.5) toast('На поле уже четыре игрока этой команды');
            relayoutBench();
          }
        } else {
          const sp = separate(id, pos.x, pos.y);
          pos.x = sp.x;
          pos.y = sp.y;
        }
      }
      if (before) commitUndo(before);
      renderPlayers();
      renderInspector();
      if (state.recording && before && before !== snap()) recCapture();
      save();
      return;
    }
    if (drag) {
      const before = drag.before;
      if (before) commitUndo(before);
      if (drag.mode === 'move') {
        const pos = cur().pos[drag.id];
        if (pos) {
          const sp = separate(drag.id, pos.x, pos.y);
          pos.x = sp.x;
          pos.y = sp.y;
        }
      }
      drag = null;
      document.querySelectorAll('.player.dragging').forEach((el) => el.classList.remove('dragging'));
      renderPlayers();
      renderInspector();
      if (state.recording && before && before !== snap()) recCapture();
      save();
      return;
    }
    if (drawing) {
      const a = drawing;
      drawing = null;
      const len = Math.hypot(a.x2 - a.x1, a.y2 - a.y1);
      if (len > 0.7) {
        const before = snap();
        // в комбинации стрелка с действием сразу создаёт новый шаг
        if (state.mode === 'combo' && a.pid && applyActionToStep) {
          const st0 = cur();
          const next = structuredClone(st0);
          next.id = uid();
          const res = applyActionToStep(next, a.pid, a.t, { x: a.x2, y: a.y2 });
          if (res) {
            const endPt = res.bounced ? res.end : { x: a.x2, y: a.y2 };
            next.arrows = [{ t: a.t, x1: a.x1, y1: a.y1, x2: endPt.x, y2: endPt.y }];
            const at = state.step + 1;
            state.steps.splice(at, 0, next);
            commitUndo(before);
            setStep(at);
            save();
            toast(res.bounced ? 'Мяч отскочил от игрока' : 'Шаг ' + (at + 1) + ' добавлен');
            return;
          }
        }
        cur().arrows.push({ t: a.t, x1: a.x1, y1: a.y1, x2: a.x2, y2: a.y2 });
        commitUndo(before);
        save();
      }
      renderArrows();
    }
  }

  function distToArrow(mx, my, a) {
    if (a.t === 'shot-spin') {
      const dx = a.x2 - a.x1, dy = a.y2 - a.y1;
      const L = Math.hypot(dx, dy) || 1;
      const off = L * 0.24;
      const cx = (a.x1 + a.x2) / 2 - (dy / L) * off;
      const cy = (a.y1 + a.y2) / 2 + (dx / L) * off;
      let best = 1e9;
      for (let i = 0; i <= 24; i++) {
        const t = i / 24;
        const bx = (1 - t) * (1 - t) * a.x1 + 2 * (1 - t) * t * cx + t * t * a.x2;
        const by = (1 - t) * (1 - t) * a.y1 + 2 * (1 - t) * t * cy + t * t * a.y2;
        const d = Math.hypot(mx - bx, my - by);
        if (d < best) best = d;
      }
      return best;
    }
    return distToSeg(mx, my, a.x1, a.y1, a.x2, a.y2);
  }

  function tryErase(m) {
    const st = cur();
    let best = -1, bestD = 0.8;
    st.arrows.forEach((a, i) => {
      const d = distToArrow(m.x, m.y, a);
      if (d < bestD) { bestD = d; best = i; }
    });
    if (best >= 0) {
      const before = snap();
      st.arrows.splice(best, 1);
      renderArrows();
      commitUndo(before);
      save();
    } else {
      toast('Нажмите ближе к стрелке, чтобы удалить её');
    }
  }

  function distToSeg(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    const L2 = dx * dx + dy * dy;
    if (!L2) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / L2;
    t = clamp(t, 0, 1);
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  /* ============================ playback ============================ */
  let playing = false;
  let token = 0;
  let rafId = null;

  function updatePlayUI() { updateTransport(); }

  function stopPlay() {
    if (!playing) return;
    playing = false;
    token++;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    setStep(state.step);
    updatePlayUI();
  }

  function interp(a, b, t) {
    for (const p of state.roster) {
      const pa = a.pos[p.id], pb = b.pos[p.id];
      if (!pa || !pb) continue;
      place(p.id, lerp(pa.x, pb.x, t), lerp(pa.y, pb.y, t), lerpAngle(pa.a, pb.a, t));
    }
    // мяч: при проигрывании может отскакивать от игрока на пути
    if (animBouncePath) {
      const q = pointOnPath(animBouncePath, t);
      setBallPos(q.x, q.y);
    } else if (b.ballPath && b.ballPath.length > 1) {
      const q = pointOnPath(b.ballPath, t);
      setBallPos(q.x, q.y);
    } else {
      setBallPos(lerp(a.ball.x, b.ball.x, t), lerp(a.ball.y, b.ball.y, t));
    }
  }

  function animateData(a, b, arrows, my) {
    return new Promise((resolve) => {
      // стрелки — действие, которое привело к кадру
      renderArrowList(arrows || []);
      // отскок мяча от игрока считается один раз на переход
      animBouncePath = bouncePathFor(a, b);
      const t0 = performance.now();
      const dur = 1150 / state.speed;
      function frame(now) {
        if (my !== token) { rafId = null; animBouncePath = null; resolve(); return; }
        const t = Math.min(1, (now - t0) / dur);
        interp(a, b, easeInOut(t));
        if (t < 1) { rafId = requestAnimationFrame(frame); }
        else { rafId = null; animBouncePath = null; resolve(); }
      }
      rafId = requestAnimationFrame(frame);
    });
  }

  /* ============================ связки: интерфейс ============================ */
  function openLinks() {
    renderLinks();
    const m = $('#linkModal');
    if (m) m.hidden = false;
  }

  function closeLinks() {
    const m = $('#linkModal');
    if (m) m.hidden = true;
  }

  function renderLinks() {
    const stepsBox = $('#linkSteps');
    const bundleBox = $('#linkBundles');
    if (!stepsBox || !bundleBox) return;
    const bundles = state.bundles || [];
    stepsBox.innerHTML = state.steps.map((s, i) => {
      const inB = bundlesOf(i).length > 0;
      return `<label class="check row link-row"><input type="checkbox" data-step="${i}"> Шаг ${i + 1}${inB ? ' · в связке' : ''}</label>`;
    }).join('');
    bundleBox.innerHTML = bundles.map((b, bi) => {
      const nums = b.map((id) => state.steps.findIndex((s) => s.id === id) + 1).filter((n) => n > 0).sort((a, c) => a - c);
      return `<div class="prof-row"><span class="nm">Связка ${bi + 1}</span><span class="cnt">шаги ${nums.join(', ') || '—'}</span>
        <button class="del" data-unlink="${bi}">Разъединить</button></div>`;
    }).join('');
    bundleBox.querySelectorAll('[data-unlink]').forEach((b) => {
      b.onclick = () => {
        state.bundles.splice(+b.dataset.unlink, 1);
        save();
        renderLinks();
        renderTimeline();
      };
    });
  }

  function createLink() {
    const picked = Array.from(document.querySelectorAll('#linkSteps input[data-step]:checked'))
      .map((el) => +el.dataset.step).sort((a, b) => a - b);
    if (picked.length < 2) { toast('Отметьте хотя бы два шага'); return; }
    const ids = picked.map(stepIdByIndex).filter(Boolean);
    state.bundles.push(ids);
    save();
    renderLinks();
    renderTimeline();
    toast('Связка создана: шаги ' + picked.map((n) => n + 1).join(', '));
  }

  /* ============================ связки шагов ============================ */
  const stepIndexById = (id) => state.steps.findIndex((s) => s.id === id);
  const stepIdByIndex = (i) => (state.steps[i] ? state.steps[i].id : null);

  // связка, которая начинается с шага idx (возвращает отсортированные индексы)
  function bundleAt(idx) {
    for (const b of state.bundles || []) {
      const idxs = b.map(stepIndexById).filter((i) => i >= 0).sort((a, c) => a - c);
      if (idxs.length > 1 && idxs[0] === idx) return idxs;
    }
    return null;
  }

  function bundlesOf(idx) {
    const id = stepIdByIndex(idx);
    if (!id) return [];
    return (state.bundles || []).filter((b) => b.includes(id));
  }

  // кадр, в котором изменения всех шагов связки применяются одновременно
  function mergedFrame(bundleIdx) {
    const steps = state.steps;
    const base = steps[bundleIdx[0] - 1] || steps[bundleIdx[0]];
    const merged = { pos: {}, ball: { ...base.ball }, arrows: [] };
    for (const k in base.pos) merged.pos[k] = { ...base.pos[k] };
    for (const s of bundleIdx) {
      const prev = steps[s - 1] || base;
      const target = steps[s];
      for (const k in target.pos) {
        const a = prev.pos[k], b = target.pos[k];
        if (!a || !b || a.x !== b.x || a.y !== b.y || a.a !== b.a) merged.pos[k] = { ...b };
      }
      if (target.ball && (target.ball.x !== prev.ball.x || target.ball.y !== prev.ball.y)) {
        merged.ball = { ...target.ball };
      }
      (target.arrows || []).forEach((ar) => merged.arrows.push(ar));
    }
    return merged;
  }

  function animate(i, j, my) {
    const a = state.steps[i], b = state.steps[j];
    return animateData(a, b, b.arrows, my);
  }

  async function togglePlay() {
    if (playing) { stopPlay(); return; }
    if (state.mode !== 'combo') {
      toast('Проигрывание доступно в режиме «Комбинация»');
      return;
    }
    if (state.steps.length < 2) {
      toast('Добавьте второй шаг — и комбинацию можно будет проиграть');
      return;
    }
    playing = true;
    const my = ++token;
    if (state.step >= state.steps.length - 1) setStep(0);
    updatePlayUI();
    while (playing && my === token && state.step < state.steps.length - 1) {
      const from = state.step;
      const bundle = bundleAt(from + 1);
      if (bundle) {
        const merged = mergedFrame(bundle);
        await animateData(state.steps[from], merged, merged.arrows, my);
        if (!playing || my !== token) break;
        setStep(bundle[bundle.length - 1]);
        await wait(420 / state.speed);
        continue;
      }
      await animate(from, from + 1, my);
      if (!playing || my !== token) break;
      setStep(from + 1);
      await wait(420 / state.speed);
    }
    if (my === token) { playing = false; updatePlayUI(); }
  }

  /* ============================ ui wiring ============================ */
  let toastT = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('show'), 2400);
  }

  /* ============================ бэкап ============================ */
  const pad2 = (n) => String(n).padStart(2, '0');

  function exportData() {
    persist();
    const payload = {
      app: 'skorpiony-board',
      version: 2,
      savedAt: new Date().toISOString(),
      combos: DB.combos || {},
      current: DB.current || {},
      profiles: DB.profiles || [],
      last: state.scenario,
      mode: state.mode,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    const d = new Date();
    a.download = 'taktika-backup-' + d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' +
      pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes()) + '.json';
    a.href = URL.createObjectURL(blob);
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    toast('Бэкап сохранён в файл');
  }

  function importData(file) {
    const reader = new FileReader();
    reader.onload = () => {
      let data;
      try { data = JSON.parse(String(reader.result)); } catch (e) { toast('Не удалось прочитать JSON'); return; }
      if (!data || data.app !== 'skorpiony-board') { toast('Это не файл бэкапа'); return; }
      const hasCombos = data.combos && typeof data.combos === 'object';
      const hasSc = data.scenarios && typeof data.scenarios === 'object';
      if (!hasCombos && !hasSc) { toast('Это не файл бэкапа'); return; }
      DB = {
        combos: hasCombos ? data.combos : {},
        current: data.current || {},
        scenarios: hasSc ? data.scenarios : {},
        profiles: Array.isArray(data.profiles) ? data.profiles : [],
        last: PRESETS[data.last] ? data.last : 'aut',
        mode: data.mode === 'combo' ? 'combo' : 'free',
      };
      if (!hasCombos) migrateCombos();
      state.scenario = DB.last;
      const type = state.scenario;
      const list = comboList(type);
      const curId = (DB.current || {})[type];
      const first = list.find((c) => c.id === curId) || list[0];
      state.step = 0;
      state.sel = null;
      undoStack.length = 0;
      if (first) openCombo(type, first.id);
      else createCombo(type, 'Комбинация 1', true);
      setMode(DB.mode);
      save();
      const total = Object.keys(DB.combos || {}).reduce((n, k) => n + (DB.combos[k] || []).length, 0);
      toast('Бэкап загружен: комбинаций ' + total + ', команд ' + DB.profiles.length);
    };
    reader.readAsText(file);
  }

  /* ============================ режимы ============================ */
  // вернуть доску свободного режима (после комбинации)
  function applyFreeBoard() {
    const f = DB.free;
    if (!f || !Array.isArray(f.steps) || !PRESETS[f.scenario]) return false;
    state.scenario = f.scenario;
    state.variant = f.variant || null;
    if (!state.variant && VARIANTS[state.scenario]) state.variant = VARIANTS[state.scenario][0].id;
    state.roster = structuredClone(f.roster || []);
    state.roster.forEach((p) => { if (p.gk === undefined) p.gk = Number(p.num) === 1; });
    state.steps = structuredClone(f.steps);
    ensureStepIds(state.steps);
    state.step = 0;
    state.sel = null;
    state.comboId = null;
    state.comboName = null;
    undoStack.length = 0;
    return true;
  }

  // переключение на комбинации другого розыгрыша (как вкладки в свободном режиме)
  function switchComboType(type) {
    if (!type) return;
    const list = comboList(type);
    const curId = (DB.current || {})[type];
    const first = list.find((c) => c.id === curId) || list[0];
    if (first) openCombo(type, first.id);
    else createCombo(type, 'Комбинация 1', true);
    renderInspector();
  }

  function setMode(mode, skipCombo) {
    const wasCombo = state.mode === 'combo';
    if (mode === 'free' && wasCombo) {
      persist();          // сохраняем открытую комбинацию
      applyFreeBoard();   // и возвращаем доску свободного режима
    } else if (mode === 'combo' && !wasCombo && !skipCombo) {
      persist();          // сохраняем свободную доску
      const list = comboList(state.scenario);
      const curId = (DB.current || {})[state.scenario];
      const first = list.find((c) => c.id === curId) || list[0];
      if (first) {
        // незаписанная комбинация начинается с текущей доски — поле не меняется
        if (isFreshCombo(first)) seedFreshCombo(first);
        openCombo(state.scenario, first.id);
      } else {
        createCombo(state.scenario, 'Комбинация 1', true);
      }
    }
    state.mode = mode;
    if (mode === 'free') {
      state.comboId = null;
      save();
    }
    document.body.classList.toggle('mode-combo', mode === 'combo');
    document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('on', b.dataset.mode === mode));
    hideTabMenu();
    renderArrows();
    renderTag();
    renderInspector();
    try { DB.mode = mode; persist(); } catch (e) {}
    setTimeout(fit, 30);
  }

  /* ============================ шаги: панель в режиме комбинации ============================ */
  const COMBO_SHORT = {
    aut: 'Аут', goalkick: 'От ворот', corner: 'Угловой',
    combo: 'С игры', freekick: 'Штрафной', blank: 'Пусто',
  };
  const COMBO_TYPES = SCENARIOS.filter((s) => s.id !== 'blank');

  function comboEntries() {
    const out = [];
    COMBO_TYPES.forEach((s) => {
      (comboList(s.id) || []).forEach((c) => out.push({ type: s.id, c }));
    });
    return out;
  }

  function newComboFromPanel(type) {
    const t = type || (state.scenario === 'blank' ? 'combo' : state.scenario);
    const used = comboEntries().map((e) => e.c.name);
    let n = comboEntries().length + 1;
    let name = 'Комбинация ' + n;
    while (used.includes(name)) { n += 1; name = 'Комбинация ' + n; }
    createCombo(t, name);
    renderInspector();
  }

  function changeComboType(to) {
    if (!state.comboId || !to || to === state.scenario) return;
    const from = state.scenario;
    const list = comboList(from);
    const i = list.findIndex((c) => c.id === state.comboId);
    if (i < 0) return;
    const [c] = list.splice(i, 1);
    DB.combos = DB.combos || {};
    (DB.combos[to] = DB.combos[to] || []).push(c);
    DB.current = DB.current || {};
    if (DB.current[from] === c.id) delete DB.current[from];
    DB.current[to] = c.id;
    state.scenario = to;
    renderAll();
    renderTag();
    save();
    toast('Тип комбинации: ' + (SC_NAME[to] || ''));
  }

  function renderStepsPanel(box) {
    // один-единственный выбор типа: он же тип текущей комбинации
    const ftype = state.scenario;
    const list = comboList(ftype).slice().sort((a, b) => (b.updated || 0) - (a.updated || 0));
    const tableRows = list.length
      ? list.map((c, i) => `<tr class="combo-row${c.id === state.comboId ? ' on' : ''}" data-combo="${c.id}" data-ctype="${ftype}">
          <td class="idx">${i + 1}</td>
          <td class="nm">${esc(c.name || 'Без названия')}</td>
          <td class="st">${(c.steps || []).length}</td>
        </tr>`).join('')
      : '<tr><td colspan="3" class="empty">Пока нет комбинаций этого типа</td></tr>';
    const rows = state.steps.map((s, i) => {
      const marks = [];
      if (s.arrows && s.arrows.length) marks.push('↗');
      if (bundlesOf(i).length) marks.push('⇄');
      return `<div class="step-item${i === state.step ? ' on' : ''}" data-step="${i}">
        <b>${i + 1}</b><span>${i === 0 ? 'Старт' : 'Шаг ' + (i + 1)}</span>
        <span class="marks">${marks.join(' ')}</span></div>`;
    }).join('');
    const fields = state.comboId
      ? `<div class="ins-block" style="margin:10px 0 10px">
          <div class="ins-title">Название</div>
          <input class="ins-input" id="comboNameInput" value="${esc(state.comboName || '')}" placeholder="Комбинация">
          <button class="btn-ghost" id="btnComboDel" style="margin-top:8px">Удалить комбинацию</button>
        </div>`
      : '';
    box.innerHTML = `
<button class="btn-ghost" id="btnComboNew">+ Новая комбинация</button>
<div class="ins-block" style="margin-top:10px">
  <div class="ins-title">Тип комбинации</div>
  <select class="ins-input" id="comboFilterSel">
    ${COMBO_TYPES.map((s) => `<option value="${s.id}"${s.id === ftype ? ' selected' : ''}>${esc(s.name)}${comboList(s.id).length ? ' · ' + comboList(s.id).length : ''}</option>`).join('')}
  </select>
</div>
<table class="combo-table">
  <thead><tr><th class="idx">#</th><th class="nm">Название</th><th class="st">Шаги</th></tr></thead>
  <tbody>${tableRows}</tbody>
</table>${fields}
<div class="ins-title" style="margin-top:10px">Шаги · ${state.steps.length}</div>
<div class="steps-actions">
  <button class="btn-ghost" id="btnStepAdd">+ шаг</button>
  <button class="btn-ghost" id="btnStepDel">Удалить текущий шаг</button>
  <button class="btn-ghost" id="btnStepLink">Связка действий</button>
</div>
<div class="steps-list">${rows || '<p class="hint-txt">Шагов пока нет</p>'}</div>
<div class="ins-block" style="margin-top:14px">
  <div class="ins-title">Подсказки</div>
  <p class="hint-txt">Без записи: клик по игроку → выберите действие в круговом меню → клик по точке или партнёру — шаг добавится сам.<br>С записью ●: двигаете игроков, шаги добавляются автоматически.</p>
</div>`;
    box.querySelectorAll('[data-combo]').forEach((el) => {
      el.onclick = () => {
        if (playing) stopPlay();
        openCombo(el.dataset.ctype, el.dataset.combo);
      };
    });
    box.querySelector('#btnComboNew').onclick = () => newComboFromPanel(ftype);
    const filt = box.querySelector('#comboFilterSel');
    if (filt) filt.onchange = () => {
      if (state.comboId) changeComboType(filt.value);
      else { state.scenario = filt.value; renderAll(); renderTag(); save(); }
    };
    const nameInp = box.querySelector('#comboNameInput');
    if (nameInp) {
      nameInp.oninput = () => {
        const c = comboList(state.scenario).find((x) => x.id === state.comboId);
        state.comboName = nameInp.value;
        if (c) { c.name = nameInp.value; c.updated = Date.now(); }
        const cur = box.querySelector('.combo-row.on .nm');
        if (cur) cur.textContent = nameInp.value || 'Без названия';
        persist();
        renderTag();
      };
    }
    const delBtn = box.querySelector('#btnComboDel');
    if (delBtn) delBtn.onclick = () => { deleteCombo(state.scenario, state.comboId); renderInspector(); };
    box.querySelectorAll('[data-step]').forEach((el) => {
      el.onclick = () => { if (playing) stopPlay(); setStep(+el.dataset.step); };
    });
    box.querySelector('#btnStepAdd').onclick = () => addStep();
    box.querySelector('#btnStepDel').onclick = () => delStep();
    box.querySelector('#btnStepLink').onclick = () => openLinks();
  }

  /* ============================ круговое меню удара ============================ */
  function closeRadial() {
    const box = $('#radial');
    if (box) box.hidden = true;
    state.radialId = null;
  }

  const RADIAL_SHORT = {
    pass: 'Пас', move: 'Ведение', 'shot-front': 'Передний',
    'shot-side': 'Боковой', 'shot-spin': 'Разворот',
  };

  function openRadial(id) {
    const el = playerEls[id];
    const box = $('#radial');
    if (!el || !box) return;
    state.radialId = id;
    const items = TOOLS.filter((t) => !t.sep && t.id !== 'select');
    box.innerHTML = items.map((t, i) => {
      const ang = (Math.PI * 2 * i) / items.length - Math.PI / 2;
      const dx = Math.round(Math.cos(ang) * 92);
      const dy = Math.round(Math.sin(ang) * 92);
      const label = RADIAL_SHORT[t.id] || t.title;
      return `<button data-kick="${t.id}" title="${t.title}" style="left:${dx}px; top:${dy}px">
        <svg viewBox="0 0 24 24" fill="none">${t.svg}</svg>
        <span class="rl">${label}</span></button>`;
    }).join('') + '<button class="radial-x" data-kick="" title="Отмена" style="left:0; top:0">✕</button>';
    box.style.left = el.style.left;
    box.style.top = el.style.top;
    box.hidden = false;
    box.querySelectorAll('[data-kick]').forEach((b) => {
      b.onclick = (ev) => {
        ev.stopPropagation();
        const k = b.dataset.kick;
        closeRadial();
        if (k) { setTool(k); select(id); startAction(k, id); }
      };
    });
  }

  /* ====== шаги без записи: действие из кругового меню ====== */
  // Выбрали в меню пас/ведение/удар → кликаем по точке или партнёру,
  // и создаётся новый шаг с этим перемещением и стрелкой.
  function startAction(tool, pid) {
    state.pending = { tool, pid };
    document.body.classList.add('aim-target');
    const names = { pass: 'пас', move: 'ведение', 'shot-front': 'удар передним', 'shot-side': 'удар боковым', 'shot-spin': 'удар с разворота' };
    toast((names[tool] || tool) + ' — укажите точку на поле или игрока (Esc — отмена)');
  }

  function cancelAction(silent) {
    if (!state.pending) return;
    state.pending = null;
    document.body.classList.remove('aim-target');
    if (!silent) toast('Действие отменено');
  }

  // мяч натыкается на игрока — отскок (для паса и ударов)
  function ballBounce(step, from, to, exceptIds) {
    const R = 0.62;
    const dx = to.x - from.x, dy = to.y - from.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.4) return null;
    const ux = dx / len, uy = dy / len;
    let hit = null;
    for (const p of state.roster) {
      if (p.bench || exceptIds.includes(p.id)) continue;
      const q = step.pos[p.id];
      if (!q) continue;
      const px = q.x - from.x, py = q.y - from.y;
      const proj = px * ux + py * uy;
      if (proj <= 0.3 || proj >= len) continue;
      const perp2 = px * px + py * py - proj * proj;
      if (perp2 > R * R) continue;
      const t = proj - Math.sqrt(R * R - perp2);
      if (t <= 0.3) continue;
      if (!hit || t < hit.t) hit = { t, cx: q.x, cy: q.y };
    }
    if (!hit) return null;
    const hx = from.x + ux * hit.t, hy = from.y + uy * hit.t;
    let nx = hx - hit.cx, ny = hy - hit.cy;
    const nl = Math.hypot(nx, ny) || 1;
    nx /= nl;
    ny /= nl;
    const dot = ux * nx + uy * ny;
    const rx = ux - 2 * dot * nx, ry = uy - 2 * dot * ny;
    const rest = Math.max(0.7, Math.min(1.6, len - hit.t));
    return {
      hit: { x: hx, y: hy },
      end: {
        x: clamp(hx + rx * rest, -M + 0.4, FW + M - 0.4),
        y: clamp(hy + ry * rest, -M + 0.4, FH + M - 0.4),
      },
    };
  }

  // точка на ломаной (для отскока мяча)
  function pointOnPath(path, t) {
    let total = 0;
    for (let i = 1; i < path.length; i += 1) total += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
    let d = total * t;
    for (let i = 1; i < path.length; i += 1) {
      const seg = Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
      if (d <= seg || i === path.length - 1) {
        const k = seg > 0 ? Math.min(1, d / seg) : 0;
        return {
          x: path[i - 1].x + (path[i].x - path[i - 1].x) * k,
          y: path[i - 1].y + (path[i].y - path[i - 1].y) * k,
        };
      }
      d -= seg;
    }
    return path[path.length - 1];
  }

  // применяет действие к копии шага (общая логика для меню и стрелок)
  function applyActionToStep(step, pid, tool, target) {
    const ppos = step && step.pos[pid];
    const p = state.roster.find((r) => r.id === pid);
    if (!step || !ppos || !p) return false;
    if (tool === 'move') {
      // ведение: игрок едет в точку и катит мяч перед собой
      const ang = Math.atan2(target.y - ppos.y, target.x - ppos.x);
      step.pos[pid] = { x: target.x, y: target.y, a: ((ang * 180) / Math.PI + 90 + 360) % 360 };
      step.ball = { x: target.x + Math.cos(ang) * 0.55, y: target.y + Math.sin(ang) * 0.55 };
      return { end: step.ball };
    }
    // пас и удар: мяч летит по прямой в цель; отскок считается только при проигрывании
    const from = { x: step.ball.x, y: step.ball.y };
    delete step.ballPath;
    step.ball = { x: target.x, y: target.y };
    return { end: { x: target.x, y: target.y } };
  }

  // отскок мяча от игрока — только во время пошагового проигрывания
  let animBouncePath = null;

  function bouncePathFor(a, b) {
    const from = a.ball, to = b.ball;
    const dx = to.x - from.x, dy = to.y - from.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.5) return null;
    const ux = dx / len, uy = dy / len;
    const R = 0.62;
    let hit = null;
    for (const p of state.roster) {
      if (p.bench) continue;
      const q = b.pos[p.id];
      if (!q) continue;
      const px = q.x - from.x, py = q.y - from.y;
      const proj = px * ux + py * uy;
      if (proj <= 0.2 || proj >= len - 0.15) continue;
      const perp2 = px * px + py * py - proj * proj;
      if (perp2 > R * R) continue;
      const t = proj - Math.sqrt(R * R - perp2);
      if (t <= 0.2) continue;
      if (!hit || t < hit.t) hit = { t, cx: q.x, cy: q.y };
    }
    if (!hit) return null;
    const hx = from.x + ux * hit.t;
    const hy = from.y + uy * hit.t;
    let nx = hx - hit.cx, ny = hy - hit.cy;
    const nl = Math.hypot(nx, ny) || 1;
    nx /= nl;
    ny /= nl;
    // после удара мяч уходит вбок и возвращается к цели по дуге
    const amp = Math.max(0.8, Math.min(2.4, len * 0.25));
    const cross = ux * ny - uy * nx;
    const side = cross >= 0 ? 1 : -1;
    const c1 = { x: hx - uy * amp * side, y: hy + ux * amp * side };
    const pts = [{ x: from.x, y: from.y }, { x: hx, y: hy }];
    for (let i = 1; i <= 10; i += 1) {
      const k = i / 10;
      pts.push({
        x: (1 - k) * (1 - k) * hx + 2 * (1 - k) * k * c1.x + k * k * to.x,
        y: (1 - k) * (1 - k) * hy + 2 * (1 - k) * k * c1.y + k * k * to.y,
      });
    }
    return pts;
  }

  function finishAction(pt, targetPid) {
    const act = state.pending;
    if (!act) return;
    cancelAction(true);
    const st = cur();
    const ppos = st && st.pos[act.pid];
    if (!st || !ppos) return;
    const next = structuredClone(st);
    next.id = uid();
    let target = { x: pt.x, y: pt.y };
    if (targetPid && next.pos[targetPid]) {
      target = { x: next.pos[targetPid].x, y: next.pos[targetPid].y };
    }
    const fromBall = { x: st.ball.x, y: st.ball.y };
    const res = applyActionToStep(next, act.pid, act.tool, target);
    if (!res) return;
    const start = act.tool === 'move' ? ppos : fromBall;
    next.arrows = [{ t: act.tool, x1: start.x, y1: start.y, x2: res.end.x, y2: res.end.y }];
    const at = state.step + 1;
    state.steps.splice(at, 0, next);
    setStep(at);
    toast(res.bounced ? 'Мяч отскочил от игрока' : 'Шаг ' + (at + 1) + ' добавлен');
  }

  /* ============================ команды: карточки ============================ */
  function openTeamsList() {
    ensureTeams();
    renderTeamsList();
    $('#teamsModal').hidden = false;
  }

  function closeTeamsList() {
    const m = $('#teamsModal');
    if (m) m.hidden = true;
  }

  function renderTeamsList() {
    const box = $('#teamsList');
    if (!box) return;
    ensureTeams();
    if (!DB.teams.length) {
      box.innerHTML = '<div class="prof-empty">Пока нет команд. Нажмите «Добавить команду» — задайте название, цвет и игроков.</div>';
      return;
    }
    box.innerHTML = `<div class="teams-grid">${DB.teams.map((t) => {
      const accent = (CHAIR_COLORS[t.color] || CHAIR_COLORS.yellow).a;
      const players = (t.players || []).map((pl) => {
        const rn = roleName(pl.role);
        return `<li><span class="num">${pl.num}</span><span class="nm">${esc(pl.name || 'без имени')}</span><span class="rl">${rn}</span></li>`;
      }).join('');
      return `<div class="team-col">
        <div class="team-col-head">
          <span class="dot" style="background:${accent}"></span>
          <span class="nm">${esc(t.name)}</span>
          <span class="side" data-side-team="${t.id}" title="Переключить сторону">${t.side === 'them' ? 'Соперник' : 'Своя'}</span>
        </div>
        <ul class="team-col-players">${players || '<li><span class="nm">нет игроков</span></li>'}</ul>
        <div class="team-col-actions">
          <button data-apply-team="${t.id}">На поле</button>
          <button data-edit-team="${t.id}">Изменить</button>
          <button class="del" data-del-team="${t.id}">Удалить</button>
        </div>
      </div>`;
    }).join('')}</div>`;
    box.querySelectorAll('[data-side-team]').forEach((b) => {
      b.onclick = () => {
        const t = teamById(b.dataset.sideTeam);
        if (!t) return;
        t.side = t.side === 'them' ? 'us' : 'them';
        if (DB.sideTeams) {
          if (DB.sideTeams.us === t.id) DB.sideTeams.us = null;
          if (DB.sideTeams.them === t.id) DB.sideTeams.them = null;
        }
        persist();
        renderTeamsList();
        renderInspector();
      };
    });
    box.querySelectorAll('[data-edit-team]').forEach((b) => {
      b.onclick = () => { closeTeamsList(); openTeamEditor(b.dataset.editTeam); };
    });
    box.querySelectorAll('[data-apply-team]').forEach((b) => {
      b.onclick = () => { const t = teamById(b.dataset.applyTeam); if (t) applyTeam(t.side || 'us', t.id); closeTeamsList(); };
    });
    box.querySelectorAll('[data-del-team]').forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.delTeam;
        DB.teams = DB.teams.filter((t) => t.id !== id);
        if (DB.sideTeams) {
          if (DB.sideTeams.us === id) DB.sideTeams.us = null;
          if (DB.sideTeams.them === id) DB.sideTeams.them = null;
        }
        persist();
        renderTeamsList();
        renderInspector();
      };
    });
  }

  /* ============================ команды ============================ */
  const ROLES = [
    { id: 'gk', name: 'Вратарь', x: 2.6, y: 7.5 },
    { id: 'center', name: 'Центральный', x: 13, y: 7.5 },
    { id: 'lf', name: 'Левый нападающий', x: 19.5, y: 4.8 },
    { id: 'rf', name: 'Правый нападающий', x: 19.5, y: 10.2 },
    { id: 'free', name: 'Свободная роль', x: 16, y: 7.5 },
  ];
  const roleName = (id) => (ROLES.find((r) => r.id === id) || ROLES[4]).name;

  function ensureTeams() {
    DB.teams = Array.isArray(DB.teams) ? DB.teams : [];
    DB.teams.forEach((t) => { if (t.side !== 'them') t.side = 'us'; });
    DB.sideTeams = DB.sideTeams || { us: null, them: null };
  }

  // при первом запуске на поле уже стоят две команды — красная и синяя
  function ensureDefaultTeams() {
    ensureTeams();
    if (DB.teams.length) return false;
    const mk = (name, color, side) => ({
      id: 'tm' + Math.random().toString(36).slice(2, 8),
      name,
      side,
      color,
      players: [1, 2, 3, 4].map((num, i) => ({ num, name: '', role: i === 0 ? 'gk' : 'free' })),
    });
    const one = mk('Команда 1', 'red', 'us');
    const two = mk('Команда 2', 'blue', 'them');
    DB.teams.push(one, two);
    DB.sideTeams.us = one.id;
    DB.sideTeams.them = two.id;
    // сохранится при первом save() после загрузки доски
    return true;
  }

  function teamById(id) {
    return (DB.teams || []).find((t) => t.id === id) || null;
  }

  function renderTeamsPanel(box) {
    ensureTeams();
    const usVal = DB.sideTeams.us || '';
    const themVal = DB.sideTeams.them || '';
    // в каждом списке — все команды, кроме уже выбранной на другой стороне
    const usTeams = DB.teams.filter((t) => t.id !== themVal);
    const themTeams = DB.teams.filter((t) => t.id !== usVal);
    const opt = (t, sel) => `<option value="${t.id}"${sel ? ' selected' : ''}>${esc(t.name)}</option>`;
    box.innerHTML = `
<div class="ins-title">Команды</div>
<div class="ins-block">
  <select class="team-select" id="selSideUs" title="Команда на левой половине">
    <option value=""${usVal ? '' : ' selected'}>${!usVal && state.roster.some((r) => r.team === 'us') ? '— заготовка —' : '— не выбрана —'}</option>
    ${usTeams.map((t) => opt(t, usVal === t.id)).join('')}
  </select>
</div>
<div class="ins-block">
  <select class="team-select" id="selSideThem" title="Команда на правой половине">
    ${themTeams.map((t) => opt(t, themVal === t.id)).join('')}
    <option value="__default__"${themVal ? '' : ' selected'}>Соперник</option>
  </select>
</div>
<button class="btn-ghost" id="btnTeamAdd">+ Добавить команду</button>
<div class="ins-block" style="margin-top:14px">
  <div class="ins-title">Расстановка · ${esc(SC_NAME[state.scenario] || '')}${state.variant ? ' · ' + esc(variantName(state.scenario, state.variant)) : ''}</div>
  <p class="hint-txt">Расставьте игроков на поле и сохраните — эта расстановка будет открываться при выборе этого розыгрыша.</p>
  <button class="btn-ghost" id="btnSaveFormation">Сохранить расстановку по умолчанию</button>
  <button class="btn-ghost" id="btnClearFormation" style="margin-top:6px">Сбросить расстановку</button>
  <button class="btn-ghost" id="btnResetFormation" style="margin-top:6px">Вернуть пример</button>
</div>
<div class="ins-block">
  <div class="ins-title">Доска</div>
  <label class="check row"><input type="checkbox" id="iNames" ${state.showNames ? 'checked' : ''}> Показывать имена</label>
  <button class="btn-ghost" id="iSwap">Поменять стороны</button>
</div>
<div class="ins-block">
  <div class="ins-title">Подсказки</div>
  <p class="hint-txt">Выберите из списка свою команду и соперника — их игроки встанут на поле. Своя — слева, соперник — справа.</p>
</div>`;
    box.querySelector('#btnTeamAdd').onclick = () => openTeamEditor(null);
    const saveForm = box.querySelector('#btnSaveFormation');
    if (saveForm) saveForm.onclick = () => saveFormation();
    const clearForm = box.querySelector('#btnClearFormation');
    if (clearForm) clearForm.onclick = () => clearFormation();
    const resetForm = box.querySelector('#btnResetFormation');
    if (resetForm) resetForm.onclick = () => resetFormation();
    const names = box.querySelector('#iNames');
    if (names) names.onchange = () => { state.showNames = names.checked; renderPlayers(); save(); };
    const swap = box.querySelector('#iSwap');
    if (swap) swap.onclick = () => swapSides();
    const selUs = box.querySelector('#selSideUs');
    if (selUs) selUs.onchange = () => {
      if (selUs.value) applyTeam('us', selUs.value);
      else clearSide('us');
    };
    const selThem = box.querySelector('#selSideThem');
    if (selThem) selThem.onchange = () => {
      if (selThem.value === '__default__') applyDefaultOpponent();
      else applyTeam('them', selThem.value);
    };
  }

  // команда соперника по умолчанию: 4 игрока со случайными номерами 1–4
  function applyDefaultOpponent() {
    const before = snap();
    const oldIds = state.roster.filter((r) => r.team === 'them').map((r) => r.id);
    state.roster = state.roster.filter((r) => r.team !== 'them');
    state.steps.forEach((s) => { oldIds.forEach((k) => delete s.pos[k]); });
    const nums = [1, 2, 3, 4];
    for (let i = nums.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = nums[i]; nums[i] = nums[j]; nums[j] = tmp;
    }
    const roles = ['gk', 'center', 'lf', 'rf'];
    roles.forEach((rid, i) => {
      const role = ROLES.find((r) => r.id === rid);
      const np = {
        id: uid(), team: 'them', num: nums[i], name: '',
        color: 'blue', gk: rid === 'gk', role: rid, bench: false,
      };
      state.roster.push(np);
      const pos = { x: FW - role.x, y: role.y, a: 270 };
      state.steps.forEach((s) => { s.pos[np.id] = { ...pos }; });
    });
    DB.sideTeams = DB.sideTeams || {};
    DB.sideTeams.them = null;
    state.sel = null;
    renderAll();
    commitUndo(before);
    save();
    toast('Соперник: номера ' + nums.join(', '));
  }

  function applyTeam(side, teamId) {
    const t = teamById(teamId);
    if (!t) return;
    t.side = side;
    const before = snap();
    const oldIds = state.roster.filter((r) => r.team === side).map((r) => r.id);
    state.roster = state.roster.filter((r) => r.team !== side);
    state.steps.forEach((s) => { oldIds.forEach((k) => delete s.pos[k]); });
    const dir = side === 'us' ? 90 : 270;
    let bi = 0;
    const slots = roleSlots(side);
    const taken = new Set();
    t.players.forEach((pl, i) => {
      const onField = i < MAX_PER_TEAM;
      const np = {
        id: uid(), team: side, num: pl.num, name: pl.name || '',
        color: t.color || (side === 'us' ? 'yellow' : 'blue'),
        gk: pl.role === 'gk',
        role: pl.role || 'free',
        bench: !onField,
        teamIdx: i,
      };
      state.roster.push(np);
      let pos;
      if (onField) {
        // своя роль, иначе любая свободная — чтобы не ставились друг на друга
        const want = pl.role || 'free';
        let slot = slots.find((s) => s.id === want && !taken.has(s.id));
        if (!slot) slot = slots.find((s) => !taken.has(s.id));
        if (!slot) slot = slots[0];
        taken.add(slot.id);
        pos = { x: slot.x, y: slot.y, a: dir };
      } else {
        pos = benchSlot(side, bi++);
      }
      state.steps.forEach((s) => { s.pos[np.id] = { ...pos }; });
    });
    // чтобы команды не сливались: у соперника цвет отличается от нашего
    const other = side === 'us' ? 'them' : 'us';
    if (state.roster.some((r) => r.team === other && r.color === t.color)) {
      const alt = ['yellow', 'blue', 'red', 'green'].find((k) => k !== t.color) || 'red';
      state.roster.forEach((r) => { if (r.team === other) r.color = alt; });
    }
    DB.sideTeams = DB.sideTeams || {};
    DB.sideTeams[side] = t.id;
    state.sel = null;
    renderAll();
    commitUndo(before);
    save();
    const spare = Math.max(0, t.players.length - MAX_PER_TEAM);
    toast('Команда «' + t.name + '» на поле' + (spare ? ' · ' + spare + ' в запасе' : ''));
  }

  let editingTeam = null;
  function openTeamEditor(id) {
    ensureTeams();
    const src = id ? teamById(id) : null;
    editingTeam = {
      id: id || null,
      name: src ? src.name : '',
      side: src ? (src.side || 'us') : 'us',
      color: src ? src.color : (state.scenario === 'blank' ? 'blue' : 'yellow'),
      players: src ? structuredClone(src.players) : [],
    };
    if (!editingTeam.players.length) editingTeam.players.push({ name: '', num: 1, role: 'gk' });
    $('#teamTitle').textContent = id ? 'Команда' : 'Новая команда';
    $('#teamName').value = editingTeam.name;
    $('#teamDelete').style.display = id ? '' : 'none';
    renderTeamEditor();
    $('#teamModal').hidden = false;
    setTimeout(() => $('#teamName').focus(), 60);
  }

  function renderTeamEditor() {
    const colors = $('#teamColors');
    colors.innerHTML = Object.keys(CHAIR_COLORS).map((key) => {
      const c = CHAIR_COLORS[key];
      return `<button data-tcolor="${key}" class="${editingTeam.color === key ? 'on' : ''}" style="background:${c.a}" title="${c.n || key}"></button>`;
    }).join('');
    colors.querySelectorAll('[data-tcolor]').forEach((b) => {
      b.onclick = () => { editingTeam.color = b.dataset.tcolor; renderTeamEditor(); };
    });
    const box = $('#teamPlayers');
    box.innerHTML = editingTeam.players.map((pl, i) => `
      <div class="tp-row">
        <input type="text" data-tp="name" data-i="${i}" maxlength="20" placeholder="Фамилия" value="${esc(pl.name)}">
        <input type="number" data-tp="num" data-i="${i}" min="1" max="99" placeholder="№" title="Номер игрока" value="${pl.num}">
        <select data-tp="role" data-i="${i}">
          ${ROLES.map((r) => `<option value="${r.id}"${pl.role === r.id ? ' selected' : ''}>${r.name}</option>`).join('')}
        </select>
        <button class="tp-del" data-tdel="${i}">✕</button>
      </div>`).join('');
    box.querySelectorAll('[data-tp]').forEach((el) => {
      el.oninput = () => {
        const i = +el.dataset.i;
        const k = el.dataset.tp;
        if (k === 'num') editingTeam.players[i].num = Math.max(1, Math.min(99, +el.value || 1));
        else editingTeam.players[i][k] = el.value;
      };
    });
    box.querySelectorAll('[data-tdel]').forEach((b) => {
      b.onclick = () => { editingTeam.players.splice(+b.dataset.tdel, 1); renderTeamEditor(); };
    });
    $('#teamAddPlayer').disabled = false;
  }

  function saveTeam() {
    if (!editingTeam) return;
    const name = ($('#teamName').value || '').trim() || 'Команда';
    const players = editingTeam.players.filter((p) => p && (p.name || p.num));
    if (!players.length) { toast('Добавьте хотя бы одного игрока'); return; }
    ensureTeams();
    let saved = null;
    if (editingTeam.id) {
      const t = teamById(editingTeam.id);
      if (t) { Object.assign(t, { name, side: editingTeam.side || 'us', color: editingTeam.color, players }); saved = t; }
    } else {
      saved = { id: 'tm' + Date.now().toString(36), name, side: editingTeam.side || 'us', color: editingTeam.color, players };
      DB.teams.push(saved);
    }
    $('#teamModal').hidden = true;
    editingTeam = null;
    persist();
    // если команда стоит на поле — обновляем номера и имена у её игроков
    if (saved) syncTeamToBoard(saved);
    renderTeamsList();
    renderInspector();
    toast('Команда сохранена');
  }

  function syncTeamToBoard(t) {
    if (!t || !DB.sideTeams) return;
    const side = DB.sideTeams.us === t.id ? 'us' : (DB.sideTeams.them === t.id ? 'them' : null);
    if (!side) return;
    const before = snap();
    // на стороне остаются только игроки этой команды
    state.roster.filter((r) => r.team === side).forEach((r) => {
      const ok = typeof r.teamIdx === 'number' && r.teamIdx < t.players.length;
      if (ok) return;
      state.steps.forEach((s) => { delete s.pos[r.id]; });
      state.roster = state.roster.filter((x) => x.id !== r.id);
      if (state.sel === r.id) state.sel = null;
    });
    // обновляем тех, кто уже есть
    t.players.forEach((pl, i) => {
      const fp = state.roster.find((r) => r.team === side && r.teamIdx === i);
      if (!fp) return;
      fp.num = pl.num;
      fp.name = pl.name || '';
      fp.role = pl.role || 'free';
      fp.gk = pl.role === 'gk';
      fp.color = t.color;
    });
    // добавляем недостающих
    let onField = state.roster.filter((r) => r.team === side && !r.bench).length;
    t.players.forEach((pl, i) => {
      if (state.roster.some((r) => r.team === side && r.teamIdx === i)) return;
      const bench = onField >= MAX_PER_TEAM;
      if (!bench) onField++;
      const np = {
        id: uid(), team: side, num: pl.num, name: pl.name || '',
        color: t.color, gk: pl.role === 'gk', role: pl.role || 'free', bench, teamIdx: i,
      };
      const pos = bench
        ? benchSlot(side, state.roster.filter((r) => r.team === side && r.bench).length)
        : freeRoleSlot(np);
      state.steps.forEach((s) => { s.pos[np.id] = { x: pos.x, y: pos.y, a: pos.a }; });
      state.roster.push(np);
    });
    relayoutBench();
    renderAll();
    commitUndo(before);
    save();
  }

  // убираем всех игроков стороны (когда команда не выбрана)
  function clearSide(side, silent) {
    const ids = state.roster.filter((r) => r.team === side).map((r) => r.id);
    if (!ids.length) return;
    const before = silent ? null : snap();
    state.roster = state.roster.filter((r) => r.team !== side);
    state.steps.forEach((s) => { ids.forEach((k) => delete s.pos[k]); });
    DB.sideTeams = DB.sideTeams || {};
    DB.sideTeams[side] = null;
    if (state.sel && ids.includes(state.sel)) state.sel = null;
    renderAll();
    if (!silent) { commitUndo(before); save(); }
  }

  function deleteTeam() {
    if (!editingTeam || !editingTeam.id) return;
    DB.teams = (DB.teams || []).filter((t) => t.id !== editingTeam.id);
    if (DB.sideTeams) {
      if (DB.sideTeams.us === editingTeam.id) DB.sideTeams.us = null;
      if (DB.sideTeams.them === editingTeam.id) DB.sideTeams.them = null;
    }
    $('#teamModal').hidden = true;
    editingTeam = null;
    persist();
    renderInspector();
  }

  /* ============================ профили команд ============================ */
  function openProfiles() {
    renderProfiles();
    $('#profModal').hidden = false;
    $('#profName').focus();
  }

  function closeProfiles() {
    $('#profModal').hidden = true;
  }

  function renderProfiles() {
    const list = DB.profiles || [];
    const box = $('#profList');
    if (!list.length) {
      box.innerHTML = '<div class="prof-empty">Пока нет сохранённых команд. Расставьте соперника на поле, введите название и нажмите «Сохранить текущего соперника».</div>';
      return;
    }
    box.innerHTML = list.map((p) =>
      `<div class="prof-row">
        <span class="nm">${esc(p.name)}</span>
        <span class="cnt">${p.players.length} игр.</span>
        <button data-apply="${p.id}">Применить</button>
        <button class="del" data-del="${p.id}">Удалить</button>
      </div>`).join('');
    box.querySelectorAll('[data-apply]').forEach((b) => { b.onclick = () => applyProfile(b.dataset.apply); });
    box.querySelectorAll('[data-del]').forEach((b) => {
      b.onclick = () => {
        DB.profiles = (DB.profiles || []).filter((x) => x.id !== b.dataset.del);
        persist();
        renderProfiles();
      };
    });
  }

  function saveProfile() {
    const nameEl = $('#profName');
    const name = (nameEl.value || '').trim();
    const them = state.roster.filter((r) => r.team === 'them');
    if (!them.length) { toast('На поле нет игроков соперника'); return; }
    if (!name) { toast('Введите название команды'); nameEl.focus(); return; }
    const st = cur();
    const players = them.map((p) => {
      const q = st.pos[p.id] || { x: 14, y: 7.5, a: 270 };
      return { num: p.num, name: p.name || '', gk: !!p.gk, x: q.x, y: q.y, a: q.a };
    });
    DB.profiles = DB.profiles || [];
    DB.profiles.push({ id: 't' + Date.now().toString(36), name, color: them[0].color || 'blue', players });
    persist();
    nameEl.value = '';
    renderProfiles();
    toast('Команда «' + name + '» сохранена');
  }

  function applyProfile(id) {
    const prof = (DB.profiles || []).find((p) => p.id === id);
    if (!prof) return;
    const before = snap();
    const oldIds = state.roster.filter((r) => r.team === 'them').map((r) => r.id);
    state.roster = state.roster.filter((r) => r.team !== 'them');
    state.steps.forEach((s) => { oldIds.forEach((k) => delete s.pos[k]); });
    prof.players.slice(0, MAX_PER_TEAM).forEach((pl) => {
      const np = {
        id: uid(), team: 'them', num: pl.num, name: pl.name || '',
        color: prof.color || 'blue', gk: pl.gk === true || Number(pl.num) === 1,
      };
      state.roster.push(np);
      const pos = {
        x: clamp(pl.x, -M + 0.3, FW + M - 0.3),
        y: clamp(pl.y, -M + 0.3, FH + M - 0.3),
        a: pl.a,
      };
      state.steps.forEach((s) => { s.pos[np.id] = { ...pos }; });
    });
    state.sel = null;
    renderAll();
    commitUndo(before);
    save();
    closeProfiles();
    toast('Расстановка «' + prof.name + '» применена');
  }

  function togglePresent() {
    const on = document.body.classList.toggle('present');
    if (on) {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } else if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    setTimeout(fit, 60);
    setTimeout(fit, 300);
  }

  function bindUI() {
    $('#tabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-sc]');
      if (b) {
        hideTabMenu();
        if (state.mode === 'free') {
          const vs = VARIANTS[b.dataset.sc];
          loadFormationData(b.dataset.sc, vs ? vs[0].id : null);
        } else {
          switchComboType(b.dataset.sc);
        }
      }
    });
    const tabsEl = $('#tabs');
    tabsEl.addEventListener('mouseover', (e) => {
      const b = e.target.closest('[data-sc]');
      if (!b) return;
      const type = b.dataset.sc;
      if (VARIANTS[type]) {
        clearTimeout(tabMenuT);
        showTabMenu(b, type);
      } else {
        hideTabMenu();
      }
    });
    tabsEl.addEventListener('mouseleave', () => { tabMenuT = setTimeout(hideTabMenu, 250); });
    const tabMenuEl = $('#tabMenu');
    tabMenuEl.addEventListener('mouseenter', () => clearTimeout(tabMenuT));
    tabMenuEl.addEventListener('mouseleave', () => { tabMenuT = setTimeout(hideTabMenu, 200); });
    $('#chips').addEventListener('click', (e) => {
      const b = e.target.closest('[data-i]');
      if (b) { if (playing) stopPlay(); setStep(+b.dataset.i); }
    });
    $('#btnAddStep').onclick = addStep;
    $('#btnDelStep').onclick = delStep;
    const del2 = $('#btnDelStep2');
    if (del2) del2.onclick = () => delStep();
    $('#btnPlay').onclick = togglePlay;
    $('#btnRec').onclick = toggleRec;
    $('#btnPrev').onclick = () => { if (playing) stopPlay(); setStep(state.step - 1); };
    $('#btnNext').onclick = () => { if (playing) stopPlay(); setStep(state.step + 1); };
    $('#btnReset').onclick = () => { if (playing) stopPlay(); setStep(0); };
    $('#btnUndo').onclick = undo;
    $('#btnPresent').onclick = togglePresent;
    $('#btnTeamsList').onclick = () => openTeamsList();
    $('#teamsClose').onclick = () => closeTeamsList();
    $('#teamsAdd').onclick = () => { closeTeamsList(); openTeamEditor(null); };
    $('#teamsModal').addEventListener('click', (e) => { if (e.target.id === 'teamsModal') closeTeamsList(); });

    const backupModal = $('#backupModal');    $('#btnBackup').onclick = () => { backupModal.hidden = false; };
    $('#backupClose').onclick = () => { backupModal.hidden = true; };
    backupModal.addEventListener('click', (e) => { if (e.target.id === 'backupModal') backupModal.hidden = true; });
    $('#btnExport').onclick = () => exportData();
    $('#btnImport').onclick = () => $('#backupFile').click();
    $('#backupFile').onchange = () => {
      const f = $('#backupFile').files && $('#backupFile').files[0];
      if (f) importData(f);
      $('#backupFile').value = '';
      backupModal.hidden = true;
    };
    document.querySelectorAll('[data-mode]').forEach((b) => { b.onclick = () => setMode(b.dataset.mode); });

    const comboModal = $('#comboModal');    $('#comboTag').onclick = () => { if (state.mode === 'combo') openCombos(state.scenario); };
    $('#comboClose').onclick = () => closeCombos();
    comboModal.addEventListener('click', (e) => { if (e.target.id === 'comboModal') closeCombos(); });
    $('#comboCreate').onclick = () => createCombo(state.modalType || state.scenario, $('#comboName').value);
    $('#comboName').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        createCombo(state.modalType || state.scenario, $('#comboName').value);
      }
    });
    $('#speed').onchange = (e) => { state.speed = +e.target.value; };

    const linkModal = $('#linkModal');    $('#btnLink').onclick = () => openLinks();
    $('#linkClose').onclick = () => closeLinks();
    linkModal.addEventListener('click', (e) => { if (e.target.id === 'linkModal') closeLinks(); });
    $('#linkCreate').onclick = () => createLink();

    const teamModal = $('#teamModal');
    $('#teamClose').onclick = () => { teamModal.hidden = true; editingTeam = null; };
    teamModal.addEventListener('click', (e) => { if (e.target.id === 'teamModal') { teamModal.hidden = true; editingTeam = null; } });
    $('#teamSave').onclick = () => saveTeam();
    $('#teamDelete').onclick = () => deleteTeam();
    $('#teamAddPlayer').onclick = () => {
      if (!editingTeam) return;
      const used = new Set(editingTeam.players.map((p) => +p.num || 0));
      let n = 1;
      while (used.has(n)) n++;
      editingTeam.players.push({ name: '', num: n, role: 'free' });
      renderTeamEditor();
    };

    arrowsEl.addEventListener('pointerdown', (e) => {
      const del = e.target.closest('.adel');
      if (!del) return;
      e.stopPropagation();
      e.preventDefault();
      const st = cur();
      const i = +del.dataset.del;
      if (!st || !st.arrows || !st.arrows[i]) return;
      const before = snap();
      st.arrows.splice(i, 1);
      renderArrows();
      commitUndo(before);
      save();
    });
    board.addEventListener('pointerdown', boardDown);
    board.addEventListener('pointermove', boardMove);
    board.addEventListener('pointerup', boardUp);
    board.addEventListener('pointercancel', boardUp);

    window.addEventListener('keydown', (e) => {
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      if (e.ctrlKey && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
      switch (e.key) {
        case ' ': e.preventDefault(); togglePlay(); break;
        case 'r': case 'R': case 'к': case 'К': toggleRec(); break;
        case 'v': case 'V': case 'м': case 'М': setTool('select'); break;
        case 'p': case 'P': case 'з': case 'З': setTool('pass'); break;
        case 'd': case 'D': case 'в': case 'В': setTool('move'); break;
        case '1': setTool('shot-front'); break;
        case '2': setTool('shot-side'); break;
        case '3': setTool('shot-spin'); break;
        case 'e': case 'E': case 'у': case 'У': break;
        case 'f': case 'F': case 'а': case 'А': togglePresent(); break;
        case 'Escape':
          if (state.pending) { cancelAction(); break; }
          if (state.radialId) { closeRadial(); break; }
          if (state.heldId) {
            state.heldId = null; state.heldMoved = false; state.heldBefore = null;
            document.querySelectorAll('.player.dragging').forEach((el) => el.classList.remove('dragging'));
            save();
          } else if (state.dirId) {
            finishDir();
          } else if (document.body.classList.contains('present')) togglePresent();
          break;
      }
    });

    if (window.ResizeObserver) {
      new ResizeObserver(() => fit()).observe($('#boardWrap'));
    } else {
      window.addEventListener('resize', fit);
    }
  }

  /* ============================ init ============================ */
  function init() {
    try { DB = JSON.parse(localStorage.getItem(LS_KEY) || '{}') || {}; } catch (e) { DB = {}; }
    migrateCombos();
    ensureDefaultTeams();
    buildPitch();
    buildRail();
    const params = new URLSearchParams(location.search);
    const wantSc = params.get('sc');
    const type = wantSc && PRESETS[wantSc] ? wantSc : (DB.last && PRESETS[DB.last] ? DB.last : 'aut');
    const mode = params.get('mode') === 'combo' || DB.mode === 'combo' ? 'combo' : 'free';
    state.mode = mode;
    if (DB.showNames !== undefined) state.showNames = !!DB.showNames;
    bindUI();
    if (mode === 'free') {
      state.comboId = null;
      if (!wantSc && DB.free && Array.isArray(DB.free.steps) && DB.free.steps.length && (DB.free.roster || []).length && PRESETS[DB.free.scenario]) {
        state.scenario = DB.free.scenario;
        state.variant = DB.free.variant || null;
        if (!state.variant && VARIANTS[state.scenario]) state.variant = VARIANTS[state.scenario][0].id;
        state.roster = structuredClone(DB.free.roster || []);
        state.roster.forEach((p) => { if (p.gk === undefined) p.gk = Number(p.num) === 1; });
        state.steps = structuredClone(DB.free.steps);
        ensureStepIds(state.steps);
        enforceTeamLimit();
        state.step = 0;
        state.sel = null;
        undoStack.length = 0;
        renderAll();
        renderTag();
        // если команды выбраны — подтягиваем их состав (фамилии, номера, роли);
        // наша сторона без команды должна быть пустой
        try {
          syncRosterToTeams();
        } catch (e) { /* ignore */ }
      } else {
        loadFormationData(type, params.get('v') || null);
      }
    } else {
      state.scenario = type;
      const list = comboList(type);
      const curId = (DB.current || {})[type];
      const first = list.find((c) => c.id === curId) || list[0];
      if (first) openCombo(type, first.id);
      else createCombo(type, 'Комбинация 1', true);
    }
    const wantStep = parseInt(params.get('step'), 10);
    if (Number.isFinite(wantStep)) setStep(clamp(wantStep, 0, state.steps.length - 1));
    if (params.get('present') === '1') document.body.classList.add('present');
    setTool('select');
    setMode(mode, true);
    setTimeout(fit, 80);
  }

  init();
})();
