(function(){
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const svg = (tag, a, text) => { const n = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in a) n.setAttribute(k, a[k]); if (text !== undefined) n.textContent = text; return n; };
  const inr = n => n >= 1e7 ? "₹" + (n / 1e7).toFixed(2) + " Cr" : n >= 1e5 ? "₹" + (n / 1e5).toFixed(2) + " L" : "₹" + Math.round(n).toLocaleString("en-IN");
  const decide = p => p >= 0.8 ? "Block" : p >= 0.4 ? "Review" : "Approve";
  const col = p => p >= 0.8 ? "#c0332b" : p >= 0.4 ? "#d98a00" : "#1f7a4d";
  const rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)];
  const S = { running: true, rate: 0.08, rows: [], queue: [], n: 0, approve: 0, review: 0, block: 0, held: 0, fraud: 0, caught: 0, rFraud: 0, rLegit: 0 };

  function meter(p){ const m = el("div", "meter"), i = el("i"); i.style.width = Math.round(p * 100) + "%"; i.style.background = col(p); m.appendChild(i); return m; }

  // ---- live monitor ----
  function newTxn(fraud){
    const t = Model.gen(Math.random, fraud === undefined ? Math.random() < S.rate : fraud);
    t.id = "TX-" + (10000 + rnd(89999)); t.time = String(t.hour).padStart(2, "0") + ":" + String(rnd(60)).padStart(2, "0"); return t;
  }
  function process(t){
    const r = Model.predict(t); t.p = r.p; t.reasons = r.reasons; t.decision = decide(r.p);
    S.n++; S[t.decision.toLowerCase()]++; if (t.decision !== "Approve") S.held += t.amount;
    if (t.fraud){ S.fraud++; if (t.decision !== "Approve") S.caught++; }
    S.rows.unshift(t); S.rows = S.rows.slice(0, 12);
    if (t.decision === "Review"){ S.queue.unshift(t); S.queue = S.queue.slice(0, 6); }
    renderLive();
  }
  function renderLive(){
    const k = $("kpis"); k.replaceChildren();
    [["Processed", S.n], ["Approved", S.n ? Math.round(S.approve / S.n * 100) + "%" : "0%"], ["In review", S.review], ["Blocked", S.block], ["Amount held", inr(S.held)],
     ["Simulated fraud caught", S.fraud ? S.caught + " of " + S.fraud : "none yet"]].forEach(([l, v]) => { const c = el("div", "kpi"); c.appendChild(el("span", "", l)); c.appendChild(el("b", "", String(v))); k.appendChild(c); });
    const t = $("stream"); t.replaceChildren();
    const h = el("thead"), hr = el("tr"); ["Time", "Transaction", "Amount", "Category", "Location", "Risk", "Decision", "Why"].forEach((x, i) => hr.appendChild(el("th", i === 2 ? "n" : "", x))); h.appendChild(hr); t.appendChild(h);
    const b = el("tbody");
    if (!S.rows.length){ const r = el("tr"), c = el("td", "muted", "Waiting for transactions…"); c.colSpan = 8; r.appendChild(c); b.appendChild(r); }
    S.rows.forEach(x => { const r = el("tr"); r.appendChild(el("td", "", x.time)); r.appendChild(el("td", "mono", x.id)); r.appendChild(el("td", "n", inr(x.amount))); r.appendChild(el("td", "", x.category)); r.appendChild(el("td", "", x.country));
      const sc = el("td"), d = el("div", "score"); d.appendChild(meter(x.p)); d.appendChild(el("b", "", String(Math.round(x.p * 100)))); sc.appendChild(d); r.appendChild(sc);
      const dc = el("td"); dc.appendChild(el("span", "pill " + x.decision, x.decision)); r.appendChild(dc); r.appendChild(el("td", "why", x.reasons.join("; ") || "No unusual signals")); b.appendChild(r); });
    t.appendChild(b);
    const q = $("queue"); q.replaceChildren();
    if (!S.queue.length) q.appendChild(el("p", "muted", "No transactions waiting for review."));
    S.queue.forEach(x => { const d = el("div", "q"), tp = el("div", "top2"); tp.appendChild(el("span", "", x.id)); tp.appendChild(el("span", "", inr(x.amount))); d.appendChild(tp);
      d.appendChild(el("p", "", x.category + ", " + x.country + ". " + (x.reasons[0] || "Moderate risk score")));
      [["Confirm fraud", "rFraud"], ["Legitimate", "rLegit"]].forEach(([lab, key]) => { const bt = el("button", "btn", lab); bt.type = "button"; bt.addEventListener("click", () => { S[key]++; S.queue = S.queue.filter(y => y !== x); renderLive(); }); d.appendChild(bt); });
      q.appendChild(d); });
    $("resolved").textContent = "Analyst decisions: " + S.rFraud + " confirmed fraud, " + S.rLegit + " legitimate.";
  }
  function burst(make, count){ for (let i = 0; i < count; i++) setTimeout(() => process(make(i)), i * 450); }
  $("sc-test").addEventListener("click", () => burst(i => { const t = newTxn(true); Object.assign(t, { amount: Math.max(49, Math.round(t.avg * (0.15 + Math.random() * 0.15))), velocity: 6 + i, failed: 2 + i % 3, cnp: true, newDevice: true, category: "Gift cards" }); return t; }, 5));
  $("sc-ato").addEventListener("click", () => burst(() => { const t = newTxn(true); Object.assign(t, { amount: Math.round(t.avg * (5 + Math.random() * 4)), newDevice: true, foreign: true, country: pick(Model.COUNTRIES), hour: 1 + rnd(3), category: pick(["Electronics", "Crypto"]), cnp: true, failed: 1 + rnd(3) }); t.time = String(t.hour).padStart(2, "0") + ":" + String(rnd(60)).padStart(2, "0"); return t; }, 3));
  $("toggle").addEventListener("click", () => { S.running = !S.running; $("toggle").textContent = S.running ? "Pause" : "Resume"; });
  $("rate").addEventListener("input", e => { S.rate = e.target.value / 100; $("rateval").textContent = e.target.value + "%"; });
  setInterval(() => { if (S.running) process(newTxn()); }, 1200);
  for (let i = 0; i < 6; i++) process(newTxn(false));

  // ---- check a transaction ----
  ["India"].concat(Model.COUNTRIES).forEach(c => $("f-country").appendChild(el("option", "", c)));
  Model.CATS.forEach(c => $("f-cat").appendChild(el("option", "", c)));
  function preset(v){ const set = { "f-amount": v.amount, "f-avg": v.avg, "f-hour": v.hour, "f-country": v.country, "f-cat": v.category, "f-vel": v.velocity, "f-fail": v.failed };
    for (const k in set) $(k).value = set[k]; $("f-dev").checked = v.newDevice; $("f-cnp").checked = v.cnp; $("f-acc").checked = v.newAccount; runCheck(); }
  $("p-ok").addEventListener("click", () => preset({ amount: 3200, avg: 3000, hour: 14, country: "India", category: "Grocery", velocity: 0, failed: 0, newDevice: false, cnp: false, newAccount: false }));
  $("p-bad").addEventListener("click", () => preset({ amount: 21000, avg: 3000, hour: 2, country: "Nigeria", category: "Gift cards", velocity: 5, failed: 3, newDevice: true, cnp: true, newAccount: true }));
  function runCheck(){
    const num = id => parseFloat($(id).value), res = $("result"); res.replaceChildren();
    const t = { amount: num("f-amount"), avg: num("f-avg"), hour: num("f-hour"), velocity: num("f-vel") || 0, failed: num("f-fail") || 0, country: $("f-country").value, category: $("f-cat").value,
      newDevice: $("f-dev").checked, cnp: $("f-cnp").checked, newAccount: $("f-acc").checked }; t.foreign = t.country !== "India";
    if (!(t.amount > 0) || !(t.avg > 0) || !(t.hour >= 0 && t.hour <= 23)){ res.appendChild(el("p", "muted", "Enter a positive amount and usual spend, and an hour between 0 and 23.")); return; }
    const r = Model.predict(t), d = decide(r.p);
    res.appendChild(el("div", "big", String(Math.round(r.p * 100)))); res.appendChild(el("p", "small", "risk score out of 100"));
    res.appendChild(meter(r.p)); const pl = el("p"); pl.appendChild(el("span", "pill " + d, d === "Approve" ? "Approve" : d === "Review" ? "Send to review" : "Block")); res.appendChild(pl);
    res.appendChild(el("h2", "", "Why")); res.appendChild(el("p", "muted", r.reasons.length ? r.reasons.join(". ") + "." : "No unusual signals found."));
    const max = Math.max(...r.contrib.map(x => Math.abs(x.c)), 0.1);
    r.contrib.slice(0, 4).concat(r.contrib.slice(-2)).forEach(x => { const row = el("div", "row"); row.appendChild(el("span", "", Model.FEATS[x.i]));
      const m = el("div", "meter"), i = el("i"); i.style.width = (Math.abs(x.c) / max * 100) + "%"; i.style.background = x.c > 0 ? "#c0332b" : "#1f7a4d"; m.appendChild(i); row.appendChild(m);
      row.appendChild(el("b", "", (x.c > 0 ? "+" : "") + x.c.toFixed(1))); res.appendChild(row); });
  }
  $("run").addEventListener("click", runCheck);

  // ---- model performance ----
  function renderPerf(){
    const th = $("th").value / 100; $("thval").textContent = $("th").value; const m = Model.metrics(th);
    const pk = $("pkpis"); pk.replaceChildren();
    [["ROC AUC", Model.auc().toFixed(3)], ["Precision", (m.precision * 100).toFixed(0) + "%"], ["Recall", (m.recall * 100).toFixed(0) + "%"], ["F1 score", m.f1.toFixed(2)]]
      .forEach(([l, v]) => { const c = el("div", "kpi"); c.appendChild(el("span", "", l)); c.appendChild(el("b", "", v)); pk.appendChild(c); });
    $("perfinfo").textContent = "Trained on " + Model.trainSize.toLocaleString("en-IN") + " synthetic transactions and tested on " + Model.testSize.toLocaleString("en-IN") + " unseen ones. Precision is how many flagged transactions were really fraud. Recall is how much fraud was caught.";
    const cm = $("cm"); cm.className = "cm"; cm.replaceChildren();
    const rows = [["", "Flagged", "Not flagged"], ["Actually fraud", [m.tp, "tp"], [m.fn, "fn"]], ["Actually legitimate", [m.fp, "fp"], [m.tn, "tn"]]];
    rows.forEach((r, ri) => { const tr = el("tr"); r.forEach((c, ci) => { const isH = ri === 0 || ci === 0, td = el(isH ? "th" : "td", Array.isArray(c) ? c[1] : "", Array.isArray(c) ? String(c[0]) : c); tr.appendChild(td); }); cm.appendChild(tr); });
    $("money").textContent = "Fraud stopped: " + inr(m.vTp) + ". Fraud missed: " + inr(m.vFn) + ". Good transactions flagged: " + inr(m.vFp) + " (customers who may be annoyed).";
    hist(th);
  }
  function hist(th){
    const box = $("hist"); box.replaceChildren(); const W = 560, H = 230, L = 10, B = 24, bins = 20, lg = Array(bins).fill(0), fr = Array(bins).fill(0);
    Model.scored.forEach(s => { const i = Math.min(bins - 1, Math.floor(s.p * bins)); (s.t.fraud ? fr : lg)[i]++; });
    const nl = lg.reduce((a, b) => a + b, 0), nf = fr.reduce((a, b) => a + b, 0), max = Math.max(...lg.map(v => v / nl), ...fr.map(v => v / nf)) * 1.1;
    const bw = (W - L) / bins, s = svg("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Score distribution for legitimate and fraudulent transactions" });
    for (let i = 0; i < bins; i++){ [[lg[i] / nl, "#6aa58f", 0], [fr[i] / nf, "#c0332b", 0.5]].forEach(([v, c, o]) => { const h = (H - B) * v / max;
      s.appendChild(svg("rect", { x: L + i * bw + o * bw * 0.5 + 1, y: H - B - h, width: bw * 0.5 - 1, height: h, fill: c })); }); }
    [0, 0.5, 1].forEach(v => s.appendChild(svg("text", { x: L + v * (W - L), y: H - 6, "text-anchor": v === 0 ? "start" : v === 1 ? "end" : "middle" }, String(Math.round(v * 100)))));
    s.appendChild(svg("line", { x1: L + th * (W - L), x2: L + th * (W - L), y1: 0, y2: H - B, stroke: "#1a2420", "stroke-dasharray": "5 4", "stroke-width": 2 }));
    box.appendChild(s);
  }
  function renderImp(){
    const box = $("imp"); box.replaceChildren(); const items = Model.FEATS.map((f, i) => [f, Model.coefs[i]]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])), max = Math.abs(items[0][1]);
    items.forEach(([f, c]) => { const row = el("div", "row"); row.appendChild(el("span", "", f)); const m = el("div", "meter"), i = el("i"); i.style.width = (Math.abs(c) / max * 100) + "%"; i.style.background = c > 0 ? "#c0332b" : "#1f7a4d"; m.appendChild(i); row.appendChild(m); row.appendChild(el("b", "", (c > 0 ? "+" : "") + c.toFixed(2))); box.appendChild(row); });
  }
  $("th").addEventListener("input", renderPerf); renderPerf(); renderImp(); runCheck();

  document.querySelectorAll(".tabs button").forEach(b => b.addEventListener("click", () => {
    document.querySelectorAll(".tabs button").forEach(x => x.setAttribute("aria-selected", String(x === b)));
    document.querySelectorAll(".tab").forEach(t => t.hidden = t.id !== "tab-" + b.dataset.tab);
  }));
})();
