// =====================================================================
//  ЭКРАН «ТЕСТ С КУРСА»: все задания на одной странице, как на бумаге.
//  Ответы сохраняются в браузере (черновик), пока не нажмёшь «Проверить».
//  Баллы считаются как на курсе: за мелкую ошибку (одна буква, диакритика) −0,5.
// =====================================================================
import { EXAMS, sentencesOf } from "./exams.js";
import { store, localGet, localSet } from "./store.js";
import { esc } from "./session.js";
import { tr, getLang } from "./i18n.js";
import { speak, stopSpeaking, hasVoice, sfx, vibrate } from "./speech.js";

const T = (ru, en) => (getLang() === "en" ? en : ru);

// ---------- сравнение ответов ----------
const norm = (v, noDia) => {
  v = String(v || "").toLowerCase().replace(/[.,!?;:„“"«»]/g, " ").replace(/\s+/g, " ").trim();
  return noDia ? v.normalize("NFD").replace(/[̀-ͯ]/g, "") : v;
};
// расстояние Левенштейна: сколько букв надо поменять, чтобы получить одно из другого
function lev(a, b) {
  const m = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    let p = m[0]; m[0] = i;
    for (let j = 1; j <= b.length; j++) { const t = m[j]; m[j] = Math.min(m[j] + 1, m[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; }
  }
  return m[b.length];
}

// Оценка одного пункта → { got, max, state: ok | almost | bad, right }
function grade(sec, it, ans, noDia) {
  const max = it.pts || 1;
  if (sec.kind === "tf") return ans === it.a ? { got: 1, max, state: "ok" } : { got: 0, max, state: "bad", right: it.a === "P" ? "P — pravda" : "N — nepravda" };
  if (sec.kind === "choice") return +ans === it.a ? { got: 1, max, state: "ok" } : { got: 0, max, state: "bad", right: it.options[it.a] };
  if (sec.kind === "match") return ans === it.a ? { got: 1, max, state: "ok" } : { got: 0, max, state: "bad", right: it.a };
  if (sec.kind === "answer") {
    const has = (d) => { const v = norm(ans, d); return v && it.keys.every((k) => k.split("/").some((x) => v.includes(norm(x, d)))); };
    if (has(noDia)) return { got: 1, max, state: "ok", right: it.model };
    if (has(true)) return { got: 0.5, max, state: "almost", right: it.model };
    return { got: 0, max, state: "bad", right: it.model };
  }
  // fill: один или несколько пропусков
  const right = it.a.split("|");
  const guess = right.map((_, j) => norm(ans?.[j], noDia));
  const want = right.map((x) => norm(x, noDia));
  const shown = right.join(" … ");
  if (guess.every((g, j) => g === want[j])) return { got: max, max, state: "ok" };
  const almost = guess.every((g, j) => g && (norm(g, true) === norm(want[j], true) || (want[j].length >= 6 && g.slice(-2) === want[j].slice(-2) && lev(g, want[j]) <= 1)));
  if (almost) return { got: max - 0.5, max, state: "almost", right: shown };
  // фраза на 2 балла: верно хотя бы числительное — 1 балл
  if (max === 2 && guess[0] && guess[0].split(" ")[0] === want[0].split(" ")[0]) return { got: 1, max, state: "almost", right: shown };
  return { got: 0, max, state: "bad", right: shown };
}

// оценка как в словацкой школе
const schoolGrade = (pct) => { const g = pct >= 90 ? 1 : pct >= 75 ? 2 : pct >= 55 ? 3 : pct >= 35 ? 4 : 5; return { n: g, sk: ["", "výborný", "chválitebný", "dobrý", "dostatočný", "nedostatočný"][g] }; };
const fmt = (x) => (x % 1 ? x.toFixed(1).replace(".", ",") : String(x));

export function examById(id) { return EXAMS.find((e) => e.id === id); }

// ---------- экран ----------
// ctx: { frame, back, celebrate, checkQuests }
export function screenExam(app, id, ctx) {
  const ex = examById(id);
  if (!ex) { location.hash = "#/"; return; }
  const draftKey = "examDraft-" + id;
  let st = localGet(draftKey, null) || { ans: {}, noDia: true, done: false };
  const save = () => localSet(draftKey, st);
  const key = (si, ii) => `${si}-${ii}`;
  const items = ex.sections.flatMap((s, si) => s.items.map((it, ii) => ({ s, si, it, ii, k: key(si, ii) })));
  const maxPts = items.reduce((n, x) => n + (x.it.pts || 1), 0);
  const best = store.p.drills["exam-" + id]?.best;

  const isAnswered = (x) => {
    const a = st.ans[x.k];
    if (x.s.kind === "fill") return Array.isArray(a) && x.it.a.split("|").every((_, j) => String(a[j] || "").trim());
    return a !== undefined && String(a).trim() !== "";
  };

  // поле ввода внутри предложения: «Dedko rád ___ (pozerať) filmy.»
  const fillHtml = (x) => {
    let j = 0;
    const parts = x.it.q.split("___");
    return parts.map((p, i) => esc(p) + (i < parts.length - 1
      ? `<input class="ex-in ${x.s.wide ? "wide" : ""}" data-k="${x.k}" data-j="${j++}" autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(st.ans[x.k]?.[j - 1] || "")}">`
      : "")).join("");
  };
  const blank = (q) => esc(q).replace("___", `<span class="ex-gap"></span>`);

  function itemHtml(x) {
    const { s, it, k } = x, a = st.ans[k];
    let body = "";
    if (s.kind === "tf") {
      body = `<div class="ex-q">${esc(it.q)}</div>
        <div class="ex-tf">${["P", "N"].map((v) => `<button class="ex-opt ${a === v ? "on" : ""}" data-k="${k}" data-v="${v}"><b>${v}</b> ${v === "P" ? "pravda" : "nepravda"}</button>`).join("")}</div>`;
    } else if (s.kind === "choice") {
      body = `<div class="ex-q">${blank(it.q)}</div>
        <div class="ex-chips">${it.options.map((o, j) => `<button class="ex-opt ${a === String(j) ? "on" : ""}" data-k="${k}" data-v="${j}">${esc(o)}</button>`).join("")}</div>`;
    } else if (s.kind === "match") {
      body = `<div class="ex-q ex-match"><span class="ex-noun">${esc(it.q)}</span>
        <select class="ex-sel" data-k="${k}"><option value="">—</option>${s.options.map((o) => `<option ${a === o ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></div>`;
    } else if (s.kind === "answer") {
      body = `<div class="ex-q">${esc(it.q)}</div>
        <input class="ex-in wide" data-k="${k}" autocomplete="off" spellcheck="false" placeholder="${esc(T("Ответ полным предложением…", "Full-sentence answer…"))}" value="${esc(a || "")}">`;
    } else {
      body = `<div class="ex-q ex-fill ${s.wide ? "is-wide" : ""}">${fillHtml(x)}</div>`;
    }
    return `<div class="ex-item" data-row="${k}"><span class="ex-n">${x.ii + 1}</span><div class="ex-body">${body}<div class="ex-fb"></div></div></div>`;
  }

  function sectionHtml(s, si) {
    const text = s.text ? `
      <div class="ex-text ${s.listen && st.hideText ? "hidden" : ""}">
        ${s.listen && hasVoice() ? `<div class="ex-listen"><button class="btn primary ex-play" data-si="${si}">▶ ${esc(T("Прослушать текст", "Play the text"))}</button>
          <label class="check"><input type="checkbox" class="ex-hide" ${st.hideText ? "checked" : ""}> ${esc(T("Спрятать текст", "Hide the text"))}</label></div>` : ""}
        <div class="ex-paper">${s.text.map((p) => `<p>${esc(p)}</p>`).join("")}
        ${s.dialog ? `<div class="ex-dialog">${s.dialog.map(([who, line]) => `<p><b>${esc(who)}:</b> ${esc(line)}</p>`).join("")}</div>` : ""}</div>
      </div>` : "";
    const sPts = s.items.reduce((n, it) => n + (it.pts || 1), 0);
    return `<section class="card ex-sec" id="ex-sec-${si}" style="--h:${(si * 29 + 220) % 360}">
      <div class="ex-sec-head"><span class="ex-sec-n">${si + 1}</span>
        <div><h2>${esc(s.sk)}</h2><p class="muted small">${esc(tr(s.hint))}</p></div>
        <span class="ex-sec-pts" data-sec="${si}">${sPts} ${esc(T("б.", "pt"))}</span></div>
      ${s.example ? `<div class="ex-example"><span>Vzor</span> ${esc(s.example)}</div>` : ""}
      ${s.kind === "match" ? `<div class="ex-bank">${s.options.map((o) => `<span>${esc(o)}</span>`).join("")}</div>` : ""}
      ${text}
      <div class="ex-items">${s.items.map((it, ii) => itemHtml({ s, si, it, ii, k: key(si, ii) })).join("")}</div>
    </section>`;
  }

  app.innerHTML = ctx.frame("learn", `
    <a class="link" href="${ctx.back}">← ${esc(T("Назад", "Back"))}</a>
    <div class="card ex-hero">
      <div class="ex-hero-badge">TEST</div>
      <div class="ex-hero-txt">
        <h1>${esc(tr(ex.title))}</h1>
        <p class="muted">${esc(ex.sk)} · ${ex.level}</p>
        <div class="ex-facts">
          <span>📝 ${ex.sections.length} ${esc(T("заданий", "tasks"))}</span>
          <span>⭐ ${maxPts} ${esc(T("баллов", "points"))}</span>
          <span>🎯 ${esc(T("зачёт", "pass"))} ${Math.round(ex.pass * 100)} %</span>
          ${best !== undefined ? `<span class="ex-best">🏆 ${esc(T("лучший", "best"))} ${best} %</span>` : ""}
        </div>
      </div>
    </div>
    <div class="ex-result"></div>
    <div class="ex-sticky">
      <div class="ex-prog"><span class="ex-count"></span><div class="ex-bar"><div></div></div></div>
      <label class="check ex-dia"><input type="checkbox" class="ex-nodia" ${st.noDia ? "checked" : ""}> ${esc(T("Не учитывать диакритику (č, š, ž, ô…)", "Ignore diacritics (č, š, ž, ô…)"))}</label>
    </div>
    ${ex.sections.map(sectionHtml).join("")}
    <button class="btn primary wide big ex-check">${esc(T("Проверить тест", "Check the test"))}</button>
    <button class="btn ghost wide ex-reset">${esc(T("Стереть ответы и начать заново", "Clear answers and start over"))}</button>`);

  const sticky = app.querySelector(".ex-sticky");
  const topbar = app.querySelector(".topbar");
  if (topbar) sticky.style.top = topbar.offsetHeight + "px";

  function progress() {
    const n = items.filter(isAnswered).length;
    app.querySelector(".ex-count").textContent = `${n} / ${items.length} ${T("ответов", "answered")}`;
    app.querySelector(".ex-bar > div").style.width = `${(n / items.length) * 100}%`;
  }
  progress();

  // ---------- ввод ответов ----------
  app.onclick = (e) => {
    const b = e.target.closest(".ex-opt");
    if (b && !st.done) {
      st.ans[b.dataset.k] = b.dataset.v;
      b.parentNode.querySelectorAll(".ex-opt").forEach((x) => x.classList.toggle("on", x === b));
      if (store.settings.sound) sfx("tap");
      save(); progress();
      return;
    }
    const play = e.target.closest(".ex-play");
    if (play) playText(play);
  };
  app.oninput = (e) => {
    const el = e.target;
    if (st.done || !el.dataset.k) return;
    if (el.classList.contains("ex-in") && el.dataset.j !== undefined) {
      const arr = Array.isArray(st.ans[el.dataset.k]) ? st.ans[el.dataset.k] : [];
      arr[+el.dataset.j] = el.value;
      st.ans[el.dataset.k] = arr;
    } else st.ans[el.dataset.k] = el.value;
    save(); progress();
  };
  app.querySelector(".ex-nodia").onchange = (e) => { st.noDia = e.target.checked; save(); if (st.done) showResult(false); };
  app.querySelectorAll(".ex-hide").forEach((c) => (c.onchange = () => {
    st.hideText = c.checked; save();
    c.closest(".ex-text").classList.toggle("hidden", c.checked);
  }));

  // ---------- аудирование: текст по предложениям ----------
  let playing = false;
  async function playText(btn) {
    if (playing) { playing = false; stopSpeaking(); return; }
    const s = ex.sections[+btn.dataset.si];
    playing = true;
    btn.textContent = "⏸ " + T("Стоп", "Stop");
    for (const line of sentencesOf(s.text)) {
      if (!playing || !btn.isConnected) break; // ушёл со страницы
      await speak(line);
      await new Promise((r) => setTimeout(r, 250));
    }
    playing = false;
    if (btn.isConnected) btn.textContent = "▶ " + T("Прослушать текст", "Play the text");
  }

  // ---------- проверка ----------
  function showResult(first) {
    let got = 0, wrong = 0, almost = 0;
    const bySec = ex.sections.map(() => ({ got: 0, max: 0 }));
    const mistakes = [];
    for (const x of items) {
      const r = grade(x.s, x.it, st.ans[x.k], st.noDia);
      got += r.got; bySec[x.si].got += r.got; bySec[x.si].max += r.max;
      if (r.state === "bad") wrong++;
      if (r.state === "almost") almost++;
      const row = app.querySelector(`[data-row="${x.k}"]`);
      row.classList.remove("ok", "almost", "bad");
      row.classList.add(r.state);
      row.querySelector(".ex-fb").innerHTML = r.state === "ok"
        ? (r.right && x.s.kind === "answer" ? `✓ ${esc(T("Образец:", "Model:"))} <b>${esc(r.right)}</b>` : "✓")
        : `${r.state === "almost" ? "≈ " + esc(T(`почти (${fmt(r.got)} из ${r.max})`, `almost (${fmt(r.got)} of ${r.max})`)) : "✗"} · ${esc(T("правильно:", "correct:"))} <b>${esc(r.right)}</b>`;
      row.querySelectorAll("input, select, button").forEach((el) => (el.disabled = true));
      if (r.state !== "ok") mistakes.push(`${x.si + 1}.${x.ii + 1} ${x.it.q} → ${r.right}`);
    }
    bySec.forEach((b, si) => { const el = app.querySelector(`[data-sec="${si}"]`); el.textContent = `${fmt(b.got)} / ${b.max}`; el.classList.add(b.got === b.max ? "full" : "part"); });
    const pct = Math.round((got / maxPts) * 100);
    const need = Math.ceil(ex.pass * maxPts);
    const passed = got >= need;
    const g = schoolGrade(pct);
    const box = app.querySelector(".ex-result");
    box.innerHTML = `<div class="card ex-res ${passed ? "pass" : ""}">
      <div class="ex-ring" style="--p:${pct}"><b>${pct}%</b><small>${fmt(got)} / ${maxPts}</small></div>
      <div class="ex-res-txt">
        <h2>${passed ? "🎉 " + esc(T("Тест сдан!", "Test passed!")) : esc(pct >= 75 ? T("Почти!", "Almost there!") : pct >= 40 ? T("Неплохо, но до зачёта далеко", "Not bad, but not a pass yet") : T("Есть над чем поработать", "Keep practising"))}</h2>
        <p>${passed ? esc(T(`Набрано ${fmt(got)} из ${maxPts} — это зачёт (нужно ${need}).`, `${fmt(got)} of ${maxPts} — passed (needed ${need}).`))
          : esc(T(`До зачёта не хватает ${fmt(need - got)} б. (нужно ${need} из ${maxPts}).`, `${fmt(need - got)} pt short of passing (need ${need} of ${maxPts}).`))}</p>
        <div class="ex-res-tags">
          <span class="grade-tag g${g.n}">${g.n} · ${g.sk}</span>
          <span>✓ ${items.length - wrong - almost}</span>${almost ? `<span>≈ ${almost}</span>` : ""}${wrong ? `<span>✗ ${wrong}</span>` : ""}
        </div>
      </div>
      <div class="ex-res-secs">${bySec.map((b, si) => `<a href="#" class="ex-res-sec" data-go="${si}"><span>${si + 1}</span><div class="ex-mini"><div style="width:${(b.got / b.max) * 100}%"></div></div><small>${fmt(b.got)}/${b.max}</small></a>`).join("")}</div>
      ${mistakes.length ? `<details class="ex-mist"><summary>${esc(T("Список ошибок (можно скопировать)", "Mistakes (copyable)"))}</summary><textarea readonly rows="6">${esc(mistakes.join("\n"))}</textarea></details>` : ""}
      <button class="btn primary wide ex-again">🔁 ${esc(T("Пройти заново", "Try again"))}</button>
    </div>`;
    box.querySelectorAll("[data-go]").forEach((a) => (a.onclick = (e) => { e.preventDefault(); document.getElementById("ex-sec-" + a.dataset.go).scrollIntoView({ behavior: "smooth", block: "start" }); }));
    box.querySelector(".ex-again").onclick = reset;
    app.querySelector(".ex-check").style.display = "none";
    app.querySelector(".ex-nodia").disabled = false;
    if (first) {
      // засчитываем как занятие: опыт, лучший результат, задания дня
      const xpBefore = store.xp;
      const res = store.finishSession("drill", "exam-" + id, { correct: Math.round(got), total: maxPts, mistakes: wrong + almost });
      ctx.celebrate({ ...res, pct }, xpBefore);
      ctx.checkQuests();
      if (!passed) vibrate();
      box.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  app.querySelector(".ex-check").onclick = () => {
    const left = items.filter((x) => !isAnswered(x)).length;
    if (left && !confirm(T(`Без ответа: ${left}. Всё равно проверить?`, `${left} unanswered. Check anyway?`))) {
      const first = items.find((x) => !isAnswered(x));
      app.querySelector(`[data-row="${first.k}"]`).scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    st.done = true; save();
    showResult(true);
  };
  function reset() {
    if (!confirm(T("Стереть все ответы?", "Clear all answers?"))) return;
    st = { ans: {}, noDia: st.noDia, hideText: st.hideText, done: false };
    save();
    screenExam(app, id, ctx);
    window.scrollTo(0, 0);
  }
  app.querySelector(".ex-reset").onclick = reset;
  if (st.done) showResult(false);
}
