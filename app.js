/* 합동 비서실 — Firebase Realtime Database 기반 실시간 공유 작업실 (2D 사무실) */
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import {
  getDatabase,
  ref,
  onValue,
  update,
  push,
  remove,
  onDisconnect,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-database.js";
import {
  createOffice,
  initialConsonant,
  hashCode,
  AVATAR_COLORS,
  CONSONANTS,
  STATUS_COLORS,
  STATUS_ZONE,
  ZONE_STATUS,
} from "./office.js?v=4";

const firebaseConfig = {
  apiKey: "AIzaSyD8wC83D5rq6Db_amX9FNlnv1CESmlCiPA",
  authDomain: "pickle-joint-office-7c80f.firebaseapp.com",
  databaseURL:
    "https://pickle-joint-office-7c80f-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "pickle-joint-office-7c80f",
  storageBucket: "pickle-joint-office-7c80f.firebasestorage.app",
  messagingSenderId: "310241003888",
  appId: "1:310241003888:web:fe57ca7b24f1d83c4667b5",
};

const db = getDatabase(initializeApp(firebaseConfig));

/* ------------------------------------------------------------------ */
/* 상태                                                                */
/* ------------------------------------------------------------------ */
const STORE_KEY = "pickle-office:v1";
const DEMO_KEY = "pickle-office:demo";
const DEFAULT_ROOM = "main";
const STATUSES = ["대기 중", "작업 중", "회의 중", "외출 중"];
const TASK_STATUSES = ["대기", "진행 중", "완료"];

const STATUS_LINES = {
  "대기 중": "라운지에서 대기할게요",
  "작업 중": "데스크로 갑니다 ✍️",
  "회의 중": "회의 테이블로 갈게요",
  "외출 중": "잠깐 외출합니다",
};

const local = loadLocal();
const initialColor =
  local.color || AVATAR_COLORS[hashCode(local.uid || "seed") % AVATAR_COLORS.length];

const state = {
  room: DEFAULT_ROOM,
  uid: local.uid || newUid(),
  name: local.name || "",
  pickle: local.pickle || "",
  status: STATUSES.includes(local.status) ? local.status : STATUSES[0],
  color: initialColor,
  consonant: CONSONANTS.includes(local.consonant) ? local.consonant : "",
  connected: false,
  tasks: {},
  notes: {},
  presence: {},
};

let unsubs = [];
let profileTimer = null;
let adoptedSelf = false;
let lastError = null;
let office = null;

/* ------------------------------------------------------------------ */
/* DOM                                                                 */
/* ------------------------------------------------------------------ */
const $ = (id) => document.getElementById(id);
const el = {
  roomLabel: $("roomLabel"),
  roomCode: $("roomCode"),
  roomPill: $("roomPill"),
  copyLink: $("copyLink"),
  copyLink2: $("copyLink2"),
  switchRoom: $("switchRoom"),
  connBar: $("connBar"),
  connText: $("connText"),
  nameInput: $("nameInput"),
  pickleInput: $("pickleInput"),
  labelPreview: $("labelPreview"),
  statusChips: $("statusChips"),
  presenceList: $("presenceList"),
  onlineCount: $("onlineCount"),
  taskForm: $("taskForm"),
  taskTitle: $("taskTitle"),
  taskAssignee: $("taskAssignee"),
  taskPriority: $("taskPriority"),
  taskList: $("taskList"),
  taskStats: $("taskStats"),
  noteForm: $("noteForm"),
  noteInput: $("noteInput"),
  noteList: $("noteList"),
  roomDialog: $("roomDialog"),
  roomInput: $("roomInput"),
  joinRoom: $("joinRoom"),
  newRoom: $("newRoom"),
  closeDialog: $("closeDialog"),
  recentRooms: $("recentRooms"),
  toast: $("toast"),
  // 2D 사무실
  canvas: $("officeCanvas"),
  floorWrap: $("floorWrap"),
  floorLive: $("floorLive"),
  demoToggle: $("demoToggle"),
  demoLabel: $("demoLabel"),
  demoNote: $("demoNote"),
  zoneChips: $("zoneChips"),
  bubbleForm: $("bubbleForm"),
  bubbleInput: $("bubbleInput"),
  avatarPreview: $("avatarPreview"),
  colorPicker: $("colorPicker"),
  consonantPicker: $("consonantPicker"),
};

/* ------------------------------------------------------------------ */
/* 유틸                                                                */
/* ------------------------------------------------------------------ */
function loadLocal() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) || {};
  } catch (_e) {
    return {};
  }
}

function saveLocal() {
  try {
    localStorage.setItem(
      STORE_KEY,
      JSON.stringify({
        uid: state.uid,
        name: state.name,
        pickle: state.pickle,
        status: state.status,
        color: state.color,
        consonant: state.consonant,
        rooms: recentRooms(),
      })
    );
  } catch (_e) {
    /* 저장 공간이 막혀 있어도 동작에는 지장 없음 */
  }
}

function newUid() {
  if (window.crypto && window.crypto.randomUUID) {
    return window.crypto.randomUUID().slice(0, 8);
  }
  return Math.random().toString(36).slice(2, 10);
}

function cleanRoom(raw) {
  const v = String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9가-힣._-]/g, "");
  return v.slice(0, 24) || DEFAULT_ROOM;
}

function randomRoom() {
  return "office-" + Math.random().toString(36).slice(2, 6);
}

function recentRooms() {
  try {
    const data = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
    const list = data && data.rooms;
    return Array.isArray(list) ? list : [];
  } catch (_e) {
    return [];
  }
}

function rememberRoom(id) {
  const list = [id, ...recentRooms().filter((r) => r !== id)].slice(0, 6);
  try {
    const data = JSON.parse(localStorage.getItem(STORE_KEY)) || {};
    data.rooms = list;
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
  } catch (_e) {
    /* ignore */
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));
}

function linkify(text) {
  return escapeHtml(text).replace(/(https?:\/\/[^\s<]+)/g, (m) => {
    const clean = m.replace(/[),.;:!?]+$/, "");
    const tail = m.slice(clean.length);
    return `<a href="${clean}" target="_blank" rel="noopener noreferrer">${clean}</a>${tail}`;
  });
}

function relTime(ms) {
  if (!ms) return "";
  const diff = Date.now() - Number(ms);
  if (diff < 0) return "방금 전";
  if (diff < 60 * 1000) return "방금 전";
  if (diff < 60 * 60 * 1000) return Math.floor(diff / 60000) + "분 전";
  if (diff < 24 * 60 * 60 * 1000) return Math.floor(diff / 3600000) + "시간 전";
  if (diff < 7 * 24 * 60 * 60 * 1000) return Math.floor(diff / 86400000) + "일 전";
  const d = new Date(Number(ms));
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

let toastTimer = null;
function toast(msg) {
  el.toast.textContent = msg;
  el.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.toast.hidden = true), 2200);
}

function myLabel() {
  const name = state.name.trim() || "이름 없음";
  const pickle = state.pickle.trim();
  return pickle ? `${name} · ${pickle}` : name;
}

function myConsonant() {
  return state.consonant || initialConsonant(state.pickle || state.name) || "ㅍ";
}

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/* ------------------------------------------------------------------ */
/* 방                                                                  */
/* ------------------------------------------------------------------ */
function roomTitle() {
  return state.room === DEFAULT_ROOM ? "기본 비서실" : state.room;
}

function roomQuery() {
  const url = new URL(location.href);
  url.hash = "";
  url.searchParams.set("room", state.room);
  return url.toString();
}

function readRoomFromUrl() {
  const raw = new URLSearchParams(location.search).get("room");
  return cleanRoom(raw || DEFAULT_ROOM);
}

function goRoom(raw, { silent = false } = {}) {
  const id = cleanRoom(raw);
  const prev = state.room;
  if (prev && prev !== id) leavePresence(prev);
  state.room = id;
  rememberRoom(id);
  const url = new URL(location.href);
  url.searchParams.set("room", id);
  history.replaceState(null, "", url);
  attachRoom();
  closeDialog();
  if (!silent) toast(`‘${id}’ 방으로 이동했어요`);
}

/* 방을 떠날 때 이전 방에 내 캐릭터를 남기지 않는다 */
async function leavePresence(roomId) {
  const r = ref(db, `rooms/${roomId}/presence/${state.uid}`);
  try {
    await onDisconnect(r).cancel();
    await remove(r);
  } catch (_e) {
    /* 권한이 없거나 이미 없으면 그냥 넘어감 */
  }
}

function attachRoom() {
  detach();
  state.tasks = {};
  state.notes = {};
  state.presence = {};
  adoptedSelf = false;
  if (office) {
    office.resetRoom();
    office.setSelf({
      name: state.name.trim() || "이름 없음",
      pickle: state.pickle.trim(),
      status: state.status,
      color: state.color,
      consonant: myConsonant(),
    });
    office.setDemo(isDemoOn());
  }

  el.roomLabel.textContent = roomTitle();
  el.roomCode.textContent = state.room;
  el.roomLabel.title = state.room;

  const base = `rooms/${state.room}`;

  unsubs.push(
    onValue(
      ref(db, `${base}/presence`),
      (snap) => {
        state.presence = snap.val() || {};
        renderPresence();
      },
      (err) => noteError(err)
    )
  );

  unsubs.push(
    onValue(
      ref(db, `${base}/tasks`),
      (snap) => {
        state.tasks = snap.val() || {};
        renderTasks();
      },
      (err) => noteError(err)
    )
  );

  unsubs.push(
    onValue(
      ref(db, `${base}/notes`),
      (snap) => {
        state.notes = snap.val() || {};
        renderNotes();
      },
      (err) => noteError(err)
    )
  );

  // 방 정보(이름)가 없으면 만들어 둔다 — 첫 방문자 안내용
  onValue(
    ref(db, `${base}/meta`),
    (snap) => {
      if (!snap.exists()) {
        update(ref(db, base), {
          meta: {
            name: state.room === DEFAULT_ROOM ? "기본 비서실" : state.room,
            createdAt: Date.now(),
            createdBy: myLabel(),
          },
        }).catch(() => {});
      }
    },
    { onlyOnce: true }
  );

  if (state.connected) {
    setConn("ok", `실시간 연결됨 · ${roomTitle()} 방`);
    writePresence();
    armOnDisconnect();
  }
}

function detach() {
  unsubs.forEach((u) => {
    try {
      u();
    } catch (_e) {
      /* noop */
    }
  });
  unsubs = [];
}

/* ------------------------------------------------------------------ */
/* 접속 상태(프레즌스)                                                 */
/* ------------------------------------------------------------------ */
function presenceRef() {
  return ref(db, `rooms/${state.room}/presence/${state.uid}`);
}

function presenceData(extra = {}) {
  const pos = office ? office.selfPos() : { x: 500, y: 300 };
  const bubble = office ? office.currentBubble() : null;
  return {
    name: state.name.trim() || "이름 없음",
    pickle: state.pickle.trim(),
    status: state.status,
    color: state.color,
    consonant: myConsonant(),
    x: pos.x,
    y: pos.y,
    bubble: bubble ? bubble.text : null,
    bubbleAt: bubble ? bubble.at : null,
    online: true,
    lastSeen: serverTimestamp(),
    ...extra,
  };
}

async function writePresence(extra = {}) {
  if (!state.connected) return;
  try {
    await update(presenceRef(), presenceData(extra));
  } catch (err) {
    noteError(err);
  }
}

async function armOnDisconnect() {
  const pos = office ? office.selfPos() : { x: 500, y: 300 };
  try {
    await onDisconnect(presenceRef()).set({
      ...presenceData({ online: false }),
      x: pos.x,
      y: pos.y,
      bubble: null,
      bubbleAt: null,
      lastSeen: serverTimestamp(),
    });
  } catch (err) {
    noteError(err);
  }
}

function noteError(err) {
  console.warn("[합동 비서실]", err);
  const msg = String((err && err.message) || err);
  lastError = msg;
  if (/permission/i.test(msg)) {
    setConn("err", "이 방에 쓸 권한이 없어요. 보안 규칙을 확인해 주세요.");
  } else {
    setConn("err", "연결에 문제가 있어요: " + msg);
  }
}

function setConn(kind, text) {
  el.connBar.classList.toggle("ok", kind === "ok");
  el.connBar.classList.toggle("err", kind === "err");
  el.connText.textContent = text;
}

window.addEventListener("error", (e) => {
  lastError = String((e && e.message) || "error");
  console.warn("[합동 비서실] 처리되지 않은 오류", e && e.error);
});
window.addEventListener("unhandledrejection", (e) => {
  lastError = String((e && e.reason && e.reason.message) || (e && e.reason) || "rejection");
  console.warn("[합동 비서실] 처리되지 않은 promise", e && e.reason);
});

/* ------------------------------------------------------------------ */
/* 렌더링                                                              */
/* ------------------------------------------------------------------ */
function onlineEntries() {
  return Object.entries(state.presence || {})
    .map(([uid, p]) => ({ uid, ...p }))
    .filter((p) => p && p.online);
}

function syncOfficeStats() {
  if (!office) return;
  const counts = { "대기": 0, "진행 중": 0, "완료": 0 };
  Object.values(state.tasks || {}).forEach((t) => {
    const key = t && t.status && counts[t.status] !== undefined ? t.status : "대기";
    counts[key] += 1;
  });
  const notes = Object.values(state.notes || {});
  const pinned = notes.find((n) => n && n.pinned);
  office.setStats({
    tasks: counts,
    notes: notes.length,
    people: onlineEntries().length,
    pinned: pinned ? String(pinned.text || "").replace(/\n+/g, " ") : "",
  });
}

function renderPresence() {
  const entries = Object.entries(state.presence || {}).map(([uid, p]) => ({ uid, ...p }));
  entries.sort((a, b) => {
    if (!!a.online !== !!b.online) return a.online ? -1 : 1;
    return (b.lastSeen || 0) - (a.lastSeen || 0);
  });

  const onlineList = entries.filter((e) => e.online);
  el.onlineCount.textContent = `${onlineList.length}명 접속`;
  el.floorLive.textContent = `${onlineList.length}명 접속`;
  el.floorLive.classList.toggle("idle", onlineList.length === 0);

  // 내 좌표는 서버에 남은 값을 한 번만 받아들인다 (새로고침해도 같은 자리)
  const mineNow = state.presence[state.uid];
  if (!adoptedSelf && mineNow && num(mineNow.x) !== null && num(mineNow.y) !== null) {
    office.adoptSelf(num(mineNow.x), num(mineNow.y));
    adoptedSelf = true;
  }
  // 다른 탭이 닫히며 남긴 오프라인 표시를 되살린다 (이 창은 아직 접속 중)
  if (state.connected && mineNow && mineNow.online === false && document.visibilityState === "visible") {
    writePresence();
  }

  const others = onlineList
    .filter((p) => p.uid !== state.uid)
    .map((p) => ({
      id: p.uid,
      name: p.name,
      pickle: p.pickle,
      status: p.status,
      color: p.color,
      consonant: p.consonant,
      x: num(p.x),
      y: num(p.y),
      bubble: p.bubble,
      bubbleAt: num(p.bubbleAt),
    }));
  office.setPeople(others);

  if (!entries.length) {
    el.presenceList.innerHTML = '<li class="empty">아직 아무도 없어요.</li>';
    syncOfficeStats();
    return;
  }

  el.presenceList.innerHTML = entries
    .map((p) => {
      const pickle = p.pickle ? `<span class="pickle">· ${escapeHtml(p.pickle)}</span>` : "";
      const me = p.uid === state.uid ? '<span class="me-tag">나</span>' : "";
      const seen = p.online ? "접속 중" : relTime(p.lastSeen);
      const color = /^#[0-9a-f]{6}$/i.test(String(p.color || "")) ? p.color : state.color;
      const initial =
        p.consonant || initialConsonant(p.pickle || p.name) || "ㅍ";
      return `<li class="${p.online ? "online" : "offline"}">
        <span class="avatar-mini" style="background:${escapeHtml(color)}">${escapeHtml(initial)}</span>
        <span class="who"><strong>${escapeHtml(p.name || "이름 없음")}</strong>${pickle}${me}</span>
        <span class="chip s-${(p.status || "대기").slice(0, 2)}">${escapeHtml(p.status || "대기 중")}</span>
        <span class="seen">${escapeHtml(seen)}</span>
      </li>`;
    })
    .join("");

  syncOfficeStats();
}

function taskSort(a, b) {
  const rank = { "진행 중": 0, 대기: 1, 완료: 2 };
  const sa = rank[a.status] === undefined ? 1 : rank[a.status];
  const sb = rank[b.status] === undefined ? 1 : rank[b.status];
  if (sa !== sb) return sa - sb;
  const prio = { 높음: 0, 보통: 1, 낮음: 2 };
  const pa = prio[a.priority] === undefined ? 1 : prio[a.priority];
  const pb = prio[b.priority] === undefined ? 1 : prio[b.priority];
  if (pa !== pb) return pa - pb;
  return (b.createdAt || 0) - (a.createdAt || 0);
}

function renderTasks() {
  const items = Object.entries(state.tasks || {}).map(([id, t]) => ({ id, ...t }));
  const count = { 대기: 0, "진행 중": 0, 완료: 0 };
  items.forEach((t) => (count[t.status] = (count[t.status] || 0) + 1));
  el.taskStats.innerHTML =
    `<span>대기 <strong>${count["대기"] || 0}</strong></span>` +
    `<span>진행 <strong>${count["진행 중"] || 0}</strong></span>` +
    `<span>완료 <strong>${count["완료"] || 0}</strong></span>`;

  if (!items.length) {
    el.taskList.innerHTML =
      '<li class="empty">아직 할 일이 없어요. 첫 번째 할 일을 적어 보세요.</li>';
    syncOfficeStats();
    return;
  }

  items.sort(taskSort);
  el.taskList.innerHTML = items
    .map((t) => {
      const done = t.status === "완료";
      const statusClass = t.status === "진행 중" ? "진행" : t.status;
      const assignee = t.assignee ? `<span>· ${escapeHtml(t.assignee)}</span>` : "";
      const who = t.createdBy ? `<span>· ${escapeHtml(t.createdBy)}</span>` : "";
      return `<li class="task ${done ? "done" : ""}" data-id="${t.id}">
        <button class="task-check ${done ? "on" : ""}" type="button" data-act="toggle"
          aria-label="${done ? "완료 취소" : "완료 표시"}">✓</button>
        <div class="task-body">
          <div class="task-title">${escapeHtml(t.title || "")}</div>
          <div class="task-meta">
            <button class="status-btn ${statusClass}" type="button" data-act="status"
              title="상태 바꾸기">${escapeHtml(t.status || "대기")}</button>
            <span class="tag ${escapeHtml(t.priority || "보통")}">${escapeHtml(t.priority || "보통")}</span>
            ${assignee}${who}
            <span>· ${relTime(t.createdAt)}</span>
          </div>
        </div>
        <button class="task-del" type="button" data-act="delete" aria-label="할 일 삭제">✕</button>
      </li>`;
    })
    .join("");

  syncOfficeStats();
}

function renderNotes() {
  const items = Object.entries(state.notes || {}).map(([id, n]) => ({ id, ...n }));
  if (!items.length) {
    el.noteList.innerHTML = '<li class="empty">아직 메모가 없어요.</li>';
    syncOfficeStats();
    return;
  }
  items.sort((a, b) => {
    if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
    return (b.createdAt || 0) - (a.createdAt || 0);
  });

  el.noteList.innerHTML = items
    .map((n) => {
      const author = escapeHtml(n.author || "익명");
      const pickle = n.pickle ? ` · ${escapeHtml(n.pickle)}` : "";
      return `<li class="note ${n.pinned ? "pinned" : ""}" data-id="${n.id}">
        <div class="note-actions-row">
          <button class="icon-btn" type="button" data-act="pin"
            aria-label="${n.pinned ? "고정 해제" : "고정"}" title="${n.pinned ? "고정 해제" : "고정"}">${n.pinned ? "📌" : "📍"}</button>
          <button class="icon-btn" type="button" data-act="delete" aria-label="메모 삭제" title="삭제">✕</button>
        </div>
        <div class="note-head">
          <span class="note-author">${author}${pickle}</span>
          ${n.pinned ? '<span class="note-pin-badge">고정됨</span>' : ""}
          <span>· ${relTime(n.createdAt)}</span>
        </div>
        <p class="note-text">${linkify(n.text || "")}</p>
      </li>`;
    })
    .join("");

  syncOfficeStats();
}

/* ------------------------------------------------------------------ */
/* 2D 사무실                                                            */
/* ------------------------------------------------------------------ */
function isDemoOn() {
  try {
    return localStorage.getItem(DEMO_KEY) !== "off";
  } catch (_e) {
    return true;
  }
}

function syncDemoUi() {
  const on = isDemoOn();
  el.demoToggle.setAttribute("aria-pressed", on ? "true" : "false");
  el.demoLabel.textContent = on ? "AI 동료 시뮬레이션 켜짐" : "AI 동료 시뮬레이션 꺼짐";
  el.demoNote.querySelector(".legend-item.demo").style.opacity = on ? "1" : "0.45";
}

function setDemo(on) {
  try {
    localStorage.setItem(DEMO_KEY, on ? "on" : "off");
  } catch (_e) {
    /* ignore */
  }
  office.setDemo(on);
  syncDemoUi();
  if (on) toast("데모 동료가 들어왔어요 — 저장되지 않아요");
}

async function sayBubble(text, ms = 8000) {
  const clean = String(text || "").trim();
  if (!clean) return;
  office.say(clean, ms);
  await writePresence();
}

function buildPickers() {
  el.colorPicker.innerHTML = AVATAR_COLORS.map(
    (c) =>
      `<button class="swatch" type="button" data-color="${c}" style="background:${c};color:${c}" aria-label="색 ${c}"></button>`
  ).join("");

  el.consonantPicker.innerHTML =
    `<button class="consonant auto" type="button" data-consonant="">자동</button>` +
    CONSONANTS.map(
      (c) => `<button class="consonant" type="button" data-consonant="${c}">${c}</button>`
    ).join("");
}

function syncAvatarUi() {
  el.avatarPreview.style.background = state.color;
  el.avatarPreview.textContent = myConsonant();
  [...el.colorPicker.querySelectorAll("[data-color]")].forEach((b) =>
    b.classList.toggle("active", b.dataset.color === state.color)
  );
  [...el.consonantPicker.querySelectorAll("[data-consonant]")].forEach((b) =>
    b.classList.toggle("active", (b.dataset.consonant || "") === state.consonant)
  );
}

/* ------------------------------------------------------------------ */
/* 할 일 동작                                                          */
/* ------------------------------------------------------------------ */
el.taskForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = el.taskTitle.value.trim();
  if (!title) {
    el.taskTitle.focus();
    return;
  }
  const item = {
    title,
    assignee: el.taskAssignee.value.trim(),
    priority: el.taskPriority.value,
    status: "대기",
    createdAt: Date.now(),
    createdBy: myLabel(),
  };
  el.taskTitle.value = "";
  el.taskAssignee.value = "";
  el.taskPriority.value = "보통";
  try {
    await push(ref(db, `rooms/${state.room}/tasks`), item);
    sayBubble("할 일 추가했어요 ✍️", 4500);
  } catch (err) {
    noteError(err);
    toast("할 일을 저장하지 못했어요");
  }
});

el.taskList.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-act]");
  if (!btn) return;
  const li = btn.closest("li.task");
  if (!li) return;
  const id = li.dataset.id;
  const item = state.tasks[id];
  if (!item) return;
  const path = `rooms/${state.room}/tasks/${id}`;
  const act = btn.dataset.act;

  try {
    if (act === "toggle") {
      const next = item.status === "완료" ? "대기" : "완료";
      await update(ref(db, path), { status: next, updatedAt: Date.now() });
      if (next === "완료") sayBubble("완료! ✅", 4000);
    } else if (act === "status") {
      const idx = TASK_STATUSES.indexOf(item.status || "대기");
      const next = TASK_STATUSES[(idx + 1) % TASK_STATUSES.length];
      await update(ref(db, path), { status: next, updatedAt: Date.now() });
    } else if (act === "delete") {
      if (!confirm(`‘${item.title}’ 할 일을 지울까요?`)) return;
      await remove(ref(db, path));
    }
  } catch (err) {
    noteError(err);
    toast("변경을 저장하지 못했어요");
  }
});

/* ------------------------------------------------------------------ */
/* 메모 동작                                                           */
/* ------------------------------------------------------------------ */
async function submitNote() {
  const text = el.noteInput.value.trim();
  if (!text) {
    el.noteInput.focus();
    return;
  }
  el.noteInput.value = "";
  try {
    await push(ref(db, `rooms/${state.room}/notes`), {
      text,
      author: state.name.trim() || "이름 없음",
      pickle: state.pickle.trim(),
      pinned: false,
      createdAt: Date.now(),
    });
    sayBubble("메모 남겼어요 📝", 4200);
  } catch (err) {
    noteError(err);
    el.noteInput.value = text;
    toast("메모를 남기지 못했어요");
  }
}

el.noteForm.addEventListener("submit", (e) => {
  e.preventDefault();
  submitNote();
});

el.noteInput.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
    e.preventDefault();
    submitNote();
  }
});

el.noteList.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-act]");
  if (!btn) return;
  const li = btn.closest("li.note");
  if (!li) return;
  const id = li.dataset.id;
  const item = state.notes[id];
  if (!item) return;
  const path = `rooms/${state.room}/notes/${id}`;

  try {
    if (btn.dataset.act === "pin") {
      await update(ref(db, path), { pinned: !item.pinned });
    } else if (btn.dataset.act === "delete") {
      if (!confirm("이 메모를 지울까요?")) return;
      await remove(ref(db, path));
    }
  } catch (err) {
    noteError(err);
    toast("변경을 저장하지 못했어요");
  }
});

/* ------------------------------------------------------------------ */
/* 프로필                                                              */
/* ------------------------------------------------------------------ */
function syncProfileUi() {
  el.nameInput.value = state.name;
  el.pickleInput.value = state.pickle;
  el.labelPreview.textContent = myLabel();
  [...el.statusChips.querySelectorAll(".status-chip")].forEach((b) =>
    b.classList.toggle("active", b.dataset.status === state.status)
  );
  syncAvatarUi();
}

function onProfileInput() {
  state.name = el.nameInput.value;
  state.pickle = el.pickleInput.value;
  el.labelPreview.textContent = myLabel();
  syncAvatarUi();
  saveLocal();
  office.setSelf({
    name: state.name.trim() || "이름 없음",
    pickle: state.pickle.trim(),
    consonant: myConsonant(),
  });
  clearTimeout(profileTimer);
  profileTimer = setTimeout(() => writePresence(), 500);
}

el.nameInput.addEventListener("input", onProfileInput);
el.pickleInput.addEventListener("input", onProfileInput);

el.statusChips.addEventListener("click", (e) => {
  const btn = e.target.closest(".status-chip");
  if (!btn) return;
  const next = btn.dataset.status;
  if (!STATUSES.includes(next)) return;
  state.status = next;
  syncProfileUi();
  saveLocal();
  office.setSelf({ status: next });
  office.say(STATUS_LINES[next] || next, 5000);
  office.goToZone(STATUS_ZONE[next] || "lounge");
  writePresence();
});

function applyColor(color) {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return;
  state.color = color;
  saveLocal();
  syncAvatarUi();
  office.setSelf({ color });
  writePresence();
}

function applyConsonant(c) {
  state.consonant = CONSONANTS.includes(c) ? c : "";
  saveLocal();
  syncAvatarUi();
  office.setSelf({ consonant: myConsonant() });
  writePresence();
}

el.colorPicker.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-color]");
  if (!btn) return;
  applyColor(btn.dataset.color);
});

el.consonantPicker.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-consonant]");
  if (!btn) return;
  applyConsonant(btn.dataset.consonant || "");
});

/* ------------------------------------------------------------------ */
/* 2D 사무실 조작                                                      */
/* ------------------------------------------------------------------ */
el.zoneChips.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-zone]");
  if (!btn) return;
  const zone = btn.dataset.zone;
  if (zone === "board") {
    office.goToZone("board");
    writePresence();
    return;
  }
  const status = ZONE_STATUS[zone];
  if (status) {
    state.status = status;
    syncProfileUi();
    saveLocal();
    office.setSelf({ status });
  }
  office.say(STATUS_LINES[status] || "", 3500);
  office.goToZone(zone);
  writePresence();
});

el.bubbleForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = el.bubbleInput.value.trim();
  if (!text) {
    el.bubbleInput.focus();
    return;
  }
  el.bubbleInput.value = "";
  sayBubble(text, 8000);
});

el.demoToggle.addEventListener("click", () => {
  setDemo(!isDemoOn());
});

/* ------------------------------------------------------------------ */
/* 방 전환 / 링크 복사                                                 */
/* ------------------------------------------------------------------ */
async function copyLink() {
  const url = roomQuery();
  try {
    await navigator.clipboard.writeText(url);
    toast("방 링크를 복사했어요");
  } catch (_e) {
    const ta = document.createElement("textarea");
    ta.value = url;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      toast("방 링크를 복사했어요");
    } catch (_e2) {
      toast("복사하지 못했어요. 주소창의 링크를 복사해 주세요");
    }
    ta.remove();
  }
}

function openDialog() {
  el.roomInput.value = state.room;
  renderRecent();
  el.roomDialog.hidden = false;
  setTimeout(() => el.roomInput.focus(), 30);
}

function closeDialog() {
  el.roomDialog.hidden = true;
}

function renderRecent() {
  const rooms = recentRooms().filter((r) => r !== state.room);
  el.recentRooms.innerHTML = rooms.length
    ? rooms
        .map(
          (r) =>
            `<li><button class="recent-link" type="button" data-room="${escapeHtml(r)}">${escapeHtml(r)}</button></li>`
        )
        .join("")
    : '<li class="none">최근 방이 없어요.</li>';
}

el.copyLink.addEventListener("click", copyLink);
el.copyLink2.addEventListener("click", copyLink);
el.switchRoom.addEventListener("click", openDialog);
el.roomPill.addEventListener("click", openDialog);
el.closeDialog.addEventListener("click", closeDialog);
el.roomDialog.addEventListener("click", (e) => {
  if (e.target === el.roomDialog) closeDialog();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !el.roomDialog.hidden) closeDialog();
});

el.joinRoom.addEventListener("click", () => {
  const id = cleanRoom(el.roomInput.value);
  if (!id) {
    el.roomInput.focus();
    return;
  }
  goRoom(id);
});

el.roomInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    el.joinRoom.click();
  }
});

el.newRoom.addEventListener("click", () => {
  const id = randomRoom();
  el.roomInput.value = id;
  goRoom(id);
});

el.recentRooms.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-room]");
  if (btn) goRoom(btn.dataset.room);
});

/* ------------------------------------------------------------------ */
/* 시작                                                                */
/* ------------------------------------------------------------------ */
state.room = readRoomFromUrl();
rememberRoom(state.room);

buildPickers();

office = createOffice(el.canvas, {
  onMove: (x, y) => writePresence({ x: Math.round(x), y: Math.round(y) }),
});
office.setSelf({
  name: state.name.trim() || "이름 없음",
  pickle: state.pickle.trim(),
  status: state.status,
  color: state.color,
  consonant: myConsonant(),
});
office.start();

syncProfileUi();
syncDemoUi();
office.setDemo(isDemoOn());

onValue(
  ref(db, ".info/connected"),
  (snap) => {
    state.connected = snap.val() === true;
    if (state.connected) {
      setConn("ok", `실시간 연결됨 · ${roomTitle()} 방`);
      writePresence();
      armOnDisconnect();
    } else {
      setConn("", "다시 연결하는 중…");
    }
  },
  (err) => noteError(err)
);

attachRoom();

// 1분마다 상대 시간(‘3분 전’) 갱신
setInterval(() => {
  renderPresence();
  renderTasks();
  renderNotes();
}, 60000);

// 탭이 다시 보이면 프레즌스 재등록 (잠자기에서 깬 경우 대비)
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && state.connected) writePresence();
});

// 디버그/연동용 읽기 전용 창구 (관리 도구·검증 스크립트에서 사용)
window.jointOffice = {
  room: () => state.room,
  self: () => ({ uid: state.uid, name: state.name, pickle: state.pickle, status: state.status, color: state.color, consonant: myConsonant() }),
  presence: () => state.presence,
  people: () => (office ? office.debugPeople() : []),
  error: () => lastError,
  office: () => office,
};
