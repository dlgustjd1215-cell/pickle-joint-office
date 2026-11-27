/* 2D 합동 비서실 — 캔버스 바닥/캐릭터 렌더러
 * 월드 좌표계는 1000 x 620 고정. 실제 화면 크기와 무관하게 같은 좌표를 Firebase에 저장합니다.
 */

export const WORLD = { w: 1000, h: 620 };
export const BUBBLE_MS = 8000;

export const STATUS_COLORS = {
  "대기 중": "#5b53f0",
  "작업 중": "#17936a",
  "회의 중": "#7c4dff",
  "외출 중": "#c07c12",
};

export const STATUS_ZONE = {
  "대기 중": "lounge",
  "작업 중": "work",
  "회의 중": "meeting",
  "외출 중": "away",
};

export const ZONE_STATUS = {
  work: "작업 중",
  meeting: "회의 중",
  lounge: "대기 중",
  away: "외출 중",
  board: "작업 중",
};

export const ZONE_LABELS = {
  work: "업무 데스크 존",
  meeting: "회의 테이블",
  lounge: "라운지 · 휴게존",
  away: "출입구 · 외출",
  board: "공유 보드",
};

export const AVATAR_COLORS = [
  "#5b53f0",
  "#17936a",
  "#e0602c",
  "#d64c7f",
  "#2f86d8",
  "#c07c12",
  "#7c4dff",
  "#2f9e9e",
];

export const CONSONANTS = ["ㄱ", "ㄴ", "ㄷ", "ㄹ", "ㅁ", "ㅂ", "ㅅ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];

const CHO = ["ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];

export function initialConsonant(str) {
  const s = String(str || "").trim();
  if (!s) return "";
  const ch = s[0];
  const code = ch.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return CHO[Math.floor((code - 0xac00) / 588)];
  if (/[a-z]/i.test(ch)) return ch.toUpperCase();
  if (/[0-9]/.test(ch)) return ch;
  return ch;
}

export function hashCode(str) {
  let h = 0;
  const s = String(str || "");
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/* ------------------------------------------------------------------ */
/* 배치                                                                */
/* ------------------------------------------------------------------ */
const ZONES = {
  work: { x: 30, y: 104, w: 590, h: 258, tint: "work" },
  meeting: { x: 640, y: 104, w: 330, h: 258, tint: "meeting" },
  lounge: { x: 30, y: 382, w: 570, h: 208, tint: "lounge" },
  away: { x: 640, y: 382, w: 330, h: 208, tint: "away" },
};

const DESK_W = 128;
const DESK_H = 54;
const DESKS = [
  { x: 60, y: 146 },
  { x: 216, y: 146 },
  { x: 372, y: 146 },
  { x: 60, y: 258 },
  { x: 216, y: 258 },
  { x: 372, y: 258 },
];

const MEETING = { x: 805, y: 224, rx: 100, ry: 62 };
const MEETING_SEATS = [
  { x: 805, y: 148 },
  { x: 898, y: 186 },
  { x: 898, y: 262 },
  { x: 805, y: 300 },
  { x: 712, y: 262 },
  { x: 712, y: 186 },
];

const SEATS = {
  work: DESKS.map((d) => ({ x: d.x + DESK_W / 2, y: d.y + DESK_H + 28 })),
  meeting: MEETING_SEATS,
  lounge: [
    { x: 182, y: 540 },
    { x: 330, y: 540 },
    { x: 467, y: 542 },
  ],
  away: [
    { x: 892, y: 470 },
    { x: 752, y: 524 },
  ],
  board: [{ x: 520, y: 130 }],
};

const DOOR = { x: 900, y: 470 };

const ROOM_BOUNDS = { x0: 44, x1: 956, y0: 112, y1: 584 };

/* 통과하면 안 되는 가구(사각형/타원) — 클릭 지점이 가구 위면 근처로 밀어냅니다. */
const OBSTACLES = [
  ...DESKS.map((d) => ({ type: "rect", x: d.x, y: d.y, w: DESK_W, h: DESK_H + 18 })),
  { type: "rect", x: 520, y: 118, w: 78, h: 68 },
  { type: "rect", x: 400, y: 18, w: 240, h: 92 },
  { type: "ellipse", x: MEETING.x, y: MEETING.y, rx: MEETING.rx, ry: MEETING.ry },
  { type: "rect", x: 60, y: 444, w: 244, h: 66 },
  { type: "rect", x: 414, y: 444, w: 104, h: 66 },
  { type: "rect", x: 686, y: 542, w: 126, h: 34 },
];

/* ------------------------------------------------------------------ */
/* 색                                                                  */
/* ------------------------------------------------------------------ */
const PALETTE = {
  light: {
    backdrop: "#f4f0e7",
    wall: "#dfd4c0",
    wallEdge: "#c7b99f",
    floor: "#f8f2e7",
    plank: "rgba(199,183,155,0.32)",
    plankSeam: "rgba(199,183,155,0.2)",
    card: "#ffffff",
    cardEdge: "#e5dece",
    ink: "#2b2c33",
    soft: "#6f7480",
    faint: "#98a0ab",
    wood: "#ecdcbe",
    woodEdge: "#d7c19d",
    woodSeam: "rgba(160,135,95,0.32)",
    chair: "#ffffff",
    screen: "#343b4b",
    paper: "#ffffff",
    mug: "#e9e4d8",
    metal: "#c4cbd4",
    plant: "#5fa87a",
    plantDark: "#3f8a60",
    pot: "#dccab2",
    sofa: "#e9eff9",
    sofaSeam: "#d2dcec",
    mat: "#f2e4cb",
    boardBg: "#fdfcf9",
    boardFrame: "#cdbb9c",
    shadow: "rgba(50,42,28,0.15)",
    plateBg: "rgba(255,255,255,0.96)",
    plateEdge: "#e3dccd",
    bubbleBg: "#ffffff",
    bubbleEdge: "#e2dbcc",
    rug: "#e8f1ea",
    rugEdge: "#d3e2d6",
    zoneChip: "rgba(255,255,255,0.82)",
    zone: {
      work: "rgba(96,126,240,0.10)",
      meeting: "rgba(143,107,245,0.10)",
      lounge: "rgba(47,169,122,0.10)",
      away: "rgba(213,149,38,0.13)",
    },
    zoneEdge: {
      work: "rgba(96,126,240,0.24)",
      meeting: "rgba(143,107,245,0.24)",
      lounge: "rgba(47,169,122,0.26)",
      away: "rgba(213,149,38,0.3)",
    },
  },
  dark: {
    backdrop: "#15171e",
    wall: "#2c303b",
    wallEdge: "#3a3f4c",
    floor: "#22262f",
    plank: "rgba(255,255,255,0.035)",
    plankSeam: "rgba(255,255,255,0.025)",
    card: "#2a2e38",
    cardEdge: "#3a3f4c",
    ink: "#eef0f6",
    soft: "#a9aebc",
    faint: "#7c8290",
    wood: "#4a4235",
    woodEdge: "#5d5342",
    woodSeam: "rgba(255,255,255,0.09)",
    chair: "#333846",
    screen: "#12151c",
    paper: "#3a3f4c",
    mug: "#3d4352",
    metal: "#5b6270",
    plant: "#4c9c74",
    plantDark: "#357a58",
    pot: "#4a4034",
    sofa: "#333c4c",
    sofaSeam: "#414b5e",
    mat: "#3a3327",
    boardBg: "#282c36",
    boardFrame: "#4d4436",
    shadow: "rgba(0,0,0,0.45)",
    plateBg: "rgba(42,46,56,0.96)",
    plateEdge: "#40454f",
    bubbleBg: "#2f3440",
    bubbleEdge: "#454b59",
    rug: "#25322b",
    rugEdge: "#2f4238",
    zoneChip: "rgba(38,42,52,0.85)",
    zone: {
      work: "rgba(110,140,255,0.14)",
      meeting: "rgba(150,120,255,0.14)",
      lounge: "rgba(60,190,140,0.12)",
      away: "rgba(230,170,70,0.13)",
    },
    zoneEdge: {
      work: "rgba(110,140,255,0.3)",
      meeting: "rgba(150,120,255,0.3)",
      lounge: "rgba(60,190,140,0.28)",
      away: "rgba(230,170,70,0.3)",
    },
  },
};

const FONT_STACK =
  '"Pretendard", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif';

function font(size, weight) {
  return `${weight || 600} ${size}px ${FONT_STACK}`;
}

function hexToRgb(hex) {
  const h = String(hex || "#5b53f0").replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full.slice(0, 6) || "5b53f0", 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgba(hex, a) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

function shade(hex, amount) {
  const { r, g, b } = hexToRgb(hex);
  const t = amount < 0 ? 0 : 255;
  const p = Math.abs(amount);
  const mix = (c) => Math.round(c + (t - c) * p);
  return `rgb(${mix(r)},${mix(g)},${mix(b)})`;
}

function rr(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function nowMs() {
  return Date.now();
}

/* ------------------------------------------------------------------ */
/* 데모 동료                                                            */
/* ------------------------------------------------------------------ */
const DEMO_PEOPLE = [
  { id: "demo-coco", name: "데모", pickle: "코코", color: "#2f86d8", consonant: "ㅋ" },
  { id: "demo-momo", name: "데모", pickle: "모모", color: "#d64c7f", consonant: "ㅁ" },
];

const DEMO_LINES = {
  work: ["자료 정리하는 중이에요", "할 일 마감 확인 중 ✍️", "이번 주 계획 짜는 중", "메일 답장 쓰는 중"],
  meeting: ["회의 자료 공유할게요", "3시 회의 준비 중", "안건 정리했어요", "회의실 자리 잡았어요"],
  lounge: ["커피 한 잔 ☕", "잠깐 쉬는 중", "오늘 날씨 좋네요", "다음 할 일 뭐였지?"],
  away: ["잠깐 외출합니다", "금방 돌아올게요", "택배 받고 올게요"],
  board: ["공유 보드 확인했어요", "새 메모 봤어요 📝"],
};

/* ------------------------------------------------------------------ */
/* 장면 만들기                                                          */
/* ------------------------------------------------------------------ */
export function createOffice(canvas, opts = {}) {
  const ctx = canvas.getContext("2d");
  const reduceMotion =
    typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  let theme = PALETTE.light;
  let dpr = 1;
  let scale = 1;
  let raf = null;
  let lastT = 0;
  let running = false;
  let me = null;
  let chars = new Map();
  let demoTimers = [];
  let demoSpawned = false;
  let stats = {
    tasks: { "대기": 0, "진행 중": 0, "완료": 0 },
    notes: 0,
    people: 0,
    pinned: "",
    latest: "",
  };

  function currentTheme() {
    const dark = typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches;
    return dark ? PALETTE.dark : PALETTE.light;
  }

  function resize() {
    const wrap = canvas.parentElement;
    const host = wrap ? wrap.clientWidth : 0;
    if (!host) return;
    const w = Math.max(240, Math.round(host));
    const h = Math.round(w * (WORLD.h / WORLD.w));
    dpr = Math.min(2, window.devicePixelRatio || 1);
    scale = w / WORLD.w;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
  }

  /* ---------------- 캐릭터 ---------------- */
  function makeChar(p) {
    return {
      id: p.id,
      name: p.name || "이름 없음",
      pickle: p.pickle || "",
      status: p.status || "대기 중",
      color: p.color || "#5b53f0",
      consonant: p.consonant || initialConsonant(p.pickle || p.name) || "ㅍ",
      x: typeof p.x === "number" ? p.x : 500,
      y: typeof p.y === "number" ? p.y : 300,
      tx: typeof p.x === "number" ? p.x : 500,
      ty: typeof p.y === "number" ? p.y : 300,
      walking: false,
      phase: Math.random() * Math.PI * 2,
      seed: Math.random() * 10,
      facing: 1,
      trail: [],
      trailTimer: 0,
      bubble: null,
      alpha: 1,
      leaving: false,
      isMe: !!p.isMe,
      demo: !!p.demo,
    };
  }

  function allChars() {
    const list = [...chars.values()];
    if (me) list.push(me);
    return list;
  }

  function occupied(exclude) {
    return allChars()
      .filter((c) => c !== exclude && !c.leaving)
      .map((c) => ({ x: c.tx, y: c.ty }));
  }

  function pickSeat(zone, hash, exclude) {
    const list = SEATS[zone] || SEATS.lounge;
    const taken = occupied(exclude);
    const free = list.filter((s) => !taken.some((o) => Math.hypot(o.x - s.x, o.y - s.y) < 40));
    const pool = free.length ? free : list;
    const idx = hash ? hash % pool.length : Math.floor(Math.random() * pool.length);
    return pool[idx];
  }

  function resolveTarget(x, y) {
    let px = clamp(x, ROOM_BOUNDS.x0, ROOM_BOUNDS.x1);
    let py = clamp(y, ROOM_BOUNDS.y0, ROOM_BOUNDS.y1);
    for (const o of OBSTACLES) {
      if (o.type === "rect") {
        const pad = 20;
        const left = o.x - pad;
        const right = o.x + o.w + pad;
        const top = o.y - pad;
        const bottom = o.y + o.h + pad;
        if (px > left && px < right && py > top && py < bottom) {
          const d = [px - left, right - px, py - top, bottom - py];
          const min = Math.min(d[0], d[1], d[2], d[3]);
          if (min === d[0]) px = left;
          else if (min === d[1]) px = right;
          else if (min === d[2]) py = top;
          else py = bottom;
        }
      } else {
        const nx = (px - o.x) / (o.rx + 22);
        const ny = (py - o.y) / (o.ry + 22);
        if (nx * nx + ny * ny < 1) {
          const ang = Math.atan2(py - o.y, px - o.x) || 0;
          px = o.x + Math.cos(ang) * (o.rx + 26);
          py = o.y + Math.sin(ang) * (o.ry + 26);
        }
      }
    }
    return {
      x: clamp(px, ROOM_BOUNDS.x0, ROOM_BOUNDS.x1),
      y: clamp(py, ROOM_BOUNDS.y0, ROOM_BOUNDS.y1),
    };
  }

  function moveMeTo(x, y, notify) {
    if (!me) return;
    const t = resolveTarget(x, y);
    me.tx = t.x;
    me.ty = t.y;
    if (notify !== false && typeof opts.onMove === "function") opts.onMove(t.x, t.y);
  }

  function say(text, ms) {
    if (!me) return;
    const clean = String(text || "").trim().slice(0, 120);
    if (!clean) return;
    me.bubble = { text: clean, at: nowMs(), until: nowMs() + (ms || BUBBLE_MS) };
  }

  function setSelf(profile) {
    if (!profile) return;
    if (!me) {
      me = makeChar({ id: "me", isMe: true, x: 500, y: 300, ...profile });
      const seat = pickSeat(STATUS_ZONE[me.status] || "lounge", hashCode("me"));
      me.x = seat.x;
      me.y = seat.y;
      me.tx = seat.x;
      me.ty = seat.y;
    } else {
      if (profile.name !== undefined) me.name = profile.name || "이름 없음";
      if (profile.pickle !== undefined) me.pickle = profile.pickle || "";
      if (profile.status !== undefined) me.status = profile.status || "대기 중";
      if (profile.color) me.color = profile.color;
      if (profile.consonant) me.consonant = profile.consonant;
      if (profile.name !== undefined || profile.pickle !== undefined) {
        if (!profile.consonant) me.consonant = initialConsonant(me.pickle || me.name) || "ㅍ";
      }
    }
  }

  function adoptSelf(x, y) {
    if (!me) return;
    if (typeof x !== "number" || typeof y !== "number") return;
    me.x = x;
    me.y = y;
    me.tx = x;
    me.ty = y;
  }

  function setPeople(list) {
    const seen = new Set();
    (list || []).forEach((p) => {
      if (!p || !p.id) return;
      seen.add(p.id);
      let ch = chars.get(p.id);
      if (!ch) {
        ch = makeChar({ ...p, x: undefined, y: undefined });
        ch.x = DOOR.x + (Math.random() * 40 - 20);
        ch.y = DOOR.y + (Math.random() * 30 - 15);
        ch.tx = ch.x;
        ch.ty = ch.y;
        ch.alpha = 0;
        chars.set(p.id, ch);
      }
      ch.name = p.name || "이름 없음";
      ch.pickle = p.pickle || "";
      ch.status = p.status || "대기 중";
      if (p.color) ch.color = p.color;
      if (p.consonant) ch.consonant = p.consonant;
      ch.leaving = false;
      if (typeof p.x === "number" && typeof p.y === "number") {
        ch.tx = p.x;
        ch.ty = p.y;
      } else if (!ch.seeded) {
        const seat = pickSeat(STATUS_ZONE[ch.status] || "lounge", hashCode(ch.id), ch);
        ch.tx = seat.x;
        ch.ty = seat.y;
        ch.seeded = true;
      }
      if (p.bubble && p.bubbleAt) {
        const until = Number(p.bubbleAt) + BUBBLE_MS;
        if (until > nowMs() && (!ch.bubble || ch.bubble.until < until)) {
          ch.bubble = { text: String(p.bubble).slice(0, 120), at: Number(p.bubbleAt), until };
        }
      }
    });
    chars.forEach((ch, id) => {
      if (!seen.has(id) && !ch.demo) ch.leaving = true;
    });
  }

  function goToZone(zone, options = {}) {
    if (!me) return;
    const key = SEATS[zone] ? zone : STATUS_ZONE[ZONE_STATUS[zone]] || "lounge";
    const seat = pickSeat(key, false, me);
    me.tx = seat.x;
    me.ty = seat.y;
    if (typeof opts.onMove === "function") opts.onMove(seat.x, seat.y);
    if (options.say) say(options.say, options.sayMs || 5000);
  }

  function resetRoom() {
    chars = new Map();
    if (me) {
      const seat = pickSeat(STATUS_ZONE[me.status] || "lounge", hashCode(me.id || "me"));
      me.x = seat.x;
      me.y = seat.y;
      me.tx = seat.x;
      me.ty = seat.y;
      me.bubble = null;
      me.trail = [];
    }
    demoSpawned = false;
    if (demoTimers.length) {
      demoTimers.forEach((t) => clearTimeout(t));
      demoTimers = [];
    }
  }

  /* ---------------- 데모 ---------------- */
  function stopDemo() {
    demoTimers.forEach((t) => clearTimeout(t));
    demoTimers = [];
    demoSpawned = false;
    [...chars.values()].filter((c) => c.demo).forEach((c) => {
      c.leaving = true;
    });
  }

  function startDemo() {
    if (demoSpawned) return;
    demoSpawned = true;
    DEMO_PEOPLE.forEach((p, i) => {
      const ch = makeChar({ ...p, demo: true, x: undefined, y: undefined });
      const seat = pickSeat(i === 0 ? "work" : "lounge", i);
      ch.x = seat.x;
      ch.y = seat.y;
      ch.tx = seat.x;
      ch.ty = seat.y;
      ch.status = ZONE_STATUS[i === 0 ? "work" : "lounge"];
      chars.set(p.id, ch);

      const tick = () => {
        if (!demoSpawned) return;
        const zone = pick(["work", "work", "meeting", "lounge", "lounge", "away", "board"]);
        const target = pickSeat(zone, false, ch);
        ch.tx = target.x;
        ch.ty = target.y;
        ch.status = ZONE_STATUS[zone] || "대기 중";
        if (Math.random() < 0.62) {
          ch.bubble = {
            text: pick(DEMO_LINES[zone] || DEMO_LINES.lounge),
            at: nowMs(),
            until: nowMs() + 5200,
          };
        }
        const next = setTimeout(tick, 3200 + Math.random() * 4200);
        demoTimers.push(next);
      };
      const start = setTimeout(tick, 900 + i * 1500);
      demoTimers.push(start);
    });
  }

  function setDemo(on) {
    if (on) startDemo();
    else stopDemo();
  }

  /* ---------------- 스텝 ---------------- */
  function step(dt) {
    const list = allChars();
    for (const c of list) {
      const dx = c.tx - c.x;
      const dy = c.ty - c.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.7) {
        const speed = (c.demo ? 128 : 168) * (c.leaving ? 2 : 1);
        const stepLen = Math.min(d, speed * dt);
        c.x += (dx / d) * stepLen;
        c.y += (dy / d) * stepLen;
        c.walking = true;
        c.phase += dt * 11;
        if (dx > 3) c.facing = 1;
        else if (dx < -3) c.facing = -1;
        c.trailTimer += dt;
        if (c.trailTimer > 0.1) {
          c.trailTimer = 0;
          c.trail.push({ x: c.x, y: c.y, life: 1 });
        }
      } else {
        c.walking = false;
        c.x = c.tx;
        c.y = c.ty;
      }
      for (const t of c.trail) t.life -= dt * 2.1;
      c.trail = c.trail.filter((t) => t.life > 0).slice(-12);
      if (c.leaving) c.alpha = Math.max(0, c.alpha - dt * 2.6);
      else c.alpha = Math.min(1, c.alpha + dt * 3.2);
    }
    [...chars.entries()].forEach(([id, c]) => {
      if (c.leaving && c.alpha <= 0.02) chars.delete(id);
    });
    if (me) me.alpha = 1;
  }

  /* ---------------- 그리기 ---------------- */
  function drawRoom() {
    const T = theme;
    ctx.fillStyle = T.backdrop;
    ctx.fillRect(0, 0, WORLD.w, WORLD.h);

    rr(ctx, 6, 6, WORLD.w - 12, WORLD.h - 12, 24);
    ctx.fillStyle = T.wall;
    ctx.fill();
    ctx.strokeStyle = T.wallEdge;
    ctx.lineWidth = 2;
    ctx.stroke();

    rr(ctx, 16, 16, WORLD.w - 32, WORLD.h - 32, 14);
    ctx.fillStyle = T.floor;
    ctx.fill();

    ctx.save();
    rr(ctx, 16, 16, WORLD.w - 32, WORLD.h - 32, 14);
    ctx.clip();
    ctx.strokeStyle = T.plank;
    ctx.lineWidth = 1;
    for (let y = 46; y < WORLD.h - 16; y += 34) {
      ctx.beginPath();
      ctx.moveTo(16, y);
      ctx.lineTo(WORLD.w - 16, y);
      ctx.stroke();
    }
    ctx.strokeStyle = T.plankSeam;
    for (let y = 29; y < WORLD.h - 16; y += 34) {
      const offset = ((y - 29) / 34) % 2 ? 110 : 0;
      for (let x = 16 + offset; x < WORLD.w - 16; x += 220) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 34);
        ctx.stroke();
      }
    }
    const g = ctx.createLinearGradient(0, 16, 0, 84);
    g.addColorStop(0, "rgba(0,0,0,0.055)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(16, 16, WORLD.w - 32, 68);
    ctx.restore();
  }

  function drawZones() {
    const T = theme;
    Object.keys(ZONES).forEach((key) => {
      const z = ZONES[key];
      rr(ctx, z.x, z.y, z.w, z.h, 18);
      ctx.fillStyle = T.zone[key];
      ctx.fill();
      ctx.save();
      ctx.setLineDash([7, 7]);
      ctx.strokeStyle = T.zoneEdge[key];
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    });
  }

  function drawDoor() {
    const T = theme;
    // 벽에 낸 문틈
    ctx.fillStyle = T.floor;
    ctx.fillRect(978, 424, 14, 96);
    ctx.fillStyle = T.mat;
    rr(ctx, 900, 434, 70, 72, 8);
    ctx.fill();
    ctx.strokeStyle = T.zoneEdge.away;
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.setLineDash([]);
    // 문짝
    ctx.save();
    ctx.translate(982, 424);
    ctx.rotate(-0.42);
    ctx.fillStyle = T.boardFrame;
    rr(ctx, 0, 0, 10, 96, 3);
    ctx.fill();
    ctx.strokeStyle = T.wallEdge;
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = T.faint;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(982, 520);
    ctx.lineTo(946, 520);
    ctx.stroke();
    ctx.fillStyle = T.soft;
    ctx.font = font(10, 700);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("출입구", 934, 548);
  }

  function drawDesk(d) {
    const T = theme;
    const cx = d.x + DESK_W / 2;
    const cy = d.y + DESK_H + 28;
    // 의자
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fillStyle = T.chair;
    ctx.fill();
    ctx.strokeStyle = T.cardEdge;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy + 9, 8, Math.PI * 1.1, Math.PI * 1.9);
    ctx.strokeStyle = T.cardEdge;
    ctx.stroke();
    // 책상
    rr(ctx, d.x, d.y, DESK_W, DESK_H, 9);
    ctx.fillStyle = T.wood;
    ctx.fill();
    ctx.strokeStyle = T.woodEdge;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // 모니터
    rr(ctx, cx - 25, d.y + 9, 50, 9, 3);
    ctx.fillStyle = T.screen;
    ctx.fill();
    ctx.fillStyle = rgba("#8fd0ff", 0.55);
    ctx.fillRect(cx - 22, d.y + 11, 44, 4);
    // 키보드
    rr(ctx, cx - 19, d.y + 29, 38, 8, 2);
    ctx.fillStyle = T.card;
    ctx.fill();
    ctx.strokeStyle = T.cardEdge;
    ctx.lineWidth = 1;
    ctx.stroke();
    // 서류
    rr(ctx, d.x + 12, d.y + 32, 17, 12, 2);
    ctx.fillStyle = T.paper;
    ctx.fill();
    ctx.strokeStyle = T.cardEdge;
    ctx.stroke();
    // 머그
    ctx.beginPath();
    ctx.arc(d.x + DESK_W - 21, d.y + 26, 5, 0, Math.PI * 2);
    ctx.fillStyle = T.mug;
    ctx.fill();
    ctx.strokeStyle = T.cardEdge;
    ctx.stroke();
  }

  function drawMeeting() {
    const T = theme;
    const { x, y, rx, ry } = MEETING;
    MEETING_SEATS.forEach((s) => {
      const ang = Math.atan2(s.y - y, s.x - x);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(ang);
      rr(ctx, -12, -11, 24, 22, 9);
      ctx.fillStyle = T.chair;
      ctx.fill();
      ctx.strokeStyle = T.cardEdge;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    });
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = T.wood;
    ctx.fill();
    ctx.strokeStyle = T.woodEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x, y, rx - 13, ry - 11, 0, 0, Math.PI * 2);
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = T.woodSeam;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
    // 회의 소품
    rr(ctx, x - 62, y - 22, 30, 20, 3);
    ctx.fillStyle = T.paper;
    ctx.fill();
    ctx.strokeStyle = T.cardEdge;
    ctx.lineWidth = 1;
    ctx.stroke();
    rr(ctx, x + 14, y - 6, 34, 22, 3);
    ctx.fillStyle = T.screen;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - 6, y + 22, 5, 0, Math.PI * 2);
    ctx.fillStyle = T.mug;
    ctx.fill();
    ctx.strokeStyle = T.cardEdge;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 44, y + 24, 4, 0, Math.PI * 2);
    ctx.fillStyle = T.plantDark;
    ctx.fill();
  }

  function drawPlant(x, y, r) {
    const T = theme;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
    ctx.fillStyle = T.pot;
    ctx.fill();
    ctx.strokeStyle = T.cardEdge;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    const leaves = [
      [0, -r * 0.55, r * 0.5],
      [-r * 0.5, -r * 0.1, r * 0.42],
      [r * 0.5, -r * 0.12, r * 0.42],
      [0, r * 0.1, r * 0.4],
      [0, -r * 0.1, r * 0.36],
    ];
    leaves.forEach(([dx, dy, lr], i) => {
      ctx.beginPath();
      ctx.arc(x + dx, y + dy, lr, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? T.plantDark : T.plant;
      ctx.fill();
    });
  }

  function drawLounge() {
    const T = theme;
    // 러그
    rr(ctx, 44, 392, 540, 190, 20);
    ctx.fillStyle = T.rug;
    ctx.fill();
    ctx.strokeStyle = T.rugEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    rr(ctx, 58, 404, 512, 166, 16);
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = T.rugEdge;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // 소파 (가로)
    rr(ctx, 62, 444, 244, 66, 14);
    ctx.fillStyle = T.sofa;
    ctx.fill();
    ctx.strokeStyle = T.cardEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    rr(ctx, 62, 444, 244, 18, 9);
    ctx.fillStyle = T.sofaSeam;
    ctx.fill();
    [0, 1, 2].forEach((i) => {
      rr(ctx, 72 + i * 78, 466, 70, 36, 8);
      ctx.strokeStyle = T.sofaSeam;
      ctx.stroke();
    });

    // 1인 의자
    rr(ctx, 416, 444, 104, 66, 14);
    ctx.fillStyle = T.sofa;
    ctx.fill();
    ctx.strokeStyle = T.cardEdge;
    ctx.stroke();
    rr(ctx, 416, 444, 104, 18, 9);
    ctx.fillStyle = T.sofaSeam;
    ctx.fill();
    rr(ctx, 430, 466, 76, 34, 8);
    ctx.strokeStyle = T.sofaSeam;
    ctx.stroke();

    // 커피 테이블
    ctx.beginPath();
    ctx.ellipse(300, 410, 62, 30, 0, 0, Math.PI * 2);
    ctx.fillStyle = T.wood;
    ctx.fill();
    ctx.strokeStyle = T.woodEdge;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    rr(ctx, 276, 400, 26, 18, 2);
    ctx.fillStyle = T.paper;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(320, 404, 6, 0, Math.PI * 2);
    ctx.fillStyle = T.mug;
    ctx.fill();
    ctx.strokeStyle = T.cardEdge;
    ctx.stroke();

    drawPlant(556, 420, 26);
    drawPlant(74, 566, 22);

    // 스탠드 조명
    ctx.fillStyle = T.metal;
    ctx.beginPath();
    ctx.arc(548, 540, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = T.cardEdge;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(548, 540, 17, 0, Math.PI * 2);
    ctx.strokeStyle = rgba("#f0c96a", 0.5);
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawAway() {
    const T = theme;
    // 대기 벤치
    rr(ctx, 686, 542, 126, 34, 10);
    ctx.fillStyle = T.sofa;
    ctx.fill();
    ctx.strokeStyle = T.cardEdge;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    rr(ctx, 686, 542, 126, 12, 6);
    ctx.fillStyle = T.sofaSeam;
    ctx.fill();
    // 옷걸이
    ctx.strokeStyle = T.metal;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(660, 420);
    ctx.lineTo(660, 398);
    ctx.moveTo(646, 408);
    ctx.lineTo(674, 408);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(660, 394, 4, 0, Math.PI * 2);
    ctx.fillStyle = T.metal;
    ctx.fill();
  }

  function drawCabinet() {
    const T = theme;
    rr(ctx, 520, 118, 78, 68, 8);
    ctx.fillStyle = T.wood;
    ctx.fill();
    ctx.strokeStyle = T.woodEdge;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    [0, 1].forEach((i) => {
      rr(ctx, 528, 126 + i * 30, 62, 24, 4);
      ctx.fillStyle = T.card;
      ctx.fill();
      ctx.strokeStyle = T.cardEdge;
      ctx.lineWidth = 1;
      ctx.stroke();
    });
    drawPlant(560, 292, 20);
  }

  function drawClock(x, y, t) {
    const T = theme;
    ctx.beginPath();
    ctx.arc(x, y, 17, 0, Math.PI * 2);
    ctx.fillStyle = T.card;
    ctx.fill();
    ctx.strokeStyle = T.cardEdge;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.strokeStyle = T.soft;
    ctx.lineWidth = 1.6;
    const a = t * 0.12;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10);
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a * 12 - 1.2) * 6, y + Math.sin(a * 12 - 1.2) * 6);
    ctx.stroke();
  }

  function drawBoard() {
    const T = theme;
    const b = { x: 400, y: 18, w: 240, h: 82 };
    // 다리
    ctx.strokeStyle = T.metal;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x + 28, b.y + b.h);
    ctx.lineTo(b.x + 18, b.y + b.h + 16);
    ctx.moveTo(b.x + b.w - 28, b.y + b.h);
    ctx.lineTo(b.x + b.w - 18, b.y + b.h + 16);
    ctx.stroke();
    // 프레임
    rr(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.fillStyle = T.boardFrame;
    ctx.fill();
    ctx.strokeStyle = T.wallEdge;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    rr(ctx, b.x + 5, b.y + 5, b.w - 10, b.h - 10, 5);
    ctx.fillStyle = T.boardBg;
    ctx.fill();

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = T.ink;
    ctx.font = font(11, 800);
    ctx.fillText("공유 보드", b.x + 14, b.y + 18);
    ctx.strokeStyle = rgba("#5b53f0", 0.35);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(b.x + 14, b.y + 26);
    ctx.lineTo(b.x + 62, b.y + 26);
    ctx.stroke();

    const t = stats.tasks || {};
    const line1 = `할 일 ${(t["대기"] || 0) + (t["진행 중"] || 0) + (t["완료"] || 0)} · 진행 ${t["진행 중"] || 0} · 완료 ${t["완료"] || 0}`;
    ctx.font = font(10.5, 650);
    ctx.fillStyle = T.soft;
    ctx.fillText(line1, b.x + 14, b.y + 40);
    ctx.fillText(`메모 ${stats.notes || 0} · 접속 ${stats.people || 0}명`, b.x + 14, b.y + 55);
    if (stats.pinned) {
      ctx.fillStyle = "#c07c12";
      ctx.font = font(9.5, 650);
      let txt = String(stats.pinned).replace(/\s+/g, " ").trim();
      while (ctx.measureText(txt).width > b.w - 34 && txt.length > 6) txt = txt.slice(0, -2);
      if (txt !== String(stats.pinned).replace(/\s+/g, " ").trim()) txt = txt.slice(0, -1) + "…";
      ctx.fillText("📌 " + txt, b.x + 14, b.y + 70);
    }
  }

  function drawZoneLabels() {
    const T = theme;
    const items = [
      ["work", ZONES.work],
      ["meeting", ZONES.meeting],
      ["lounge", ZONES.lounge],
      ["away", ZONES.away],
    ];
    items.forEach(([key, z]) => {
      const label = ZONE_LABELS[key];
      ctx.font = font(11, 750);
      const w = ctx.measureText(label).width + 26;
      const x = z.x + 12;
      const y = z.y + 10;
      rr(ctx, x, y, w, 20, 10);
      ctx.fillStyle = T.zoneChip;
      ctx.fill();
      ctx.strokeStyle = T.zoneEdge[key];
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + 10, y + 10, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = T.zoneEdge[key].replace(/[\d.]+\)$/, "1)");
      ctx.fill();
      ctx.fillStyle = T.soft;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(label, x + 18, y + 10.5);
    });
  }

  function drawChar(c, t) {
    const T = theme;
    const walking = c.walking && !reduceMotion;
    const bob = walking ? Math.sin(c.phase * 2) * 1.8 : Math.sin(t * 1.5 + c.seed) * 0.9;
    const cy = c.y + bob;
    const statusColor = STATUS_COLORS[c.status] || "#5b53f0";

    ctx.save();
    ctx.globalAlpha = c.alpha;

    // 발자국 트레일
    if (!reduceMotion) {
      c.trail.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y + 12, 5 * p.life + 1.5, 0, Math.PI * 2);
        ctx.fillStyle = rgba(c.color, 0.16 * p.life);
        ctx.fill();
      });
    }

    // 그림자
    ctx.beginPath();
    ctx.ellipse(c.x, c.y + 21, 16, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = T.shadow;
    ctx.fill();

    // 링
    if (c.isMe) {
      ctx.beginPath();
      ctx.arc(c.x, cy, 26, 0, Math.PI * 2);
      ctx.strokeStyle = rgba(c.color, 0.32 + 0.16 * Math.sin(t * 3));
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (c.demo) {
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(c.x, cy, 26, 0, Math.PI * 2);
      ctx.strokeStyle = rgba(c.color, 0.55);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // 발
    const step = walking ? Math.sin(c.phase * 3) * 3 : 0;
    ctx.fillStyle = shade(c.color, -0.3);
    rr(ctx, c.x - 12, cy + 15, 10, 5, 2.5);
    ctx.fill();
    rr(ctx, c.x + 2, cy + 15, 10, 5, 2.5);
    ctx.fill();

    // 몸통
    const grad = ctx.createLinearGradient(c.x - 20, cy - 22, c.x + 20, cy + 22);
    grad.addColorStop(0, shade(c.color, 0.22));
    grad.addColorStop(1, c.color);
    rr(ctx, c.x - 20, cy - 20, 40, 40, 14);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = rgba("#ffffff", 0.85);
    ctx.lineWidth = 2;
    ctx.stroke();

    // 눈 (걷는 방향)
    const ex = clamp(c.facing * 2.2, -3, 3);
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.beginPath();
    ctx.arc(c.x - 7 + ex, cy - 9, 3.1, 0, Math.PI * 2);
    ctx.arc(c.x + 7 + ex, cy - 9, 3.1, 0, Math.PI * 2);
    ctx.fill();

    // 초성
    ctx.fillStyle = "#ffffff";
    ctx.font = font(17, 800);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(c.consonant || "?", c.x, cy + 7);

    // 이름표
    const name = c.pickle ? `${c.name} · ${c.pickle}` : c.name;
    ctx.font = font(11, 750);
    const nameW = ctx.measureText(name).width;
    ctx.font = font(9.5, 700);
    const statusW = ctx.measureText(c.status).width;
    const badgeW = c.demo ? 29 : 0;
    const plateW = 8 + badgeW + 8 + nameW + 6 + statusW + 10;
    const px = c.x - plateW / 2;
    const py = c.y + 26;
    rr(ctx, px, py, plateW, 20, 10);
    ctx.fillStyle = T.plateBg;
    ctx.fill();
    if (c.demo) {
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = rgba(c.color, 0.7);
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.strokeStyle = c.isMe ? rgba(c.color, 0.75) : T.plateEdge;
      ctx.lineWidth = c.isMe ? 1.6 : 1;
      ctx.stroke();
    }

    let tx = px + 8;
    if (c.demo) {
      rr(ctx, tx, py + 4.5, 24, 11, 5.5);
      ctx.fillStyle = rgba(c.color, 0.16);
      ctx.fill();
      ctx.fillStyle = c.color;
      ctx.font = font(8, 800);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("데모", tx + 12, py + 10.5);
      tx += badgeW;
    }
    // 상태 점
    ctx.beginPath();
    ctx.arc(tx + 3, py + 10.5, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = statusColor;
    ctx.fill();
    tx += 8;

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = T.ink;
    ctx.font = font(11, 750);
    ctx.fillText(name, tx, py + 10.5);

    ctx.font = font(9.5, 700);
    ctx.fillStyle = statusColor;
    ctx.fillText(c.status, tx + nameW + 6, py + 10.5);

    ctx.restore();
  }

  function wrapText(text, maxWidth) {
    const out = [];
    let line = "";
    ctx.font = font(11.5, 600);
    for (const ch of String(text)) {
      if (ch === "\n") {
        out.push(line);
        line = "";
        if (out.length >= 3) break;
        continue;
      }
      const next = line + ch;
      if (ctx.measureText(next).width > maxWidth && line) {
        out.push(line);
        line = ch;
        if (out.length >= 3) break;
      } else {
        line = next;
      }
    }
    if (line && out.length < 3) out.push(line);
    return out;
  }

  function drawBubble(c, t) {
    const b = c.bubble;
    if (!b) return;
    const now = nowMs();
    if (now > b.until) {
      c.bubble = null;
      return;
    }
    const age = now - b.at;
    const remain = b.until - now;
    const alpha = Math.min(1, age / 160) * Math.min(1, remain / 320);
    ctx.save();
    ctx.globalAlpha = alpha * c.alpha;
    ctx.font = font(11.5, 600);
    const lines = wrapText(b.text, 168);
    let w = 0;
    lines.forEach((l) => {
      w = Math.max(w, ctx.measureText(l).width);
    });
    w = Math.max(52, Math.min(190, w + 22));
    const lh = 15;
    const h = lines.length * lh + 12;
    let x = c.x - w / 2;
    let y = c.y - 54 - h + (reduceMotion ? 0 : Math.sin(t * 4 + c.seed) * 1.2);
    x = clamp(x, 10, WORLD.w - w - 10);
    y = Math.max(8, y);

    // 꼬리
    ctx.beginPath();
    ctx.moveTo(clamp(c.x - 5, x + 12, x + w - 12), y + h - 1);
    ctx.lineTo(clamp(c.x + 1, x + 12, x + w - 12), y + h + 9);
    ctx.lineTo(clamp(c.x + 9, x + 12, x + w - 12), y + h - 1);
    ctx.closePath();
    ctx.fillStyle = theme.bubbleBg;
    ctx.fill();

    rr(ctx, x, y, w, h, 10);
    ctx.fillStyle = theme.bubbleBg;
    ctx.fill();
    ctx.strokeStyle = rgba(c.color, 0.55);
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = theme.ink;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = font(11.5, 600);
    lines.forEach((l, i) => {
      ctx.fillText(l, x + 11, y + 12 + i * lh);
    });
    ctx.restore();
  }

  function draw(t) {
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    ctx.clearRect(0, 0, WORLD.w, WORLD.h);
    drawRoom();
    drawZones();
    drawDoor();
    DESKS.forEach(drawDesk);
    drawCabinet();
    drawMeeting();
    drawLounge();
    drawAway();
    drawBoard();
    drawClock(700, 58, t);
    drawPlant(76, 52, 26);
    drawPlant(930, 56, 24);
    drawZoneLabels();

    const list = allChars().sort((a, b) => a.y - b.y);
    list.forEach((c) => drawChar(c, t));
    list.forEach((c) => drawBubble(c, t));
  }

  function frame(ts) {
    if (!running) return;
    const dt = lastT ? Math.min(0.05, (ts - lastT) / 1000) : 0.016;
    lastT = ts;
    step(dt);
    draw(ts / 1000);
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    theme = currentTheme();
    resize();
    requestAnimationFrame(() => {
      resize();
      draw(performance.now() / 1000);
    });
    lastT = 0;
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = null;
  }

  /* ---------------- 입력 ---------------- */
  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    const x = ((e.clientX - rect.left) / rect.width) * WORLD.w;
    const y = ((e.clientY - rect.top) / rect.height) * WORLD.h;
    moveMeTo(x, y);
  });
  canvas.style.cursor = "pointer";

  if (typeof ResizeObserver === "function") {
    const ro = new ResizeObserver(() => {
      resize();
      draw(performance.now() / 1000);
    });
    if (canvas.parentElement) ro.observe(canvas.parentElement);
  } else {
    window.addEventListener("resize", () => resize());
  }

  if (typeof matchMedia === "function") {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      theme = currentTheme();
    };
    if (mq.addEventListener) mq.addEventListener("change", onChange);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      if (!running) start();
      else {
        lastT = 0;
        draw(performance.now() / 1000);
      }
    }
  });

  return {
    start,
    stop,
    resize,
    setSelf,
    adoptSelf,
    setPeople,
    setDemo,
    goToZone,
    moveTo: (x, y) => moveMeTo(x, y),
    say,
    clearBubble() {
      if (me) me.bubble = null;
    },
    currentBubble() {
      if (!me || !me.bubble) return null;
      if (me.bubble.until <= nowMs()) return null;
      return { text: me.bubble.text, at: me.bubble.at, until: me.bubble.until };
    },
    setStats(next) {
      stats = { ...stats, ...next, tasks: next.tasks || stats.tasks };
    },
    resetRoom,
    selfPos() {
      if (!me) return { x: 500, y: 300 };
      return { x: Math.round(me.tx), y: Math.round(me.ty) };
    },
    setSelfStatus(status) {
      if (me) me.status = status;
    },
    debugPeople() {
      return allChars().map((c) => ({
        id: c.id,
        name: c.name,
        pickle: c.pickle,
        status: c.status,
        x: Math.round(c.x),
        y: Math.round(c.y),
        tx: Math.round(c.tx),
        ty: Math.round(c.ty),
        demo: c.demo,
        isMe: c.isMe,
      }));
    },
  };
}
