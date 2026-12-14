// Synthetic transaction generator + logistic regression fraud model trained in the browser.
(function(){
  function rng(seed){ return function(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const FEATS = ["Unusual amount", "Late-night hour", "Foreign location", "New device", "Recent transactions", "Failed attempts", "High-risk category", "Card not present", "New account"];
  const HIGH = ["Electronics", "Gift cards", "Crypto"], COUNTRIES = ["UAE", "Singapore", "UK", "USA", "Nigeria"];
  const CATS = ["Grocery", "Fuel", "Dining", "Travel", "Shopping", "Electronics", "Gift cards", "Crypto"];
  const W_LEGIT = { Grocery: .28, Fuel: .14, Dining: .2, Travel: .1, Shopping: .14, Electronics: .08, "Gift cards": .03, Crypto: .03 };
  const W_FRAUD = { Electronics: .24, "Gift cards": .16, Crypto: .12, Shopping: .16, Travel: .1, Dining: .08, Grocery: .08, Fuel: .06 };
  const normal = R => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R());
  const pickW = (R, w) => { let r = R(), s = 0; for (const k in w){ s += w[k]; if (r <= s) return k; } return Object.keys(w)[0]; };

  function gen(R, fraud){
    const avg = Math.round(500 + R() * 7500), ratio = Math.min(Math.exp(normal(R) * (fraud ? 1.0 : 0.7) + (fraud ? 0.9 : 0)), 15);
    const foreign = R() < (fraud ? 0.3 : 0.06);
    return { fraud, avg, amount: Math.max(10, Math.round(avg * Math.max(ratio, 0.05))),
      hour: fraud ? (R() < 0.35 ? Math.floor(R() * 6) : Math.floor(R() * 24)) : (R() < 0.09 ? Math.floor(R() * 6) : 7 + Math.floor(R() * 17)),
      foreign, country: foreign ? COUNTRIES[Math.floor(R() * COUNTRIES.length)] : "India",
      newDevice: R() < (fraud ? 0.45 : 0.1), cnp: R() < (fraud ? 0.75 : 0.6), newAccount: R() < (fraud ? 0.2 : 0.06),
      velocity: fraud ? (R() < 0.4 ? Math.floor(R() * 2) : 1 + Math.floor(R() * 6)) : (R() < 0.06 ? 2 + Math.floor(R() * 4) : Math.floor(R() * R() * 3)), failed: fraud ? (R() < 0.3 ? 1 + Math.floor(R() * 4) : 0) : (R() < 0.06 ? 1 : 0),
      category: pickW(R, fraud ? W_FRAUD : W_LEGIT) };
  }
  const features = t => [Math.min(Math.abs(Math.log(t.amount / t.avg)), 4), t.hour < 6 ? 1 : 0, t.foreign ? 1 : 0, t.newDevice ? 1 : 0,
    Math.min(t.velocity, 10), Math.min(t.failed, 5), HIGH.includes(t.category) ? 1 : 0, t.cnp ? 1 : 0, t.newAccount ? 1 : 0];
  function reasonText(i, t){
    const r = t.amount / t.avg;
    return [r >= 1 ? "Amount is " + r.toFixed(1) + "× the customer's usual spend" : "Amount is far below the customer's usual spend", "Made late at night (" + String(t.hour).padStart(2, "0") + ":00)",
      "Made from a foreign location (" + t.country + ")", "First time on this device", t.velocity + " transactions in the last hour", t.failed + " recent failed attempt" + (t.failed === 1 ? "" : "s"),
      t.category + " is a high-risk category", "Card not present (online)", "Account is less than 30 days old"][i];
  }

  // ---- train on 4,000 synthetic transactions (6% fraud), hold out 30% for testing ----
  const R = rng(7), data = [];
  for (let i = 0; i < 4000; i++) data.push(gen(R, R() < 0.06));
  const split = Math.floor(data.length * 0.7), train = data.slice(0, split), test = data.slice(split), d = FEATS.length;
  const X = train.map(features), mu = [], sd = [];
  for (let j = 0; j < d; j++){ const col = X.map(r => r[j]), m = col.reduce((s, v) => s + v, 0) / col.length;
    mu.push(m); sd.push(Math.sqrt(col.reduce((s, v) => s + (v - m) * (v - m), 0) / col.length) || 1); }
  const z = f => f.map((v, j) => (v - mu[j]) / sd[j]), sig = x => 1 / (1 + Math.exp(-x));
  const Z = X.map(z), y = train.map(t => t.fraud ? 1 : 0);
  let w = Array(d).fill(0), b = 0; const POS_WEIGHT = 6, LR = 0.5, L2 = 0.001;
  for (let e = 0; e < 500; e++){
    const gw = Array(d).fill(0); let gb = 0;
    Z.forEach((row, i) => { const p = sig(row.reduce((s, v, j) => s + v * w[j], b)), err = (p - y[i]) * (y[i] ? POS_WEIGHT : 1); row.forEach((v, j) => gw[j] += err * v); gb += err; });
    w = w.map((v, j) => v - LR * (gw[j] / Z.length + L2 * v)); b -= LR * gb / Z.length;
  }
  function predict(t){
    const zz = z(features(t)), p = sig(zz.reduce((s, v, j) => s + v * w[j], b));
    const contrib = zz.map((v, j) => ({ i: j, c: v * w[j] })).sort((a, c) => c.c - a.c);
    return { p, contrib, reasons: contrib.filter(x => x.c > 0.25).slice(0, 3).map(x => reasonText(x.i, t)) };
  }
  const scored = test.map(t => ({ t, p: predict(t).p }));
  function metrics(th){
    let tp = 0, fp = 0, fn = 0, tn = 0, vTp = 0, vFn = 0, vFp = 0;
    scored.forEach(({ t, p }) => { const flag = p >= th;
      if (flag && t.fraud){ tp++; vTp += t.amount; } else if (flag){ fp++; vFp += t.amount; } else if (t.fraud){ fn++; vFn += t.amount; } else tn++; });
    const precision = tp + fp ? tp / (tp + fp) : 0, recall = tp + fn ? tp / (tp + fn) : 0;
    return { tp, fp, fn, tn, precision, recall, f1: precision + recall ? 2 * precision * recall / (precision + recall) : 0, vTp, vFn, vFp };
  }
  function auc(){ // probability a random fraud outscores a random legit transaction
    const f = scored.filter(s => s.t.fraud).map(s => s.p), l = scored.filter(s => !s.t.fraud).map(s => s.p); let win = 0;
    f.forEach(a => l.forEach(c => { win += a > c ? 1 : a === c ? 0.5 : 0; })); return win / (f.length * l.length);
  }
  window.Model = { FEATS, CATS, COUNTRIES, HIGH, gen, features, predict, metrics, auc, coefs: w.slice(), scored, trainSize: train.length, testSize: test.length };
})();
