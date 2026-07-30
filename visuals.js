/* =========================================================================
   visuals.js — interactive, theme-aware visualisations for course modules.

   Consumed by module.js.  A module declares which visuals it wants:

       visuals: ["neuron", "forward", "activations", "loss", "backprop"]

   Every number rendered is computed live in the browser — the animations are
   driven by the same equations shown beside them.  The two backprop
   implementations here (the `backprop` animation and the `trainlab` network)
   were validated against central-difference numerical gradients; worst
   relative error stays below 1e-7.

   Public API:  window.COURSE_VISUALS.mount(containerEl, ["id", ...], opts)
                window.COURSE_VISUALS.topics / .topic(id) / .pageFor(panelId)
   ========================================================================= */
(function () {
  "use strict";

  /* ---------------------------------------------------------------- theme */
  function hex2rgb(h) {
    h = (h || "").trim();
    if (h[0] === "#") h = h.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (isNaN(n)) return [100, 116, 139];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mix(a, b, t) {
    var A = hex2rgb(a), B = hex2rgb(b);
    return "rgb(" + Math.round(A[0] + (B[0] - A[0]) * t) + "," +
      Math.round(A[1] + (B[1] - A[1]) * t) + "," +
      Math.round(A[2] + (B[2] - A[2]) * t) + ")";
  }
  function rgba(h, a) { var c = hex2rgb(h); return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }

  function pal() {
    var cs = getComputedStyle(document.documentElement);
    var g = function (n) { return (cs.getPropertyValue(n) || "").trim(); };
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    return {
      dark: dark,
      bg: dark ? "#0f1626" : "#f8fafc",
      line: g("--border") || (dark ? "#27324b" : "#e2e8f0"),
      txt: g("--text") || (dark ? "#e6eaf2" : "#0f172a"),
      dim: g("--muted") || (dark ? "#9aa7bd" : "#556274"),
      dim2: dark ? "#6b7a94" : "#94a3b8",
      acc: g("--accent") || (dark ? "#60a5fa" : "#2563eb"),
      pos: dark ? "#60a5fa" : "#2563eb",
      neg: dark ? "#f472b6" : "#db2777",
      warn: dark ? "#fbbf24" : "#d97706",
      hot: dark ? "#f87171" : "#dc2626",
      ok: dark ? "#34d399" : "#16a34a",
      vio: dark ? "#a78bfa" : "#7c3aed",
      onAcc: dark ? "#0a0e1a" : "#ffffff"
    };
  }

  /* --------------------------------------------------------------- canvas */
  var redraws = [];
  function setup(cv, h) {
    var o = { cv: cv, h: h, ctx: null, w: 0 };
    o.fit = function () {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.max(cv.clientWidth || 560, 240);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      cv.style.height = h + "px";
      o.ctx = cv.getContext("2d");
      o.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      o.w = w;
    };
    o.fit();
    return o;
  }
  function clear(o) { o.ctx.clearRect(0, 0, o.w, o.h); }
  function txt(ctx, s, x, y, col, size, align, weight) {
    ctx.fillStyle = col;
    ctx.font = (weight || "400") + " " + (size || 12) + "px 'SFMono-Regular',Consolas,Menlo,monospace";
    ctx.textAlign = align || "left";
    ctx.textBaseline = "middle";
    ctx.fillText(s, x, y);
  }
  /* draw text, shrinking the font (and finally clipping) until it fits maxW */
  function fitText(ctx, s, x, y, maxW, col, size, align, weight) {
    var sz = size || 12;
    ctx.font = (weight || "400") + " " + sz + "px 'SFMono-Regular',Consolas,Menlo,monospace";
    while (sz > 7.5 && ctx.measureText(s).width > maxW) {
      sz -= 0.5;
      ctx.font = (weight || "400") + " " + sz + "px 'SFMono-Regular',Consolas,Menlo,monospace";
    }
    if (ctx.measureText(s).width > maxW) {
      while (s.length > 4 && ctx.measureText(s + "…").width > maxW) s = s.slice(0, -1);
      s += "…";
    }
    ctx.fillStyle = col;
    ctx.textAlign = align || "left";
    ctx.textBaseline = "middle";
    ctx.fillText(s, x, y);
    return sz;
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  var f2 = function (v) { return (v < 0 ? "" : " ") + v.toFixed(2); };
  var f3 = function (v) { return (v < 0 ? "" : " ") + v.toFixed(3); };

  /* Lay a dot product out as a narrow column — one term per line — so it always
     fits the fixed-width panel instead of running off the right edge.          */
  function n6(v) { return (v < 0 ? "" : " ") + v.toFixed(2); }
  function dotLines(pairs, label, bias, total) {
    var out = [];
    pairs.forEach(function (p, i) {
      out.push((i ? "  + " : "    ") + "(" + n6(p[0]) + ")(" + n6(p[1]) + ") = " + (p[0] * p[1] < 0 ? "" : " ") + (p[0] * p[1]).toFixed(3));
    });
    if (bias !== undefined && bias !== null) {
      out.push("  +  bias         = " + (bias < 0 ? "" : " ") + bias.toFixed(3));
    }
    out.push("    ──────────────────────────");
    out.push("    " + (label || "Σ") + " = " + (total < 0 ? "" : " ") + total.toFixed(4));
    return out.join("\n");
  }
  function typeset(el) {
    if (window.MathJax && window.MathJax.typesetPromise) {
      window.MathJax.typesetPromise([el]).catch(function () {});
    }
  }

  /* ----------------------------------------------------------------- math */
  var sigmoid = function (z) { return 1 / (1 + Math.exp(-z)); };
  var dsigmoid = function (z) { var s = sigmoid(z); return s * (1 - s); };
  var tanh = Math.tanh;
  var dtanh = function (z) { var t = Math.tanh(z); return 1 - t * t; };
  var relu = function (z) { return z > 0 ? z : 0; };
  var drelu = function (z) { return z > 0 ? 1 : 0; };
  function randn() {
    var u = 0, v = 0;
    while (!u) u = Math.random();
    while (!v) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  function actColor(P, a) {
    a = Math.max(0, Math.min(1, a));
    return mix(P.bg, P.acc, a);
  }
  function actText(P, a) { return a > 0.5 ? P.onAcc : P.txt; }
  function wColor(P, w, alpha) {
    var m = Math.min(1, Math.abs(w) / 1.6);
    return rgba(w >= 0 ? P.pos : P.neg, (0.16 + 0.72 * m) * (alpha === undefined ? 1 : alpha));
  }

  /* ------------------------------------------------------------- registry */
  var REG = {};

  /* ══════════════════════════════════════════════════ 1 · SINGLE NEURON */
  REG.neuron = {
    title: "The artificial neuron — dot product, offset, squash",
    blurb: "Drag the inputs and weights. Every stage of the computation updates live, and the panel prints the arithmetic term by term.",
    html:
      '<div class="viz-grid">' +
      '  <div class="viz-stage"><canvas data-c="neuron" data-h="285"></canvas>' +
      '    <div class="viz-ctrls" data-el="ctrls"></div>' +
      '    <div class="viz-legend"><span><i data-sw="pos"></i>positive weight</span>' +
      '      <span><i data-sw="neg"></i>negative weight</span><span>edge width &prop; |w|</span></div>' +
      '  </div>' +
      '  <div class="viz-panel"><h5>Live computation</h5><pre data-el="math"></pre></div>' +
      "</div>",
    math:
      '<p>A neuron is an affine map followed by a squash. Written out:</p>' +
      '<p class="formula">\\( z=\\sum_{i=1}^{n} w_i x_i + b = \\mathbf{w}^\\top\\mathbf{x}+b, \\qquad a=\\sigma(z)=\\dfrac{1}{1+e^{-z}} \\)</p>' +
      '<p>Without \\(b\\) the decision boundary \\(\\mathbf{w}^\\top\\mathbf{x}=0\\) is forced through the origin. The bias translates the hyperplane; geometrically \\(\\mathbf{w}\\) is its normal vector and \\(-b/\\lVert\\mathbf{w}\\rVert\\) its signed distance from the origin.</p>' +
      '<p>Stack \\(m\\) such neurons reading the same \\(\\mathbf{x}\\in\\mathbb{R}^n\\), put each weight vector in a row of \\(W\\in\\mathbb{R}^{m\\times n}\\), and the whole layer is one line:</p>' +
      '<p class="formula">\\( \\mathbf{z}=W\\mathbf{x}+\\mathbf{b}, \\qquad \\mathbf{a}=\\sigma(\\mathbf{z}) \\quad(\\sigma\\ \\text{elementwise}) \\)</p>' +
      '<p><strong>Shape discipline.</strong> If \\(\\mathbf{x}\\) is \\(n\\times1\\) and \\(W\\) is \\(m\\times n\\), then \\(W\\mathbf{x}\\) is \\(m\\times1\\) and \\(\\mathbf{b}\\) must be \\(m\\times1\\). Most implementation bugs are shape bugs — write the shapes above every line as you code.</p>',

    build: function (root) {
      var cv = root.querySelector('[data-c="neuron"]');
      var o = setup(cv, 285);
      var st = { x: [0.8, -0.4, 1.2], w: [1.1, 0.5, -0.7], b: 0.3 };
      var box = root.querySelector('[data-el="ctrls"]');
      var mathEl = root.querySelector('[data-el="math"]');

      function mkSlider(label, val, cb) {
        var l = document.createElement("label");
        l.className = "viz-sl";
        var s = document.createElement("span"); s.textContent = label;
        var b = document.createElement("b"); b.textContent = val.toFixed(2);
        var i = document.createElement("input");
        i.type = "range"; i.min = -2; i.max = 2; i.step = 0.05; i.value = val;
        i.oninput = function () { var v = +i.value; b.textContent = v.toFixed(2); cb(v); draw(); };
        s.appendChild(b); l.appendChild(s); l.appendChild(i); box.appendChild(l);
      }
      ["x₁", "x₂", "x₃"].forEach(function (n, i) { mkSlider(n, st.x[i], function (v) { st.x[i] = v; }); });
      ["w₁", "w₂", "w₃"].forEach(function (n, i) { mkSlider(n, st.w[i], function (v) { st.w[i] = v; }); });
      mkSlider("b", st.b, function (v) { st.b = v; });

      function draw() {
        var P = pal();
        o.fit(); clear(o);
        var ctx = o.ctx, W = o.w, H = o.h;
        var xL = 50, nX = W * 0.42, zX = W * 0.63, aX = W * 0.85;
        var ys = [H * 0.20, H * 0.5, H * 0.80];
        var dot = 0, i;
        for (i = 0; i < 3; i++) dot += st.w[i] * st.x[i];
        var z = dot + st.b, a = sigmoid(z);

        for (i = 0; i < 3; i++) {
          ctx.beginPath(); ctx.moveTo(xL + 19, ys[i]); ctx.lineTo(nX - 26, H * 0.5);
          ctx.strokeStyle = wColor(P, st.w[i]);
          ctx.lineWidth = 1 + Math.min(5, Math.abs(st.w[i]) * 2.6); ctx.stroke();
          txt(ctx, "w" + (i + 1) + "=" + f2(st.w[i]), (xL + 19 + nX - 26) / 2, (ys[i] + H * 0.5) / 2 - 11,
            st.w[i] >= 0 ? P.pos : P.neg, 10.5, "center", "700");
        }
        for (i = 0; i < 3; i++) {
          ctx.beginPath(); ctx.arc(xL, ys[i], 18, 0, 7);
          ctx.fillStyle = P.bg; ctx.fill();
          ctx.strokeStyle = P.acc; ctx.lineWidth = 1.6; ctx.stroke();
          txt(ctx, f2(st.x[i]), xL, ys[i], P.txt, 11, "center", "700");
          txt(ctx, "x" + (i + 1), xL - 29, ys[i], P.dim2, 11, "center");
        }
        ctx.beginPath(); ctx.arc(nX, H * 0.5, 29, 0, 7);
        ctx.fillStyle = P.bg; ctx.fill();
        ctx.strokeStyle = P.warn; ctx.lineWidth = 2; ctx.stroke();
        txt(ctx, "Σ", nX - 9, H * 0.5, P.warn, 20, "center", "700");
        txt(ctx, "+b", nX + 13, H * 0.5 + 2, P.dim, 11, "center");
        txt(ctx, "b = " + f2(st.b), nX, H * 0.5 + 46, P.warn, 11, "center");

        ctx.beginPath(); ctx.moveTo(nX + 29, H * 0.5); ctx.lineTo(zX - 32, H * 0.5);
        ctx.strokeStyle = P.dim2; ctx.lineWidth = 1.5; ctx.stroke();
        txt(ctx, "z = " + f3(z), (nX + zX) / 2, H * 0.5 - 14, P.txt, 11.5, "center", "700");

        rr(ctx, zX - 32, H * 0.5 - 32, 64, 64, 10);
        ctx.fillStyle = P.bg; ctx.fill();
        ctx.strokeStyle = P.acc; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.save(); ctx.beginPath(); rr(ctx, zX - 32, H * 0.5 - 32, 64, 64, 10); ctx.clip();
        ctx.beginPath();
        for (var px = 0; px <= 60; px++) {
          var zz = (px / 60) * 12 - 6, yy = H * 0.5 + 26 - sigmoid(zz) * 52;
          px ? ctx.lineTo(zX - 30 + px, yy) : ctx.moveTo(zX - 30 + px, yy);
        }
        ctx.strokeStyle = P.acc; ctx.lineWidth = 2; ctx.stroke();
        var mz = Math.max(-6, Math.min(6, z));
        ctx.beginPath(); ctx.arc(zX - 30 + (mz + 6) / 12 * 60, H * 0.5 + 26 - a * 52, 3.6, 0, 7);
        ctx.fillStyle = P.warn; ctx.fill(); ctx.restore();
        txt(ctx, "σ", zX, H * 0.5 - 45, P.acc, 13, "center", "700");

        ctx.beginPath(); ctx.moveTo(zX + 32, H * 0.5); ctx.lineTo(aX - 22, H * 0.5);
        ctx.strokeStyle = P.dim2; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.beginPath(); ctx.arc(aX, H * 0.5, 22, 0, 7);
        ctx.fillStyle = actColor(P, a); ctx.fill();
        ctx.strokeStyle = P.acc; ctx.lineWidth = 2; ctx.stroke();
        txt(ctx, a.toFixed(2), aX, H * 0.5, actText(P, a), 12, "center", "700");
        txt(ctx, "a = σ(z)", aX, H * 0.5 + 38, P.acc, 11, "center", "700");

        var s = "";
        s += "x  = [" + st.x.map(f2).join(", ") + "]\n";
        s += "w  = [" + st.w.map(f2).join(", ") + "]\n";
        s += "b  = " + f2(st.b) + "\n\n";
        s += "wᵀx = Σ wᵢxᵢ\n";
        s += dotLines(st.w.map(function (w, i) { return [w, st.x[i]]; }), "wᵀx", null, dot) + "\n\n";
        s += "z   = wᵀx + b\n    = " + dot.toFixed(4) + " + " + st.b.toFixed(2) + " = " + z.toFixed(4) + "\n";
        s += "a   = σ(" + z.toFixed(4) + ") = " + a.toFixed(4) + "\n\n";
        s += "σ'(z) = a(1-a) = " + (a * (1 - a)).toFixed(4) + "\n";
        s += (z >= 0 ? "→ fires  (z ≥ 0, a ≥ 0.5)" : "→ suppressed  (z < 0, a < 0.5)");
        mathEl.textContent = s;
      }
      return draw;
    }
  };

  /* ══════════════════════════════════════════════════ 2 · FORWARD PASS */
  REG.forward = {
    title: "Forward propagation — animated, with the matrix arithmetic",
    blurb: "Press play: the signal enters at the left and each layer is computed from the one before. The panel prints the exact arithmetic for the highlighted layer, using the network's real numbers.",
    html:
      '<div class="viz-grid">' +
      '  <div class="viz-stage"><canvas data-c="fwd" data-h="370"></canvas>' +
      '    <div class="viz-ctrls">' +
      '      <button class="viz-btn prim" data-el="play">▶ Animate forward pass</button>' +
      '      <button class="viz-btn" data-el="step">Step one layer</button>' +
      '      <button class="viz-btn" data-el="rand">↻ New random input</button>' +
      '      <label class="viz-sl"><span>speed <b data-el="spdv">1.00×</b></span>' +
      '        <input type="range" data-el="spd" min="0.25" max="3" step="0.25" value="1"></label>' +
      '    </div>' +
      '    <div class="viz-status" data-el="status"></div>' +
      '    <div class="viz-legend"><span><i data-sw="acc"></i>high activation</span>' +
      '      <span><i data-sw="pos"></i>w &gt; 0</span><span><i data-sw="neg"></i>w &lt; 0</span></div>' +
      '  </div>' +
      '  <div class="viz-panel"><h5>Layer arithmetic</h5><pre data-el="math"></pre></div>' +
      "</div>",
    math:
      '<p>Let \\(L\\) be the number of layers and \\(\\mathbf{a}^{(0)}=\\mathbf{x}\\). For \\(\\ell=1,\\dots,L\\):</p>' +
      '<p class="formula">\\( \\mathbf{z}^{(\\ell)}=W^{(\\ell)}\\mathbf{a}^{(\\ell-1)}+\\mathbf{b}^{(\\ell)}, \\qquad \\mathbf{a}^{(\\ell)}=\\sigma^{(\\ell)}\\!\\left(\\mathbf{z}^{(\\ell)}\\right) \\)</p>' +
      '<p>The prediction is \\(\\hat{\\mathbf{y}}=\\mathbf{a}^{(L)}\\). Unrolled, a three-layer network is a single nested function:</p>' +
      '<p class="formula">\\( \\hat{\\mathbf{y}}=\\sigma^{(3)}\\!\\Big(W^{(3)}\\sigma^{(2)}\\big(W^{(2)}\\sigma^{(1)}(W^{(1)}\\mathbf{x}+\\mathbf{b}^{(1)})+\\mathbf{b}^{(2)}\\big)+\\mathbf{b}^{(3)}\\Big) \\)</p>' +
      '<p><strong>Why the nonlinearity is load-bearing.</strong> Set every \\(\\sigma\\) to the identity and the whole thing collapses to \\(\\tilde W\\mathbf{x}+\\tilde{\\mathbf{b}}\\) — a hundred linear layers have the power of one. Depth buys nothing without a nonlinear \\(\\sigma\\).</p>' +
      '<p><strong>Batching.</strong> Stack \\(N\\) samples as rows of \\(X\\in\\mathbb{R}^{N\\times n}\\) and the layer becomes \\(Z=XW^\\top+\\mathbf{1}_N\\mathbf{b}^\\top\\), which is exactly what <code>nn.Linear</code> computes — the \\(\\mathbf{1}_N\\mathbf{b}^\\top\\) term is bias broadcasting.</p>' +
      '<p><strong>Parameter count.</strong> \\(P=\\sum_{\\ell=1}^{L} n_\\ell(n_{\\ell-1}+1)\\). The network drawn above is \\(4\\to6\\to5\\to3\\): \\(6(5)+5(7)+3(6)=83\\) parameters.</p>',

    build: function (root) {
      var o = setup(root.querySelector('[data-c="fwd"]'), 370);
      var sizes = [4, 6, 5, 3];
      var W = [], B = [], acts = [], zs = [];
      var computed = 0, anim = null, playing = false, speed = 1;
      var q = function (n) { return root.querySelector('[data-el="' + n + '"]'); };
      var statusEl = q("status"), mathEl = q("math"), playBtn = q("play");

      function init(newWeights) {
        if (newWeights || W.length === 0) {
          W = []; B = [];
          for (var l = 1; l < sizes.length; l++) {
            var nin = sizes[l - 1], nout = sizes[l], sc = Math.sqrt(2 / (nin + nout));
            W.push(Array.from({ length: nout }, function () {
              return Array.from({ length: nin }, function () { return randn() * sc * 1.9; });
            }));
            B.push(Array.from({ length: nout }, function () { return randn() * 0.3; }));
          }
        }
        acts = [Array.from({ length: sizes[0] }, function () { return Math.random(); })];
        zs = [];
        for (var k = 0; k < W.length; k++) {
          var prev = acts[k], z = [], a = [];
          for (var i = 0; i < W[k].length; i++) {
            var s = B[k][i];
            for (var j = 0; j < prev.length; j++) s += W[k][i][j] * prev[j];
            z.push(s); a.push(k === W.length - 1 ? sigmoid(s) : tanh(s));
          }
          zs.push(z); acts.push(a);
        }
        computed = 0; anim = null;
      }

      function nodePos(l, i) {
        var Wd = o.w, H = o.h, pad = 52;
        var x = pad + (Wd - 2 * pad) * (l / (sizes.length - 1));
        var n = sizes[l], gap = Math.min(50, (H - 70) / Math.max(1, n - 1 || 1));
        return { x: x, y: H / 2 + (i - (n - 1) / 2) * gap };
      }

      function draw() {
        var P = pal();
        o.fit(); clear(o);
        var ctx = o.ctx, l, i, j;
        for (l = 0; l < W.length; l++) {
          var active = anim && anim.layer === l, done = computed > l;
          for (i = 0; i < sizes[l + 1]; i++) for (j = 0; j < sizes[l]; j++) {
            var p1 = nodePos(l, j), p2 = nodePos(l + 1, i);
            ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = wColor(P, W[l][i][j], (done || active) ? 1 : 0.22);
            ctx.lineWidth = (done || active) ? 0.5 + Math.min(3, Math.abs(W[l][i][j]) * 1.6) : 0.6;
            ctx.stroke();
          }
          if (active) {
            for (i = 0; i < sizes[l + 1]; i++) for (j = 0; j < sizes[l]; j++) {
              var q1 = nodePos(l, j), q2 = nodePos(l + 1, i);
              var mag = Math.min(1, Math.abs(acts[l][j] * W[l][i][j]));
              ctx.beginPath();
              ctx.arc(q1.x + (q2.x - q1.x) * anim.t, q1.y + (q2.y - q1.y) * anim.t, 1.6 + 2.6 * mag, 0, 7);
              ctx.fillStyle = rgba(P.acc, 0.35 + 0.6 * mag); ctx.fill();
            }
          }
        }
        for (l = 0; l < sizes.length; l++) {
          var live = l <= computed;
          for (i = 0; i < sizes[l]; i++) {
            var p = nodePos(l, i), a = acts[l][i];
            ctx.beginPath(); ctx.arc(p.x, p.y, 15, 0, 7);
            var v = l === 0 ? a : (l === sizes.length - 1 ? a : (a + 1) / 2);
            ctx.fillStyle = live ? actColor(P, v) : P.bg; ctx.fill();
            ctx.strokeStyle = live && l === computed ? P.acc : P.line;
            ctx.lineWidth = live && l === computed ? 2.2 : 1.2; ctx.stroke();
            if (live) txt(ctx, a.toFixed(2), p.x, p.y, actText(P, v), 9.5, "center", "700");
          }
          var lp = nodePos(l, 0);
          txt(ctx, l === 0 ? "x" : (l === sizes.length - 1 ? "ŷ" : "a(" + l + ")"), lp.x, 15,
            l <= computed ? P.acc : P.dim2, 11.5, "center", "700");
          txt(ctx, sizes[l] + " units", lp.x, o.h - 12, P.dim2, 10, "center");
        }
      }

      function panel() {
        var s = "", i;
        if (computed === 0) {
          s = "INPUT  a(0) = x   (" + sizes[0] + "×1)\n\n" +
            acts[0].map(function (v, i) { return "  x" + (i + 1) + " = " + v.toFixed(4); }).join("\n") +
            "\n\nPress ▶ to propagate.";
        } else {
          var l = computed - 1, nin = sizes[l], nout = sizes[l + 1];
          var act = (l === W.length - 1) ? "σ (sigmoid)" : "tanh";
          s = "LAYER " + (l + 1) + "   (" + nin + " → " + nout + ")\n";
          s += "W(" + (l + 1) + "): " + nout + "×" + nin + "   a(" + l + "): " + nin + "×1   b: " + nout + "×1\n";
          s += "──────────────────────────────────\nz = W·a + b\n\n";
          s += "worked example — unit 1:\n";
          s += dotLines(W[l][0].map(function (w, j) { return [w, acts[l][j]]; }),
                        "z1", B[l][0], zs[l][0]) + "\n\n";
          s += "all units of this layer\n";
          s += "        z            a\n";
          for (i = 0; i < nout; i++) {
            s += "  " + (i + 1) + "  " + (zs[l][i] < 0 ? "" : " ") + zs[l][i].toFixed(4) +
                 "     " + (acts[l + 1][i] < 0 ? "" : " ") + acts[l + 1][i].toFixed(4) + "\n";
          }
          s += "\na = " + act + "(z), elementwise\n";
          if (l === W.length - 1) {
            var k = acts[l + 1].indexOf(Math.max.apply(null, acts[l + 1]));
            s += "\n→ strongest output: unit " + (k + 1) + "  (" + acts[l + 1][k].toFixed(4) + ")";
          }
        }
        mathEl.textContent = s;
      }
      function status() {
        statusEl.textContent = computed === 0
          ? "Layer 0 — input vector loaded, nothing propagated yet."
          : (computed < W.length
            ? "Computed layer " + computed + " of " + W.length + " — hidden activations updated."
            : "Forward pass complete — output ŷ ready.");
      }
      function stepOnce() {
        if (computed >= W.length) { computed = 0; draw(); panel(); status(); return; }
        anim = { layer: computed, t: 0 };
        (function run() {
          if (!anim) return;
          anim.t += 0.022 * speed;
          if (anim.t >= 1) {
            computed++; anim = null; draw(); panel(); status();
            if (playing && computed < W.length) setTimeout(stepOnce, 210);
            else { playing = false; playBtn.textContent = "▶ Animate forward pass"; }
            return;
          }
          draw(); requestAnimationFrame(run);
        })();
      }
      playBtn.onclick = function () {
        if (playing) { playing = false; anim = null; playBtn.textContent = "▶ Animate forward pass"; return; }
        playing = true; playBtn.textContent = "⏸ Pause"; computed = 0; draw(); stepOnce();
      };
      q("step").onclick = function () { playing = false; stepOnce(); };
      q("rand").onclick = function () { playing = false; init(false); draw(); panel(); status(); };
      q("spd").oninput = function () { speed = +this.value; q("spdv").textContent = speed.toFixed(2) + "×"; };

      init(true);
      return function () { draw(); panel(); status(); };
    }
  };

  /* ══════════════════════════════════════════════════ 3 · ACTIVATIONS */
  REG.activations = {
    title: "Activation functions — and why the derivative is what matters",
    blurb: "The dashed curve is the derivative. Backprop multiplies by σ′(z) at every layer, so wherever it sits near zero, learning stops. Toggle functions and watch the gradient die.",
    html:
      '<div class="viz-grid">' +
      '  <div class="viz-stage"><canvas data-c="act" data-h="350"></canvas>' +
      '    <div class="viz-ctrls" data-el="btns"></div>' +
      '    <div class="viz-ctrls">' +
      '      <label class="viz-chk"><input type="checkbox" data-el="showd" checked> show derivative σ′(z)</label>' +
      '      <label class="viz-chk"><input type="checkbox" data-el="showall"> overlay all</label>' +
      '      <label class="viz-sl"><span>α (leaky / ELU) <b data-el="av">0.10</b></span>' +
      '        <input type="range" data-el="a" min="0" max="1" step="0.01" value="0.1"></label>' +
      '    </div>' +
      '    <div class="viz-status" data-el="status"></div>' +
      '  </div>' +
      '  <div class="viz-panel"><h5>Definition &amp; derivative</h5><div data-el="math"></div></div>' +
      "</div>",
    math:
      '<p><strong>The gradient-flow argument, precisely.</strong> The error signal at layer \\(\\ell\\) is \\(\\boldsymbol{\\delta}^{(\\ell)}=\\big((W^{(\\ell+1)})^\\top\\boldsymbol{\\delta}^{(\\ell+1)}\\big)\\odot\\sigma\'(\\mathbf{z}^{(\\ell)})\\). Chain that back through \\(L\\) layers and you accumulate a product of \\(L\\) copies of \\(\\sigma\'\\). For the logistic sigmoid \\(\\max_z\\sigma\'(z)=\\sigma\'(0)=\\tfrac14\\), so</p>' +
      '<p class="formula">\\( \\lVert\\boldsymbol{\\delta}^{(1)}\\rVert \\le \\left(\\tfrac14\\right)^{L-1}\\prod_{\\ell=2}^{L}\\lVert W^{(\\ell)}\\rVert\\;\\lVert\\boldsymbol{\\delta}^{(L)}\\rVert \\)</p>' +
      '<p>With \\(L=10\\), \\(4^{-9}\\approx4\\times10^{-6}\\): the first layer receives essentially nothing. That is the <strong>vanishing gradient problem</strong>, and it is why sigmoid hidden layers were abandoned. ReLU\'s derivative is exactly 1 on the positive half-line, so the product does not shrink — at the cost of dead units, whose standard patch is Leaky ReLU\'s \\(\\alpha\\) floor.</p>' +
      '<p><strong>Softmax is a vector function, so its derivative is a matrix.</strong> For \\(\\text{softmax}(\\mathbf{z})_i=e^{z_i}/\\sum_k e^{z_k}\\), every output depends on every input:</p>' +
      '<p class="formula">\\( \\dfrac{\\partial a_i}{\\partial z_j}=a_i(\\delta_{ij}-a_j) \\iff J=\\operatorname{diag}(\\mathbf{a})-\\mathbf{a}\\mathbf{a}^\\top \\)</p>' +
      '<p><strong>Numerical stability.</strong> \\(e^z\\) overflows for \\(z\\gtrsim710\\) in float64. Always subtract the max first — \\(\\text{softmax}(\\mathbf{z})=\\text{softmax}(\\mathbf{z}-\\max_k z_k)\\) is mathematically identical but never overflows.</p>' +
      '<div class="viz-table-wrap"><table class="viz-table"><thead><tr><th>Function</th><th>Range</th><th>max σ′</th><th>Use for</th><th>Watch out for</th></tr></thead><tbody>' +
      '<tr><td>Sigmoid</td><td>(0, 1)</td><td>0.25</td><td>binary output layer</td><td>vanishing gradient, not zero-centred</td></tr>' +
      '<tr><td>Tanh</td><td>(−1, 1)</td><td>1.0</td><td>shallow nets, RNN gates</td><td>still saturates at the tails</td></tr>' +
      '<tr><td>ReLU</td><td>[0, ∞)</td><td>1.0</td><td>default hidden layer</td><td>dead units, unbounded output</td></tr>' +
      '<tr><td>Leaky ReLU</td><td>(−∞, ∞)</td><td>1.0</td><td>when ReLU units die</td><td>extra hyperparameter α</td></tr>' +
      '<tr><td>ELU</td><td>(−α, ∞)</td><td>1.0</td><td>smoother alternative</td><td>exp() costs more</td></tr>' +
      '<tr><td>GELU</td><td>≈(−0.17, ∞)</td><td>≈1.13</td><td>transformers</td><td>non-monotone near 0</td></tr>' +
      '<tr><td>Softmax</td><td>simplex</td><td>—</td><td>multiclass output only</td><td>never in hidden layers</td></tr>' +
      "</tbody></table></div>",

    build: function (root) {
      var o = setup(root.querySelector('[data-c="act"]'), 350);
      var alpha = 0.1;
      var q = function (n) { return root.querySelector('[data-el="' + n + '"]'); };
      var FN = {
        sigmoid: { name: "Sigmoid", f: sigmoid, d: dsigmoid, key: "acc",
          tex: "$$\\sigma(z)=\\frac{1}{1+e^{-z}}$$$$\\sigma'(z)=\\sigma(z)\\big(1-\\sigma(z)\\big)$$",
          note: "Range (0,1). Peak derivative 0.25 at z=0 — the source of vanishing gradients. Keep it for binary output layers only." },
        tanh: { name: "Tanh", f: tanh, d: dtanh, key: "vio",
          tex: "$$\\tanh(z)=\\frac{e^{z}-e^{-z}}{e^{z}+e^{-z}}=2\\sigma(2z)-1$$$$\\tanh'(z)=1-\\tanh^{2}(z)$$",
          note: "Zero-centred with peak derivative 1.0 — strictly better than sigmoid for hidden layers, but still saturates in the tails." },
        relu: { name: "ReLU", f: relu, d: drelu, key: "warn",
          tex: "$$\\mathrm{ReLU}(z)=\\max(0,z)$$$$\\mathrm{ReLU}'(z)=\\begin{cases}1&z>0\\\\0&z<0\\end{cases}$$",
          note: "Derivative is exactly 1 on the positive side, so gradients pass undamped through many layers. Undefined at z=0 (frameworks pick 0). Risk: dead units." },
        lrelu: { name: "Leaky ReLU", f: function (z) { return z > 0 ? z : alpha * z; }, d: function (z) { return z > 0 ? 1 : alpha; }, key: "neg",
          tex: "$$\\mathrm{LReLU}(z)=\\max(\\alpha z,\\,z)$$$$\\mathrm{LReLU}'(z)=\\begin{cases}1&z>0\\\\\\alpha&z<0\\end{cases}$$",
          note: "The α floor guarantees a non-zero gradient everywhere, so a unit pushed negative can still recover. Typical α = 0.01–0.1." },
        elu: { name: "ELU", f: function (z) { return z > 0 ? z : alpha * (Math.exp(z) - 1); }, d: function (z) { return z > 0 ? 1 : alpha * Math.exp(z); }, key: "ok",
          tex: "$$\\mathrm{ELU}(z)=\\begin{cases}z&z>0\\\\\\alpha(e^{z}-1)&z\\le 0\\end{cases}$$$$\\mathrm{ELU}'(z)=\\begin{cases}1&z>0\\\\\\alpha e^{z}&z\\le 0\\end{cases}$$",
          note: "Smooth everywhere and saturates to −α on the left, pushing mean activation toward zero. Costs an exp()." },
        gelu: { name: "GELU",
          f: function (z) { return 0.5 * z * (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (z + 0.044715 * z * z * z))); },
          d: function (z) { var g = FN.gelu.f, h = 1e-4; return (g(z + h) - g(z - h)) / (2 * h); }, key: "hot",
          tex: "$$\\mathrm{GELU}(z)=z\\,\\Phi(z)\\approx\\tfrac{z}{2}\\Big(1+\\tanh\\big[\\sqrt{\\tfrac{2}{\\pi}}(z+0.0447z^{3})\\big]\\Big)$$",
          note: "Weights the input by the probability that a standard normal falls below it. Non-monotone just left of zero. The default in transformers." },
        softplus: { name: "Softplus", f: function (z) { return Math.log1p(Math.exp(-Math.abs(z))) + Math.max(z, 0); }, d: sigmoid, key: "dim",
          tex: "$$\\mathrm{softplus}(z)=\\ln(1+e^{z})$$$$\\mathrm{softplus}'(z)=\\sigma(z)$$",
          note: "A smooth ReLU whose derivative is exactly the sigmoid. Elegant; rarely worth the extra cost in practice." }
      };
      var cur = "relu";
      var btnBox = q("btns");
      Object.keys(FN).forEach(function (k) {
        var b = document.createElement("button");
        b.className = "viz-btn"; b.textContent = FN[k].name; b.dataset.k = k;
        b.onclick = function () { cur = k; sync(); };
        btnBox.appendChild(b);
      });
      q("showd").onchange = q("showall").onchange = function () { draw(); };
      q("a").oninput = function () {
        alpha = +this.value; q("av").textContent = alpha.toFixed(2); sync();
      };

      function draw() {
        var P = pal();
        o.fit(); clear(o);
        var ctx = o.ctx, W = o.w, H = o.h, m = 34;
        var zmin = -6, zmax = 6, ymin = -1.6, ymax = 2.6;
        var X = function (z) { return m + (z - zmin) / (zmax - zmin) * (W - 2 * m); };
        var Y = function (y) { return H - m - (y - ymin) / (ymax - ymin) * (H - 2 * m); };
        ctx.strokeStyle = P.line; ctx.lineWidth = 1;
        for (var z = zmin; z <= zmax; z += 2) {
          ctx.beginPath(); ctx.moveTo(X(z), m); ctx.lineTo(X(z), H - m); ctx.stroke();
          txt(ctx, z, X(z), H - m + 14, P.dim2, 10, "center");
        }
        for (var y = -1; y <= 2.5; y += 1) {
          ctx.beginPath(); ctx.moveTo(m, Y(y)); ctx.lineTo(W - m, Y(y)); ctx.stroke();
          txt(ctx, y, m - 8, Y(y), P.dim2, 10, "right");
        }
        ctx.strokeStyle = P.dim2; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(m, Y(0)); ctx.lineTo(W - m, Y(0)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(X(0), m); ctx.lineTo(X(0), H - m); ctx.stroke();
        txt(ctx, "z", W - m + 9, Y(0), P.dim2, 11, "left");

        var showAll = q("showall").checked, showD = q("showd").checked;
        var keys = showAll ? Object.keys(FN) : [cur];
        keys.forEach(function (k) {
          var F = FN[k], main = (k === cur || !showAll), col = P[F.key] || P.dim;
          ctx.globalAlpha = main ? 1 : 0.38;
          ctx.beginPath();
          for (var px = 0; px <= 360; px++) {
            var zz = zmin + (px / 360) * (zmax - zmin);
            var yy = Math.max(ymin, Math.min(ymax, F.f(zz)));
            px ? ctx.lineTo(X(zz), Y(yy)) : ctx.moveTo(X(zz), Y(yy));
          }
          ctx.strokeStyle = col; ctx.lineWidth = main ? 2.6 : 1.5; ctx.setLineDash([]); ctx.stroke();
          if (showD) {
            ctx.beginPath();
            for (var p2 = 0; p2 <= 360; p2++) {
              var z2 = zmin + (p2 / 360) * (zmax - zmin);
              var y2 = Math.max(ymin, Math.min(ymax, F.d(z2)));
              p2 ? ctx.lineTo(X(z2), Y(y2)) : ctx.moveTo(X(z2), Y(y2));
            }
            ctx.strokeStyle = col; ctx.lineWidth = 1.7; ctx.setLineDash([5, 4]); ctx.stroke();
            ctx.setLineDash([]);
          }
          ctx.globalAlpha = 1;
        });
        txt(ctx, "——  σ(z)", W - m - 4, m + 6, P.dim, 11, "right");
        if (showD) txt(ctx, "- - -  σ′(z)", W - m - 4, m + 22, P.dim, 11, "right");
        if (!showAll && (cur === "sigmoid" || cur === "tanh")) {
          ctx.fillStyle = rgba(P.hot, 0.1);
          ctx.fillRect(X(zmin), m, X(-3.2) - X(zmin), H - 2 * m);
          ctx.fillRect(X(3.2), m, X(zmax) - X(3.2), H - 2 * m);
          txt(ctx, "σ′ ≈ 0 — gradient dies", X(-4.6), m + 15, P.hot, 10, "center", "700");
          txt(ctx, "σ′ ≈ 0 — gradient dies", X(4.6), m + 15, P.hot, 10, "center", "700");
        }
      }
      function sync() {
        Array.prototype.forEach.call(btnBox.children, function (b) {
          b.classList.toggle("sel", b.dataset.k === cur);
        });
        var F = FN[cur], el = q("math");
        el.innerHTML = '<div class="viz-fname">' + F.name + "</div>" + F.tex +
          '<p class="viz-note">' + F.note + "</p>";
        typeset(el);
        var mx = 0, arg = 0;
        for (var z = -8; z <= 8; z += 0.01) { var d = F.d(z); if (d > mx) { mx = d; arg = z; } }
        q("status").textContent = "max σ′ ≈ " + mx.toFixed(3) + "  at z ≈ " + arg.toFixed(2) +
          "   →  after 10 layers the gradient is scaled by at most " + Math.pow(mx, 10).toExponential(2);
        draw();
      }
      return sync;
    }
  };

  /* ══════════════════════════════════════════════════ 4 · LOSS */
  REG.loss = {
    title: "Loss functions — and the cancellation that makes cross-entropy work",
    blurb: "Move the prediction slider. The dashed line is the tangent — its slope is ∂L/∂ŷ, the signal that starts the backward pass.",
    html:
      '<div class="viz-grid">' +
      '  <div class="viz-stage"><canvas data-c="loss" data-h="320"></canvas>' +
      '    <div class="viz-ctrls" data-el="btns"></div>' +
      '    <div class="viz-ctrls">' +
      '      <label class="viz-sl"><span>true label y <b data-el="yv">1</b></span>' +
      '        <input type="range" data-el="y" min="0" max="1" step="1" value="1"></label>' +
      '      <label class="viz-sl"><span>prediction ŷ <b data-el="pv">0.70</b></span>' +
      '        <input type="range" data-el="p" min="0.01" max="0.99" step="0.01" value="0.7"></label>' +
      '    </div>' +
      '    <div class="viz-status" data-el="status"></div>' +
      '  </div>' +
      '  <div class="viz-panel"><h5>Formulas</h5><div data-el="math"></div></div>' +
      "</div>",
    math:
      '<p><strong>Binary cross-entropy</strong> is the negative log-likelihood of a Bernoulli model:</p>' +
      '<p class="formula">\\( \\mathcal{L}_{\\text{BCE}}=-\\dfrac1N\\sum_i\\big[y_i\\log\\hat y_i+(1-y_i)\\log(1-\\hat y_i)\\big] \\)</p>' +
      '<p>Only one term survives per sample: if \\(y=1\\) you pay \\(-\\log\\hat y\\to\\infty\\) as \\(\\hat y\\to0\\). Confident-and-wrong is punished without bound. MSE, capped at 1 on \\([0,1]\\), is not.</p>' +
      '<p><strong>The cancellation.</strong> With a sigmoid output \\(\\hat y=\\sigma(z)\\) and \\(\\sigma\'=\\sigma(1-\\sigma)\\):</p>' +
      '<p class="formula">\\( \\dfrac{\\partial\\mathcal{L}}{\\partial\\hat y}=\\dfrac{\\hat y-y}{\\hat y(1-\\hat y)} \\;\\Longrightarrow\\; \\dfrac{\\partial\\mathcal{L}}{\\partial z}=\\dfrac{\\hat y-y}{\\hat y(1-\\hat y)}\\cdot\\hat y(1-\\hat y)=\\hat y-y \\)</p>' +
      '<p>The \\(\\sigma\'\\) factor cancels <em>exactly</em>. With MSE it does not — you get \\((\\hat y-y)\\hat y(1-\\hat y)\\), which vanishes precisely when the model is confidently wrong and the gradient should be largest. This is the strongest argument for cross-entropy.</p>' +
      '<p><strong>Multiclass.</strong> With one-hot \\(\\mathbf{y}\\) and \\(\\hat{\\mathbf{y}}=\\text{softmax}(\\mathbf{z})\\), combining the softmax Jacobian with \\(\\partial\\mathcal{L}/\\partial\\hat y_k=-y_k/\\hat y_k\\) gives</p>' +
      '<p class="formula">\\( \\dfrac{\\partial\\mathcal{L}}{\\partial z_j}=-\\sum_k\\dfrac{y_k}{\\hat y_k}\\hat y_k(\\delta_{kj}-\\hat y_j)=-y_j+\\hat y_j\\underbrace{\\textstyle\\sum_k y_k}_{=1}=\\hat y_j-y_j \\;\\Longrightarrow\\; \\nabla_{\\mathbf{z}}\\mathcal{L}=\\hat{\\mathbf{y}}-\\mathbf{y} \\)</p>' +
      '<p>Same clean result, which is why frameworks fuse the two into one op (<code>CrossEntropyLoss</code>, <code>softmax_cross_entropy_with_logits</code>) — it skips the Jacobian and is more numerically stable.</p>' +
      '<p><strong>Common bug:</strong> applying softmax yourself <em>and</em> passing the result to <code>CrossEntropyLoss</code> applies it twice. The loss expects raw logits. Symptom: training that is mysteriously slow and plateaus early.</p>',

    build: function (root) {
      var o = setup(root.querySelector('[data-c="loss"]'), 320);
      var q = function (n) { return root.querySelector('[data-el="' + n + '"]'); };
      var LOSS = {
        bce: { name: "Binary cross-entropy", key: "acc",
          f: function (y, p) { return -(y * Math.log(p) + (1 - y) * Math.log(1 - p)); },
          d: function (y, p) { return (p - y) / (p * (1 - p)); },
          tex: "$$\\mathcal{L}=-\\big[y\\log\\hat y+(1-y)\\log(1-\\hat y)\\big]$$$$\\frac{\\partial\\mathcal L}{\\partial\\hat y}=\\frac{\\hat y-y}{\\hat y(1-\\hat y)},\\qquad\\frac{\\partial\\mathcal L}{\\partial z}=\\hat y-y$$",
          note: "Unbounded penalty for confident mistakes. Paired with a sigmoid output the derivative collapses to ŷ−y, which is why it trains far faster than MSE on classification." },
        mse: { name: "Mean squared error", key: "vio",
          f: function (y, p) { return (y - p) * (y - p); },
          d: function (y, p) { return 2 * (p - y); },
          tex: "$$\\mathcal L=(y-\\hat y)^2$$$$\\frac{\\partial\\mathcal L}{\\partial\\hat y}=-2(y-\\hat y),\\qquad\\frac{\\partial\\mathcal L}{\\partial z}=-2(y-\\hat y)\\,\\sigma'(z)$$",
          note: "Bounded by 1 on [0,1] — a confidently wrong prediction is barely penalised, and the extra σ′(z) factor shrinks the gradient exactly when it should be largest. Right for regression, wrong for classification." },
        mae: { name: "Mean absolute error", key: "warn",
          f: function (y, p) { return Math.abs(y - p); },
          d: function (y, p) { return p > y ? 1 : -1; },
          tex: "$$\\mathcal L=|y-\\hat y|$$$$\\frac{\\partial\\mathcal L}{\\partial\\hat y}=\\operatorname{sign}(\\hat y-y)$$",
          note: "Constant-magnitude gradient — robust to outliers, but non-differentiable at zero and it never eases off near the optimum." },
        hinge: { name: "Hinge (SVM)", key: "neg",
          f: function (y, p) { return Math.max(0, 1 - (2 * y - 1) * (2 * p - 1)); },
          d: function (y, p) { return ((2 * y - 1) * (2 * p - 1) < 1 ? -2 * (2 * y - 1) : 0); },
          tex: "$$\\mathcal L=\\max\\big(0,\\;1-\\tilde y\\,\\tilde{\\hat y}\\big),\\quad\\tilde y=2y-1$$",
          note: "Zero loss once the margin is satisfied — the model stops caring about points it already classifies confidently. The basis of the support vector machine." }
      };
      var cur = "bce", y = 1, p = 0.7;
      var box = q("btns");
      Object.keys(LOSS).forEach(function (k) {
        var b = document.createElement("button");
        b.className = "viz-btn"; b.textContent = LOSS[k].name; b.dataset.k = k;
        b.onclick = function () { cur = k; sync(); };
        box.appendChild(b);
      });
      q("y").oninput = function () { y = +this.value; q("yv").textContent = y; draw(); stat(); };
      q("p").oninput = function () { p = +this.value; q("pv").textContent = p.toFixed(2); draw(); stat(); };

      function draw() {
        var P = pal();
        o.fit(); clear(o);
        var ctx = o.ctx, W = o.w, H = o.h, m = 36, ymax = 4.2;
        var X = function (v) { return m + v * (W - 2 * m); };
        var Y = function (v) { return H - m - Math.min(v, ymax) / ymax * (H - 2 * m); };
        ctx.strokeStyle = P.line; ctx.lineWidth = 1;
        for (var t = 0; t <= 1.001; t += 0.25) {
          ctx.beginPath(); ctx.moveTo(X(t), m); ctx.lineTo(X(t), H - m); ctx.stroke();
          txt(ctx, t.toFixed(2), X(t), H - m + 14, P.dim2, 10, "center");
        }
        for (var v = 0; v <= 4; v++) {
          ctx.beginPath(); ctx.moveTo(m, Y(v)); ctx.lineTo(W - m, Y(v)); ctx.stroke();
          txt(ctx, v, m - 8, Y(v), P.dim2, 10, "right");
        }
        txt(ctx, "prediction  ŷ", W / 2, H - 8, P.dim2, 11, "center");
        txt(ctx, "loss", m - 8, m - 12, P.dim2, 11, "right");
        Object.keys(LOSS).forEach(function (k) {
          var F = LOSS[k], main = k === cur;
          ctx.globalAlpha = main ? 1 : 0.2; ctx.beginPath();
          for (var i = 0; i <= 300; i++) {
            var pp = 0.002 + i / 300 * 0.996, vv = Math.min(F.f(y, pp), ymax * 1.4);
            i ? ctx.lineTo(X(pp), Y(vv)) : ctx.moveTo(X(pp), Y(vv));
          }
          ctx.strokeStyle = P[F.key]; ctx.lineWidth = main ? 2.8 : 1.5; ctx.stroke();
          ctx.globalAlpha = 1;
        });
        var F = LOSS[cur], val = F.f(y, p), g = F.d(y, p), dx = 0.16;
        ctx.beginPath();
        ctx.moveTo(X(Math.max(0.002, p - dx)), Y(Math.max(0, val - g * dx)));
        ctx.lineTo(X(Math.min(0.998, p + dx)), Y(Math.max(0, val + g * dx)));
        ctx.strokeStyle = P.warn; ctx.lineWidth = 1.6; ctx.setLineDash([4, 4]); ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath(); ctx.moveTo(X(y), m); ctx.lineTo(X(y), H - m);
        ctx.strokeStyle = rgba(P.ok, 0.55); ctx.lineWidth = 2; ctx.setLineDash([3, 4]); ctx.stroke();
        ctx.setLineDash([]);
        txt(ctx, "y = " + y, X(y), m - 14, P.ok, 11, y > 0.5 ? "right" : "left", "700");
        ctx.beginPath(); ctx.arc(X(p), Y(val), 6, 0, 7);
        ctx.fillStyle = P[F.key]; ctx.fill();
        ctx.strokeStyle = P.bg; ctx.lineWidth = 2; ctx.stroke();
      }
      function stat() {
        var F = LOSS[cur];
        q("status").textContent = "L(" + y + ", " + p.toFixed(2) + ") = " + F.f(y, p).toFixed(4) +
          "    ∂L/∂ŷ = " + F.d(y, p).toFixed(4) +
          (cur === "bce" ? "    ∂L/∂z = ŷ−y = " + (p - y).toFixed(4) : "");
      }
      function sync() {
        Array.prototype.forEach.call(box.children, function (b) {
          b.classList.toggle("sel", b.dataset.k === cur);
        });
        var F = LOSS[cur], el = q("math");
        el.innerHTML = '<div class="viz-fname">' + F.name + "</div>" + F.tex +
          '<p class="viz-note">' + F.note + "</p>";
        typeset(el); draw(); stat();
      }
      return sync;
    }
  };

  /* ══════════════════════════════════════════════════ 5 · BACKPROP */
  REG.backprop = {
    title: "Backpropagation — the error signal flowing backwards",
    blurb: "Forward, then backward. The red pulses are the error signals δ travelling right-to-left; the panel applies the chain rule at the highlighted layer using the network's real numbers. Apply the update and watch the loss fall.",
    html:
      '<div class="viz-grid">' +
      '  <div class="viz-stage"><canvas data-c="bp" data-h="370"></canvas>' +
      '    <div class="viz-ctrls">' +
      '      <button class="viz-btn prim" data-el="play">▶ Full cycle (forward → backward)</button>' +
      '      <button class="viz-btn" data-el="step">Step</button>' +
      '      <button class="viz-btn" data-el="upd">Apply update</button>' +
      '      <button class="viz-btn" data-el="reset">↻ Reset</button>' +
      '      <label class="viz-sl"><span>η <b data-el="lrv">0.50</b></span>' +
      '        <input type="range" data-el="lr" min="0.05" max="2" step="0.05" value="0.5"></label>' +
      '    </div>' +
      '    <div class="viz-status" data-el="status"></div>' +
      '    <div class="viz-legend"><span><i data-sw="acc"></i>forward activation</span>' +
      '      <span><i data-sw="hot"></i>backward error δ</span>' +
      '      <span><i data-sw="warn"></i>weight receiving gradient</span></div>' +
      '  </div>' +
      '  <div class="viz-panel"><h5>Chain rule at this layer</h5><pre data-el="math"></pre></div>' +
      "</div>",
    math:
      '<p>We want \\(\\partial\\mathcal{L}/\\partial W^{(\\ell)}\\) for every layer. The trick is one intermediate quantity — the error signal at layer \\(\\ell\\):</p>' +
      '<p class="formula">\\( \\boldsymbol{\\delta}^{(\\ell)}\\equiv\\dfrac{\\partial\\mathcal{L}}{\\partial\\mathbf{z}^{(\\ell)}}\\in\\mathbb{R}^{n_\\ell} \\)</p>' +
      '<p>Read it as: <em>if the pre-activation of layer \\(\\ell\\) were nudged, how much would the loss move?</em></p>' +
      '<p><strong>Step 1 — output layer.</strong> Chain through the output activation:</p>' +
      '<p class="formula">\\( \\boldsymbol{\\delta}^{(L)}=\\nabla_{\\mathbf{a}^{(L)}}\\mathcal{L}\\odot\\sigma\'\\!\\left(\\mathbf{z}^{(L)}\\right) \\tag{BP1} \\)</p>' +
      '<p>For sigmoid + BCE this collapses to \\(\\boldsymbol{\\delta}^{(L)}=\\hat{\\mathbf{y}}-\\mathbf{y}\\).</p>' +
      '<p><strong>Step 2 — propagate backwards.</strong> \\(z^{(\\ell)}_j\\) influences the loss only through layer \\(\\ell+1\\), so the multivariable chain rule sums over its units:</p>' +
      '<p class="formula">\\( \\delta^{(\\ell)}_j=\\sum_{k}\\dfrac{\\partial\\mathcal{L}}{\\partial z^{(\\ell+1)}_k}\\dfrac{\\partial z^{(\\ell+1)}_k}{\\partial z^{(\\ell)}_j}=\\sum_k\\delta^{(\\ell+1)}_k\\,W^{(\\ell+1)}_{kj}\\,\\sigma\'\\!\\big(z^{(\\ell)}_j\\big) \\)</p>' +
      '<p>using \\(z^{(\\ell+1)}_k=\\sum_j W^{(\\ell+1)}_{kj}\\sigma(z^{(\\ell)}_j)+b^{(\\ell+1)}_k\\). The sum contracting the <em>first</em> index of \\(W\\) is a transposed matrix–vector product:</p>' +
      '<p class="formula">\\( \\boldsymbol{\\delta}^{(\\ell)}=\\Big(\\big(W^{(\\ell+1)}\\big)^{\\!\\top}\\boldsymbol{\\delta}^{(\\ell+1)}\\Big)\\odot\\sigma\'\\!\\left(\\mathbf{z}^{(\\ell)}\\right) \\tag{BP2} \\)</p>' +
      '<p>Forward multiplies by \\(W\\); backward multiplies by \\(W^\\top\\). <strong>Backpropagation is the forward pass run through the transpose of the network.</strong></p>' +
      '<p><strong>Step 3 — parameter gradients.</strong> Since \\(\\partial z^{(\\ell)}_i/\\partial b^{(\\ell)}_i=1\\) and \\(\\partial z^{(\\ell)}_i/\\partial W^{(\\ell)}_{ij}=a^{(\\ell-1)}_j\\):</p>' +
      '<p class="formula">\\( \\dfrac{\\partial\\mathcal{L}}{\\partial\\mathbf{b}^{(\\ell)}}=\\boldsymbol{\\delta}^{(\\ell)} \\tag{BP3} \\)</p>' +
      '<p class="formula">\\( \\dfrac{\\partial\\mathcal{L}}{\\partial W^{(\\ell)}}=\\boldsymbol{\\delta}^{(\\ell)}\\big(\\mathbf{a}^{(\\ell-1)}\\big)^{\\!\\top} \\tag{BP4} \\)</p>' +
      '<p>(BP4) is an outer product: \\((n_\\ell\\times1)(1\\times n_{\\ell-1})=n_\\ell\\times n_{\\ell-1}\\), matching \\(W^{(\\ell)}\\). Note what it says — a weight\'s gradient is <em>(error at its output) × (activation at its input)</em>. A weight fed by a dead input gets no gradient, no matter how wrong the network is.</p>' +
      '<p>Every deep learning framework in existence is an efficient implementation of those four lines.</p>' +
      '<p><strong>Gradient checking.</strong> Before trusting hand-written backprop, compare against central differences, \\(\\partial\\mathcal{L}/\\partial\\theta_i\\approx(\\mathcal{L}(\\theta_i+\\varepsilon)-\\mathcal{L}(\\theta_i-\\varepsilon))/2\\varepsilon\\) with \\(\\varepsilon\\approx10^{-5}\\); the relative error should sit below \\(10^{-7}\\). Skip parameters whose gradient is near zero — there the relative error is dominated by cancellation and tells you nothing. Both networks on this page were checked exactly this way.</p>' +
      '<p><strong>Why initialisation matters here.</strong> (BP2) multiplies by \\(W^\\top\\) at every layer, so the signal explodes or vanishes with the weight scale. Keeping the variance of activations and gradients roughly constant across depth gives \\(\\operatorname{Var}(w)=2/(n_{\\text{in}}+n_{\\text{out}})\\) (Xavier, for tanh) and \\(\\operatorname{Var}(w)=2/n_{\\text{in}}\\) (He, for ReLU — the extra 2 because ReLU zeroes half the units).</p>',

    build: function (root) {
      var o = setup(root.querySelector('[data-c="bp"]'), 370);
      var sizes = [3, 4, 4, 2], NL = 3;
      var W, B, acts, zs, deltas, gW, gB, x0 = [0.72, 0.15, 0.9], target = [1, 0];
      var step = 0, anim = null, playing = false, lr = 0.5, loss = 0;
      var q = function (n) { return root.querySelector('[data-el="' + n + '"]'); };
      var statusEl = q("status"), mathEl = q("math"), playBtn = q("play");
      var STEPS = [{ t: "fwd", l: 0 }, { t: "fwd", l: 1 }, { t: "fwd", l: 2 }, { t: "loss" },
        { t: "bwd", l: 2 }, { t: "bwd", l: 1 }, { t: "bwd", l: 0 }, { t: "upd" }];

      function initWeights() {
        W = []; B = [];
        for (var l = 1; l < sizes.length; l++) {
          var nin = sizes[l - 1], nout = sizes[l], sc = Math.sqrt(2 / (nin + nout));
          W.push(Array.from({ length: nout }, function () {
            return Array.from({ length: nin }, function () { return randn() * sc * 2; });
          }));
          B.push(Array.from({ length: nout }, function () { return randn() * 0.25; }));
        }
        reset();
      }
      function reset() {
        acts = [x0.slice()]; zs = []; deltas = []; gW = []; gB = [];
        for (var l = 0; l < NL; l++) { zs.push(null); acts.push(null); deltas.push(null); gW.push(null); gB.push(null); }
        step = 0; loss = 0; anim = null;
      }
      function doFwd(l) {
        var prev = acts[l], z = [], a = [];
        for (var i = 0; i < sizes[l + 1]; i++) {
          var s = B[l][i];
          for (var j = 0; j < prev.length; j++) s += W[l][i][j] * prev[j];
          z.push(s); a.push(l === NL - 1 ? sigmoid(s) : tanh(s));
        }
        zs[l] = z; acts[l + 1] = a;
      }
      function doLoss() {
        var p = acts[NL]; loss = 0;
        for (var i = 0; i < p.length; i++) {
          var qv = Math.min(1 - 1e-9, Math.max(1e-9, p[i]));
          loss += -(target[i] * Math.log(qv) + (1 - target[i]) * Math.log(1 - qv));
        }
      }
      function doBwd(l) {
        var d, i, j;
        if (l === NL - 1) {
          d = acts[NL].map(function (p, i) { return p - target[i]; });
        } else {
          d = new Array(sizes[l + 1]).fill(0);
          for (i = 0; i < sizes[l + 2]; i++) for (j = 0; j < sizes[l + 1]; j++) d[j] += W[l + 1][i][j] * deltas[l + 1][i];
          for (j = 0; j < d.length; j++) d[j] *= dtanh(zs[l][j]);
        }
        deltas[l] = d;
        gB[l] = d.slice();
        gW[l] = d.map(function (di) { return acts[l].map(function (aj) { return di * aj; }); });
      }
      function doUpd() {
        for (var l = 0; l < NL; l++) for (var i = 0; i < W[l].length; i++) {
          B[l][i] -= lr * gB[l][i];
          for (var j = 0; j < W[l][i].length; j++) W[l][i][j] -= lr * gW[l][i][j];
        }
        reset();
        for (var k = 0; k < NL; k++) doFwd(k);
        doLoss();
        step = 4;
      }
      function nodePos(l, i) {
        var Wd = o.w, H = o.h, pad = 54;
        var x = pad + (Wd - 2 * pad) * (l / (sizes.length - 1));
        var n = sizes[l], gap = Math.min(54, (H - 80) / Math.max(1, n - 1 || 1));
        return { x: x, y: H / 2 + (i - (n - 1) / 2) * gap };
      }

      function draw() {
        var P = pal();
        o.fit(); clear(o);
        var ctx = o.ctx, l, i, j;
        var fwdDone = function (l) { return acts[l + 1] !== null; };
        var bwdDone = function (l) { return deltas[l] !== null; };
        for (l = 0; l < NL; l++) {
          var aF = anim && anim.type === "fwd" && anim.l === l;
          var aB = anim && anim.type === "bwd" && anim.l === l;
          var lit = fwdDone(l);
          for (i = 0; i < sizes[l + 1]; i++) for (j = 0; j < sizes[l]; j++) {
            var p1 = nodePos(l, j), p2 = nodePos(l + 1, i);
            ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
            if (bwdDone(l) && step > 4 + (NL - 1 - l)) {
              var g = Math.abs(gW[l][i][j]);
              ctx.strokeStyle = rgba(P.warn, 0.14 + Math.min(0.78, g * 3));
              ctx.lineWidth = 0.6 + Math.min(3.4, g * 9);
            } else {
              ctx.strokeStyle = wColor(P, W[l][i][j], (lit || aF || aB) ? 1 : 0.2);
              ctx.lineWidth = (lit || aF || aB) ? 0.5 + Math.min(3, Math.abs(W[l][i][j]) * 1.5) : 0.6;
            }
            ctx.stroke();
          }
          if (aF || aB) {
            for (i = 0; i < sizes[l + 1]; i++) for (j = 0; j < sizes[l]; j++) {
              var r1 = nodePos(l, j), r2 = nodePos(l + 1, i), s = aF ? anim.t : 1 - anim.t;
              ctx.beginPath();
              ctx.arc(r1.x + (r2.x - r1.x) * s, r1.y + (r2.y - r1.y) * s, aF ? 2.8 : 3.2, 0, 7);
              ctx.fillStyle = aF ? rgba(P.acc, 0.85) : rgba(P.hot, 0.9); ctx.fill();
            }
          }
        }
        for (l = 0; l < sizes.length; l++) {
          for (i = 0; i < sizes[l]; i++) {
            var p = nodePos(l, i), a = acts[l] ? acts[l][i] : null;
            if (l > 0 && deltas[l - 1]) {
              var dd = Math.abs(deltas[l - 1][i]);
              ctx.beginPath(); ctx.arc(p.x, p.y, 16 + Math.min(9, dd * 22), 0, 7);
              ctx.strokeStyle = rgba(P.hot, 0.32 + Math.min(0.62, dd * 3));
              ctx.lineWidth = 2; ctx.stroke();
            }
            ctx.beginPath(); ctx.arc(p.x, p.y, 15, 0, 7);
            var vv = a === null ? 0 : (l === 0 ? a : (l === sizes.length - 1 ? a : (a + 1) / 2));
            ctx.fillStyle = a === null ? P.bg : actColor(P, vv); ctx.fill();
            ctx.strokeStyle = P.line; ctx.lineWidth = 1.2; ctx.stroke();
            if (a !== null) txt(ctx, a.toFixed(2), p.x, p.y, actText(P, vv), 9.5, "center", "700");
            if (l > 0 && deltas[l - 1]) txt(ctx, "δ " + deltas[l - 1][i].toFixed(3), p.x, p.y + 26, P.hot, 9, "center", "700");
            if (l === sizes.length - 1) txt(ctx, "y=" + target[i], p.x + 33, p.y, P.ok, 10, "left", "700");
          }
          var lp = nodePos(l, 0);
          txt(ctx, l === 0 ? "x" : (l === sizes.length - 1 ? "ŷ" : "a(" + l + ")"), lp.x, 15, P.dim, 11, "center", "700");
        }
        if (acts[NL]) txt(ctx, "L = " + loss.toFixed(4), o.w - 8, o.h - 12, P.warn, 12, "right", "700");
      }

      function panel() {
        var s = "", i, l;
        if (step === 0) {
          mathEl.textContent = "READY\n\nx      = [" + x0.map(f2).join(", ") + "]\ntarget = [" + target.join(", ") + "]\n\n" +
            "Press ▶ to run one forward pass, compute\nthe loss, then propagate the error backwards\nthrough every layer.";
          return;
        }
        var cur = STEPS[Math.min(step - 1, STEPS.length - 1)];
        if (cur.t === "fwd") {
          l = cur.l;
          s = "FORWARD · layer " + (l + 1) + "  (" + sizes[l] + " → " + sizes[l + 1] + ")\n";
          s += "z(" + (l + 1) + ") = W(" + (l + 1) + ")·a(" + l + ") + b(" + (l + 1) + ")\n──────────────────────────────────\n";
          s += "worked example — unit 1:\n";
          s += dotLines(W[l][0].map(function (w, j) { return [w, acts[l][j]]; }),
                        "z1", B[l][0], zs[l][0]) + "\n\n";
          s += "all units\n";
          for (i = 0; i < sizes[l + 1]; i++) {
            s += "  z" + (i + 1) + " = " + (zs[l][i] < 0 ? "" : " ") + zs[l][i].toFixed(4) + "\n";
          }
          s += "\na(" + (l + 1) + ") = " + (l === NL - 1 ? "σ" : "tanh") + "(z)\n";
          for (i = 0; i < sizes[l + 1]; i++) {
            s += "  a" + (i + 1) + " = " + (acts[l + 1][i] < 0 ? "" : " ") + acts[l + 1][i].toFixed(4) + "\n";
          }
        } else if (cur.t === "loss") {
          s = "LOSS  (binary cross-entropy, per output)\n──────────────────────────────────\n";
          s += "L = -Σ [ y·log(ŷ) + (1-y)·log(1-ŷ) ]\n\n";
          for (i = 0; i < sizes[NL]; i++) {
            var pp = acts[NL][i];
            s += " unit " + (i + 1) + ":  ŷ=" + pp.toFixed(4) + "  y=" + target[i] + "\n";
            s += "          L_" + (i + 1) + " = " +
              (-(target[i] * Math.log(pp) + (1 - target[i]) * Math.log(1 - pp))).toFixed(4) + "\n";
          }
          s += "\n L = " + loss.toFixed(4);
        } else if (cur.t === "bwd") {
          l = cur.l;
          if (l === NL - 1) {
            s = "BACKWARD · output layer  δ(" + (l + 1) + ")\n──────────────────────────────────\n";
            s += "∂L/∂ŷᵢ  = (ŷᵢ - yᵢ) / [ŷᵢ(1-ŷᵢ)]\nσ'(zᵢ)  = ŷᵢ(1-ŷᵢ)\n";
            s += "         ── the two cancel ──\nδᵢ = ∂L/∂zᵢ = ŷᵢ - yᵢ\n\n";
            for (i = 0; i < sizes[l + 1]; i++) {
              s += " δ" + (i + 1) + " = " + acts[NL][i].toFixed(4) + " - " + target[i] +
                " = " + deltas[l][i].toFixed(4) + "\n";
            }
          } else {
            s = "BACKWARD · hidden layer  δ(" + (l + 1) + ")\n──────────────────────────────────\n";
            s += "δ(" + (l + 1) + ") = ( W(" + (l + 2) + ")ᵀ · δ(" + (l + 2) + ") ) ⊙ tanh'(z(" + (l + 1) + "))\n\n";
            var pairs0 = [], sum0 = 0;
            for (i = 0; i < sizes[l + 2]; i++) {
              pairs0.push([W[l + 1][i][0], deltas[l + 1][i]]);
              sum0 += W[l + 1][i][0] * deltas[l + 1][i];
            }
            var dz0 = dtanh(zs[l][0]);
            s += "worked example — unit 1:\n";
            s += "(W(" + (l + 2) + ")ᵀδ(" + (l + 2) + "))₁\n";
            s += dotLines(pairs0, "sum", null, sum0) + "\n";
            s += "    tanh'(z₁) = 1 - a₁² = " + dz0.toFixed(4) + "\n";
            s += "    δ₁ = " + sum0.toFixed(4) + " × " + dz0.toFixed(4) + "\n";
            s += "       = " + deltas[l][0].toFixed(4) + "\n\n";
            s += "all units\n";
            s += "        Wᵀδ      σ'(z)        δ\n";
            for (var jj = 0; jj < sizes[l + 1]; jj++) {
              var sum = 0;
              for (i = 0; i < sizes[l + 2]; i++) sum += W[l + 1][i][jj] * deltas[l + 1][i];
              var dz = dtanh(zs[l][jj]);
              s += "  " + (jj + 1) + "  " + (sum < 0 ? "" : " ") + sum.toFixed(4) +
                   "  " + dz.toFixed(4) +
                   "  " + (deltas[l][jj] < 0 ? "" : " ") + deltas[l][jj].toFixed(4) + "\n";
            }
            s += "\n";
          }
          s += "\n∇W(" + (l + 1) + ") = δ(" + (l + 1) + ") · a(" + l + ")ᵀ    [" + sizes[l + 1] + "×" + sizes[l] + "]\n";
          for (i = 0; i < Math.min(2, sizes[l + 1]); i++) {
            s += "  ∂L/∂W" + (i + 1) + "₁ = " + deltas[l][i].toFixed(4) + " × " + acts[l][0].toFixed(4) +
              " = " + gW[l][i][0].toFixed(5) + "\n";
          }
          s += "∇b(" + (l + 1) + ") = δ(" + (l + 1) + ")\n";
        } else {
          s = "PARAMETER UPDATE   η = " + lr.toFixed(2) + "\n──────────────────────────────────\n";
          s += "W ← W - η·∇W      b ← b - η·∇b\n\n";
          var np = 0;
          for (i = 1; i < sizes.length; i++) np += sizes[i] * (sizes[i - 1] + 1);
          s += "All " + np + " parameters updated.\n\nnew loss after the step: " + loss.toFixed(4) + "\n";
          s += "(forward pass re-run automatically)\n\nPress ▶ again to repeat — the loss\nshould keep falling.";
        }
        mathEl.textContent = s;
      }
      function status() {
        var names = { fwd: "forward", loss: "loss", bwd: "backward", upd: "update" };
        if (step === 0) {
          statusEl.textContent = "Ready — 3→4→4→2 network, target y = [" + target.join(", ") + "].";
          return;
        }
        var c = STEPS[Math.min(step - 1, STEPS.length - 1)];
        statusEl.textContent = "Step " + Math.min(step, STEPS.length) + "/" + STEPS.length + " — " + names[c.t] +
          (c.l !== undefined ? " at layer " + (c.l + 1) : "") + "   ·   L = " + loss.toFixed(4);
      }
      function advance(cb) {
        if (step >= STEPS.length) { step = 0; reset(); draw(); panel(); status(); if (cb) cb(); return; }
        var c = STEPS[step];
        if (c.t === "fwd" || c.t === "bwd") {
          anim = { type: c.t, l: c.l, t: 0 };
          (function run() {
            if (!anim) return;
            anim.t += 0.035;
            if (anim.t >= 1) {
              anim = null;
              if (c.t === "fwd") doFwd(c.l); else doBwd(c.l);
              step++; draw(); panel(); status(); if (cb) cb(); return;
            }
            draw(); requestAnimationFrame(run);
          })();
        } else {
          if (c.t === "loss") { doLoss(); step++; } else { doUpd(); step = STEPS.length; }
          draw(); panel(); status();
          if (cb) setTimeout(cb, 60);
        }
      }
      playBtn.onclick = function () {
        if (playing) { playing = false; anim = null; playBtn.textContent = "▶ Full cycle (forward → backward)"; return; }
        playing = true; playBtn.textContent = "⏸ Pause";
        step = 0; reset(); draw();
        (function chain() {
          if (!playing) return;
          if (step >= STEPS.length - 1 && STEPS[step - 1] && STEPS[step - 1].t === "bwd") {
            playing = false; playBtn.textContent = "▶ Full cycle (forward → backward)"; return;
          }
          advance(function () { if (playing) setTimeout(chain, 320); });
        })();
      };
      q("step").onclick = function () { playing = false; advance(); };
      q("upd").onclick = function () {
        playing = false;
        if (deltas[0] === null) { statusEl.textContent = "Run the backward pass first — no gradients yet."; return; }
        doUpd(); step = STEPS.length; draw(); panel();
        statusEl.textContent = "Weights updated with η = " + lr.toFixed(2) + "  ·  new L = " + loss.toFixed(4);
      };
      q("reset").onclick = function () { playing = false; initWeights(); draw(); panel(); status(); };
      q("lr").oninput = function () { lr = +this.value; q("lrv").textContent = lr.toFixed(2); };

      initWeights();
      return function () { draw(); panel(); status(); };
    }
  };

  /* ══════════════════════════════════════════════════ 6 · TRAINING LAB */
  REG.trainlab = {
    title: "Training laboratory — a real network learning, live",
    blurb: "A genuine MLP trained in your browser with the equations above: mini-batch SGD, binary cross-entropy, optional momentum. No pretrained weights. Watch the decision boundary bend around the data as the loss falls.",
    html:
      '<div class="viz-grid">' +
      '  <div class="viz-stage"><canvas data-c="train" data-h="420"></canvas>' +
      '    <div class="viz-ctrls">' +
      '      <button class="viz-btn prim" data-el="run">▶ Train</button>' +
      '      <button class="viz-btn" data-el="stepb">+1 epoch</button>' +
      '      <button class="viz-btn" data-el="resetb">↻ Reset weights</button>' +
      '    </div>' +
      '    <div class="viz-ctrls">' +
      '      <label class="viz-sl"><span>dataset</span><select data-el="data">' +
      '        <option value="xor">XOR (4 clusters)</option><option value="circles">Concentric circles</option>' +
      '        <option value="spiral">Two spirals</option><option value="moons">Two moons</option>' +
      '        <option value="linear">Linearly separable</option></select></label>' +
      '      <label class="viz-sl"><span>hidden layers</span><select data-el="arch">' +
      '        <option value="">none (logistic regression)</option><option value="4">4</option>' +
      '        <option value="8,8" selected>8, 8</option><option value="16,16">16, 16</option>' +
      '        <option value="16,16,16">16, 16, 16</option></select></label>' +
      '      <label class="viz-sl"><span>activation</span><select data-el="act">' +
      '        <option value="tanh" selected>tanh</option><option value="relu">ReLU</option>' +
      '        <option value="sigmoid">sigmoid</option></select></label>' +
      '      <label class="viz-sl"><span>learning rate η <b data-el="lrv">0.100</b></span>' +
      '        <input type="range" data-el="lr" min="-3" max="0.3" step="0.05" value="-1"></label>' +
      '      <label class="viz-sl"><span>noise <b data-el="nzv">0.15</b></span>' +
      '        <input type="range" data-el="nz" min="0" max="0.5" step="0.01" value="0.15"></label>' +
      '      <label class="viz-chk"><input type="checkbox" data-el="mom" checked> momentum β = 0.9</label>' +
      '    </div>' +
      '    <div class="viz-stats">' +
      '      <div class="viz-stat"><div class="k">epoch</div><div class="v" data-el="stEp">0</div></div>' +
      '      <div class="viz-stat"><div class="k">loss</div><div class="v" data-el="stLoss">—</div></div>' +
      '      <div class="viz-stat"><div class="k">train acc</div><div class="v" data-el="stAcc">—</div></div>' +
      '      <div class="viz-stat"><div class="k">test acc</div><div class="v" data-el="stTest">—</div></div>' +
      '      <div class="viz-stat"><div class="k">params</div><div class="v" data-el="stPar">—</div></div>' +
      '    </div>' +
      '  </div>' +
      '  <div>' +
      '    <div class="viz-panel" style="margin-bottom:16px"><h5>Loss curve — BCE</h5><canvas data-c="curve" data-h="180"></canvas></div>' +
      '    <div class="viz-panel"><h5>What is running, exactly</h5><pre data-el="math"></pre></div>' +
      '  </div>' +
      "</div>",
    math:
      '<p><strong>Things to try.</strong></p>' +
      "<ul>" +
      '<li><strong>Set hidden layers to “none” on XOR.</strong> The boundary is a single straight line and accuracy wanders around chance — roughly 40–70% depending on where it happens to settle. XOR is not linearly separable; this is Minsky &amp; Papert’s 1969 objection, and the reason the field stalled for a decade.</li>' +
      "<li><strong>Now add one hidden layer of 4 units.</strong> It hits 100% every time. The hidden layer bends the input space until the classes <em>become</em> linearly separable; the output neuron then just draws its line in that new space.</li>" +
      "<li><strong>Push η to 2.0 on the spiral.</strong> The loss curve goes jagged or diverges — steps overshoot the valley floor. Then drop it to 0.001: correct direction, glacial progress. That is the learning-rate trade-off in one slider.</li>" +
      "<li><strong>Use sigmoid with three hidden layers</strong> and compare the early loss curve against tanh. That gap is the \\((1/4)^{L}\\) damping from the activations section, visible in real time.</li>" +
      "<li><strong>Turn noise to 0.5 with 16,16,16.</strong> The boundary grows islands around individual noisy points and test accuracy falls below train accuracy. That is overfitting, drawn.</li>" +
      "<li><strong>If a run stalls near 50%, hit “Reset weights”.</strong> Non-convex optimisation really does land in bad basins sometimes — especially on the spiral. Re-rolling the initialisation is not cheating; it is what everyone actually does.</li>" +
      "</ul>" +
      '<p><strong>Universal approximation, honestly stated.</strong> A single hidden layer with enough units can approximate any continuous function on a compact set (Cybenko 1989; Hornik 1991). The theorem says such a network <em>exists</em>. It says nothing about how many units you need, or whether gradient descent can find it. Depth is the empirical answer to that gap: deep nets reuse features and reach the same accuracy with exponentially fewer units.</p>' +
      '<p><strong>Optimisers.</strong> Plain descent is \\(\\theta\\leftarrow\\theta-\\eta\\nabla_\\theta\\mathcal{L}\\). Momentum accumulates a velocity, damping oscillation across steep ravines: \\(\\mathbf{v}_t=\\beta\\mathbf{v}_{t-1}+(1-\\beta)\\mathbf{g}_t,\\ \\theta_t=\\theta_{t-1}-\\eta\\mathbf{v}_t\\). Adam adds a per-parameter scale from the second moment with bias correction:</p>' +
      '<p class="formula">\\( \\hat{\\mathbf{m}}_t=\\dfrac{\\mathbf{m}_t}{1-\\beta_1^{t}},\\quad \\hat{\\mathbf{v}}_t=\\dfrac{\\mathbf{v}_t}{1-\\beta_2^{t}},\\quad \\theta_t=\\theta_{t-1}-\\eta\\dfrac{\\hat{\\mathbf{m}}_t}{\\sqrt{\\hat{\\mathbf{v}}_t}+\\epsilon} \\)</p>' +
      "<p>Defaults \\(\\beta_1=0.9,\\ \\beta_2=0.999,\\ \\epsilon=10^{-8}\\) work almost everywhere.</p>",

    build: function (root) {
      var q = function (n) { return root.querySelector('[data-el="' + n + '"]'); };
      var oM = setup(root.querySelector('[data-c="train"]'), 420);
      var oC = setup(root.querySelector('[data-c="curve"]'), 180);
      var ACT = { tanh: { f: tanh, d: dtanh }, relu: { f: relu, d: drelu }, sigmoid: { f: sigmoid, d: dsigmoid } };
      var net = null, train = [], test = [], hist = [], epoch = 0, running = false, raf = null, lastRender = 0;

      function genData(kind, n, noise) {
        var pts = [];
        for (var i = 0; i < n; i++) {
          var x, y, lab, k, t, r;
          if (kind === "xor") {
            x = Math.random() * 1.8 - 0.9; y = Math.random() * 1.8 - 0.9;
            if (Math.abs(x) < 0.12) x += 0.2 * Math.sign(x || 1);
            if (Math.abs(y) < 0.12) y += 0.2 * Math.sign(y || 1);
            lab = (x * y > 0) ? 1 : 0;
          } else if (kind === "circles") {
            var inner = i % 2 === 0;
            r = inner ? 0.15 + Math.random() * 0.28 : 0.62 + Math.random() * 0.28;
            t = Math.random() * Math.PI * 2;
            x = r * Math.cos(t); y = r * Math.sin(t); lab = inner ? 1 : 0;
          } else if (kind === "spiral") {
            k = i % 2; var frac = i / n;
            t = 2.6 * Math.PI * frac + k * Math.PI; r = 0.06 + 0.92 * frac;
            x = r * Math.cos(t); y = r * Math.sin(t); lab = k;
          } else if (kind === "moons") {
            k = i % 2; t = Math.PI * Math.random();
            if (k === 0) { x = 0.9 * Math.cos(t) - 0.2; y = 0.9 * Math.sin(t) - 0.25; }
            else { x = 0.9 * Math.cos(t + Math.PI) + 0.2; y = 0.9 * Math.sin(t + Math.PI) + 0.25; }
            lab = k;
          } else {
            x = Math.random() * 1.9 - 0.95; y = Math.random() * 1.9 - 0.95;
            lab = (0.8 * x + 0.6 * y + 0.05 > 0) ? 1 : 0;
          }
          x += randn() * noise * 0.4; y += randn() * noise * 0.4;
          pts.push({ x: x, y: y, lab: lab });
        }
        return pts;
      }

      function MLP(sizes, actName) {
        if (!ACT[actName]) actName = "tanh";
        this.sizes = sizes; this.act = ACT[actName]; this.actName = actName;
        this.W = []; this.B = []; this.vW = []; this.vB = [];
        for (var l = 1; l < sizes.length; l++) {
          var nin = sizes[l - 1], nout = sizes[l];
          var sc = actName === "relu" ? Math.sqrt(2 / nin) : Math.sqrt(2 / (nin + nout));
          this.W.push(Array.from({ length: nout }, function () {
            return Array.from({ length: nin }, function () { return randn() * sc; });
          }));
          this.B.push(new Array(nout).fill(0));
          this.vW.push(Array.from({ length: nout }, function () { return new Array(nin).fill(0); }));
          this.vB.push(new Array(nout).fill(0));
        }
        this.nL = this.W.length;
      }
      MLP.prototype.forward = function (x) {
        var acts = [x], zs = [];
        for (var l = 0; l < this.nL; l++) {
          var prev = acts[l], nout = this.W[l].length, z = new Array(nout), a = new Array(nout);
          for (var i = 0; i < nout; i++) {
            var s = this.B[l][i], wi = this.W[l][i];
            for (var j = 0; j < prev.length; j++) s += wi[j] * prev[j];
            z[i] = s;
            a[i] = (l === this.nL - 1) ? sigmoid(s) : this.act.f(s);
          }
          zs.push(z); acts.push(a);
        }
        return { acts: acts, zs: zs };
      };
      MLP.prototype.predict = function (x) { return this.forward(x).acts[this.nL][0]; };
      MLP.prototype.zeroGrad = function () {
        this.gW = this.W.map(function (m) { return m.map(function (r) { return new Array(r.length).fill(0); }); });
        this.gB = this.B.map(function (r) { return new Array(r.length).fill(0); });
      };
      MLP.prototype.accumulate = function (x, y) {
        var f = this.forward(x), acts = f.acts, zs = f.zs;
        var d = [acts[this.nL][0] - y];               // sigmoid + BCE  ⇒  δ(L) = ŷ − y
        for (var l = this.nL - 1; l >= 0; l--) {
          var prev = acts[l], i, j;
          for (i = 0; i < d.length; i++) {
            this.gB[l][i] += d[i];
            var gr = this.gW[l][i];
            for (j = 0; j < prev.length; j++) gr[j] += d[i] * prev[j];
          }
          if (l > 0) {
            var nd = new Array(prev.length).fill(0);
            for (i = 0; i < d.length; i++) {
              var wi = this.W[l][i];
              for (j = 0; j < prev.length; j++) nd[j] += wi[j] * d[i];
            }
            for (j = 0; j < nd.length; j++) nd[j] *= this.act.d(zs[l - 1][j]);
            d = nd;
          }
        }
      };
      MLP.prototype.stepSGD = function (lr, scale, mom) {
        for (var l = 0; l < this.nL; l++) for (var i = 0; i < this.W[l].length; i++) {
          var g = this.gB[l][i] * scale;
          if (mom) { this.vB[l][i] = 0.9 * this.vB[l][i] + 0.1 * g; g = this.vB[l][i] * 10; }
          this.B[l][i] -= lr * g;
          for (var j = 0; j < this.W[l][i].length; j++) {
            var gw = this.gW[l][i][j] * scale;
            if (mom) { this.vW[l][i][j] = 0.9 * this.vW[l][i][j] + 0.1 * gw; gw = this.vW[l][i][j] * 10; }
            this.W[l][i][j] -= lr * gw;
          }
        }
      };
      MLP.prototype.params = function () {
        var p = 0;
        for (var l = 0; l < this.nL; l++) p += this.W[l].length * (this.W[l][0].length + 1);
        return p;
      };

      function bce(set) {
        var s = 0;
        for (var i = 0; i < set.length; i++) {
          var p = set[i], qv = Math.min(1 - 1e-7, Math.max(1e-7, net.predict([p.x, p.y])));
          s += -(p.lab * Math.log(qv) + (1 - p.lab) * Math.log(1 - qv));
        }
        return s / set.length;
      }
      function acc(set) {
        var c = 0;
        for (var i = 0; i < set.length; i++) {
          if ((net.predict([set[i].x, set[i].y]) > 0.5 ? 1 : 0) === set[i].lab) c++;
        }
        return set.length ? c / set.length : 0;
      }
      function build() {
        var all = genData(q("data").value || "xor", 300, +q("nz").value);
        for (var i = all.length - 1; i > 0; i--) {
          var j = (Math.random() * (i + 1)) | 0, tmp = all[i]; all[i] = all[j]; all[j] = tmp;
        }
        train = all.slice(0, 210); test = all.slice(210);
        var hv = q("arch").value;
        var hid = hv ? hv.split(",").map(Number) : [];
        net = new MLP([2].concat(hid, [1]), q("act").value || "tanh");
        hist = []; epoch = 0;
        q("stPar").textContent = net.params();
        stats(); mathPanel(); render(true);
      }
      function runEpoch() {
        var lr = Math.pow(10, +q("lr").value), mom = q("mom").checked, bs = 20;
        var idx = train.map(function (_, i) { return i; });
        for (var i = idx.length - 1; i > 0; i--) {
          var j = (Math.random() * (i + 1)) | 0, t = idx[i]; idx[i] = idx[j]; idx[j] = t;
        }
        for (var s = 0; s < idx.length; s += bs) {
          var end = Math.min(s + bs, idx.length);
          net.zeroGrad();
          for (var k = s; k < end; k++) {
            var p = train[idx[k]];
            net.accumulate([p.x, p.y], p.lab);
          }
          net.stepSGD(lr, 1 / (end - s), mom);
        }
        epoch++;
        hist.push(bce(train));
        if (hist.length > 1200) hist.shift();
      }
      function render(force) {
        var now = (window.performance && performance.now) ? performance.now() : Date.now();
        if (!force && now - lastRender < 70) return;
        lastRender = now;
        var P = pal();
        oM.fit(); clear(oM);
        var ctx = oM.ctx, W = oM.w, H = oM.h;
        var R = Math.min(W, H) - 14, ox = (W - R) / 2, oy = (H - R) / 2;
        /* the domain must cover the data — Gaussian noise is unbounded */
        var D = 1.35;
        train.concat(test).forEach(function (p) {
          var m2 = Math.max(Math.abs(p.x), Math.abs(p.y)) + 0.06;
          if (m2 > D) D = m2;
        });
        var X = function (v) { return ox + (v + D) / (2 * D) * R; };
        var Y = function (v) { return oy + R - (v + D) / (2 * D) * R; };
        var N = 46, cell = R / N, c0 = hex2rgb(P.neg), c1 = hex2rgb(P.pos);
        for (var i = 0; i < N; i++) for (var j = 0; j < N; j++) {
          var vx = -D + (i + 0.5) / N * 2 * D, vy = -D + (j + 0.5) / N * 2 * D;
          var t = Math.max(0, Math.min(1, net.predict([vx, vy])));
          ctx.fillStyle = "rgba(" + Math.round(c0[0] + (c1[0] - c0[0]) * t) + "," +
            Math.round(c0[1] + (c1[1] - c0[1]) * t) + "," +
            Math.round(c0[2] + (c1[2] - c0[2]) * t) + "," +
            (0.10 + 0.30 * Math.abs(t - 0.5) * 2) + ")";
          ctx.fillRect(ox + i * cell - 0.5, oy + R - (j + 1) * cell - 0.5, cell + 1, cell + 1);
        }
        ctx.strokeStyle = P.line; ctx.lineWidth = 1; ctx.strokeRect(ox, oy, R, R);
        ctx.beginPath(); ctx.moveTo(X(0), oy); ctx.lineTo(X(0), oy + R);
        ctx.moveTo(ox, Y(0)); ctx.lineTo(ox + R, Y(0));
        ctx.strokeStyle = rgba(P.dim2, 0.4); ctx.stroke();
        train.forEach(function (p) {
          ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), 3.6, 0, 7);
          ctx.fillStyle = p.lab ? P.pos : P.neg; ctx.fill();
          ctx.strokeStyle = rgba(P.bg, 0.9); ctx.lineWidth = 1; ctx.stroke();
        });
        test.forEach(function (p) {
          ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), 3.6, 0, 7);
          ctx.strokeStyle = p.lab ? P.pos : P.neg; ctx.lineWidth = 1.6; ctx.stroke();
        });
        txt(ctx, "● train   ○ held-out test", ox + 6, oy + 12, P.dim2, 10.5, "left");

        oC.fit(); clear(oC);
        var c = oC.ctx, cw = oC.w, ch = oC.h, m = 30;
        c.strokeStyle = P.line; c.lineWidth = 1;
        var top = 1;
        if (hist.length) top = Math.max(0.75, Math.max.apply(null, hist.slice(0, 8)));
        for (var k = 0; k <= 4; k++) {
          var yy = m + (ch - 2 * m) * k / 4;
          c.beginPath(); c.moveTo(m, yy); c.lineTo(cw - 8, yy); c.stroke();
          txt(c, (top * (1 - k / 4)).toFixed(2), m - 6, yy, P.dim2, 9.5, "right");
        }
        if (hist.length > 1) {
          c.beginPath();
          hist.forEach(function (v, i) {
            var xx = m + (cw - m - 8) * (i / Math.max(1, hist.length - 1));
            var yv = m + (ch - 2 * m) * (1 - Math.min(1, v / top));
            i ? c.lineTo(xx, yv) : c.moveTo(xx, yv);
          });
          c.strokeStyle = P.acc; c.lineWidth = 2; c.stroke();
          txt(c, "L = " + hist[hist.length - 1].toFixed(4), cw - 10, m - 14, P.acc, 11.5, "right", "700");
        } else {
          txt(c, "no data yet — press Train", cw / 2, ch / 2, P.dim2, 11.5, "center");
        }
        txt(c, "epoch →", cw / 2, ch - 8, P.dim2, 10, "center");
      }
      function stats() {
        q("stEp").textContent = epoch;
        q("stLoss").textContent = hist.length ? hist[hist.length - 1].toFixed(4) : "—";
        q("stAcc").textContent = (acc(train) * 100).toFixed(1) + "%";
        q("stTest").textContent = (acc(test) * 100).toFixed(1) + "%";
      }
      function mathPanel() {
        var lr = Math.pow(10, +q("lr").value);
        var hv = q("arch").value, hid = hv ? hv.split(",").map(Number) : [];
        var a = q("act").value || "tanh";
        var s = "";
        s += "architecture : " + [2].concat(hid, [1]).join(" → ") + "\n";
        s += "hidden act.  : " + a + "\n";
        s += "output act.  : σ (sigmoid)\n";
        s += "loss         : binary cross-entropy\n";
        s += "optimiser    : SGD" + (q("mom").checked ? " + momentum β=0.9" : "") + "\n";
        s += "η            : " + lr.toFixed(4) + "\n";
        s += "batch size   : 20\n";
        s += "train / test : " + train.length + " / " + test.length + "\n";
        s += "parameters   : " + (net ? net.params() : 0) + "\n";
        s += "\nper mini-batch, for ℓ = L…1:\n";
        s += "  δ(L) = ŷ − y\n";
        s += "  δ(ℓ) = (W(ℓ+1)ᵀδ(ℓ+1)) ⊙ " + a + "'(z(ℓ))\n";
        s += "  ∇W(ℓ) = (1/B) Σ δ(ℓ) a(ℓ-1)ᵀ\n";
        s += "  ∇b(ℓ) = (1/B) Σ δ(ℓ)\n";
        s += q("mom").checked ? "  v ← 0.9v + 0.1∇   (rescaled)\n  θ ← θ − η·v\n" : "  θ ← θ − η·∇\n";
        q("math").textContent = s;
      }
      function loop() {
        if (!running) return;
        runEpoch(); runEpoch();
        stats(); render();
        raf = requestAnimationFrame(loop);
      }
      function stop() {
        running = false;
        q("run").textContent = "▶ Train";
        q("run").classList.add("prim");
        if (raf) cancelAnimationFrame(raf);
      }
      q("run").onclick = function () {
        running = !running;
        this.textContent = running ? "⏸ Pause" : "▶ Train";
        this.classList.toggle("prim", !running);
        if (running) loop(); else if (raf) cancelAnimationFrame(raf);
      };
      q("stepb").onclick = function () { runEpoch(); stats(); render(true); };
      q("resetb").onclick = function () { stop(); build(); };
      ["data", "arch", "act"].forEach(function (n) { q(n).onchange = function () { stop(); build(); }; });
      q("nz").oninput = function () { q("nzv").textContent = (+this.value).toFixed(2); };
      q("nz").onchange = function () { stop(); build(); };
      q("lr").oninput = function () { q("lrv").textContent = Math.pow(10, +this.value).toFixed(3); mathPanel(); };
      q("mom").onchange = mathPanel;

      build();
      return function () { render(true); };
    }
  };


  /* ═══════════════════════════════════════════ CNN SHARED HELPERS ═══════ */
  /* A small synthetic greyscale "image" generator — deterministic, so the
     numbers in the panel match what the user sees drawn.                    */
  function makeImage(kind, n) {
    var g = [], i, j, v;
    for (i = 0; i < n; i++) {
      g.push([]);
      for (j = 0; j < n; j++) {
        var y = i / (n - 1), x = j / (n - 1);
        if (kind === "edge") v = x < 0.5 ? 0.15 : 0.85;
        else if (kind === "corner") v = (x > 0.42 && y > 0.42) ? 0.85 : 0.15;
        else if (kind === "diag") v = (x + y > 1) ? 0.85 : 0.15;
        else if (kind === "cross") v = (Math.abs(x - 0.5) < 0.13 || Math.abs(y - 0.5) < 0.13) ? 0.88 : 0.12;
        else if (kind === "circle") v = (Math.pow(x - 0.5, 2) + Math.pow(y - 0.5, 2) < 0.075) ? 0.88 : 0.12;
        else if (kind === "grad") v = 0.1 + 0.8 * x;
        else if (kind === "stripes") v = (Math.floor(j / 2) % 2) ? 0.82 : 0.18;
        else v = 0.5;
        g[i].push(v);
      }
    }
    return g;
  }
  var KERNELS = {
    identity:  { name: "Identity",        k: [[0,0,0],[0,1,0],[0,0,0]] },
    edgev:     { name: "Vertical edge",   k: [[-1,0,1],[-1,0,1],[-1,0,1]] },
    edgeh:     { name: "Horizontal edge", k: [[-1,-1,-1],[0,0,0],[1,1,1]] },
    sobelx:    { name: "Sobel-x",         k: [[-1,0,1],[-2,0,2],[-1,0,1]] },
    sobely:    { name: "Sobel-y",         k: [[-1,-2,-1],[0,0,0],[1,2,1]] },
    laplace:   { name: "Laplacian",       k: [[0,-1,0],[-1,4,-1],[0,-1,0]] },
    blur:      { name: "Box blur",        k: [[1/9,1/9,1/9],[1/9,1/9,1/9],[1/9,1/9,1/9]] },
    sharpen:   { name: "Sharpen",         k: [[0,-1,0],[-1,5,-1],[0,-1,0]] }
  };
  /* valid / same convolution — actually cross-correlation, which is what every
     deep-learning framework calls "convolution" (no kernel flip).            */
  function conv2d(img, ker, stride, pad) {
    var n = img.length, k = ker.length;
    var out = Math.floor((n + 2 * pad - k) / stride) + 1;
    if (out < 1) return { map: [], out: 0 };
    var res = [], oi, oj, ki, kj;
    for (oi = 0; oi < out; oi++) {
      res.push([]);
      for (oj = 0; oj < out; oj++) {
        var s = 0;
        for (ki = 0; ki < k; ki++) for (kj = 0; kj < k; kj++) {
          var r = oi * stride + ki - pad, c = oj * stride + kj - pad;
          var px = (r < 0 || c < 0 || r >= n || c >= n) ? 0 : img[r][c];
          s += px * ker[ki][kj];
        }
        res[oi].push(s);
      }
    }
    return { map: res, out: out };
  }
  function pool2d(img, k, stride, mode) {
    var n = img.length, out = Math.floor((n - k) / stride) + 1, res = [];
    for (var oi = 0; oi < out; oi++) {
      res.push([]);
      for (var oj = 0; oj < out; oj++) {
        var best = mode === "max" ? -Infinity : 0, cnt = 0, bi = 0, bj = 0;
        for (var ki = 0; ki < k; ki++) for (var kj = 0; kj < k; kj++) {
          var r = oi * stride + ki, c = oj * stride + kj;
          if (r >= n || c >= n) continue;
          var v = img[r][c]; cnt++;
          if (mode === "max") { if (v > best) { best = v; bi = r; bj = c; } }
          else best += v;
        }
        res[oi].push(mode === "max" ? best : best / (cnt || 1));
      }
    }
    return { map: res, out: out };
  }
  /* draw a matrix as a heat grid; returns the cell size used */
  function drawGrid(ctx, P, mat, x, y, w, opts) {
    opts = opts || {};
    var n = mat.length;
    if (!n) return 0;
    var m = mat[0].length, cs = w / m;
    var lo = opts.lo, hi = opts.hi;
    if (lo === undefined) {
      lo = Infinity; hi = -Infinity;
      mat.forEach(function (r) { r.forEach(function (v) { if (v < lo) lo = v; if (v > hi) hi = v; }); });
      if (hi - lo < 1e-9) { hi = lo + 1; }
    }
    for (var i = 0; i < n; i++) for (var j = 0; j < m; j++) {
      var t = (mat[i][j] - lo) / (hi - lo);
      ctx.fillStyle = opts.diverging
        ? (mat[i][j] >= 0 ? rgba(P.pos, 0.12 + 0.86 * Math.min(1, Math.abs(mat[i][j]) / Math.max(1e-9, Math.max(Math.abs(lo), Math.abs(hi)))))
                          : rgba(P.neg, 0.12 + 0.86 * Math.min(1, Math.abs(mat[i][j]) / Math.max(1e-9, Math.max(Math.abs(lo), Math.abs(hi))))))
        : mix(P.bg, opts.tint || P.acc, Math.max(0, Math.min(1, t)));
      ctx.fillRect(x + j * cs, y + i * cs, cs + 0.5, cs + 0.5);
      if (opts.values && cs > 18) {
        var strong = opts.diverging
          ? Math.abs(mat[i][j]) / Math.max(1e-9, Math.max(Math.abs(lo), Math.abs(hi))) > 0.45
          : t > 0.55;
        txt(ctx, mat[i][j].toFixed(opts.dp === undefined ? 2 : opts.dp),
          x + j * cs + cs / 2, y + i * cs + cs / 2,
          strong ? P.onAcc : P.txt, Math.min(11, cs / 3.4), "center", "700");
      }
    }
    if (opts.gridlines !== false) {
      ctx.strokeStyle = rgba(P.dim2, 0.35); ctx.lineWidth = 0.6;
      for (var gi = 0; gi <= n; gi++) {
        ctx.beginPath(); ctx.moveTo(x, y + gi * cs); ctx.lineTo(x + m * cs, y + gi * cs); ctx.stroke();
      }
      for (var gj = 0; gj <= m; gj++) {
        ctx.beginPath(); ctx.moveTo(x + gj * cs, y); ctx.lineTo(x + gj * cs, y + n * cs); ctx.stroke();
      }
    }
    return cs;
  }

  /* ═══════════════════════════════════════════ 7 · CONVOLUTION ═════════ */
  REG.conv = {
    title: "Convolution — one kernel sliding across an image",
    blurb: "The kernel steps across the input; at every position it computes a dot product with the patch underneath and writes one number into the feature map. Press play and watch the map fill in. The panel shows the full sum for the current position.",
    html:
      '<div class="viz-grid">' +
      '  <div class="viz-stage"><canvas data-c="conv" data-h="400"></canvas>' +
      '    <div class="viz-ctrls">' +
      '      <button class="viz-btn prim" data-el="play">▶ Slide the kernel</button>' +
      '      <button class="viz-btn" data-el="step">Step</button>' +
      '      <button class="viz-btn" data-el="reset">↻ Reset</button>' +
      '      <label class="viz-sl"><span>speed <b data-el="spdv">1.0×</b></span>' +
      '        <input type="range" data-el="spd" min="0.25" max="4" step="0.25" value="1"></label>' +
      '    </div>' +
      '    <div class="viz-ctrls">' +
      '      <label class="viz-sl"><span>input</span><select data-el="img">' +
      '        <option value="cross" selected>cross</option><option value="edge">vertical edge</option>' +
      '        <option value="diag">diagonal</option><option value="circle">disc</option>' +
      '        <option value="corner">corner</option><option value="stripes">stripes</option>' +
      '        <option value="grad">gradient</option></select></label>' +
      '      <label class="viz-sl"><span>kernel</span><select data-el="ker"></select></label>' +
      '      <label class="viz-sl"><span>stride s <b data-el="sv">1</b></span>' +
      '        <input type="range" data-el="s" min="1" max="3" step="1" value="1"></label>' +
      '      <label class="viz-sl"><span>padding p <b data-el="pv">0</b></span>' +
      '        <input type="range" data-el="p" min="0" max="2" step="1" value="0"></label>' +
      '      <label class="viz-chk"><input type="checkbox" data-el="relu"> apply ReLU to the output</label>' +
      '    </div>' +
      '    <div class="viz-status" data-el="status"></div>' +
      '  </div>' +
      '  <div class="viz-panel"><h5>This position, term by term</h5><pre data-el="math"></pre></div>' +
      "</div>",
    math:
      '<p>A convolutional layer replaces the dense \\(W\\mathbf{a}\\) with a small kernel applied at every location. For a single input channel, output pixel \\((i,j)\\) is</p>' +
      '<p class="formula">\\( y_{ij}=\\sum_{u=0}^{k-1}\\sum_{v=0}^{k-1} x_{\\,si+u-p,\\;sj+v-p}\\;w_{uv} \\;+\\; b \\)</p>' +
      '<p>with kernel size \\(k\\), stride \\(s\\) and padding \\(p\\). Strictly this is <em>cross-correlation</em> — true convolution flips the kernel. Every framework calls it convolution anyway, and since \\(w\\) is learned the flip is irrelevant: the network simply learns the flipped filter.</p>' +
      '<p><strong>Three assumptions, baked in.</strong></p>' +
      "<ul>" +
      "<li><strong>Locality</strong> — each output looks at a \\(k\\times k\\) patch, not the whole image.</li>" +
      "<li><strong>Parameter sharing</strong> — the same \\(k^2\\) weights are reused at every position. An edge detector learned in one corner works everywhere.</li>" +
      "<li><strong>Translation equivariance</strong> — shift the input and the feature map shifts identically: \\(f(T_\\delta x)=T_\\delta f(x)\\).</li>" +
      "</ul>" +
      '<p><strong>What that saves.</strong> A dense layer mapping \\(224\\times224\\times3\\) to one unit needs \\(150{,}528\\) weights. A \\(3\\times3\\) kernel over 3 channels needs \\(3\\cdot3\\cdot3+1=28\\) — and it produces a whole feature map, not one number.</p>' +
      '<p><strong>Multiple channels.</strong> With \\(C_{\\text{in}}\\) input channels and \\(C_{\\text{out}}\\) filters the kernel is a 4-D tensor \\(W\\in\\mathbb{R}^{C_{\\text{out}}\\times C_{\\text{in}}\\times k\\times k}\\), and</p>' +
      '<p class="formula">\\( y^{(c)}_{ij}=\\sum_{d=1}^{C_{\\text{in}}}\\sum_{u,v} x^{(d)}_{si+u-p,\\;sj+v-p}\\,w^{(c,d)}_{uv}+b^{(c)} \\)</p>' +
      '<p>Each filter sums across <em>all</em> input channels — so a conv layer\'s output depth equals the number of filters, not the number of input channels.</p>' +
      '<p><strong>Backprop through a convolution</strong> is another convolution. \\(\\partial\\mathcal{L}/\\partial W\\) is the input cross-correlated with the output gradient, and \\(\\partial\\mathcal{L}/\\partial x\\) is the output gradient convolved with the <em>flipped</em> kernel (a "transposed convolution"). The (BP2) pattern — backward is forward through the transpose — holds here exactly as it did for dense layers.</p>',

    build: function (root) {
      var o = setup(root.querySelector('[data-c="conv"]'), 400);
      var q = function (n) { return root.querySelector('[data-el="' + n + '"]'); };
      var N = 9, img = makeImage("cross", N), kerKey = "edgev";
      var pos = -1, playing = false, timer = null, speed = 1;

      var kerSel = q("ker");
      Object.keys(KERNELS).forEach(function (k) {
        var op = document.createElement("option");
        op.value = k; op.textContent = KERNELS[k].name;
        if (k === kerKey) op.selected = true;
        kerSel.appendChild(op);
      });
      kerSel.value = kerKey;            /* never rely on option.selected alone */

      function curKer() {
        return KERNELS[kerSel.value] ? kerSel.value : kerKey;
      }
      function params() {
        return { s: +q("s").value, p: +q("p").value, ker: KERNELS[curKer()].k };
      }
      function result() {
        var P = params(), r = conv2d(img, P.ker, P.s, P.p);
        if (q("relu").checked) r.map = r.map.map(function (row) { return row.map(relu); });
        return r;
      }

      function draw() {
        var P = pal(), pr = params(), r = result();
        o.fit(); clear(o);
        var ctx = o.ctx, W = o.w, H = o.h;
        var k = pr.ker.length, out = r.out;
        var M = 12, gap = 10, symW = 20;

        /* ---- layout: [input] ⊛ [kernel] = [feature map], all fitted to W ---- */
        var kCell = 30, cellMin = 7;
        var budget = W - 2 * M - 4 * gap - 2 * symW;
        var padCells = 2 * pr.p;
        var units = (N + padCells) + Math.max(1, out);          /* in + out cells */
        var c = (budget - k * kCell) / units;
        if (c < 14) {                                           /* shrink the kernel too */
          kCell = Math.max(16, kCell - (14 - c) * units / k);
          c = (budget - k * kCell) / units;
        }
        c = Math.max(cellMin, Math.min(28, c));
        /* also bound by height so the formula strip below always fits */
        var gridTopPre = 50, maxBlockH = H - gridTopPre - 60;
        c = Math.min(c, maxBlockH / (N + padCells), maxBlockH / Math.max(1, out));
        c = Math.max(cellMin, c);
        kCell = Math.min(kCell, maxBlockH / k);
        var kW = k * kCell, inW = N * c, outW = Math.max(1, out) * c;
        var padPx = pr.p * c;
        var totalW = (inW + 2 * padPx) + gap + symW + gap + kW + gap + symW + gap + outW;
        if (totalW > W - 2 * M) {                    /* last-resort shrink */
          var sc = (W - 2 * M) / totalW;
          c *= sc; kCell *= sc;
          kW = k * kCell; inW = N * c; outW = Math.max(1, out) * c; padPx = pr.p * c;
          totalW = (inW + 2 * padPx) + gap + symW + gap + kW + gap + symW + gap + outW;
        }
        var x = M + Math.max(0, (W - 2 * M - totalW) / 2);

        var blockH = Math.max(inW + 2 * padPx, kW, outW);
        var gridTop = gridTopPre;
        var inY = gridTop + (blockH - inW) / 2;
        var kY = gridTop + (blockH - kW) / 2;
        var oY = gridTop + (blockH - outW) / 2;

        var inX = x + padPx;
        var sym1 = x + inW + 2 * padPx + gap + symW / 2;
        var kX = x + inW + 2 * padPx + gap + symW + gap;
        var sym2 = kX + kW + gap + symW / 2;
        var oX = kX + kW + gap + symW + gap;

        /* ---- input ---- */
        fitText(ctx, "input  " + N + "×" + N, inX, inY - 15, W - M - inX, P.dim, 11, "left", "700");
        drawGrid(ctx, P, img, inX, inY, inW, { lo: 0, hi: 1, values: false });
        if (pr.p > 0) {
          ctx.strokeStyle = rgba(P.dim2, 0.55); ctx.setLineDash([3, 3]); ctx.lineWidth = 1;
          ctx.strokeRect(inX - padPx, inY - padPx, inW + 2 * padPx, inW + 2 * padPx);
          ctx.setLineDash([]);
          txt(ctx, "zero pad " + pr.p, inX - padPx, inY - padPx - 8, P.dim2, 9.5, "left");
        }

        /* current window */
        var oi = -1, oj = -1;
        if (pos >= 0 && out > 0) { oi = Math.floor(pos / out); oj = pos % out; }
        if (oi >= 0) {
          var wx = inX + (oj * pr.s - pr.p) * c, wy = inY + (oi * pr.s - pr.p) * c;
          ctx.fillStyle = rgba(P.warn, 0.18); ctx.fillRect(wx, wy, k * c, k * c);
          ctx.strokeStyle = P.warn; ctx.lineWidth = 2.4; ctx.strokeRect(wx, wy, k * c, k * c);
        }

        /* ---- operators ---- */
        txt(ctx, "⊛", sym1, gridTop + blockH / 2, P.dim2, 17, "center", "700");
        txt(ctx, "=", sym2, gridTop + blockH / 2, P.dim2, 17, "center", "700");

        /* ---- kernel ---- */
        fitText(ctx, "kernel  " + k + "×" + k, kX, kY - 15, W - M - kX, P.dim, 11, "left", "700");
        drawGrid(ctx, P, pr.ker, kX, kY, kW, { diverging: true, values: kCell > 18, dp: 2 });
        fitText(ctx, KERNELS[curKer()].name, kX + kW / 2, kY + kW + 14, kW + 24, P.warn, 10.5, "center", "700");

        /* ---- feature map ---- */
        fitText(ctx, "feature map  " + out + "×" + out, oX, oY - 15, W - M - oX, P.dim, 11, "left", "700");
        if (out > 0) {
          var lo = Infinity, hi = -Infinity;
          r.map.forEach(function (row) { row.forEach(function (v) { if (v < lo) lo = v; if (v > hi) hi = v; }); });
          if (hi - lo < 1e-9) hi = lo + 1;
          for (var i2 = 0; i2 < out; i2++) for (var j2 = 0; j2 < out; j2++) {
            var idx = i2 * out + j2, v = r.map[i2][j2];
            var done = (pos < 0 || idx <= pos);
            ctx.fillStyle = done ? mix(P.bg, P.acc, (v - lo) / (hi - lo)) : rgba(P.dim2, 0.09);
            ctx.fillRect(oX + j2 * c, oY + i2 * c, c + 0.5, c + 0.5);
            if (done && c > 24) {
              txt(ctx, v.toFixed(1), oX + j2 * c + c / 2, oY + i2 * c + c / 2,
                (v - lo) / (hi - lo) > 0.55 ? P.onAcc : P.txt, Math.min(10, c / 3.2), "center", "700");
            }
          }
          ctx.strokeStyle = rgba(P.dim2, 0.35); ctx.lineWidth = 0.6;
          for (var g = 0; g <= out; g++) {
            ctx.beginPath(); ctx.moveTo(oX, oY + g * c); ctx.lineTo(oX + outW, oY + g * c); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(oX + g * c, oY); ctx.lineTo(oX + g * c, oY + outW); ctx.stroke();
          }
          if (oi >= 0) {
            ctx.strokeStyle = P.warn; ctx.lineWidth = 2.4;
            ctx.strokeRect(oX + oj * c, oY + oi * c, c, c);
          }
        } else {
          fitText(ctx, "kernel is larger than the padded input", oX, oY + 16, W - oX - M, P.hot, 11, "left");
        }

        /* ---- formula strip, always inside the canvas ---- */
        var maxW = W - 2 * M;
        var fy = gridTop + blockH + 30;
        fitText(ctx, "out = ⌊(n + 2p − k)/s⌋ + 1  =  ⌊(" + N + " + 2·" + pr.p + " − " + k + ")/" + pr.s + "⌋ + 1  =  " + out,
          W / 2, fy, maxW, P.acc, 12.5, "center", "700");
        fitText(ctx, "this layer: k² + 1 = " + (k * k) + " + 1 = " + (k * k + 1) + " parameters, reused at all " +
          (out * out) + " positions   ·   a dense layer on the same input would need " + (N * N) + " weights per unit",
          W / 2, fy + 21, maxW, P.dim2, 11, "center");
      }

      function panel() {
        var pr = params(), r = result(), k = pr.ker.length, out = r.out, s = "";
        if (out < 1) { q("math").textContent = "The kernel is larger than the padded input —\nno valid output positions."; return; }
        if (pos < 0) {
          s = "READY\n\ninput      " + N + "×" + N + "\nkernel     " + k + "×" + k + "  (" + KERNELS[curKer()].name + ")\n";
          s += "stride     " + pr.s + "\npadding    " + pr.p + "\n";
          s += "output     " + out + "×" + out + "\n\n";
          s += "out = ⌊(n + 2p − k)/s⌋ + 1\n    = ⌊(" + N + " + " + (2 * pr.p) + " − " + k + ")/" + pr.s + "⌋ + 1\n    = " + out + "\n\n";
          s += "Press ▶ to slide the kernel across\nthe input, one output pixel at a time.";
          q("math").textContent = s; return;
        }
        var oi = Math.floor(pos / out), oj = pos % out;
        s = "OUTPUT PIXEL  y[" + oi + "][" + oj + "]\n──────────────────────────────────\n";
        s += "window top-left in input: (" + (oi * pr.s - pr.p) + ", " + (oj * pr.s - pr.p) + ")\n\n";
        var terms = [], sum = 0;
        for (var u = 0; u < k; u++) for (var v = 0; v < k; v++) {
          var rr2 = oi * pr.s + u - pr.p, cc = oj * pr.s + v - pr.p;
          var inside = !(rr2 < 0 || cc < 0 || rr2 >= N || cc >= N);
          var px = inside ? img[rr2][cc] : 0;
          var w = pr.ker[u][v];
          sum += px * w;
          if (Math.abs(w) > 1e-9) {
            terms.push("  x[" + (rr2 < 0 || rr2 >= N ? "·" : rr2) + "][" + (cc < 0 || cc >= N ? "·" : cc) + "]·w[" + u + "][" + v + "]  = " +
              px.toFixed(2) + " × " + w.toFixed(2) + " = " + (px * w).toFixed(3) + (inside ? "" : "   (pad)"));
          }
        }
        s += "y = Σ x·w over the window\n\n" + terms.join("\n");
        s += "\n\n  Σ = " + sum.toFixed(4);
        if (q("relu").checked) s += "\n  ReLU(" + sum.toFixed(4) + ") = " + relu(sum).toFixed(4);
        s += "\n\nprogress: " + (pos + 1) + " / " + (out * out) + " output pixels";
        q("math").textContent = s;
      }
      function status() {
        var r = result();
        q("status").textContent = pos < 0
          ? "Ready — " + N + "×" + N + " input, " + r.out + "×" + r.out + " output."
          : "Position " + (pos + 1) + " of " + (r.out * r.out) + "  ·  the same " +
            (params().ker.length * params().ker.length) + " weights are reused at every one.";
      }
      function step() {
        var r = result();
        if (r.out < 1) return;
        pos = (pos + 1) % (r.out * r.out);
        draw(); panel(); status();
      }
      function stop() { playing = false; q("play").textContent = "▶ Slide the kernel"; if (timer) clearTimeout(timer); }
      function run() {
        if (!playing) return;
        step();
        var r = result();
        if (pos === r.out * r.out - 1) { stop(); return; }
        timer = setTimeout(run, 360 / speed);
      }
      q("play").onclick = function () {
        if (playing) { stop(); return; }
        playing = true; this.textContent = "⏸ Pause"; pos = -1; run();
      };
      q("step").onclick = function () { stop(); step(); };
      q("reset").onclick = function () { stop(); pos = -1; draw(); panel(); status(); };
      q("spd").oninput = function () { speed = +this.value; q("spdv").textContent = speed.toFixed(1) + "×"; };
      q("img").onchange = function () { stop(); img = makeImage(this.value, N); pos = -1; draw(); panel(); status(); };
      kerSel.onchange = function () { stop(); pos = -1; draw(); panel(); status(); };
      q("s").oninput = function () { q("sv").textContent = this.value; stop(); pos = -1; draw(); panel(); status(); };
      q("p").oninput = function () { q("pv").textContent = this.value; stop(); pos = -1; draw(); panel(); status(); };
      q("relu").onchange = function () { draw(); panel(); };

      return function () { draw(); panel(); status(); };
    }
  };

  /* ═══════════════════════════════════════════ 8 · SHAPES / RF ═════════ */
  REG.convshapes = {
    title: "Shapes, stride, padding and the receptive field",
    blurb: "The receptive field (RF) of a layer is the square patch of the ORIGINAL input image that a single number in that layer's output depends on. RF = 5 means 5×5 pixels. Build a stack of conv and pool layers and watch the spatial dimensions shrink, the parameters grow, and that patch widen.",
    html:
      '<div class="viz-grid">' +
      '  <div class="viz-stage"><canvas data-c="shapes" data-h="520"></canvas>' +
      '    <div class="viz-ctrls">' +
      '      <label class="viz-sl"><span>trace layer <b data-el="ellv">last</b></span>' +
      '        <input type="range" data-el="ell" min="0" max="6" step="1" value="6"></label>' +
      '      <label class="viz-sl"><span>architecture</span><select data-el="arch">' +
      '        <option value="vgg" selected>VGG-style: 3×3 conv ×2 → pool</option>' +
      '        <option value="stride">Strided conv (no pooling)</option>' +
      '        <option value="big">Large 7×7 kernels (AlexNet-ish)</option>' +
      '        <option value="dilate">1×1 bottlenecks + 3×3</option>' +
      '      </select></label>' +
      '      <label class="viz-sl"><span>input size <b data-el="nv">32</b></span>' +
      '        <input type="range" data-el="n" min="16" max="224" step="8" value="32"></label>' +
      '      <label class="viz-sl"><span>depth <b data-el="dv">6</b></span>' +
      '        <input type="range" data-el="d" min="2" max="10" step="1" value="6"></label>' +
      '      <label class="viz-sl"><span>base channels <b data-el="cv">32</b></span>' +
      '        <input type="range" data-el="c" min="8" max="128" step="8" value="32"></label>' +
      '    </div>' +
      '    <div class="viz-status" data-el="status"></div>' +
      '  </div>' +
      '  <div class="viz-panel"><h5>Layer table</h5><pre data-el="math"></pre></div>' +
      "</div>",
    math:
      '<p><strong>Output size.</strong> For input \\(n\\), kernel \\(k\\), padding \\(p\\), stride \\(s\\):</p>' +
      '<p class="formula">\\( n_{\\text{out}}=\\left\\lfloor\\dfrac{n+2p-k}{s}\\right\\rfloor+1 \\)</p>' +
      '<p>"Same" padding means choosing \\(p\\) so \\(n_{\\text{out}}=n\\) when \\(s=1\\); for odd \\(k\\) that is \\(p=(k-1)/2\\). This is why \\(3\\times3\\) with \\(p=1\\) is everywhere — it preserves resolution, so you control downsampling explicitly with stride or pooling instead of losing a pixel border at every layer.</p>' +
      '<p><strong>Parameters.</strong> A conv layer with \\(C_{\\text{in}}\\) input channels, \\(C_{\\text{out}}\\) filters and kernel \\(k\\) holds</p>' +
      '<p class="formula">\\( P = C_{\\text{out}}\\left(C_{\\text{in}}k^{2}+1\\right) \\)</p>' +
      '<p>independent of spatial size — which is exactly why a CNN can be applied to images of any resolution. The <em>compute</em>, however, is \\(\\approx n_{\\text{out}}^2 C_{\\text{out}} C_{\\text{in}} k^2\\) multiply-accumulates, and that does scale with resolution.</p>' +
      '<p><strong>What the receptive field actually is.</strong> Pick one number in the output of layer \\(\\ell\\) — one cell of one feature map. Trace backwards every input value it was computed from, then every value <em>those</em> came from, and so on down to the image. The pixels you reach form a square patch, and \\(r_\\ell\\) is the side length of that patch <em>measured in pixels of the original image</em>. So \\(r=3\\) means the activation depends on a \\(3\\times3\\) block of pixels; \\(r=16\\) means \\(16\\times16\\). A single \\(3\\times3\\) filter always reads a \\(3\\times3\\) window <em>of its own input</em> — but that input is already a blend of earlier patches, which is why the field keeps widening with depth.</p>' +
      '<p><strong>The recursion.</strong> Two quantities are tracked together. The <em>jump</em> \\(j_\\ell\\) is how many original pixels apart two neighbouring cells of the layer-\\(\\ell\\) feature map are; the receptive field \\(r_\\ell\\) is the patch width:</p>' +
      '<p class="formula">\\( j_{\\ell}=j_{\\ell-1}\\,s_{\\ell}, \\qquad r_{\\ell}=r_{\\ell-1}+(k_{\\ell}-1)\\,j_{\\ell-1} \\)</p>' +
      '<p>starting from \\(j_0=1,\\ r_0=1\\) (one input pixel sees only itself, and neighbouring pixels are 1 apart). Read the second equation as: a \\(k\\times k\\) filter reaches \\((k-1)/2\\) cells left and right of centre, and each of those cells is \\(j_{\\ell-1}\\) original pixels away — so the patch widens by \\((k-1)j_{\\ell-1}\\).</p>' +
      '<p><strong>Why stride matters more than depth.</strong> Stacking \\(L\\) layers of \\(3\\times3\\) at stride 1 keeps \\(j=1\\) forever and gives \\(r=2L+1\\) — the field grows by a fixed 2 px per layer, linearly. Every stride-2 layer doubles \\(j\\), so each later \\(3\\times3\\) then adds \\(2j\\) instead of 2: the growth becomes geometric. That is the real job of pooling and strided convolution — buying global context cheaply. Reaching \\(r=224\\) with 3×3 stride-1 convs alone would take 112 layers.</p>' +
      '<p><strong>Why two 3×3 beat one 5×5.</strong> Both have a \\(5\\times5\\) receptive field. Two 3×3 layers cost \\(2\\cdot9C^2=18C^2\\) weights against \\(25C^2\\), and insert an extra nonlinearity between them. VGG made this argument and it has held up.</p>' +
      '<p><strong>Why you should care.</strong> If the final receptive field is much smaller than the object you are trying to recognise, no amount of training fixes it — the classifier is deciding from a keyhole. If it is vastly larger than the input, later layers are mostly padding and you are wasting compute. Detection and segmentation architectures are largely arguments about how to get a big receptive field while keeping spatial resolution.</p>' +
      '<p><strong>Residual connections.</strong> Very deep plain stacks train badly — not from overfitting but from optimisation. A residual block computes \\(\\mathbf{y}=\\mathcal{F}(\\mathbf{x})+\\mathbf{x}\\), so \\(\\partial\\mathbf{y}/\\partial\\mathbf{x}=\\partial\\mathcal{F}/\\partial\\mathbf{x}+I\\). That identity term gives the gradient an undamped path back through every block, which is what made 100+ layer networks trainable (He et al., 2015).</p>',

    build: function (root) {
      var o = setup(root.querySelector('[data-c="shapes"]'), 520);
      var q = function (n) { return root.querySelector('[data-el="' + n + '"]'); };
      var hit = [];          /* clickable boxes, filled during draw */

      function buildStack() {
        var n = +q("n").value, depth = +q("d").value, base = +q("c").value;
        var kind = q("arch").value || "vgg";
        var layers = [], cin = 3, cur = n, j = 1, rf = 1, ch = base;
        for (var i = 0; i < depth; i++) {
          var k, s, p, type = "conv";
          if (kind === "vgg") {
            if (i % 3 === 2) { type = "pool"; k = 2; s = 2; p = 0; }
            else { k = 3; s = 1; p = 1; }
          } else if (kind === "stride") {
            k = 3; s = (i % 2 === 1) ? 2 : 1; p = 1;
          } else if (kind === "big") {
            k = (i === 0) ? 7 : 5; s = (i === 0) ? 2 : 1; p = (k - 1) / 2;
            if (i % 3 === 2) { type = "pool"; k = 3; s = 2; p = 0; }
          } else {
            if (i % 2 === 0) { k = 1; s = 1; p = 0; }
            else { k = 3; s = 1; p = 1; }
            if (i === depth - 1) { type = "pool"; k = 2; s = 2; p = 0; }
          }
          var out = Math.floor((cur + 2 * p - k) / s) + 1;
          if (out < 1) break;
          var cout = type === "pool" ? cin : ch;
          var par = type === "pool" ? 0 : cout * (cin * k * k + 1);
          var macs = type === "pool" ? 0 : out * out * cout * cin * k * k;
          var jIn = j, rIn = rf;
          rf = rf + (k - 1) * j;
          j = j * s;
          layers.push({ type: type, k: k, s: s, p: p, inN: cur, out: out,
            cin: cin, cout: cout, par: par, macs: macs,
            rf: rf, rfPrev: rIn, jumpIn: jIn, jump: j });
          cur = out;
          if (type !== "pool") { cin = cout; if (i % 3 === 2) ch = Math.min(512, ch * 2); }
          if (type === "pool") ch = Math.min(512, ch * 2);
        }
        return { n: n, layers: layers };
      }

      /* index of the traced layer: 0 = the raw input, 1..L = after layer i-1 */
      function sel(st) {
        var L = st.layers.length;
        var el = q("ell");
        if (+el.max !== L) { el.max = L; if (+el.value > L) el.value = L; }
        return Math.max(0, Math.min(L, +el.value));
      }
      function label(st, i) {
        if (i === 0) return "the input";
        var l = st.layers[i - 1];
        return (l.type === "pool" ? "pool" + l.k : "conv" + l.k + "×" + l.k) +
          (l.s > 1 ? "/s" + l.s : "") + " (layer " + i + ")";
      }
      function rfOf(st, i) { return i === 0 ? 1 : st.layers[i - 1].rf; }

      function draw() {
        var P = pal(), st = buildStack();
        o.fit(); clear(o);
        var ctx = o.ctx, W = o.w, H = o.h;
        var L = st.layers.length;
        hit = [];
        if (!L) { txt(ctx, "no valid layers", W / 2, H / 2, P.hot, 12, "center"); return; }
        var k = sel(st), rf = rfOf(st, k);

        /* ─── top row: left = "what one activation sees", right = growth curve */
        var topY = 16, topH = 208;
        var leftW = Math.min(240, W * 0.36);
        var gap = 18;

        /* ---------- LEFT: the input image with the RF patch drawn to scale ---- */
        (function () {
          var cx = leftW / 2 + 12, availH = topH - 54;
          var S = Math.min(leftW - 24, availH);
          var x0 = cx - S / 2, y0 = topY + 24;
          fitText(ctx, "what ONE activation sees", 12, topY + 6, leftW, P.txt, 11, "left", "700");

          /* the image itself */
          ctx.fillStyle = rgba(P.dim2, P.dark ? 0.10 : 0.13);
          ctx.fillRect(x0, y0, S, S);
          /* pixel grid, only when it stays legible */
          var px = S / st.n;
          if (px >= 3.2) {
            ctx.strokeStyle = rgba(P.dim2, 0.28); ctx.lineWidth = 0.5;
            ctx.beginPath();
            for (var g = 1; g < st.n; g++) {
              ctx.moveTo(x0 + g * px, y0); ctx.lineTo(x0 + g * px, y0 + S);
              ctx.moveTo(x0, y0 + g * px); ctx.lineTo(x0 + S, y0 + g * px);
            }
            ctx.stroke();
          }
          ctx.strokeStyle = rgba(P.dim2, 0.85); ctx.lineWidth = 1.2;
          ctx.strokeRect(x0, y0, S, S);

          /* faint patch for every layer — the nesting IS the growth */
          var c = x0 + S / 2, cy = y0 + S / 2;
          st.layers.forEach(function (l, i) {
            if (i + 1 === k) return;
            var w = Math.min(S, (l.rf / st.n) * S);
            ctx.strokeStyle = rgba(P.vio, 0.22); ctx.lineWidth = 1;
            ctx.strokeRect(c - w / 2, cy - w / 2, w, w);
          });

          /* the traced patch */
          var w2 = Math.min(S, (rf / st.n) * S);
          ctx.fillStyle = rgba(P.vio, 0.26);
          ctx.fillRect(c - w2 / 2, cy - w2 / 2, w2, w2);
          ctx.strokeStyle = P.vio; ctx.lineWidth = 2.2;
          ctx.strokeRect(c - w2 / 2, cy - w2 / 2, w2, w2);
          /* the activation's own centre */
          ctx.beginPath(); ctx.arc(c, cy, 2.4, 0, 7); ctx.fillStyle = P.vio; ctx.fill();

          var frac = Math.min(100, 100 * rf * rf / (st.n * st.n));
          fitText(ctx, "one cell of " + label(st, k), 12, y0 + S + 14, leftW, P.dim, 10.5, "left", "600");
          fitText(ctx, "depends on " + Math.min(rf, st.n) + "×" + Math.min(rf, st.n) +
            " px  (" + frac.toFixed(0) + "% of the image)",
            12, y0 + S + 30, leftW, P.vio, 11, "left", "700");
        })();

        /* ---------- RIGHT: RF (px) against depth ------------------------------ */
        var chartX = leftW + gap + 12, chartW = W - chartX - 14;
        (function () {
          var y0 = topY + 26, cH = topH - 60;
          var yMax = Math.max(st.n, rfOf(st, L)) * 1.08;
          var xOf = function (i) { return chartX + 26 + (chartW - 40) * (i / Math.max(1, L)); };
          var yOf = function (v) { return y0 + cH - (v / yMax) * cH; };

          fitText(ctx, "receptive field, in pixels of the original image",
            chartX, topY + 6, chartW, P.vio, 11, "left", "700");

          /* axis + the "whole image" ceiling */
          ctx.strokeStyle = P.line; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(chartX + 26, y0); ctx.lineTo(chartX + 26, y0 + cH);
          ctx.lineTo(chartX + chartW - 8, y0 + cH); ctx.stroke();
          ctx.save(); ctx.setLineDash([4, 4]);
          ctx.strokeStyle = rgba(P.ok, 0.85); ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.moveTo(chartX + 26, yOf(st.n)); ctx.lineTo(chartX + chartW - 8, yOf(st.n)); ctx.stroke();
          ctx.restore();
          txt(ctx, st.n + " px = whole image", chartX + 30, yOf(st.n) - 8, P.ok, 9.5, "left", "600");
          txt(ctx, "1", chartX + 21, yOf(1), P.dim2, 9, "right");

          /* curve */
          ctx.beginPath();
          ctx.moveTo(xOf(0), yOf(1));
          for (var i = 1; i <= L; i++) ctx.lineTo(xOf(i), yOf(st.layers[i - 1].rf));
          ctx.strokeStyle = P.vio; ctx.lineWidth = 2.2; ctx.stroke();

          for (var i2 = 0; i2 <= L; i2++) {
            var v = rfOf(st, i2), x = xOf(i2), y = yOf(v), on = i2 === k;
            ctx.beginPath(); ctx.arc(x, y, on ? 5 : 3, 0, 7);
            ctx.fillStyle = on ? P.vio : rgba(P.vio, 0.55); ctx.fill();
            if (on) {
              ctx.strokeStyle = P.vio; ctx.lineWidth = 1;
              ctx.save(); ctx.setLineDash([3, 3]);
              ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y0 + cH); ctx.stroke();
              ctx.restore();
            }
            if (on || (chartW / (L + 1) > 40)) {
              txt(ctx, v + (on ? "×" + v : ""), x, y - 11, P.vio, on ? 11 : 9.5, "center", "700");
            }
            /* stride-2 layers are where the jump doubles — mark them */
            if (i2 > 0 && st.layers[i2 - 1].s > 1) {
              txt(ctx, "↑j×2", x, y0 + cH + 11, P.warn, 8.5, "center", "700");
            }
          }
          var lastRf = rfOf(st, L), covered = lastRf >= st.n;
          fitText(ctx, covered ? "✓ the last layer sees the whole image"
            : "the last layer still sees only " + lastRf + " of " + st.n + " px — add depth or stride",
            chartX + 26, y0 + cH + 26, chartW - 26, covered ? P.ok : P.dim2, 10, "left", "600");
        })();

        /* ─── bottom: the stack of feature maps ------------------------------- */
        var slot = (W - 30) / (L + 1);
        var baseY = topH + 118;
        var maxBox = Math.min(104, slot * 0.78, (H - baseY - 44) * 2);

        function box(i, size, ch2, lab, isPool, on) {
          var x = 15 + slot * i + slot / 2;
          var s2 = Math.max(9, maxBox * Math.pow(size / st.n, 0.55));
          var d = Math.max(5, Math.min(34, 5 + Math.log2(Math.max(1, ch2)) * 4));
          for (var t = 2; t >= 0; t--) {
            ctx.fillStyle = t === 0 ? mix(P.bg, isPool ? P.warn : P.acc, on ? 0.8 : 0.55)
              : rgba(isPool ? P.warn : P.acc, 0.16);
            ctx.fillRect(x - s2 / 2 + t * d / 3, baseY - s2 / 2 - t * d / 3, s2, s2);
            ctx.strokeStyle = rgba(P.dim2, 0.5); ctx.lineWidth = 0.8;
            ctx.strokeRect(x - s2 / 2 + t * d / 3, baseY - s2 / 2 - t * d / 3, s2, s2);
          }
          if (on) {
            ctx.strokeStyle = P.vio; ctx.lineWidth = 2;
            ctx.strokeRect(x - s2 / 2 - 4, baseY - s2 / 2 - 4 - d / 3, s2 + 8 + d / 3, s2 + 8 + d / 3);
            txt(ctx, "traced", x, baseY + s2 / 2 + 44, P.vio, 9.5, "center", "700");
          }
          txt(ctx, size + "×" + size, x, baseY + s2 / 2 + 16, on ? P.vio : P.txt, 10.5, "center", "700");
          txt(ctx, ch2 + " ch", x, baseY + s2 / 2 + 30, P.dim2, 10, "center");
          if (lab) txt(ctx, lab, x, baseY - s2 / 2 - 30, isPool ? P.warn : P.dim, 10, "center", "700");
          hit.push({ x: x, y: baseY, r: Math.max(22, s2 / 2 + 12), i: i });
          return { x: x, s: s2 };
        }

        var prev = box(0, st.n, 3, "input", false, k === 0);
        for (var i3 = 0; i3 < L; i3++) {
          var Ly = st.layers[i3];
          var lbl = Ly.type === "pool" ? ("pool " + Ly.k + "/" + Ly.s)
            : (Ly.k + "×" + Ly.k + (Ly.s > 1 ? " /" + Ly.s : ""));
          var cur = box(i3 + 1, Ly.out, Ly.cout, lbl, Ly.type === "pool", k === i3 + 1);
          ctx.strokeStyle = rgba(P.dim2, 0.6); ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(prev.x + prev.s / 2 + 12, baseY); ctx.lineTo(cur.x - cur.s / 2 - 4, baseY);
          ctx.stroke();
          prev = cur;
        }
        fitText(ctx, "click any block to trace it", 15, H - 10, W - 30, P.dim2, 9.5, "left", "400");
      }

      function panel() {
        var st = buildStack(), s = "";
        var totP = 0, totM = 0, L = st.layers.length;
        var k = sel(st);
        var row = function (mark, name, shape, rf, par) {
          return mark + name.padEnd(11) + shape.padEnd(13) +
            rf.padStart(7) + par.padStart(9) + "\n";
        };
        s = row(" ", "layer", "shape", "RF(px)", "params");
        s += "─".repeat(41) + "\n";
        s += row(k === 0 ? "▶" : " ", "input", st.n + "×" + st.n + "×3", "1×1", "0");
        st.layers.forEach(function (l, i) {
          totP += l.par; totM += l.macs;
          var name = (l.type === "pool" ? "pool" + l.k : "conv" + l.k + "×" + l.k) + (l.s > 1 ? "/s" + l.s : "");
          s += row(k === i + 1 ? "▶" : " ", name,
            l.out + "×" + l.out + "×" + l.cout, l.rf + "×" + l.rf, String(l.par));
        });
        s += "─".repeat(41) + "\n";
        s += " " + totP.toLocaleString() + " parameters · " +
          (totM / 1e6).toFixed(1) + " M MACs per image\n\n";

        s += "RF = width of the patch of the ORIGINAL image\n";
        s += "     one output cell depends on.  RF 3 ⇒ 3×3 px\n";
        s += "j  = pixels between neighbouring cells of a map\n\n";
        s += "  jₗ = jₗ₋₁ · sₗ\n";
        s += "  rₗ = rₗ₋₁ + (kₗ − 1) · jₗ₋₁\n\n";
        s += "  " + "input".padEnd(9) + " r = " + " ".repeat(16) + "  1  j = 1\n";
        st.layers.forEach(function (l, i) {
          var nm = (l.type === "pool" ? "pool" + l.k : "conv" + l.k) + (l.s > 1 ? "/s" + l.s : "");
          s += (k === i + 1 ? " ▶" : "  ") + nm.padEnd(9) +
            " r = " + String(l.rfPrev).padStart(3) + " + (" + l.k + "−1)·" + l.jumpIn +
            " = " + String(l.rf).padStart(3) + "  j = " + l.jump + "\n";
        });
        s += "\n";
        var last = st.layers[L - 1];
        if (last) {
          s += "final  " + last.rf + "×" + last.rf + " px of a " + st.n + "×" + st.n + " image = " +
            Math.min(100, (100 * last.rf * last.rf) / (st.n * st.n)).toFixed(0) + "%\n";
          s += "       of the pixels · neighbours " + last.jump + " px apart\n";
        }
        root.querySelector('[data-el="math"]').textContent = s;
      }

      function status() {
        var st = buildStack(), k = sel(st), rf = rfOf(st, k), L = st.layers.length;
        q("ellv").textContent = k === 0 ? "input" : (k === L ? "last" : String(k));
        var totP = st.layers.reduce(function (a, l) { return a + l.par; }, 0);
        var msg = k === 0
          ? "Tracing the input itself: a pixel sees only itself, so RF = 1×1. Drag \u201ctrace layer\u201d to walk deeper."
          : "One number in the output of " + label(st, k) + " is a function of " + rf + "×" + rf +
            " = " + (rf * rf).toLocaleString() + " original pixels" +
            (rf >= st.n ? " — the entire image." : ", i.e. " +
              Math.min(100, (100 * rf * rf / (st.n * st.n))).toFixed(0) + "% of the image.");
        root.querySelector('[data-el="status"]').textContent =
          msg + "  ·  " + L + " layers, " + totP.toLocaleString() + " parameters.";
      }

      var all = function () { draw(); panel(); status(); };
      ["n", "c"].forEach(function (id) {
        q(id).oninput = function () { q(id + "v").textContent = this.value; all(); };
      });
      q("d").oninput = function () {
        q("dv").textContent = this.value;
        /* keep the tracer pinned to the end while the stack is resized */
        var st = buildStack();
        if (+q("ell").value >= st.layers.length - 1) q("ell").value = st.layers.length;
        all();
      };
      q("ell").oninput = all;
      q("arch").onchange = function () { all(); };
      root.querySelector('[data-c="shapes"]').addEventListener("click", function (ev) {
        var r = this.getBoundingClientRect();
        var mx = ev.clientX - r.left, my = ev.clientY - r.top, best = null, bd = 1e9;
        hit.forEach(function (h) {
          var d = Math.hypot(mx - h.x, my - h.y);
          if (d < h.r && d < bd) { bd = d; best = h; }
        });
        if (best) { q("ell").value = best.i; all(); }
      });
      return all;
    }
  };

  /* ═══════════════════════════════════════════ 9 · POOLING ═════════════ */
  REG.pooling = {
    title: "Pooling — downsampling, and what it costs",
    blurb: "Max pooling keeps the strongest response in each window; average pooling keeps the mean. Watch which input pixel each output cell actually came from — that is also the only pixel that receives a gradient.",
    html:
      '<div class="viz-grid">' +
      '  <div class="viz-stage"><canvas data-c="pool" data-h="380"></canvas>' +
      '    <div class="viz-ctrls">' +
      '      <button class="viz-btn prim" data-el="play">▶ Slide the window</button>' +
      '      <button class="viz-btn" data-el="step">Step</button>' +
      '      <button class="viz-btn" data-el="reset">↻ Reset</button>' +
      '      <button class="viz-btn" data-el="shift">↔ Shift input by 1px</button>' +
      '    </div>' +
      '    <div class="viz-ctrls">' +
      '      <label class="viz-sl"><span>mode</span><select data-el="mode">' +
      '        <option value="max" selected>max pooling</option>' +
      '        <option value="avg">average pooling</option></select></label>' +
      '      <label class="viz-sl"><span>window k <b data-el="kv">2</b></span>' +
      '        <input type="range" data-el="k" min="2" max="4" step="1" value="2"></label>' +
      '      <label class="viz-sl"><span>stride s <b data-el="sv">2</b></span>' +
      '        <input type="range" data-el="s" min="1" max="4" step="1" value="2"></label>' +
      '    </div>' +
      '    <div class="viz-status" data-el="status"></div>' +
      '    <div class="viz-legend"><span><i data-sw="warn"></i>current window</span>' +
      '      <span><i data-sw="ok"></i>the value that wins (gets the gradient)</span></div>' +
      '  </div>' +
      '  <div class="viz-panel"><h5>This window</h5><pre data-el="math"></pre></div>' +
      "</div>",
    math:
      '<p>Pooling has no parameters. It summarises each \\(k\\times k\\) window:</p>' +
      '<p class="formula">\\( y_{ij}=\\max_{(u,v)\\in\\mathcal{W}_{ij}} x_{uv} \\qquad\\text{or}\\qquad y_{ij}=\\frac{1}{k^{2}}\\sum_{(u,v)\\in\\mathcal{W}_{ij}} x_{uv} \\)</p>' +
      '<p>with the same output-size rule as convolution, \\(n_{\\text{out}}=\\lfloor(n-k)/s\\rfloor+1\\). Typical is \\(k=s=2\\): non-overlapping windows that halve each spatial dimension and quarter the activation count.</p>' +
      '<p><strong>What it buys.</strong> Cheaper downsampling than a strided conv (no weights), a receptive field that grows geometrically rather than linearly, and a measure of <em>local translation invariance</em> — nudge a feature a pixel and the max often does not change. Try the "shift input by 1px" button and compare the two maps.</p>' +
      '<p><strong>What it costs.</strong> Precise spatial information, permanently. And the gradient is sparse: for max pooling</p>' +
      '<p class="formula">\\( \\frac{\\partial y_{ij}}{\\partial x_{uv}}=\\begin{cases}1 & (u,v)=\\arg\\max\\\\ 0 & \\text{otherwise}\\end{cases} \\)</p>' +
      '<p>so in a \\(2\\times2\\) window three of the four inputs receive nothing at all on that pass. Average pooling spreads \\(1/k^2\\) to every input instead — a denser but weaker signal.</p>' +
      '<p><strong>Current practice.</strong> Many modern architectures drop pooling for stride-2 convolutions, which learn <em>how</em> to downsample rather than hard-coding it (Springenberg et al., 2014). Global average pooling survives everywhere though: averaging each final feature map to a single number removes the giant flatten-then-dense layer that dominated old parameter counts.</p>',

    build: function (root) {
      var o = setup(root.querySelector('[data-c="pool"]'), 380);
      var q = function (n) { return root.querySelector('[data-el="' + n + '"]'); };
      var N = 8, shift = 0, pos = -1, playing = false, timer = null;
      var base = [];
      (function seed() {
        var rs = 12345;
        function rnd() { rs = (rs * 1103515245 + 12345) & 0x7fffffff; return rs / 0x7fffffff; }
        for (var i = 0; i < N; i++) { base.push([]); for (var j = 0; j < N + 4; j++) base[i].push(Math.round(rnd() * 90) / 10); }
      })();
      function img() {
        return base.map(function (r) { return r.slice(shift, shift + N); });
      }
      function params() { return { k: +q("k").value, s: +q("s").value, mode: q("mode").value || "max" }; }
      function result() { var p = params(); return pool2d(img(), p.k, p.s, p.mode); }

      function draw() {
        var P = pal(), p = params(), r = result(), im = img();
        o.fit(); clear(o);
        var ctx = o.ctx, W = o.w, H = o.h;
        var M = 12, gap = 12, symW = 46;

        var budget = W - 2 * M - 2 * gap - symW;
        var c = Math.max(8, Math.min(30, budget / (N + Math.max(1, r.out))));
        var inW = N * c, outW = Math.max(1, r.out) * c;
        var totalW = inW + gap + symW + gap + outW;
        var x0 = M + Math.max(0, (W - 2 * M - totalW) / 2);
        var symX = x0 + inW + gap + symW / 2;
        var ox = x0 + inW + gap + symW + gap;

        var blockH = Math.max(inW, outW), gridTop = 46;
        var y0 = gridTop + (blockH - inW) / 2;
        var oy = gridTop + (blockH - outW) / 2;

        fitText(ctx, "feature map  " + N + "×" + N, x0, y0 - 15, W - M - x0, P.dim, 11, "left", "700");
        drawGrid(ctx, P, im, x0, y0, inW, { lo: 0, hi: 9, values: c > 20, dp: 1 });

        var oi = -1, oj = -1;
        if (pos >= 0 && r.out > 0) {
          oi = Math.floor(pos / r.out); oj = pos % r.out;
          var wx = x0 + oj * p.s * c, wy = y0 + oi * p.s * c;
          ctx.fillStyle = rgba(P.warn, 0.16); ctx.fillRect(wx, wy, p.k * c, p.k * c);
          ctx.strokeStyle = P.warn; ctx.lineWidth = 2.4; ctx.strokeRect(wx, wy, p.k * c, p.k * c);
          var bi = -1, bj = -1, best = -Infinity;
          for (var u = 0; u < p.k; u++) for (var v = 0; v < p.k; v++) {
            var rr2 = oi * p.s + u, cc = oj * p.s + v;
            if (rr2 >= N || cc >= N) continue;
            if (im[rr2][cc] > best) { best = im[rr2][cc]; bi = rr2; bj = cc; }
          }
          if (p.mode === "max" && bi >= 0) {
            ctx.strokeStyle = P.ok; ctx.lineWidth = 3;
            ctx.strokeRect(x0 + bj * c + 1.5, y0 + bi * c + 1.5, c - 3, c - 3);
          }
        }

        ctx.strokeStyle = P.dim2; ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x0 + inW + 6, gridTop + blockH / 2);
        ctx.lineTo(ox - 6, gridTop + blockH / 2);
        ctx.stroke();
        txt(ctx, p.mode === "max" ? "max" : "mean", symX, gridTop + blockH / 2 - 13, P.warn, 11, "center", "700");

        fitText(ctx, "pooled  " + r.out + "×" + r.out, ox, oy - 15, W - M - ox, P.dim, 11, "left", "700");
        if (r.out > 0) {
          for (var i = 0; i < r.out; i++) for (var j = 0; j < r.out; j++) {
            var idx = i * r.out + j, v = r.map[i][j];
            var done = !(pos >= 0 && idx > pos);
            ctx.fillStyle = done ? mix(P.bg, P.acc, v / 9) : rgba(P.dim2, 0.09);
            ctx.fillRect(ox + j * c, oy + i * c, c + 0.5, c + 0.5);
            if (done && c > 20) {
              txt(ctx, v.toFixed(1), ox + j * c + c / 2, oy + i * c + c / 2,
                v / 9 > 0.55 ? P.onAcc : P.txt, Math.min(11, c / 3), "center", "700");
            }
          }
          ctx.strokeStyle = rgba(P.dim2, 0.35); ctx.lineWidth = 0.6;
          for (var g = 0; g <= r.out; g++) {
            ctx.beginPath(); ctx.moveTo(ox, oy + g * c); ctx.lineTo(ox + outW, oy + g * c); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(ox + g * c, oy); ctx.lineTo(ox + g * c, oy + outW); ctx.stroke();
          }
          if (oi >= 0) { ctx.strokeStyle = P.warn; ctx.lineWidth = 2.4; ctx.strokeRect(ox + oj * c, oy + oi * c, c, c); }
        }

        var maxW = W - 2 * M, fy = gridTop + blockH + 30;
        fitText(ctx, "out = ⌊(n − k)/s⌋ + 1 = ⌊(" + N + " − " + p.k + ")/" + p.s + "⌋ + 1 = " + r.out +
          "   ·   activations " + (N * N) + " → " + (r.out * r.out) + "   ·   parameters: 0",
          W / 2, fy, maxW, P.acc, 12, "center", "700");
        if (shift) {
          fitText(ctx, "input shifted right by " + shift + " px — compare the pooled map with the unshifted one",
            W / 2, fy + 20, maxW, P.warn, 11, "center", "600");
        }
      }

      function panel() {
        var p = params(), r = result(), im = img(), s = "";
        if (r.out < 1) { q("math").textContent = "window larger than the map"; return; }
        if (pos < 0) {
          s = "READY\n\nmap      " + N + "×" + N + "\nwindow   " + p.k + "×" + p.k + "\nstride   " + p.s +
            "\nmode     " + (p.mode === "max" ? "max" : "average") + "\noutput   " + r.out + "×" + r.out + "\n\n";
          s += "out = ⌊(n − k)/s⌋ + 1\n    = ⌊(" + N + " − " + p.k + ")/" + p.s + "⌋ + 1 = " + r.out + "\n\n";
          s += "parameters: 0 — pooling learns nothing.\n\nPress ▶ to slide the window.";
          q("math").textContent = s; return;
        }
        var oi = Math.floor(pos / r.out), oj = pos % r.out;
        var vals = [], coords = [], bi = -1, bj = -1, best = -Infinity;
        for (var u = 0; u < p.k; u++) for (var v = 0; v < p.k; v++) {
          var rr2 = oi * p.s + u, cc = oj * p.s + v;
          if (rr2 >= N || cc >= N) continue;
          vals.push(im[rr2][cc]); coords.push("[" + rr2 + "][" + cc + "]");
          if (im[rr2][cc] > best) { best = im[rr2][cc]; bi = rr2; bj = cc; }
        }
        s = "OUTPUT  y[" + oi + "][" + oj + "]\n──────────────────────────────────\n";
        s += "window covers input\n  " + coords.join("  ") + "\nvalues\n  " + vals.map(function (v) { return v.toFixed(1); }).join("  ") + "\n\n";
        if (p.mode === "max") {
          s += "y = max(" + vals.map(function (v) { return v.toFixed(1); }).join(", ") + ")\n";
          s += "  = " + best.toFixed(1) + "   from x[" + bi + "][" + bj + "]\n\n";
          s += "gradient routing\n";
          s += "  ∂y/∂x[" + bi + "][" + bj + "] = 1\n";
          s += "  every other cell in the window = 0\n";
          s += "  → " + (vals.length - 1) + " of " + vals.length + " inputs get nothing this pass";
        } else {
          var sum = vals.reduce(function (a, b) { return a + b; }, 0);
          s += "y = (" + vals.map(function (v) { return v.toFixed(1); }).join(" + ") + ") / " + vals.length + "\n";
          s += "  = " + sum.toFixed(1) + " / " + vals.length + " = " + (sum / vals.length).toFixed(3) + "\n\n";
          s += "gradient routing\n  ∂y/∂x = 1/" + vals.length + " = " + (1 / vals.length).toFixed(3) + " to every cell";
        }
        s += "\n\nprogress: " + (pos + 1) + " / " + (r.out * r.out);
        q("math").textContent = s;
      }
      function status() {
        var r = result(), p = params();
        q("status").textContent = pos < 0
          ? "Ready — " + p.k + "×" + p.k + " " + p.mode + " pool, stride " + p.s + " → " + r.out + "×" + r.out + "."
          : "Window " + (pos + 1) + " of " + (r.out * r.out) + (p.mode === "max"
            ? "  ·  only the green cell receives a gradient." : "  ·  every cell receives 1/" + (p.k * p.k) + " of the gradient.");
      }
      function step() { var r = result(); if (r.out < 1) return; pos = (pos + 1) % (r.out * r.out); draw(); panel(); status(); }
      function stop() { playing = false; q("play").textContent = "▶ Slide the window"; if (timer) clearTimeout(timer); }
      function run() {
        if (!playing) return;
        step();
        var r = result();
        if (pos === r.out * r.out - 1) { stop(); return; }
        timer = setTimeout(run, 420);
      }
      q("play").onclick = function () { if (playing) { stop(); return; } playing = true; this.textContent = "⏸ Pause"; pos = -1; run(); };
      q("step").onclick = function () { stop(); step(); };
      q("reset").onclick = function () { stop(); pos = -1; shift = 0; draw(); panel(); status(); };
      q("shift").onclick = function () { stop(); shift = (shift + 1) % 4; pos = -1; draw(); panel(); status(); };
      q("mode").onchange = function () { stop(); pos = -1; draw(); panel(); status(); };
      ["k", "s"].forEach(function (id) {
        q(id).oninput = function () { q(id + "v").textContent = this.value; stop(); pos = -1; draw(); panel(); status(); };
      });
      return function () { draw(); panel(); status(); };
    }
  };

  /* ═══════════════════════════════════════════ 10 · FILTER BANK ════════ */
  REG.featuremaps = {
    title: "A filter bank — one image, many feature maps",
    blurb: "A conv layer does not apply one kernel, it applies a bank of them. Each produces its own feature map highlighting a different structure. Stack a second layer and the maps start responding to combinations rather than raw edges.",
    html:
      '<div class="viz-grid">' +
      '  <div class="viz-stage"><canvas data-c="fmaps" data-h="420"></canvas>' +
      '    <div class="viz-ctrls">' +
      '      <label class="viz-sl"><span>input</span><select data-el="img">' +
      '        <option value="cross" selected>cross</option><option value="circle">disc</option>' +
      '        <option value="corner">corner</option><option value="diag">diagonal</option>' +
      '        <option value="stripes">stripes</option></select></label>' +
      '      <label class="viz-chk"><input type="checkbox" data-el="relu" checked> ReLU after each conv</label>' +
      '      <label class="viz-chk"><input type="checkbox" data-el="l2" checked> show the second layer</label>' +
      '    </div>' +
      '    <div class="viz-status" data-el="status"></div>' +
      '  </div>' +
      '  <div class="viz-panel"><h5>Layer accounting</h5><pre data-el="math"></pre></div>' +
      "</div>",
    math:
      '<p>A conv layer holds \\(C_{\\text{out}}\\) independent kernels. Each slides over the whole input and produces one feature map, so the layer output is a stack:</p>' +
      '<p class="formula">\\( X\\in\\mathbb{R}^{C_{\\text{in}}\\times H\\times W} \\;\\longrightarrow\\; Y\\in\\mathbb{R}^{C_{\\text{out}}\\times H\'\\times W\'} \\)</p>' +
      '<p>The kernels above are hand-chosen edge and blob detectors so you can see what each map responds to. In a trained network nobody chooses them — but the first layer of essentially every CNN ever trained on natural images converges to almost exactly this: oriented edge detectors and colour blobs, closely resembling Gabor filters and the receptive fields Hubel and Wiesel recorded in cat visual cortex.</p>' +
      '<p><strong>What the second layer sees.</strong> Layer 2 does not look at pixels — it looks at layer 1\'s maps, all of them at once. Its kernel spans the full channel depth, so a single unit can fire on <em>"vertical edge here AND horizontal edge there"</em>. That is how corners and junctions get built from edges, textures from corners, and object parts from textures. Depth is composition, not just capacity.</p>' +
      '<p><strong>The dimensionality trade.</strong> Spatial size shrinks while channel count grows — \\(224^2\\times3\\to7^2\\times512\\) in a typical backbone. Information moves out of <em>where</em> and into <em>what</em>. By the final layer position is almost gone and identity is almost everything, which is exactly what a classifier needs.</p>' +
      '<p><strong>Dead maps are real.</strong> Toggle ReLU off and on. With ReLU, any map whose pre-activation is negative everywhere for every input is permanently dead — it contributes nothing and receives no gradient. This is the dead-unit failure mode from the activations panel, at feature-map scale.</p>',

    build: function (root) {
      var o = setup(root.querySelector('[data-c="fmaps"]'), 420);
      var q = function (n) { return root.querySelector('[data-el="' + n + '"]'); };
      var N = 14;
      var BANK = ["edgev", "edgeh", "sobelx", "sobely", "laplace", "blur"];

      function compute() {
        var img = makeImage(q("img").value || "cross", N);
        var useRelu = q("relu").checked;
        var l1 = BANK.map(function (key) {
          var r = conv2d(img, KERNELS[key].k, 1, 1);
          if (useRelu) r.map = r.map.map(function (row) { return row.map(relu); });
          return { key: key, map: r.map, out: r.out };
        });
        /* layer 2: each unit mixes ALL layer-1 maps with a random-ish fixed weighting */
        var l2 = [];
        if (q("l2").checked) {
          var mixes = [
            [1, 1, 0, 0, -0.5, 0], [1, -1, 0, 0, 0, 0.5], [0, 0, 1, 1, 0, -0.5], [0.5, 0.5, 0.5, 0.5, 1, 0]
          ];
          mixes.forEach(function (mw, mi) {
            var acc = null;
            l1.forEach(function (m, ci) {
              if (!mw[ci]) return;
              var c = conv2d(m.map, KERNELS[ci % 2 ? "edgeh" : "edgev"].k, 1, 1);
              if (!acc) acc = c.map.map(function (r) { return r.map(function () { return 0; }); });
              for (var i = 0; i < c.map.length; i++) for (var j = 0; j < c.map[i].length; j++) acc[i][j] += mw[ci] * c.map[i][j];
            });
            if (acc && q("relu").checked) acc = acc.map(function (r) { return r.map(relu); });
            l2.push({ key: "mix" + (mi + 1), map: acc || [], out: acc ? acc.length : 0 });
          });
        }
        return { img: img, l1: l1, l2: l2 };
      }

      function draw() {
        var P = pal(), C = compute();
        o.fit(); clear(o);
        var ctx = o.ctx, W = o.w, H = o.h;
        var showL2 = q("l2").checked;
        var M = 12, lblH = 26;

        var inW = Math.max(70, Math.min(150, W * 0.18));
        var colX = M + inW + 26;
        var colW = W - colX - M;

        /* choose a map size that fits BOTH layers vertically */
        var perRow = Math.max(2, Math.min(6, Math.floor(colW / 66)));
        var rows1 = Math.ceil(BANK.length / perRow);
        var rows2 = showL2 ? Math.ceil(C.l2.length / perRow) : 0;
        var headH = 34, groupGap = showL2 ? 26 : 0;
        var vAvail = H - headH - groupGap - M - (showL2 ? 16 : 0);
        var mapW = Math.floor(Math.min(
          (colW - (perRow - 1) * 10) / perRow,
          (vAvail - (rows1 + rows2) * lblH) / Math.max(1, rows1 + rows2)
        ));
        mapW = Math.max(28, Math.min(124, mapW));
        var rowGap = mapW + lblH;

        txt(ctx, "input " + N + "×" + N, M, 22, P.dim, 11, "left", "700");
        drawGrid(ctx, P, C.img, M, headH, inW, { lo: 0, hi: 1, gridlines: false });

        fitText(ctx, "layer 1 — " + BANK.length + " filters → " + BANK.length + " feature maps",
          colX, 22, colW, P.acc, 11.5, "left", "700");
        C.l1.forEach(function (m, i) {
          var cx = colX + (i % perRow) * (mapW + 10);
          var cy = headH + Math.floor(i / perRow) * rowGap;
          drawGrid(ctx, P, m.map, cx, cy, mapW, { gridlines: false, tint: P.acc });
          ctx.strokeStyle = rgba(P.dim2, 0.4); ctx.lineWidth = 0.8;
          ctx.strokeRect(cx, cy, mapW, mapW);
          fitText(ctx, KERNELS[m.key].name, cx + mapW / 2, cy + mapW + 11, mapW + 8, P.dim2, 9.5, "center", "600");
        });

        if (showL2 && C.l2.length) {
          var y2 = headH + rows1 * rowGap + groupGap;
          fitText(ctx, "layer 2 — each unit mixes ALL of layer 1", colX, y2 - 13, colW, P.vio, 11.5, "left", "700");
          C.l2.forEach(function (m, i) {
            if (!m.map.length) return;
            var cx = colX + (i % perRow) * (mapW + 10);
            var cy = y2 + Math.floor(i / perRow) * rowGap;
            drawGrid(ctx, P, m.map, cx, cy, mapW, { gridlines: false, tint: P.vio });
            ctx.strokeStyle = rgba(P.dim2, 0.4); ctx.lineWidth = 0.8;
            ctx.strokeRect(cx, cy, mapW, mapW);
            fitText(ctx, "unit " + (i + 1), cx + mapW / 2, cy + mapW + 11, mapW + 8, P.dim2, 9.5, "center", "600");
          });
        }
      }

      function panel() {
        var showL2 = q("l2").checked;
        var s = "";
        s += "input          " + N + "×" + N + "×1\n";
        s += "──────────────────────────────────\n";
        s += "conv1  3×3, pad 1, " + BANK.length + " filters\n";
        s += "  output       " + N + "×" + N + "×" + BANK.length + "\n";
        s += "  params       " + BANK.length + "·(1·3·3 + 1) = " + (BANK.length * 10) + "\n";
        s += "  activations  " + (N * N * BANK.length) + "\n";
        if (q("relu").checked) s += "  ReLU applied\n";
        if (showL2) {
          s += "\nconv2  3×3, pad 1, 4 filters\n";
          s += "  each kernel spans ALL " + BANK.length + " input maps:\n";
          s += "  W ∈ ℝ^(4 × " + BANK.length + " × 3 × 3)\n";
          s += "  output       " + N + "×" + N + "×4\n";
          s += "  params       4·(" + BANK.length + "·3·3 + 1) = " + (4 * (BANK.length * 9 + 1)) + "\n";
          s += "  activations  " + (N * N * 4) + "\n";
        }
        s += "\n──────────────────────────────────\n";
        var tot = BANK.length * 10 + (showL2 ? 4 * (BANK.length * 9 + 1) : 0);
        s += "total params   " + tot + "\n\n";
        s += "the same layer as dense:\n";
        s += "  " + (N * N) + " in × " + (N * N * BANK.length) + " out\n";
        s += "  = " + (N * N * N * N * BANK.length).toLocaleString() + " weights\n";
        s += "  → convolution is " + Math.round(N * N * N * N * BANK.length / (BANK.length * 10)).toLocaleString() + "× smaller\n\n";
        s += "y^(c) = Σ_d Σ_{u,v} x^(d)·w^(c,d)_{uv} + b^(c)\n";
        s += "        ^ sums over every input channel";
        q("math").textContent = s;
      }
      function status() {
        q("status").textContent = q("l2").checked
          ? "Layer 1 responds to oriented edges; layer 2 responds to combinations of them — that is how corners emerge from edges."
          : "Six kernels, six feature maps, all from the same input. Turn on layer 2 to see composition.";
      }
      ["img"].forEach(function (id) { q(id).onchange = function () { draw(); panel(); status(); }; });
      ["relu", "l2"].forEach(function (id) { q(id).onchange = function () { draw(); panel(); status(); }; });
      return function () { draw(); panel(); status(); };
    }
  };

  /* ═══════════════════════════════════════════ SEQUENCE HELPERS ════════ */
  function softmaxRow(v) {
    var mx = Math.max.apply(null, v);          // subtract max — never overflows
    var e = v.map(function (x) { return Math.exp(x - mx); });
    var s = e.reduce(function (a, b) { return a + b; }, 0);
    return e.map(function (x) { return x / s; });
  }
  function matmul(A, B) {
    var n = A.length, m = B[0].length, K = B.length, C = [];
    for (var i = 0; i < n; i++) {
      C.push([]);
      for (var j = 0; j < m; j++) {
        var s = 0;
        for (var k = 0; k < K; k++) s += A[i][k] * B[k][j];
        C[i].push(s);
      }
    }
    return C;
  }
  function transpose(A) {
    return A[0].map(function (_, j) { return A.map(function (r) { return r[j]; }); });
  }
  /* deterministic pseudo-random so the numbers in the panel are reproducible */
  function seeded(seed) {
    var s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  /* ═══════════════════════════════════════════ 11 · ATTENTION ══════════ */
  REG.attention = {
    title: "Scaled dot-product attention, step by step",
    blurb: "Each token emits a query, a key and a value. Every query is scored against every key, the scores are scaled and softmaxed into weights, and the output is a weighted average of the values. Step through it and watch the real matrices.",
    html:
      '<div class="viz-grid">' +
      '  <div class="viz-stage"><canvas data-c="attn" data-h="430"></canvas>' +
      '    <div class="viz-ctrls">' +
      '      <button class="viz-btn prim" data-el="play">▶ Run the four stages</button>' +
      '      <button class="viz-btn" data-el="step">Next stage</button>' +
      '      <button class="viz-btn" data-el="reroll">↻ New random projections</button>' +
      '    </div>' +
      '    <div class="viz-ctrls">' +
      '      <label class="viz-sl"><span>focus on query</span><select data-el="qi"></select></label>' +
      '      <label class="viz-sl"><span>d_k <b data-el="dkv">4</b></span>' +
      '        <input type="range" data-el="dk" min="1" max="64" step="1" value="4"></label>' +
      '      <label class="viz-chk"><input type="checkbox" data-el="scale" checked> divide by √d_k</label>' +
      '      <label class="viz-chk"><input type="checkbox" data-el="causal"> causal mask (decoder)</label>' +
      '    </div>' +
      '    <div class="viz-status" data-el="status"></div>' +
      '  </div>' +
      '  <div class="viz-panel"><h5>This stage, with numbers</h5><pre data-el="math"></pre></div>' +
      "</div>",
    math:
      '<p>The whole mechanism is one line:</p>' +
      '<p class="formula">\\( \\text{Attention}(Q,K,V)=\\text{softmax}\\!\\left(\\dfrac{QK^{\\top}}{\\sqrt{d_k}}\\right)V \\)</p>' +
      '<p>with \\(Q=XW^Q\\), \\(K=XW^K\\), \\(V=XW^V\\) for input \\(X\\in\\mathbb{R}^{n\\times d}\\). Shapes: \\(QK^\\top\\) is \\(n\\times n\\) (every token scored against every token), softmax is applied <em>row-wise</em>, and multiplying by \\(V\\in\\mathbb{R}^{n\\times d_v}\\) returns \\(n\\times d_v\\).</p>' +
      '<p><strong>Read it as a soft dictionary lookup.</strong> A hard lookup matches one key exactly and returns its value. Attention matches every key partially, and returns the blend. Row \\(i\\) of the softmax is a probability distribution over positions: <em>how much should token \\(i\\) read from each other token?</em></p>' +
      '<p><strong>Why divide by \\(\\sqrt{d_k}\\).</strong> Take \\(q,k\\) with independent components of mean 0 and variance 1. Then</p>' +
      '<p class="formula">\\( q\\cdot k=\\sum_{i=1}^{d_k}q_i k_i, \\qquad \\mathbb{E}[q\\cdot k]=0, \\qquad \\operatorname{Var}(q\\cdot k)=d_k \\)</p>' +
      '<p>so the scores have standard deviation \\(\\sqrt{d_k}\\), which grows with dimension. Feed large-magnitude logits to a softmax and it saturates toward one-hot; from the activations panel, a saturated softmax has a near-zero Jacobian, so gradients vanish. Dividing by \\(\\sqrt{d_k}\\) restores unit variance and keeps the softmax in its responsive range. Drag \\(d_k\\) to 64 with scaling off and watch the attention rows collapse to a single spike.</p>' +
      '<p><strong>Causal masking.</strong> A decoder must not read the future, so before the softmax you set \\(s_{ij}=-\\infty\\) for \\(j>i\\). Those entries become exactly zero after exponentiation. In practice \\(-10^{9}\\) is used rather than true infinity to avoid NaNs.</p>' +
      '<p><strong>Cost.</strong> \\(QK^\\top\\) is \\(n^2 d_k\\) operations and the score matrix is \\(n^2\\) in memory — quadratic in sequence length. That single fact drives the entire long-context research agenda: FlashAttention, sliding windows, linear attention, state-space models.</p>' +
      '<p><strong>What it bought.</strong> An RNN needs \\(O(n)\\) sequential steps to connect two distant tokens; attention needs one, and every position is computed in parallel. That is the actual reason Transformers displaced RNNs — not that attention is smarter, but that it is parallel over the sequence and has a constant-length gradient path between any two positions.</p>',

    build: function (root) {
      var o = setup(root.querySelector('[data-c="attn"]'), 430);
      var q = function (n) { return root.querySelector('[data-el="' + n + '"]'); };
      var TOKENS = ["The", "cat", "sat", "on", "it"];
      var n = TOKENS.length, d = 4;
      var X = [], WQ, WK, WV, seed = 7;
      var stage = 0, focus = 4, playing = false, timer = null;

      var sel = q("qi");
      TOKENS.forEach(function (t, i) {
        var op = document.createElement("option");
        op.value = i; op.textContent = i + " · “" + t + "”";
        if (i === focus) op.selected = true;
        sel.appendChild(op);
      });
      sel.value = String(focus);

      function init() {
        var rnd = seeded(seed);
        X = [];
        for (var i = 0; i < n; i++) {
          X.push([]);
          for (var j = 0; j < d; j++) X[i].push(Math.round((rnd() * 2 - 1) * 100) / 100);
        }
        function mat(r, c) {
          var M = [];
          for (var i = 0; i < r; i++) { M.push([]); for (var j = 0; j < c; j++) M[i].push(Math.round((rnd() * 2 - 1) * 100) / 100); }
          return M;
        }
        WQ = mat(d, d); WK = mat(d, d); WV = mat(d, d);
      }
      init();

      function compute() {
        var dk = +q("dk").value;
        var Q = matmul(X, WQ), K = matmul(X, WK), V = matmul(X, WV);
        var scores = matmul(Q, transpose(K));
        /* dk slider scales the logits the way a real d_k would: variance ∝ d_k */
        var spread = Math.sqrt(dk / d);
        var raw = scores.map(function (r) { return r.map(function (v) { return v * spread; }); });
        var scaled = raw.map(function (r) {
          return r.map(function (v) { return q("scale").checked ? v / Math.sqrt(dk) : v; });
        });
        var masked = scaled.map(function (r, i) {
          return r.map(function (v, j) { return (q("causal").checked && j > i) ? -1e9 : v; });
        });
        var A = masked.map(softmaxRow);
        var out = matmul(A, V);
        return { Q: Q, K: K, V: V, raw: raw, scaled: scaled, masked: masked, A: A, out: out, dk: dk };
      }

      var STAGES = [
        { name: "1 · project", desc: "Q = XWᑫ,  K = XWᴷ,  V = XWⱽ" },
        { name: "2 · score",   desc: "S = QKᵀ  (n×n — every token against every token)" },
        { name: "3 · softmax", desc: "A = softmax(S / √d_k)  row-wise" },
        { name: "4 · mix",     desc: "out = A·V  (weighted average of the values)" }
      ];

      function draw() {
        var P = pal(), C = compute();
        o.fit(); clear(o);
        var ctx = o.ctx, W = o.w, H = o.h;
        var M = 12, tokW = 60, gap = 22;

        /* cell size: fill the canvas in BOTH directions, not just horizontally */
        var arcsH = stage === 0 ? 46 : 108;          /* room under the matrices */
        var cellW = stage === 0
          ? (W - M - tokW - 3 * 14 - M) / (4 * d)    /* X, Q, K, V side by side */
          : (W - M - tokW - 2 * gap - M) / (n + 2 * d);
        var cellH = (H - 58 - arcsH) / n;
        var cell = Math.max(9, Math.min(46, cellW, cellH));
        var mW = cell * n, dW = cell * d;
        /* centre the block vertically in whatever room is left */
        var top = 58 + Math.max(0, (H - 58 - arcsH - n * cell) / 2);

        fitText(ctx, STAGES[stage].name.toUpperCase(), M, 20, W * 0.35, P.acc, 12, "left", "700");
        fitText(ctx, STAGES[stage].desc, M, 38, W - 2 * M, P.dim, 11, "left");

        TOKENS.forEach(function (t, i) {
          fitText(ctx, i + " " + t, M, top + i * cell + cell / 2, tokW - 8,
            i === focus ? P.warn : P.dim2, Math.min(11, cell * 0.46), "left", i === focus ? "700" : "400");
        });
        var x = M + tokW;
        function label(s2, lx, ly, col) { fitText(ctx, s2, lx, ly - 9, dW + 40, col || P.dim, 10.5, "left", "700"); }

        if (stage === 0) {
          var slot = (W - x - M - 3 * 14) / 4;
          var gx0 = x;
          [["X", X, P.dim], ["Q", C.Q, P.acc], ["K", C.K, P.vio], ["V", C.V, P.ok]].forEach(function (t, i) {
            var xx = gx0 + i * (dW + 14);
            label(t[0] + "  " + n + "×" + d, xx, top, t[2]);
            drawGrid(ctx, P, t[1], xx, top, dW, { diverging: true, values: cell > 22, dp: 2 });
          });
          fitText(ctx, "each row of X is one token's embedding; three learned matrices turn it into a query, a key and a value",
            M, top + mW + 28, W - 2 * M, P.dim2, 10.5, "left");
        } else {
          var showA = stage >= 2;
          var Mx = stage === 1 ? C.scaled : C.A;
          label(stage === 1 ? "S = QKᵀ" + (q("scale").checked ? " / √d_k" : "") : "A = softmax(S)", x, top,
            stage === 1 ? P.warn : P.acc);
          for (var i2 = 0; i2 < n; i2++) for (var j2 = 0; j2 < n; j2++) {
            var v = Mx[i2][j2] <= -1e8 ? NaN : Mx[i2][j2];
            if (isNaN(v)) ctx.fillStyle = rgba(P.dim2, 0.13);
            else if (showA) ctx.fillStyle = mix(P.bg, P.acc, v);
            else ctx.fillStyle = rgba(v >= 0 ? P.pos : P.neg, 0.12 + 0.8 * Math.min(1, Math.abs(v) / 3));
            ctx.fillRect(x + j2 * cell, top + i2 * cell, cell + 0.5, cell + 0.5);
            if (cell > 21) {
              txt(ctx, isNaN(v) ? "−∞" : (showA ? v.toFixed(2) : v.toFixed(1)),
                x + j2 * cell + cell / 2, top + i2 * cell + cell / 2,
                (showA && v > 0.55) ? P.onAcc : P.txt, Math.min(10, cell * 0.34), "center", "600");
            }
          }
          ctx.strokeStyle = rgba(P.dim2, 0.35); ctx.lineWidth = 0.6;
          for (var g = 0; g <= n; g++) {
            ctx.beginPath(); ctx.moveTo(x, top + g * cell); ctx.lineTo(x + mW, top + g * cell); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(x + g * cell, top); ctx.lineTo(x + g * cell, top + mW); ctx.stroke();
          }
          ctx.strokeStyle = P.warn; ctx.lineWidth = 2.4;
          ctx.strokeRect(x - 1, top + focus * cell - 1, mW + 2, cell + 2);
          txt(ctx, "keys →", x, top - 24, P.dim2, 10, "left");

          if (stage >= 2) {
            var vx = x + mW + gap;
            if (vx + dW <= W - M) {
              label("V  " + n + "×" + d, vx, top, P.ok);
              drawGrid(ctx, P, C.V, vx, top, dW, { diverging: true, values: cell > 22, dp: 2 });
            }
            if (stage === 3) {
              var ox2 = vx + dW + gap;
              if (ox2 + dW <= W - M) {
                label("out = A·V", ox2, top, P.acc);
                drawGrid(ctx, P, C.out, ox2, top, dW, { diverging: true, values: cell > 22, dp: 2 });
                ctx.strokeStyle = P.warn; ctx.lineWidth = 2.4;
                ctx.strokeRect(ox2 - 1, top + focus * cell - 1, dW + 2, cell + 2);
              }
            }
          }

          /* attention arcs for the focused query — always inside the canvas */
          var ay = top + Math.max(mW, dW) + 58;
          var ax = M + 24, aw = W - ax - M - 24, stepX = aw / Math.max(1, n - 1);
          fitText(ctx, "how much “" + TOKENS[focus] + "” reads from each token",
            M, ay - 30, W - 2 * M, P.dim, 10.5, "left", "700");
          for (var j3 = 0; j3 < n; j3++) {
            var w2 = C.A[focus][j3];
            var sx = ax + focus * stepX, ex = ax + j3 * stepX;
            ctx.beginPath(); ctx.moveTo(sx, ay);
            ctx.quadraticCurveTo((sx + ex) / 2, ay - 22 - 20 * w2, ex, ay);
            ctx.strokeStyle = rgba(P.acc, 0.12 + 0.85 * w2);
            ctx.lineWidth = 0.6 + 7 * w2; ctx.stroke();
          }
          for (var j4 = 0; j4 < n; j4++) {
            var px = ax + j4 * stepX, ww = C.A[focus][j4];
            ctx.beginPath(); ctx.arc(px, ay, 5 + 5 * ww, 0, 7);
            ctx.fillStyle = j4 === focus ? P.warn : mix(P.bg, P.acc, ww); ctx.fill();
            ctx.strokeStyle = P.line; ctx.lineWidth = 1; ctx.stroke();
            fitText(ctx, TOKENS[j4], px, ay + 22, stepX - 4, j4 === focus ? P.warn : P.dim, 10.5, "center", "700");
            fitText(ctx, ww.toFixed(2), px, ay + 36, stepX - 4, P.dim2, 9.5, "center");
          }
        }
      }

      function panel() {
        var C = compute(), s = "", i, j;
        var f = focus;
        if (stage === 0) {
          s = "STAGE 1 — PROJECT\n──────────────────────────────────\n";
          s += "Q = X·Wᑫ    K = X·Wᴷ    V = X·Wⱽ\n";
          s += "X is " + n + "×" + d + ",  each W is " + d + "×" + d + "\n\n";
          s += "token " + f + " (“" + TOKENS[f] + "”)\n";
          s += "  x  = [" + X[f].map(f2).join(", ") + "]\n";
          s += "  q  = [" + C.Q[f].map(f2).join(", ") + "]\n";
          s += "  k  = [" + C.K[f].map(f2).join(", ") + "]\n";
          s += "  v  = [" + C.V[f].map(f2).join(", ") + "]\n\n";
          s += "q₀ = Σᵢ xᵢ · Wᑫ[i][0]\n";
          s += dotLines(X[f].map(function (v, i) { return [v, WQ[i][0]]; }), "q₀", null, C.Q[f][0]);
        } else if (stage === 1) {
          s = "STAGE 2 — SCORE\n──────────────────────────────────\n";
          s += "S = Q·Kᵀ" + (q("scale").checked ? " / √d_k" : "  (unscaled)") + "\n";
          s += "d_k = " + C.dk + ",  √d_k = " + Math.sqrt(C.dk).toFixed(3) + "\n\n";
          s += "row " + f + " — query “" + TOKENS[f] + "” against every key\n";
          for (j = 0; j < n; j++) {
            s += "  q·k[" + j + "] = " + C.raw[f][j].toFixed(3);
            if (q("scale").checked) s += "  / " + Math.sqrt(C.dk).toFixed(2) + " = " + C.scaled[f][j].toFixed(3);
            s += "   (" + TOKENS[j] + ")\n";
          }
          var sd = 0, mn = C.scaled[f].reduce(function (a, b) { return a + b; }, 0) / n;
          C.scaled[f].forEach(function (v) { sd += (v - mn) * (v - mn); });
          sd = Math.sqrt(sd / n);
          s += "\nspread of this row: σ ≈ " + sd.toFixed(3) + "\n";
          s += q("scale").checked
            ? "scaling keeps σ ≈ 1 whatever d_k is —\nthe softmax stays responsive."
            : "UNSCALED: σ grows like √d_k. Push d_k up\nand the softmax will saturate to one-hot.";
        } else if (stage === 2) {
          s = "STAGE 3 — SOFTMAX (row-wise)\n──────────────────────────────────\n";
          s += "A[i][j] = exp(s_ij) / Σ_j' exp(s_ij')\n";
          if (q("causal").checked) s += "causal mask: s_ij = −∞ for j > i\n";
          s += "\nrow " + f + " (“" + TOKENS[f] + "”)\n";
          var mx = Math.max.apply(null, C.masked[f]);
          var es = C.masked[f].map(function (v) { return v <= -1e8 ? 0 : Math.exp(v - mx); });
          var tot = es.reduce(function (a, b) { return a + b; }, 0);
          for (j = 0; j < n; j++) {
            s += "  " + TOKENS[j].padEnd(4) + " s=" + (C.masked[f][j] <= -1e8 ? " −inf" : C.masked[f][j].toFixed(2).padStart(6)) +
              "  e=" + es[j].toFixed(3) + "  a=" + C.A[f][j].toFixed(4) + "\n";
          }
          s += "\n  Σe = " + tot.toFixed(4) + "\n";
          s += "  Σa = " + C.A[f].reduce(function (a, b) { return a + b; }, 0).toFixed(6) + "  (a probability distribution)\n\n";
          var ent = 0;
          C.A[f].forEach(function (p) { if (p > 1e-12) ent -= p * Math.log(p); });
          s += "entropy = " + ent.toFixed(3) + " nats  (max " + Math.log(n).toFixed(3) + ")\n";
          s += ent < 0.35 * Math.log(n) ? "→ sharply peaked: nearly a hard lookup" : "→ spread out: reading from many tokens";
        } else {
          s = "STAGE 4 — MIX\n──────────────────────────────────\n";
          s += "out[i] = Σ_j A[i][j] · v[j]\n\n";
          s += "output for token " + f + " (“" + TOKENS[f] + "”)\n\n";
          s += "dimension 0:\n";
          for (j = 0; j < n; j++) {
            s += "  " + C.A[f][j].toFixed(3) + " × " + f2(C.V[j][0]).trim() +
              " = " + (C.A[f][j] * C.V[j][0]).toFixed(4) + "   (" + TOKENS[j] + ")\n";
          }
          s += "                     Σ = " + C.out[f][0].toFixed(4) + "\n\n";
          s += "out[" + f + "] = [" + C.out[f].map(function (v) { return v.toFixed(3); }).join(", ") + "]\n\n";
          s += "shape check\n";
          s += "  A (" + n + "×" + n + ") · V (" + n + "×" + d + ") = out (" + n + "×" + d + ")\n";
          s += "  one output vector per token, same width as V";
        }
        q("math").textContent = s;
      }
      function status() {
        var C = compute();
        var row = C.A[focus];
        var mx = Math.max.apply(null, row), at = row.indexOf(mx);
        q("status").textContent = "Stage " + (stage + 1) + "/4  ·  “" + TOKENS[focus] +
          "” attends most to “" + TOKENS[at] + "” (" + (100 * mx).toFixed(0) + "%)" +
          (q("scale").checked ? "" : "  ·  scaling OFF");
      }
      function step() { stage = (stage + 1) % 4; draw(); panel(); status(); }
      function stop() { playing = false; q("play").textContent = "▶ Run the four stages"; if (timer) clearTimeout(timer); }
      function run() {
        if (!playing) return;
        step();
        if (stage === 3) { stop(); return; }
        timer = setTimeout(run, 1500);
      }
      q("play").onclick = function () {
        if (playing) { stop(); return; }
        playing = true; this.textContent = "⏸ Pause"; stage = -1; run();
      };
      q("step").onclick = function () { stop(); step(); };
      q("reroll").onclick = function () { stop(); seed = (seed * 31 + 17) % 9973; init(); draw(); panel(); status(); };
      sel.onchange = function () { focus = +this.value; draw(); panel(); status(); };
      q("dk").oninput = function () { q("dkv").textContent = this.value; draw(); panel(); status(); };
      ["scale", "causal"].forEach(function (id) { q(id).onchange = function () { draw(); panel(); status(); }; });

      return function () { draw(); panel(); status(); };
    }
  };

  /* ═══════════════════════════════════════════ 12 · RNN GRADIENTS ══════ */
  REG.rnn = {
    title: "RNNs and the long-range problem",
    blurb: "An RNN carries a hidden state forward one step at a time. Backprop through time multiplies by the same recurrent matrix at every step — so the gradient reaching step 1 either vanishes or explodes. Move the weight scale and watch it happen.",
    html:
      '<div class="viz-grid">' +
      '  <div class="viz-stage"><canvas data-c="rnn" data-h="400"></canvas>' +
      '    <div class="viz-ctrls">' +
      '      <button class="viz-btn prim" data-el="play">▶ Forward, then backward</button>' +
      '      <button class="viz-btn" data-el="reset">↻ Reset</button>' +
      '      <label class="viz-sl"><span>recurrent scale |W_h| <b data-el="wv">0.60</b></span>' +
      '        <input type="range" data-el="w" min="0.2" max="1.8" step="0.05" value="0.6"></label>' +
      '    </div>' +
      '    <div class="viz-ctrls">' +
      '      <label class="viz-sl"><span>sequence length T <b data-el="tv">18</b></span>' +
      '        <input type="range" data-el="t" min="6" max="40" step="1" value="18"></label>' +
      '      <label class="viz-sl"><span>cell</span><select data-el="cell">' +
      '        <option value="tanh" selected>vanilla RNN (tanh)</option>' +
      '        <option value="lstm">LSTM-style additive path</option></select></label>' +
      '      <label class="viz-chk"><input type="checkbox" data-el="clip"> gradient clipping at 1.0</label>' +
      '    </div>' +
      '    <div class="viz-status" data-el="status"></div>' +
      '    <div class="viz-legend"><span><i data-sw="acc"></i>forward hidden state</span>' +
      '      <span><i data-sw="hot"></i>gradient flowing back</span></div>' +
      '  </div>' +
      '  <div class="viz-panel"><h5>Gradient magnitude by step</h5><pre data-el="math"></pre></div>' +
      "</div>",
    math:
      '<p>A recurrent cell folds the sequence into a running state:</p>' +
      '<p class="formula">\\( \\mathbf{h}_t=\\phi\\!\\left(W_h\\mathbf{h}_{t-1}+W_x\\mathbf{x}_t+\\mathbf{b}\\right) \\)</p>' +
      '<p>The same \\(W_h\\) is applied at every timestep — the temporal analogue of weight sharing in a CNN. In principle \\(\\mathbf{h}_t\\) summarises everything seen so far.</p>' +
      '<p><strong>Backprop through time.</strong> Unroll and it is just a very deep feed-forward net whose layers are tied. The gradient of a loss at step \\(T\\) with respect to state at step \\(t\\) is a product of Jacobians:</p>' +
      '<p class="formula">\\( \\dfrac{\\partial\\mathbf{h}_T}{\\partial\\mathbf{h}_t}=\\prod_{\\tau=t+1}^{T}\\dfrac{\\partial\\mathbf{h}_\\tau}{\\partial\\mathbf{h}_{\\tau-1}}=\\prod_{\\tau=t+1}^{T}W_h^{\\top}\\operatorname{diag}\\!\\left(\\phi\'(\\mathbf{z}_\\tau)\\right) \\)</p>' +
      '<p>Bound the norm and the problem is immediate. With \\(\\lVert W_h\\rVert\\le\\gamma_W\\) and \\(\\lvert\\phi\'\\rvert\\le\\gamma_\\phi\\) (\\(\\gamma_\\phi=1\\) for tanh, \\(\\tfrac14\\) for sigmoid):</p>' +
      '<p class="formula">\\( \\left\\lVert\\dfrac{\\partial\\mathbf{h}_T}{\\partial\\mathbf{h}_t}\\right\\rVert\\le\\left(\\gamma_W\\gamma_\\phi\\right)^{T-t} \\)</p>' +
      '<p>The exponent is the <em>distance in time</em>. If \\(\\gamma_W\\gamma_\\phi<1\\) the gradient decays geometrically — the network cannot learn dependencies more than a few dozen steps back. If it exceeds 1, the gradient explodes and training diverges. There is no safe middle: the boundary is a knife edge, and \\(\\gamma_W\\gamma_\\phi=1\\) exactly is not achievable in a trained network. This is Bengio et al. (1994), and it is the same \\((1/4)^L\\) argument from the activations panel with depth replaced by time.</p>' +
      '<p><strong>Two partial fixes.</strong> <em>Clipping</em> rescales the gradient when its norm exceeds a threshold, \\(\\mathbf{g}\\leftarrow\\mathbf{g}\\min(1,\\theta/\\lVert\\mathbf{g}\\rVert)\\) — this cures explosion completely and vanishing not at all. <em>Gating</em> (LSTM, Hochreiter &amp; Schmidhuber 1997) adds a cell state whose update is additive rather than multiplicative:</p>' +
      '<p class="formula">\\( \\mathbf{c}_t=\\mathbf{f}_t\\odot\\mathbf{c}_{t-1}+\\mathbf{i}_t\\odot\\tilde{\\mathbf{c}}_t \\;\\Longrightarrow\\; \\dfrac{\\partial\\mathbf{c}_t}{\\partial\\mathbf{c}_{t-1}}=\\operatorname{diag}(\\mathbf{f}_t) \\)</p>' +
      '<p>With the forget gate near 1 the Jacobian is near the identity, so gradients travel far without attenuation — the same trick as a residual connection, invented years earlier. Switch the cell selector to see the difference.</p>' +
      '<p><strong>The limit that remained.</strong> Even a perfect LSTM needs \\(O(n)\\) sequential steps to relate two distant tokens, and those steps cannot be parallelised — step \\(t\\) needs \\(h_{t-1}\\). Attention replaced the chain with a single hop and made the whole sequence parallel. That, not raw accuracy, is what ended the RNN era.</p>',

    build: function (root) {
      var o = setup(root.querySelector('[data-c="rnn"]'), 400);
      var q = function (n) { return root.querySelector('[data-el="' + n + '"]'); };
      var phase = 0, tPos = 0, playing = false, timer = null;

      function compute() {
        var T = +q("t").value, gw = +q("w").value, lstm = q("cell").value === "lstm";
        var h = [0.5], z = [], g = [], i;
        for (i = 1; i <= T; i++) {
          var zi = gw * h[i - 1] + 0.35 * Math.sin(i * 0.9);
          z.push(zi);
          h.push(lstm ? Math.max(-1, Math.min(1, h[i - 1] * 0.97 + 0.25 * Math.tanh(zi))) : Math.tanh(zi));
        }
        /* gradient magnitude travelling backwards from the loss at step T */
        var mag = new Array(T + 1).fill(0);
        mag[T] = 1;
        for (i = T; i >= 1; i--) {
          var jac = lstm ? 0.97 : gw * (1 - Math.pow(Math.tanh(z[i - 1]), 2));
          mag[i - 1] = mag[i] * Math.abs(jac);
          if (q("clip").checked && mag[i - 1] > 1) mag[i - 1] = 1;
        }
        return { T: T, h: h, z: z, mag: mag, gw: gw, lstm: lstm };
      }

      function draw() {
        var P = pal(), C = compute();
        o.fit(); clear(o);
        var ctx = o.ctx, W = o.w, H = o.h, T = C.T;
        var pad = 46, span = W - pad - 20, dx = span / Math.max(1, T);
        var chainY = 92;

        txt(ctx, "unrolled through time  →", pad, 24, P.dim, 11, "left", "700");
        /* recurrent connections */
        for (var t = 0; t <= T; t++) {
          var x = pad + t * dx;
          if (t > 0) {
            var lit = (phase === 1 && t <= tPos) || phase === 2;
            ctx.beginPath(); ctx.moveTo(pad + (t - 1) * dx + 10, chainY); ctx.lineTo(x - 10, chainY);
            ctx.strokeStyle = lit ? rgba(P.acc, 0.85) : rgba(P.dim2, 0.35);
            ctx.lineWidth = lit ? 2.2 : 1; ctx.stroke();
            if (dx > 34 && t === 1) txt(ctx, "W_h", pad + dx / 2, chainY - 13, P.dim2, 9.5, "center");
          }
          var on = phase === 0 ? false : (phase === 1 ? t <= tPos : true);
          var hv = (C.h[t] + 1) / 2;
          ctx.beginPath(); ctx.arc(x, chainY, Math.min(9, dx * 0.36), 0, 7);
          ctx.fillStyle = on ? actColor(P, hv) : P.bg; ctx.fill();
          ctx.strokeStyle = P.line; ctx.lineWidth = 1; ctx.stroke();
          if (T <= 20 && dx > 22) txt(ctx, t, x, chainY + 22, P.dim2, 9, "center");
        }
        txt(ctx, "h₀", pad, chainY - 22, P.dim2, 9.5, "center");
        txt(ctx, "loss", pad + T * dx, chainY - 22, P.warn, 10, "center", "700");

        /* backward arrows */
        if (phase === 2) {
          for (var b = T; b >= 1; b--) {
            var xb = pad + b * dx, m = C.mag[b - 1];
            ctx.beginPath();
            ctx.moveTo(xb - 8, chainY + 15);
            ctx.lineTo(pad + (b - 1) * dx + 8, chainY + 15);
            ctx.strokeStyle = rgba(P.hot, 0.14 + 0.8 * Math.min(1, m));
            ctx.lineWidth = 0.6 + 5 * Math.min(1, m); ctx.stroke();
          }
          txt(ctx, "← gradient", pad + span / 2, chainY + 32, P.hot, 10, "center", "700");
        }

        /* log-scale gradient chart */
        var cTop = 176, cH = H - cTop - 42;
        var lo = -12, hi = 3;   // log10 range
        function Y(v) {
          var l = Math.log10(Math.max(1e-14, v));
          return cTop + cH - (Math.max(lo, Math.min(hi, l)) - lo) / (hi - lo) * cH;
        }
        ctx.strokeStyle = P.line; ctx.lineWidth = 1;
        for (var e = lo; e <= hi; e += 3) {
          ctx.beginPath(); ctx.moveTo(pad, Y(Math.pow(10, e))); ctx.lineTo(W - 20, Y(Math.pow(10, e))); ctx.stroke();
          txt(ctx, "1e" + e, pad - 6, Y(Math.pow(10, e)), P.dim2, 9.5, "right");
        }
        ctx.beginPath(); ctx.moveTo(pad, Y(1)); ctx.lineTo(W - 20, Y(1));
        ctx.strokeStyle = rgba(P.ok, 0.6); ctx.setLineDash([4, 4]); ctx.lineWidth = 1.4; ctx.stroke();
        ctx.setLineDash([]);
        txt(ctx, "‖∂h_T/∂h_t‖  (log scale)", pad, cTop - 12, P.hot, 11, "left", "700");

        ctx.beginPath();
        for (var i2 = 0; i2 <= T; i2++) {
          var xx = pad + i2 * dx, yy = Y(C.mag[i2]);
          i2 ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy);
        }
        ctx.strokeStyle = P.hot; ctx.lineWidth = 2.4; ctx.stroke();
        for (var i3 = 0; i3 <= T; i3 += Math.max(1, Math.round(T / 12))) {
          ctx.beginPath(); ctx.arc(pad + i3 * dx, Y(C.mag[i3]), 2.6, 0, 7);
          ctx.fillStyle = P.hot; ctx.fill();
        }
        fitText(ctx, "t = 0 (start of sequence)", pad, H - 16, W * 0.45, P.dim2, 10, "left");
        fitText(ctx, "t = T (loss)", W - 20, H - 16, W * 0.35, P.dim2, 10, "right");

        var first = C.mag[0];
        var verdict = first < 1e-4 ? "gradient has vanished — the first steps learn nothing"
          : first > 1e3 ? "gradient has exploded — training will diverge"
          : "gradient survives the trip";
        fitText(ctx, verdict, W / 2, cTop - 12, W - 200,
          first < 1e-4 ? P.hot : (first > 1e3 ? P.warn : P.ok), 11.5, "center", "700");
      }

      function panel() {
        var C = compute(), s = "";
        s = "∂h_T/∂h_t = Π W_hᵀ · diag(φ'(z))\n──────────────────────────────────\n";
        s += "cell        " + (C.lstm ? "LSTM-style (additive)" : "vanilla tanh") + "\n";
        s += "|W_h|       " + C.gw.toFixed(2) + "\n";
        s += "T           " + C.T + " steps\n";
        s += "clipping    " + (q("clip").checked ? "on (θ = 1.0)" : "off") + "\n\n";
        s += "steps back    ‖grad‖\n";
        var picks = [0, 1, 2, 3, 5, 8, 12, 16, 20, 30, 40];
        picks.forEach(function (k) {
          if (k > C.T) return;
          var idx = C.T - k;
          s += "  " + String(k).padStart(3) + "        " + C.mag[idx].toExponential(2) + "\n";
        });
        s += "\nreaching t = 0:  " + C.mag[0].toExponential(3) + "\n\n";
        if (C.lstm) {
          s += "the additive cell path gives\n  ∂c_t/∂c_{t-1} = diag(f_t) ≈ 0.97\n";
          s += "so 0.97^" + C.T + " = " + Math.pow(0.97, C.T).toExponential(2) + "\n";
          s += "— decays, but polynomially slowly.\n";
        } else {
          var bound = Math.pow(C.gw, C.T);
          s += "bound: (γ_W · γ_φ)^T with γ_φ ≤ 1\n";
          s += "  " + C.gw.toFixed(2) + "^" + C.T + " = " + bound.toExponential(2) + "\n";
          s += C.gw < 1
            ? "  γ_W < 1 → geometric decay.\n  Long-range dependencies are\n  unlearnable in practice.\n"
            : "  γ_W > 1 → geometric growth.\n  Without clipping this diverges.\n";
        }
        s += "\nattention, by contrast, connects any\ntwo positions in ONE hop — the\ngradient path length is O(1), not O(T).";
        q("math").textContent = s;
      }
      function status() {
        var C = compute();
        q("status").textContent = "Gradient reaching step 0: " + C.mag[0].toExponential(2) +
          "  ·  " + (C.mag[0] < 1e-4 ? "vanished" : C.mag[0] > 1e3 ? "exploded" : "usable");
      }
      function stop() { playing = false; q("play").textContent = "▶ Forward, then backward"; if (timer) clearTimeout(timer); }
      function anim() {
        if (!playing) return;
        var C = compute();
        if (phase === 1) {
          tPos++;
          if (tPos >= C.T) { phase = 2; draw(); panel(); status(); stop(); return; }
        }
        draw();
        timer = setTimeout(anim, 60);
      }
      q("play").onclick = function () {
        if (playing) { stop(); return; }
        playing = true; this.textContent = "⏸ Pause"; phase = 1; tPos = 0; anim();
      };
      q("reset").onclick = function () { stop(); phase = 0; tPos = 0; draw(); panel(); status(); };
      q("w").oninput = function () { q("wv").textContent = (+this.value).toFixed(2); draw(); panel(); status(); };
      q("t").oninput = function () { q("tv").textContent = this.value; tPos = 0; draw(); panel(); status(); };
      q("cell").onchange = function () { draw(); panel(); status(); };
      q("clip").onchange = function () { draw(); panel(); status(); };
      phase = 2;
      return function () { draw(); panel(); status(); };
    }
  };

  /* ═══════════════════════════════════════════ 13 · MULTI-HEAD ═════════ */
  REG.multihead = {
    title: "Multi-head attention — several relationships at once",
    blurb: "One attention pattern can only express one kind of relationship. Multi-head runs several in parallel on lower-dimensional projections, then concatenates and mixes them. Each head below has learned to look for something different.",
    html:
      '<div class="viz-grid">' +
      '  <div class="viz-stage"><canvas data-c="mh" data-h="400"></canvas>' +
      '    <div class="viz-ctrls">' +
      '      <label class="viz-sl"><span>heads h <b data-el="hv">4</b></span>' +
      '        <input type="range" data-el="h" min="1" max="8" step="1" value="4"></label>' +
      '      <label class="viz-sl"><span>model width d <b data-el="dv">64</b></span>' +
      '        <input type="range" data-el="d" min="16" max="512" step="16" value="64"></label>' +
      '      <label class="viz-sl"><span>inspect head</span><select data-el="pick"></select></label>' +
      '    </div>' +
      '    <div class="viz-status" data-el="status"></div>' +
      '  </div>' +
      '  <div class="viz-panel"><h5>Shapes &amp; parameter budget</h5><pre data-el="math"></pre></div>' +
      "</div>",
    math:
      '<p>Run \\(h\\) attention operations in parallel, each on its own projection of the input, then concatenate and mix:</p>' +
      '<p class="formula">\\( \\text{head}_i=\\text{Attention}\\!\\left(XW_i^{Q},\\,XW_i^{K},\\,XW_i^{V}\\right) \\)</p>' +
      '<p class="formula">\\( \\text{MHA}(X)=\\text{Concat}(\\text{head}_1,\\dots,\\text{head}_h)\\,W^{O} \\)</p>' +
      '<p>with \\(W_i^{Q},W_i^{K}\\in\\mathbb{R}^{d\\times d_k}\\), \\(W_i^{V}\\in\\mathbb{R}^{d\\times d_v}\\), \\(W^{O}\\in\\mathbb{R}^{hd_v\\times d}\\).</p>' +
      '<p><strong>The dimension is split, not duplicated.</strong> Vaswani et al. set \\(d_k=d_v=d/h\\), so the concatenation is \\(h\\cdot(d/h)=d\\) wide and the total cost matches single-head attention at full width. Eight heads of width 64 cost the same as one head of width 512 — you get eight relationships for the price of one. Drag the head count and watch \\(d_k\\) fall to compensate.</p>' +
      '<p><strong>Why one head is not enough.</strong> A single softmax row is one probability distribution: it can say <em>"this token should read mostly from that token"</em> and nothing else. But a token typically needs several relationships simultaneously — its syntactic head, its coreferent, the nearby tokens, the sentence topic. Averaging those into one distribution destroys all of them. Separate heads keep them separate; \\(W^O\\) then learns how to combine the results.</p>' +
      '<p><strong>What heads actually learn.</strong> Probing studies (Clark et al., 2019; Voita et al., 2019) find genuinely interpretable specialisation in trained models: heads that attend to the previous token, heads that follow syntactic dependencies, heads that resolve coreference, heads that fixate on delimiters. They also find that many heads are redundant — a large fraction can be pruned after training with little loss, which suggests heads are cheap insurance during optimisation rather than each being essential.</p>' +
      '<p><strong>Parameter count.</strong> All four projections are \\(d\\times d\\) in total, so MHA holds \\(4d^{2}\\) weights regardless of \\(h\\). The feed-forward sublayer that follows, with inner width \\(4d\\), holds \\(8d^{2}\\) — twice as much. Most of a Transformer\'s parameters are in the MLPs, not the attention.</p>',

    build: function (root) {
      var o = setup(root.querySelector('[data-c="mh"]'), 400);
      var q = function (n) { return root.querySelector('[data-el="' + n + '"]'); };
      var TOKENS = ["The", "cat", "that", "sat", "was", "old"];
      var n = TOKENS.length, pick = 0;

      /* each head gets a distinct, deterministic "personality" so the patterns
         are legible: previous-token, next-token, self, first-token, syntactic… */
      function headPattern(hi) {
        var A = [];
        for (var i = 0; i < n; i++) {
          var row = [];
          for (var j = 0; j < n; j++) {
            var v;
            switch (hi % 6) {
              case 0: v = 3.0 * Math.exp(-Math.pow(j - (i - 1), 2) / 0.6); break;      // previous token
              case 1: v = 3.0 * Math.exp(-Math.pow(j - (i + 1), 2) / 0.6); break;      // next token
              case 2: v = j === 0 ? 3.2 : 0.2; break;                                   // first token / sink
              case 3: v = i === j ? 2.8 : 0.3 + 0.9 * Math.exp(-Math.abs(i - j) / 1.6); break; // local window
              case 4: v = (i === 3 && j === 1) || (i === 5 && j === 1) ? 3.4 : 0.25; break;      // "cat" as head noun
              default: v = 1.6 * Math.exp(-Math.pow(i - j, 2) / 6) + 0.4 * (j === n - 1 ? 2 : 0);
            }
            row.push(v + 0.12 * Math.sin(i * 2.7 + j * 1.3 + hi));
          }
          A.push(softmaxRow(row));
        }
        return A;
      }
      var LABELS = ["previous token", "next token", "first token (sink)", "local window",
        "head noun “cat”", "broad / final token", "positional decay", "mixed"];

      function sync() {
        var h = +q("h").value, sel = q("pick");
        sel.innerHTML = "";
        for (var i = 0; i < h; i++) {
          var op = document.createElement("option");
          op.value = i; op.textContent = "head " + (i + 1) + " — " + LABELS[i % LABELS.length];
          sel.appendChild(op);
        }
        if (pick >= h) pick = 0;
        sel.value = String(pick);
      }

      function draw() {
        var P = pal();
        o.fit(); clear(o);
        var ctx = o.ctx, W = o.w, H = o.h;
        var h = +q("h").value;
        var perRow = Math.min(h, Math.max(2, Math.floor((W - 20) / 108)));
        var box = Math.min(96, (W - 24 - (perRow - 1) * 14) / perRow);
        var top = 46;

        txt(ctx, h + " heads, each with its own Wᑫ Wᴷ Wⱽ", 12, 22, P.acc, 11.5, "left", "700");
        txt(ctx, "d_k = d/h = " + Math.floor(+q("d").value / h), W - 12, 22, P.dim2, 11, "right", "700");

        for (var hi = 0; hi < h; hi++) {
          var A = headPattern(hi);
          var cx = 12 + (hi % perRow) * (box + 14);
          var cy = top + Math.floor(hi / perRow) * (box + 40);
          var cs = box / n;
          for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) {
            ctx.fillStyle = mix(P.bg, hi === pick ? P.acc : P.vio, A[i][j]);
            ctx.fillRect(cx + j * cs, cy + i * cs, cs + 0.5, cs + 0.5);
          }
          ctx.strokeStyle = hi === pick ? P.warn : rgba(P.dim2, 0.45);
          ctx.lineWidth = hi === pick ? 2.4 : 0.8;
          ctx.strokeRect(cx, cy, box, box);
          txt(ctx, "head " + (hi + 1), cx + box / 2, cy + box + 12, hi === pick ? P.warn : P.dim, 10, "center", "700");
          txt(ctx, LABELS[hi % LABELS.length], cx + box / 2, cy + box + 25, P.dim2, 9, "center");
        }

        /* focused head detail */
        var rows = Math.ceil(h / perRow);
        var dy = top + rows * (box + 40) + 16;
        if (dy < H - 90) {
          var A2 = headPattern(pick);
          var dw = Math.min(150, H - dy - 40);
          var cs2 = dw / n;
          txt(ctx, "head " + (pick + 1) + " in detail — rows are queries, columns are keys",
            12, dy - 8, P.warn, 11, "left", "700");
          for (var i2 = 0; i2 < n; i2++) for (var j2 = 0; j2 < n; j2++) {
            var v = A2[i2][j2];
            ctx.fillStyle = mix(P.bg, P.acc, v);
            ctx.fillRect(64 + j2 * cs2, dy + i2 * cs2, cs2 + 0.5, cs2 + 0.5);
            if (cs2 > 20) txt(ctx, v.toFixed(2), 64 + j2 * cs2 + cs2 / 2, dy + i2 * cs2 + cs2 / 2,
              v > 0.55 ? P.onAcc : P.dim, Math.min(9.5, cs2 / 3.2), "center", "600");
          }
          TOKENS.forEach(function (t, i) {
            txt(ctx, t, 60, dy + i * cs2 + cs2 / 2, P.dim2, Math.min(10, cs2 * 0.42), "right");
            txt(ctx, t, 64 + i * cs2 + cs2 / 2, dy - 22, P.dim2, Math.min(9.5, cs2 * 0.4), "center");
          });
          /* concat strip */
          var sx = 64 + n * cs2 + 34;
          if (sx < W - 90) {
            txt(ctx, "concat → W^O", sx, dy - 8, P.vio, 11, "left", "700");
            var stripW = Math.min(W - sx - 14, 190), segW = stripW / h;
            for (var s2 = 0; s2 < h; s2++) {
              ctx.fillStyle = rgba(s2 === pick ? P.acc : P.vio, 0.25 + 0.5 * (s2 === pick ? 1 : 0.4));
              ctx.fillRect(sx + s2 * segW, dy, segW - 2, 30);
              if (segW > 26) txt(ctx, s2 + 1, sx + s2 * segW + segW / 2 - 1, dy + 15, P.txt, 10, "center", "700");
            }
            txt(ctx, "h · d_v = " + (+q("d").value), sx, dy + 46, P.dim2, 10, "left");
            ctx.strokeStyle = P.dim2; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(sx + stripW / 2, dy + 54); ctx.lineTo(sx + stripW / 2, dy + 70); ctx.stroke();
            ctx.fillStyle = rgba(P.acc, 0.5);
            ctx.fillRect(sx, dy + 70, stripW, 26);
            txt(ctx, "output  n × d", sx + stripW / 2, dy + 83, P.txt, 10, "center", "700");
          }
        }
      }

      function panel() {
        var h = +q("h").value, d = +q("d").value, dk = Math.floor(d / h);
        var s = "";
        s += "n (tokens)     " + n + "\n";
        s += "d (model)      " + d + "\n";
        s += "h (heads)      " + h + "\n";
        s += "d_k = d_v      " + dk + "   (= d/h)\n";
        s += "──────────────────────────────────\n";
        s += "per head\n";
        s += "  Wᑫ, Wᴷ, Wⱽ   " + d + "×" + dk + "  each\n";
        s += "  Q, K, V      " + n + "×" + dk + "\n";
        s += "  QKᵀ          " + n + "×" + n + "\n";
        s += "  head out     " + n + "×" + dk + "\n\n";
        s += "all heads\n";
        s += "  concat       " + n + "×" + (dk * h) + "\n";
        s += "  W^O          " + (dk * h) + "×" + d + "\n";
        s += "  output       " + n + "×" + d + "\n\n";
        s += "parameters\n";
        s += "  Q,K,V,O      4·d² = " + (4 * d * d).toLocaleString() + "\n";
        s += "  → independent of h\n";
        s += "  FFN (4d inner) 8·d² = " + (8 * d * d).toLocaleString() + "\n";
        s += "  block total  12·d² = " + (12 * d * d).toLocaleString() + "\n\n";
        s += "compute\n";
        s += "  scores  n²·d = " + (n * n * d).toLocaleString() + " MACs\n";
        s += "  memory  h·n² = " + (h * n * n).toLocaleString() + " score entries\n";
        s += "  → quadratic in n, the long-context wall\n";
        q("math").textContent = s;
      }
      function status() {
        var h = +q("h").value, d = +q("d").value;
        q("status").textContent = h + " heads × d_k " + Math.floor(d / h) +
          " = " + (Math.floor(d / h) * h) + " ≈ d — the width is split between heads, not duplicated, so " +
          h + " relationships cost what one full-width head would.";
      }
      q("h").oninput = function () { q("hv").textContent = this.value; sync(); draw(); panel(); status(); };
      q("d").oninput = function () { q("dv").textContent = this.value; draw(); panel(); status(); };
      q("pick").onchange = function () { pick = +this.value; draw(); panel(); };
      sync();
      return function () { draw(); panel(); status(); };
    }
  };

  /* ═══════════════════════════════════════════ 14 · POSITIONAL ═════════ */
  REG.posenc = {
    title: "Positional encoding — putting order back in",
    blurb: "Attention is permutation-equivariant: shuffle the tokens and the outputs shuffle with them, unchanged. Position has to be added to the embeddings explicitly. Here is what that signal looks like.",
    html:
      '<div class="viz-grid">' +
      '  <div class="viz-stage"><canvas data-c="pe" data-h="400"></canvas>' +
      '    <div class="viz-ctrls">' +
      '      <label class="viz-sl"><span>view</span><select data-el="view">' +
      '        <option value="heat" selected>encoding heatmap</option>' +
      '        <option value="waves">the sinusoids themselves</option>' +
      '        <option value="dot">similarity between positions</option></select></label>' +
      '      <label class="viz-sl"><span>positions <b data-el="nv">48</b></span>' +
      '        <input type="range" data-el="n" min="12" max="96" step="4" value="48"></label>' +
      '      <label class="viz-sl"><span>dimensions d <b data-el="dv">32</b></span>' +
      '        <input type="range" data-el="d" min="8" max="64" step="4" value="32"></label>' +
      '      <label class="viz-sl"><span>inspect position <b data-el="pv">8</b></span>' +
      '        <input type="range" data-el="p" min="0" max="95" step="1" value="8"></label>' +
      '    </div>' +
      '    <div class="viz-status" data-el="status"></div>' +
      '  </div>' +
      '  <div class="viz-panel"><h5>Values at this position</h5><pre data-el="math"></pre></div>' +
      "</div>",
    math:
      '<p>Self-attention treats its input as a <em>set</em>. Permute the rows of \\(X\\) and every output permutes identically — the mechanism has no notion of "before" or "after". Order must be injected.</p>' +
      '<p>The original Transformer adds a fixed sinusoidal signal to the embeddings:</p>' +
      '<p class="formula">\\( PE_{(pos,\\,2i)}=\\sin\\!\\left(\\dfrac{pos}{10000^{2i/d}}\\right), \\qquad PE_{(pos,\\,2i+1)}=\\cos\\!\\left(\\dfrac{pos}{10000^{2i/d}}\\right) \\)</p>' +
      '<p>Each dimension pair is a sinusoid; wavelengths form a geometric progression from \\(2\\pi\\) up to \\(10000\\cdot2\\pi\\). Low dimensions oscillate fast and resolve adjacent positions; high dimensions oscillate slowly and carry coarse absolute position. It is a binary counter written in continuous values.</p>' +
      '<p><strong>Why sinusoids and not just \\(pos\\).</strong> Three reasons. Raw position is unbounded and would swamp the embedding. It gives no natural notion of relative distance. And it cannot extrapolate past the longest sequence seen in training — every sinusoid is bounded in \\([-1,1]\\) and defined for any \\(pos\\).</p>' +
      '<p><strong>The relative-position property.</strong> For a fixed offset \\(k\\), \\(PE_{pos+k}\\) is a <em>linear function</em> of \\(PE_{pos}\\). For a single frequency \\(\\omega\\), the rotation identity gives</p>' +
      '<p class="formula">\\( \\begin{bmatrix}\\sin\\omega(pos+k)\\\\ \\cos\\omega(pos+k)\\end{bmatrix} = \\begin{bmatrix}\\cos\\omega k & \\sin\\omega k\\\\ -\\sin\\omega k & \\cos\\omega k\\end{bmatrix} \\begin{bmatrix}\\sin\\omega\\,pos\\\\ \\cos\\omega\\,pos\\end{bmatrix} \\)</p>' +
      '<p>a rotation by \\(\\omega k\\) that depends only on \\(k\\), never on \\(pos\\). A linear projection inside attention can therefore learn to attend "three tokens back" uniformly across the sequence. Switch to the similarity view: the dot product \\(PE_{pos}\\cdot PE_{pos+k}\\) decays smoothly with \\(|k|\\) and is roughly translation-invariant along the diagonal — that band <em>is</em> the relative-distance signal.</p>' +
      '<p><strong>Added, not concatenated.</strong> \\(X\\leftarrow X+PE\\) keeps the width at \\(d\\) and costs no parameters. It looks lossy — position and meaning share the same dimensions — but the model has \\(d\\) dimensions of room and learns to keep the subspaces largely separate.</p>' +
      '<p><strong>What is used now.</strong> Learned absolute embeddings (BERT, GPT-2) are simply a lookup table, which works well but cannot extrapolate beyond the trained length. Modern models mostly use <strong>RoPE</strong> (Su et al., 2021), which rotates \\(Q\\) and \\(K\\) by a position-dependent angle instead of adding anything, making the \\(q\\cdot k\\) score depend on relative offset by construction — the same rotation idea above, applied where it actually matters. <strong>ALiBi</strong> instead adds a linear distance penalty straight to the attention scores.</p>',

    build: function (root) {
      var o = setup(root.querySelector('[data-c="pe"]'), 400);
      var q = function (n) { return root.querySelector('[data-el="' + n + '"]'); };

      function PE(N, d) {
        var M = [];
        for (var pos = 0; pos < N; pos++) {
          var row = [];
          for (var i = 0; i < d; i++) {
            var pair = Math.floor(i / 2);
            var w = 1 / Math.pow(10000, (2 * pair) / d);
            row.push(i % 2 === 0 ? Math.sin(pos * w) : Math.cos(pos * w));
          }
          M.push(row);
        }
        return M;
      }

      function draw() {
        var P = pal();
        o.fit(); clear(o);
        var ctx = o.ctx, W = o.w, H = o.h;
        var N = +q("n").value, d = +q("d").value, view = q("view").value || "heat";
        var pp = Math.min(+q("p").value, N - 1);
        var M = PE(N, d);
        var pad = 52, cw = W - pad - 24, ch = H - 92;

        if (view === "heat") {
          fitText(ctx, "PE  " + N + " positions × " + d + " dimensions", pad, 24, W - pad - 24, P.acc, 11.5, "left", "700");
          var cx = cw / d, cy = ch / N;
          for (var pos = 0; pos < N; pos++) for (var i = 0; i < d; i++) {
            var v = M[pos][i];
            ctx.fillStyle = rgba(v >= 0 ? P.pos : P.neg, 0.1 + 0.85 * Math.abs(v));
            ctx.fillRect(pad + i * cx, 40 + pos * cy, cx + 0.5, cy + 0.5);
          }
          ctx.strokeStyle = P.warn; ctx.lineWidth = 2;
          ctx.strokeRect(pad - 1, 40 + pp * cy - 1, cw + 2, cy + 2);
          txt(ctx, "pos " + pp, pad - 6, 40 + pp * cy + cy / 2, P.warn, 10, "right", "700");
          fitText(ctx, "dimension  →   (fast oscillation on the left, slow on the right)",
            pad, H - 28, W - pad - 24, P.dim2, 10.5, "left");
          txt(ctx, "position ↓", 10, 40 + ch / 2, P.dim2, 10.5, "left");
        } else if (view === "waves") {
          txt(ctx, "each dimension pair is one frequency", pad, 24, P.acc, 11.5, "left", "700");
          var shown = [0, 2, 4, 8, 12, 16].filter(function (i) { return i < d; });
          ctx.strokeStyle = P.line; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(pad, 40 + ch / 2); ctx.lineTo(pad + cw, 40 + ch / 2); ctx.stroke();
          shown.forEach(function (dim, si) {
            var band = ch / shown.length, y0 = 40 + si * band + band / 2;
            ctx.beginPath();
            for (var pos = 0; pos < N; pos++) {
              var x = pad + (pos / (N - 1)) * cw, y = y0 - M[pos][dim] * band * 0.4;
              pos ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
            }
            ctx.strokeStyle = mix(P.pos, P.vio, si / Math.max(1, shown.length - 1));
            ctx.lineWidth = 2; ctx.stroke();
            var wl = 2 * Math.PI * Math.pow(10000, (2 * Math.floor(dim / 2)) / d);
            fitText(ctx, "dim " + dim + "  λ ≈ " + (wl < 1000 ? wl.toFixed(1) : wl.toExponential(1)),
              pad + 4, y0 - band * 0.42, cw - 8, P.dim2, 9.5, "left", "600");
            ctx.strokeStyle = rgba(P.dim2, 0.25); ctx.setLineDash([2, 3]); ctx.lineWidth = 0.8;
            ctx.beginPath(); ctx.moveTo(pad, y0); ctx.lineTo(pad + cw, y0); ctx.stroke(); ctx.setLineDash([]);
          });
          var px = pad + (pp / (N - 1)) * cw;
          ctx.strokeStyle = P.warn; ctx.lineWidth = 1.6; ctx.setLineDash([4, 4]);
          ctx.beginPath(); ctx.moveTo(px, 40); ctx.lineTo(px, 40 + ch); ctx.stroke(); ctx.setLineDash([]);
          txt(ctx, "pos " + pp, px, 34, P.warn, 10, "center", "700");
          txt(ctx, "position  →", pad, H - 28, P.dim2, 10.5, "left");
        } else {
          fitText(ctx, "PE(i) · PE(j)  —  similarity between every pair of positions", pad, 24, W - pad - 24, P.acc, 11.5, "left", "700");
          var side = Math.min(cw, ch), s2 = side / N;
          var lo = Infinity, hi = -Infinity, D = [];
          for (var a = 0; a < N; a++) {
            D.push([]);
            for (var b = 0; b < N; b++) {
              var s = 0;
              for (var k = 0; k < d; k++) s += M[a][k] * M[b][k];
              s /= d;
              D[a].push(s);
              if (s < lo) lo = s; if (s > hi) hi = s;
            }
          }
          for (var a2 = 0; a2 < N; a2++) for (var b2 = 0; b2 < N; b2++) {
            ctx.fillStyle = mix(P.bg, P.acc, (D[a2][b2] - lo) / Math.max(1e-9, hi - lo));
            ctx.fillRect(pad + b2 * s2, 40 + a2 * s2, s2 + 0.5, s2 + 0.5);
          }
          ctx.strokeStyle = P.warn; ctx.lineWidth = 2;
          ctx.strokeRect(pad - 1, 40 + pp * s2 - 1, side + 2, s2 + 2);
          fitText(ctx, "bright diagonal band = nearby positions are similar, and it looks the same all along the diagonal — that is the relative-distance property",
            pad, H - 28, W - pad - 24, P.dim2, 10, "left");
        }
      }

      function panel() {
        var N = +q("n").value, d = +q("d").value, pp = Math.min(+q("p").value, N - 1);
        var M = PE(N, d), s = "";
        s = "PE(pos, 2i)   = sin(pos / 10000^(2i/d))\n";
        s = s + "PE(pos, 2i+1) = cos(pos / 10000^(2i/d))\n";
        s += "──────────────────────────────────\n";
        s += "pos = " + pp + ",  d = " + d + "\n\n";
        s += " dim   ω = 1/10000^(2i/d)   value\n";
        for (var i = 0; i < Math.min(d, 12); i++) {
          var pair = Math.floor(i / 2), w = 1 / Math.pow(10000, (2 * pair) / d);
          s += "  " + String(i).padStart(2) + "   " + w.toExponential(2) + "   " +
            (i % 2 === 0 ? "sin" : "cos") + " = " + f3(M[pp][i]) + "\n";
        }
        if (d > 12) s += "  …  (" + (d - 12) + " more)\n";
        s += "\nwavelengths\n";
        s += "  dim 0    λ = 2π ≈ 6.28 positions\n";
        var lastPair = Math.floor((d - 1) / 2);
        s += "  dim " + (d - 1) + "   λ = 2π·10000^" + ((2 * lastPair / d).toFixed(2)) + " ≈ " +
          (2 * Math.PI * Math.pow(10000, 2 * lastPair / d)).toExponential(2) + "\n\n";
        if (pp + 1 < N) {
          var dot = 0, dot5 = 0, dotFar = 0;
          for (var k = 0; k < d; k++) {
            dot += M[pp][k] * M[pp + 1][k];
            if (pp + 5 < N) dot5 += M[pp][k] * M[pp + 5][k];
            if (pp + 20 < N) dotFar += M[pp][k] * M[pp + 20][k];
          }
          s += "normalised similarity to\n";
          s += "  pos+1    " + (dot / d).toFixed(4) + "\n";
          if (pp + 5 < N) s += "  pos+5    " + (dot5 / d).toFixed(4) + "\n";
          if (pp + 20 < N) s += "  pos+20   " + (dotFar / d).toFixed(4) + "\n";
          s += "\n→ decays with distance, and the decay\n  pattern is the same at every pos.\n  That is what lets attention learn\n  “three tokens back”.\n";
        }
        s += "\nparameters: 0 — it is a fixed function.";
        q("math").textContent = s;
      }
      function status() {
        var d = +q("d").value;
        q("status").textContent = "d = " + d + " → " + (d / 2) +
          " frequency pairs, wavelengths from 2π to 2π·10⁴. Fixed, parameter-free, and defined for any position — so it extrapolates past the training length.";
      }
      ["n", "d", "p"].forEach(function (id) {
        q(id).oninput = function () {
          q(id + "v").textContent = this.value;
          if (id === "n") { var pS = q("p"); pS.max = String(+this.value - 1); }
          draw(); panel(); status();
        };
      });
      q("view").onchange = function () { draw(); panel(); };
      return function () { draw(); panel(); status(); };
    }
  };


  /* ═══════════════════════════════════════ TIME-SERIES HELPERS ═════════ */
  /* One deterministic generator shared by every time-series panel, so the
     numbers printed in a panel always match the curve drawn beside it.      */
  function tsSeries(opts) {
    var n = opts.n, rnd = seeded(opts.seed || 11);
    function gauss() {
      var u = 0, v = 0;
      while (!u) u = rnd();
      while (!v) v = rnd();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }
    var trend = opts.trend === undefined ? 0.06 : opts.trend;
    var amp = opts.season === undefined ? 6 : opts.season;
    var per = opts.period || 12;
    var noise = opts.noise === undefined ? 1.2 : opts.noise;
    var mult = !!opts.multiplicative;
    var base = opts.base === undefined ? 20 : opts.base;
    var out = { t: [], y: [], T: [], S: [], R: [] };
    for (var i = 0; i < n; i++) {
      var T = base + trend * i + (opts.curve ? 0.004 * i * i : 0);
      var S = amp * Math.sin(2 * Math.PI * i / per) + 0.35 * amp * Math.sin(4 * Math.PI * i / per);
      var R = noise * gauss();
      out.t.push(i);
      out.T.push(T);
      out.S.push(mult ? 1 + S / Math.max(1e-6, base) : S);
      out.R.push(mult ? 1 + R / Math.max(1e-6, base) : R);
      out.y.push(mult ? T * out.S[i] * out.R[i] : T + S + R);
    }
    return out;
  }
  /* AR(p) / MA(q) simulation — used by the ACF/PACF panel */
  function simARMA(n, phi, theta, sd, seed) {
    var rnd = seeded(seed || 5), burn = 200, y = [], e = [];
    function gauss() {
      var u = 0, v = 0;
      while (!u) u = rnd();
      while (!v) v = rnd();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }
    for (var i = 0; i < n + burn; i++) {
      var et = sd * gauss();
      e.push(et);
      var v2 = et;
      for (var p = 0; p < phi.length; p++) if (i - p - 1 >= 0) v2 += phi[p] * y[i - p - 1];
      for (var q = 0; q < theta.length; q++) if (i - q - 1 >= 0) v2 += theta[q] * e[i - q - 1];
      y.push(v2);
    }
    return y.slice(burn);
  }
  function mean(a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }
  function sd(a) { var m = mean(a); return Math.sqrt(mean(a.map(function (v) { return (v - m) * (v - m); }))); }
  /* sample autocorrelation, the standard 1/n normalisation used by every package */
  function acf(y, maxLag) {
    var n = y.length, m = mean(y), out = [];
    var c0 = 0, i;
    for (i = 0; i < n; i++) c0 += (y[i] - m) * (y[i] - m);
    c0 /= n;
    for (var k = 0; k <= maxLag; k++) {
      var ck = 0;
      for (i = k; i < n; i++) ck += (y[i] - m) * (y[i - k] - m);
      ck /= n;
      out.push(c0 === 0 ? 0 : ck / c0);
    }
    return out;
  }
  /* partial autocorrelation via the Durbin–Levinson recursion */
  function pacf(r, maxLag) {
    var phi = [[]], out = [1];
    for (var k = 1; k <= maxLag; k++) {
      phi[k] = [];
      var num = r[k], den = 1;
      for (var j = 1; j < k; j++) { num -= phi[k - 1][j] * r[k - j]; den -= phi[k - 1][j] * r[j]; }
      var pk = den === 0 ? 0 : num / den;
      phi[k][k] = pk;
      for (var j2 = 1; j2 < k; j2++) phi[k][j2] = phi[k - 1][j2] - pk * phi[k - 1][k - j2];
      out.push(pk);
    }
    return out;
  }
  function diffSeries(y, lag) {
    var out = [];
    for (var i = lag; i < y.length; i++) out.push(y[i] - y[i - lag]);
    return out;
  }
  function rollStat(y, w, fn) {
    var out = [];
    for (var i = 0; i < y.length; i++) {
      if (i < w - 1) { out.push(null); continue; }
      out.push(fn(y.slice(i - w + 1, i + 1)));
    }
    return out;
  }
  /* a small line-chart helper shared by the time-series panels */
  function chart(ctx, P, o, box, series, opts) {
    opts = opts || {};
    var x = box.x, y = box.y, w = box.w, h = box.h;
    var lo = opts.lo, hi = opts.hi;
    if (lo === undefined) {
      lo = Infinity; hi = -Infinity;
      series.forEach(function (s) {
        s.v.forEach(function (v) { if (v === null || isNaN(v)) return; if (v < lo) lo = v; if (v > hi) hi = v; });
      });
      if (!isFinite(lo)) { lo = 0; hi = 1; }
      var padv = (hi - lo) * 0.12 || 1;
      lo -= padv; hi += padv;
    }
    var nMax = 0;
    series.forEach(function (s) { nMax = Math.max(nMax, (s.from || 0) + s.v.length); });
    (opts.bands || []).forEach(function (b) { nMax = Math.max(nMax, (b.from || 0) + b.lo.length); });
    var X = function (i) { return x + (nMax <= 1 ? 0 : (i / (nMax - 1)) * w); };
    var Y = function (v) { return y + h - ((v - lo) / (hi - lo)) * h; };
    /* frame + zero line */
    ctx.strokeStyle = rgba(P.dim2, 0.28); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + h); ctx.lineTo(x + w, y + h); ctx.stroke();
    if (lo < 0 && hi > 0) {
      ctx.beginPath(); ctx.moveTo(x, Y(0)); ctx.lineTo(x + w, Y(0));
      ctx.strokeStyle = rgba(P.dim2, 0.4); ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);
    }
    if (opts.yTicks !== false) {
      txt(ctx, hi.toFixed(opts.dp === undefined ? 1 : opts.dp), x - 5, y + 4, P.dim2, 9, "right");
      txt(ctx, lo.toFixed(opts.dp === undefined ? 1 : opts.dp), x - 5, y + h - 4, P.dim2, 9, "right");
    }
    /* shaded bands (prediction intervals) */
    (opts.bands || []).forEach(function (b) {
      ctx.beginPath();
      b.lo.forEach(function (v, i) { if (v === null) return; var xx = X(b.from + i); i ? ctx.lineTo(xx, Y(v)) : ctx.moveTo(xx, Y(v)); });
      for (var i2 = b.hi.length - 1; i2 >= 0; i2--) { if (b.hi[i2] === null) continue; ctx.lineTo(X(b.from + i2), Y(b.hi[i2])); }
      ctx.closePath();
      ctx.fillStyle = rgba(b.col || P.acc, b.alpha === undefined ? 0.16 : b.alpha);
      ctx.fill();
    });
    series.forEach(function (s) {
      if (s.type === "stem") {
        s.v.forEach(function (v, i) {
          if (v === null) return;
          ctx.beginPath(); ctx.moveTo(X(i), Y(0)); ctx.lineTo(X(i), Y(v));
          ctx.strokeStyle = s.col; ctx.lineWidth = s.lw || 2.4; ctx.stroke();
          ctx.beginPath(); ctx.arc(X(i), Y(v), 2.4, 0, 7); ctx.fillStyle = s.col; ctx.fill();
        });
        return;
      }
      if (s.type === "dots") {
        s.v.forEach(function (v, i) {
          if (v === null) return;
          ctx.beginPath(); ctx.arc(X(s.from ? s.from + i : i), Y(v), s.r || 2.4, 0, 7);
          ctx.fillStyle = s.col; ctx.fill();
        });
        return;
      }
      ctx.beginPath();
      var started = false;
      s.v.forEach(function (v, i) {
        if (v === null || isNaN(v)) { started = false; return; }
        var xx = X((s.from || 0) + i), yy = Y(v);
        if (!started) { ctx.moveTo(xx, yy); started = true; } else ctx.lineTo(xx, yy);
      });
      ctx.strokeStyle = s.col; ctx.lineWidth = s.lw || 1.8;
      if (s.dash) ctx.setLineDash(s.dash);
      ctx.stroke(); ctx.setLineDash([]);
    });
    if (opts.title) txt(ctx, opts.title, x, y - 9, opts.titleCol || P.dim, 10.5, "left", "700");
    return { X: X, Y: Y, lo: lo, hi: hi };
  }

  /* ═══════════════════════════════════ 15 · DECOMPOSITION ══════════════ */
  REG.decompose = {
    title: "Decomposition — trend, seasonality, remainder",
    blurb: "Every classical method starts by splitting a series into three parts. Build one with the sliders and watch the components separate; the reconstruction underneath is exact, so the remainder is whatever the trend and season could not explain.",
    html:
      '<div class="viz-grid">' +
      '  <div class="viz-stage"><canvas data-c="dec" data-h="430"></canvas>' +
      '    <div class="viz-ctrls">' +
      '      <label class="viz-sl"><span>trend slope <b data-el="trv">0.06</b></span>' +
      '        <input type="range" data-el="tr" min="-0.2" max="0.3" step="0.01" value="0.06"></label>' +
      '      <label class="viz-sl"><span>season amplitude <b data-el="sev">6</b></span>' +
      '        <input type="range" data-el="se" min="0" max="14" step="0.5" value="6"></label>' +
      '      <label class="viz-sl"><span>noise σ <b data-el="nsv">1.2</b></span>' +
      '        <input type="range" data-el="ns" min="0" max="5" step="0.1" value="1.2"></label>' +
      '      <label class="viz-sl"><span>period m <b data-el="pev">12</b></span>' +
      '        <input type="range" data-el="pe" min="4" max="24" step="1" value="12"></label>' +
      '      <label class="viz-chk"><input type="checkbox" data-el="mult"> multiplicative</label>' +
      '    </div>' +
      '    <div class="viz-status" data-el="status"></div>' +
      '  </div>' +
      '  <div class="viz-panel"><h5>Reconstruction check</h5><pre data-el="math"></pre></div>' +
      "</div>",
    math:
      '<p>The classical model says a series is the sum (or product) of three unobserved parts:</p>' +
      '<p class="formula">\\( y_t = T_t + S_t + R_t \\qquad\\text{or}\\qquad y_t = T_t \\times S_t \\times R_t \\)</p>' +
      '<p><strong>Which one?</strong> Look at the seasonal swing as the level rises. If the peaks and troughs keep the same absolute size, the effect is additive. If they grow proportionally with the level — the usual case for sales, traffic, anything counted — it is multiplicative. Taking logs converts one into the other:</p>' +
      '<p class="formula">\\( \\log y_t = \\log T_t + \\log S_t + \\log R_t \\)</p>' +
      '<p>which is why a log transform is so often the first step in a forecasting pipeline.</p>' +
      '<p><strong>How the trend is actually extracted.</strong> The classical estimate is a centred moving average of exactly one season. For even \\(m\\) you need the 2×m-MA so the window stays centred on an observation:</p>' +
      '<p class="formula">\\( \\hat T_t=\\frac{1}{m}\\left(\\tfrac12 y_{t-m/2}+y_{t-m/2+1}+\\dots+y_{t+m/2-1}+\\tfrac12 y_{t+m/2}\\right) \\)</p>' +
      '<p>Averaging over a full period cancels the seasonal component by construction. The cost is that \\(\\hat T_t\\) is undefined for the first and last \\(m/2\\) observations — the classical decomposition simply has no trend estimate at the ends, which is precisely where a forecaster needs it most.</p>' +
      '<p><strong>STL does better.</strong> Seasonal-Trend decomposition using Loess (Cleveland et al., 1990) replaces the moving averages with local regression, iterating between a seasonal and a trend smoother. It handles any seasonal period, lets the seasonal shape change slowly over time, is robust to outliers, and produces estimates all the way to the ends of the series. It is the sensible default.</p>' +
      '<p><strong>What decomposition is for.</strong> Not forecasting on its own — you would still have to forecast \\(T_t\\) and \\(R_t\\) separately. It is a diagnostic: it tells you whether a seasonal model is needed at all, whether the seasonality is stable, and whether the remainder still contains structure (check its ACF — if it does, your model is leaving information on the table).</p>',

    build: function (root) {
      var o = setup(root.querySelector('[data-c="dec"]'), 430);
      var q = function (n) { return root.querySelector('[data-el="' + n + '"]'); };
      var N = 96;

      function data() {
        return tsSeries({
          n: N, seed: 11,
          trend: +q("tr").value, season: +q("se").value, noise: +q("ns").value,
          period: +q("pe").value, multiplicative: q("mult").checked, base: 24
        });
      }

      function draw() {
        var P = pal(), D = data();
        o.fit(); clear(o);
        var ctx = o.ctx, W = o.w, H = o.h;
        var L = 44, R = 14, cw = W - L - R;
        var rows = 4, gapY = 16;
        var ch = (H - 34 - (rows - 1) * gapY - 16) / rows;
        var mult = q("mult").checked;

        var panels = [
          { t: "observed  yₜ", v: D.y, c: P.acc },
          { t: "trend  Tₜ", v: D.T, c: P.warn },
          { t: mult ? "seasonal  Sₜ (×)" : "seasonal  Sₜ", v: D.S, c: P.vio },
          { t: mult ? "remainder  Rₜ (×)" : "remainder  Rₜ", v: D.R, c: P.hot }
        ];
        panels.forEach(function (p, i) {
          var y0 = 30 + i * (ch + gapY);
          chart(ctx, P, o, { x: L, y: y0, w: cw, h: ch }, [{ v: p.v, col: p.c, lw: 1.7 }],
            { title: p.t, titleCol: p.c, dp: mult ? 2 : 1 });
        });
        fitText(ctx, mult ? "yₜ = Tₜ × Sₜ × Rₜ" : "yₜ = Tₜ + Sₜ + Rₜ",
          W - R, 20, cw * 0.5, P.dim, 11.5, "right", "700");
      }

      function panel() {
        var D = data(), mult = q("mult").checked, m = +q("pe").value;
        var s = "";
        s += "model     " + (mult ? "y = T × S × R" : "y = T + S + R") + "\n";
        s += "n         " + N + " observations\n";
        s += "period m  " + m + "\n";
        s += "──────────────────────────────────\n";
        var i = 40;
        s += "at t = " + i + "\n";
        s += "  T = " + D.T[i].toFixed(4) + "\n";
        s += "  S = " + D.S[i].toFixed(4) + "\n";
        s += "  R = " + D.R[i].toFixed(4) + "\n";
        var recon = mult ? D.T[i] * D.S[i] * D.R[i] : D.T[i] + D.S[i] + D.R[i];
        s += "  " + (mult ? "T×S×R" : "T+S+R") + " = " + recon.toFixed(4) + "\n";
        s += "  y     = " + D.y[i].toFixed(4) + "\n";
        s += "  error = " + Math.abs(recon - D.y[i]).toExponential(2) + "\n\n";
        var worst = 0;
        for (var k = 0; k < N; k++) {
          var r2 = mult ? D.T[k] * D.S[k] * D.R[k] : D.T[k] + D.S[k] + D.R[k];
          worst = Math.max(worst, Math.abs(r2 - D.y[k]));
        }
        s += "max reconstruction error\n  over all " + N + " points: " + worst.toExponential(2) + "\n\n";
        s += "component strength (Hyndman)\n";
        var varR = sd(D.R) * sd(D.R);
        var detr = D.y.map(function (v, k) { return mult ? v / D.T[k] : v - D.T[k]; });
        var varSR = sd(detr) * sd(detr);
        var deseas = D.y.map(function (v, k) { return mult ? v / D.S[k] : v - D.S[k]; });
        var varTR = sd(deseas) * sd(deseas);
        var Fs = Math.max(0, 1 - varR / Math.max(1e-9, varSR));
        var Ft = Math.max(0, 1 - varR / Math.max(1e-9, varTR));
        s += "  F_seasonal = 1 - Var(R)/Var(S+R)\n             = " + Fs.toFixed(3) + "\n";
        s += "  F_trend    = 1 - Var(R)/Var(T+R)\n             = " + Ft.toFixed(3) + "\n\n";
        s += Fs > 0.6 ? "→ strong seasonality: a seasonal\n  model will pay for itself\n"
          : "→ weak seasonality: a seasonal term\n  may just add variance\n";
        s += Ft > 0.6 ? "→ strong trend: difference or model it\n" : "→ weak trend\n";
        q("math").textContent = s;
      }
      function status() {
        q("status").textContent = q("mult").checked
          ? "Multiplicative: the seasonal swing grows with the level — take logs and it becomes additive."
          : "Additive: the seasonal swing is the same size regardless of the level.";
      }
      ["tr", "se", "ns", "pe"].forEach(function (id) {
        q(id).oninput = function () {
          q(id + "v").textContent = id === "pe" || id === "se" ? this.value : (+this.value).toFixed(2);
          draw(); panel();
        };
      });
      q("mult").onchange = function () { draw(); panel(); status(); };
      return function () { draw(); panel(); status(); };
    }
  };

  /* ═══════════════════════════════════ 16 · STATIONARITY ═══════════════ */
  REG.stationarity = {
    title: "Stationarity — and what differencing actually does",
    blurb: "ARIMA assumes the mean and variance do not drift. The rolling statistics show whether that holds. Apply a first difference to kill a trend, a seasonal difference to kill a season, and a log to stabilise a growing variance.",
    html:
      '<div class="viz-grid">' +
      '  <div class="viz-stage"><canvas data-c="stat" data-h="420"></canvas>' +
      '    <div class="viz-ctrls">' +
      '      <label class="viz-sl"><span>series</span><select data-el="kind">' +
      '        <option value="trend" selected>trend + season</option>' +
      '        <option value="rw">random walk</option>' +
      '        <option value="expo">exponential growth</option>' +
      '        <option value="stat">already stationary</option>' +
      '      </select></label>' +
      '      <label class="viz-sl"><span>d (first differences) <b data-el="dv">0</b></span>' +
      '        <input type="range" data-el="d" min="0" max="2" step="1" value="0"></label>' +
      '      <label class="viz-sl"><span>D (seasonal, lag m) <b data-el="Dv">0</b></span>' +
      '        <input type="range" data-el="D" min="0" max="1" step="1" value="0"></label>' +
      '      <label class="viz-chk"><input type="checkbox" data-el="log"> log transform first</label>' +
      '    </div>' +
      '    <div class="viz-status" data-el="status"></div>' +
      '    <div class="viz-legend"><span><i data-sw="acc"></i>series</span>' +
      '      <span><i data-sw="warn"></i>rolling mean</span><span><i data-sw="hot"></i>rolling sd</span></div>' +
      '  </div>' +
      '  <div class="viz-panel"><h5>Stationarity diagnostics</h5><pre data-el="math"></pre></div>' +
      "</div>",
    math:
      '<p>A series is <strong>weakly stationary</strong> if its first two moments do not depend on time:</p>' +
      '<p class="formula">\\( \\mathbb{E}[y_t]=\\mu,\\qquad \\operatorname{Var}(y_t)=\\sigma^{2},\\qquad \\operatorname{Cov}(y_t,y_{t+k})=\\gamma_k \\)</p>' +
      '<p>The autocovariance may depend on the gap \\(k\\) but never on where you are in the series. This is what lets you estimate \\(\\gamma_k\\) by averaging over time — without it, a single realisation tells you nothing about the process.</p>' +
      '<p><strong>Differencing removes a trend by construction.</strong> Let \\(y_t=\\alpha+\\beta t+\\varepsilon_t\\). Then</p>' +
      '<p class="formula">\\( \\nabla y_t = y_t-y_{t-1} = \\beta + (\\varepsilon_t-\\varepsilon_{t-1}) \\)</p>' +
      '<p>— constant mean \\(\\beta\\), no time dependence. A quadratic trend needs \\(\\nabla^2\\). Seasonality of period \\(m\\) needs the seasonal difference \\(\\nabla_m y_t=y_t-y_{t-m}\\). In backshift notation the general ARIMA differencing operator is \\((1-B)^d(1-B^m)^D\\).</p>' +
      '<p><strong>Do not over-difference.</strong> Each difference costs \\(m\\) or 1 observations and inflates the variance of the noise: \\(\\operatorname{Var}(\\varepsilon_t-\\varepsilon_{t-1})=2\\sigma^2\\). Differencing a series that was already stationary introduces a unit root in the MA part, which is not invertible and makes estimation unstable. The symptom is a large negative spike at lag 1 in the ACF of the differenced series. Rule of thumb: \\(d\\le2\\), \\(D\\le1\\), and stop as soon as the rolling mean is flat.</p>' +
      '<p><strong>Trend-stationary vs difference-stationary.</strong> These look alike and need opposite treatments. \\(y_t=\\beta t+\\varepsilon_t\\) is trend-stationary — subtract the fitted trend. A random walk \\(y_t=y_{t-1}+\\varepsilon_t\\) is difference-stationary — it has no fixed mean to return to, \\(\\operatorname{Var}(y_t)=t\\sigma^2\\) grows without bound, and only differencing fixes it. Select the "random walk" series and watch the rolling mean wander with no anchor.</p>' +
      '<p><strong>Formal tests.</strong> The <strong>ADF</strong> test has a unit root as its null, so rejecting means stationary. The <strong>KPSS</strong> test has stationarity as its null, so rejecting means a unit root. They are complementary and worth running together — agreement is reassuring, disagreement usually means the series is fractionally integrated or structurally broken. The <em>drift</em> statistic reported here is a crude stand-in: the rolling mean\'s range divided by the series\' own standard deviation.</p>' +
      '<p><strong>Variance first, then mean.</strong> If the spread grows with the level, no amount of differencing will help — take logs (or a Box–Cox transform) <em>before</em> differencing. Try the exponential-growth series with and without the log box ticked.</p>',

    build: function (root) {
      var o = setup(root.querySelector('[data-c="stat"]'), 420);
      var q = function (n) { return root.querySelector('[data-el="' + n + '"]'); };
      var N = 132, m = 12;

      function raw() {
        var kind = q("kind").value || "trend", rnd = seeded(23), y = [];
        function gauss() {
          var u = 0, v = 0;
          while (!u) u = rnd();
          while (!v) v = rnd();
          return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
        }
        var lvl = 30;
        for (var i = 0; i < N; i++) {
          if (kind === "trend") y.push(30 + 0.22 * i + 6 * Math.sin(2 * Math.PI * i / m) + 1.4 * gauss());
          else if (kind === "rw") { lvl += 1.1 * gauss(); y.push(lvl); }
          else if (kind === "expo") y.push(18 * Math.exp(0.016 * i) * (1 + 0.16 * Math.sin(2 * Math.PI * i / m)) + 0.6 * gauss());
          else y.push(20 + 2.2 * gauss());
        }
        return y;
      }
      function processed() {
        var y = raw().slice();
        if (q("log").checked) y = y.map(function (v) { return Math.log(Math.max(1e-6, v)); });
        var D = +q("D").value, d = +q("d").value;
        for (var i = 0; i < D; i++) y = diffSeries(y, m);
        for (var j = 0; j < d; j++) y = diffSeries(y, 1);
        return y;
      }
      function drift(y) {
        var w = Math.max(8, Math.round(y.length / 6));
        var rm = rollStat(y, w, mean).filter(function (v) { return v !== null; });
        if (!rm.length) return 0;
        return (Math.max.apply(null, rm) - Math.min.apply(null, rm)) / Math.max(1e-9, sd(y));
      }
      function varRatio(y) {
        var h = Math.floor(y.length / 2);
        var a = sd(y.slice(0, h)), b = sd(y.slice(h));
        return b / Math.max(1e-9, a);
      }

      function draw() {
        var P = pal();
        o.fit(); clear(o);
        var ctx = o.ctx, W = o.w, H = o.h;
        var L = 46, R = 14, cw = W - L - R;
        var r0 = raw(), y = processed();
        var gapY = 30, ch = (H - 40 - gapY - 24) / 2;
        var w1 = Math.max(8, Math.round(r0.length / 8));
        var w2 = Math.max(8, Math.round(y.length / 8));

        chart(ctx, P, o, { x: L, y: 30, w: cw, h: ch },
          [{ v: r0, col: P.acc, lw: 1.7 },
           { v: rollStat(r0, w1, mean), col: P.warn, lw: 2 },
           { v: rollStat(r0, w1, sd), col: P.hot, lw: 1.6, dash: [4, 3] }],
          { title: "original series" + (q("log").checked ? "  (log applied below)" : ""), titleCol: P.acc });

        var lbl = "after " + (q("log").checked ? "log, " : "") +
          (+q("d").value ? "∇" + (+q("d").value > 1 ? "²" : "") + " " : "") +
          (+q("D").value ? "∇" + m + " " : "") +
          (!+q("d").value && !+q("D").value && !q("log").checked ? "no transform" : "");
        chart(ctx, P, o, { x: L, y: 30 + ch + gapY, w: cw, h: ch },
          [{ v: y, col: P.ok, lw: 1.7 },
           { v: rollStat(y, w2, mean), col: P.warn, lw: 2 },
           { v: rollStat(y, w2, sd), col: P.hot, lw: 1.6, dash: [4, 3] }],
          { title: lbl, titleCol: P.ok });

        var dr = drift(y), vr = varRatio(y);
        var okNow = dr < 0.55 && vr > 0.6 && vr < 1.7;
        fitText(ctx, okNow ? "✓ rolling mean is flat and the spread is stable — looks stationary"
          : "✗ still drifting — the rolling mean has not settled",
          W / 2, H - 12, W - 24, okNow ? P.ok : P.hot, 11.5, "center", "700");
      }

      function panel() {
        var r0 = raw(), y = processed();
        var s = "";
        s += "series      " + (q("kind").value || "trend") + "\n";
        s += "transform   " + (q("log").checked ? "log → " : "") +
          "d=" + q("d").value + "  D=" + q("D").value + " (m=" + m + ")\n";
        s += "n           " + r0.length + " → " + y.length + "\n";
        s += "──────────────────────────────────\n";
        s += "              original    current\n";
        s += "  mean      " + mean(r0).toFixed(3).padStart(9) + "  " + mean(y).toFixed(3).padStart(9) + "\n";
        s += "  sd        " + sd(r0).toFixed(3).padStart(9) + "  " + sd(y).toFixed(3).padStart(9) + "\n";
        s += "  drift     " + drift(r0).toFixed(3).padStart(9) + "  " + drift(y).toFixed(3).padStart(9) + "\n";
        s += "  sd₂/sd₁   " + varRatio(r0).toFixed(3).padStart(9) + "  " + varRatio(y).toFixed(3).padStart(9) + "\n\n";
        s += "drift  = range(rolling mean) / sd\n";
        s += "         < 0.55 → mean looks stable\n";
        s += "sd₂/sd₁ = spread, 2nd half ÷ 1st half\n";
        s += "         0.6–1.7 → variance stable\n\n";
        var a1 = acf(y, 1)[1];
        s += "lag-1 autocorrelation: " + a1.toFixed(3) + "\n";
        if (a1 < -0.5) s += "→ large negative ρ₁ is the classic\n  sign of OVER-differencing.\n  Step d back down.\n";
        else if (a1 > 0.9) s += "→ ρ₁ near 1: a unit root is still\n  present. Difference again.\n";
        else s += "→ ρ₁ in a reasonable range.\n";
        s += "\ncost of differencing\n";
        s += "  observations lost: " + (r0.length - y.length) + "\n";
        s += "  Var(εₜ - εₜ₋₁) = 2σ²  — each\n  difference doubles the noise variance\n";
        q("math").textContent = s;
      }
      function status() {
        var y = processed();
        q("status").textContent = "drift " + drift(y).toFixed(3) + "  ·  sd ratio " + varRatio(y).toFixed(2) +
          "  ·  n = " + y.length + " after transforms";
      }
      q("kind").onchange = function () { draw(); panel(); status(); };
      q("log").onchange = function () { draw(); panel(); status(); };
      ["d", "D"].forEach(function (id) {
        q(id).oninput = function () { q(id + "v").textContent = this.value; draw(); panel(); status(); };
      });
      return function () { draw(); panel(); status(); };
    }
  };

  /* ═══════════════════════════════════ 17 · ACF / PACF ═════════════════ */
  REG.acfpacf = {
    title: "ACF and PACF — reading the order off the plots",
    blurb: "Simulate a process with known orders and look at its correlograms. AR and MA leave opposite fingerprints, and once you have seen them a few times you can read p and q straight off the plots.",
    html:
      '<div class="viz-grid">' +
      '  <div class="viz-stage"><canvas data-c="acf" data-h="430"></canvas>' +
      '    <div class="viz-ctrls">' +
      '      <label class="viz-sl"><span>process</span><select data-el="proc">' +
      '        <option value="ar1" selected>AR(1)  φ = 0.75</option>' +
      '        <option value="ar2">AR(2)  φ = 0.6, −0.35</option>' +
      '        <option value="ma1">MA(1)  θ = 0.8</option>' +
      '        <option value="ma2">MA(2)  θ = 0.7, 0.5</option>' +
      '        <option value="arma">ARMA(1,1)</option>' +
      '        <option value="wn">white noise</option>' +
      '        <option value="seas">seasonal, m = 12</option>' +
      '      </select></label>' +
      '      <label class="viz-sl"><span>n <b data-el="nv">240</b></span>' +
      '        <input type="range" data-el="n" min="60" max="600" step="20" value="240"></label>' +
      '      <label class="viz-sl"><span>max lag <b data-el="lv">24</b></span>' +
      '        <input type="range" data-el="l" min="8" max="36" step="1" value="24"></label>' +
      '      <button class="viz-btn" data-el="reroll">↻ New realisation</button>' +
      '    </div>' +
      '    <div class="viz-status" data-el="status"></div>' +
      '  </div>' +
      '  <div class="viz-panel"><h5>Correlogram values</h5><pre data-el="math"></pre></div>' +
      "</div>",
    math:
      '<p>The <strong>autocorrelation function</strong> is the correlation of the series with itself \\(k\\) steps back:</p>' +
      '<p class="formula">\\( \\rho_k=\\frac{\\gamma_k}{\\gamma_0},\\qquad \\hat\\gamma_k=\\frac1n\\sum_{t=k+1}^{n}(y_t-\\bar y)(y_{t-k}-\\bar y) \\)</p>' +
      '<p>Note the \\(1/n\\) — not \\(1/(n-k)\\). It makes the estimate slightly biased but guarantees the autocovariance matrix is positive semi-definite, which every downstream routine relies on. This is what R, statsmodels and every other package use.</p>' +
      '<p>The <strong>partial autocorrelation</strong> at lag \\(k\\) is the correlation between \\(y_t\\) and \\(y_{t-k}\\) <em>after removing the effect of the intermediate lags</em> — equivalently, the last coefficient \\(\\phi_{kk}\\) in an AR(k) fit. It is computed by the Durbin–Levinson recursion:</p>' +
      '<p class="formula">\\( \\phi_{kk}=\\frac{\\rho_k-\\sum_{j=1}^{k-1}\\phi_{k-1,j}\\,\\rho_{k-j}}{1-\\sum_{j=1}^{k-1}\\phi_{k-1,j}\\,\\rho_j},\\qquad \\phi_{kj}=\\phi_{k-1,j}-\\phi_{kk}\\,\\phi_{k-1,k-j} \\)</p>' +
      '<p><strong>The identification rules, and why they hold.</strong></p>' +
      '<div class="viz-table-wrap"><table class="viz-table">' +
      "<thead><tr><th>Process</th><th>ACF</th><th>PACF</th></tr></thead><tbody>" +
      "<tr><td>AR(p)</td><td>decays (geometric or damped sine)</td><td><strong>cuts off after lag p</strong></td></tr>" +
      "<tr><td>MA(q)</td><td><strong>cuts off after lag q</strong></td><td>decays</td></tr>" +
      "<tr><td>ARMA(p,q)</td><td>decays after lag q</td><td>decays after lag p</td></tr>" +
      "<tr><td>white noise</td><td>all zero</td><td>all zero</td></tr>" +
      "</tbody></table></div>" +
      '<p>For an MA(q), \\(y_t\\) is a finite window of \\(q+1\\) shocks, so \\(y_t\\) and \\(y_{t-k}\\) share no shocks once \\(k>q\\) — the ACF is <em>exactly</em> zero beyond \\(q\\). For an AR(p), once you condition on the \\(p\\) most recent values, nothing earlier adds information, so the PACF is exactly zero beyond \\(p\\). The duality is not a coincidence: an AR(p) is an MA(∞) and vice versa.</p>' +
      '<p><strong>The significance bands.</strong> Under white noise, \\(\\hat\\rho_k\\) is approximately \\(N(0,1/n)\\), so the dashed lines sit at \\(\\pm1.96/\\sqrt n\\). Two cautions: with 24 lags you expect roughly one spike outside the band by chance alone, so an isolated excursion means nothing; and the bands assume white noise, which is exactly the hypothesis you are testing, so they are only a rough guide once structure is present.</p>' +
      '<p><strong>Seasonality is unmistakable.</strong> Select the seasonal process — spikes at \\(m, 2m, 3m,\\dots\\) with troughs between. That pattern says "add a seasonal term", i.e. move from ARIMA\\((p,d,q)\\) to ARIMA\\((p,d,q)(P,D,Q)_m\\).</p>' +
      '<p><strong>Honest caveat.</strong> Box–Jenkins visual identification is a skill worth having because it builds intuition, but modern practice is to let an information criterion search the order space — <code>auto.arima</code> / <code>AutoARIMA</code> minimising AICc. Use the plots to sanity-check what the search returns, not to replace it.</p>',

    build: function (root) {
      var o = setup(root.querySelector('[data-c="acf"]'), 430);
      var q = function (n) { return root.querySelector('[data-el="' + n + '"]'); };
      var seed = 5;
      var SPEC = {
        ar1:  { phi: [0.75], th: [], name: "AR(1) φ=0.75", p: 1, q: 0 },
        ar2:  { phi: [0.6, -0.35], th: [], name: "AR(2) φ=0.6,−0.35", p: 2, q: 0 },
        ma1:  { phi: [], th: [0.8], name: "MA(1) θ=0.8", p: 0, q: 1 },
        ma2:  { phi: [], th: [0.7, 0.5], name: "MA(2) θ=0.7,0.5", p: 0, q: 2 },
        arma: { phi: [0.6], th: [0.5], name: "ARMA(1,1)", p: 1, q: 1 },
        wn:   { phi: [], th: [], name: "white noise", p: 0, q: 0 },
        seas: { phi: [], th: [], name: "seasonal m=12", p: -1, q: -1 }
      };
      function series() {
        var key = q("proc").value || "ar1", n = +q("n").value, sp = SPEC[key];
        if (key === "seas") {
          var base = simARMA(n, [0.3], [], 1, seed), out = [];
          for (var i = 0; i < n; i++) out.push(base[i] + 3.4 * Math.sin(2 * Math.PI * i / 12) + 1.1 * Math.cos(4 * Math.PI * i / 12));
          return out;
        }
        return simARMA(n, sp.phi, sp.th, 1, seed);
      }
      function stats() {
        var y = series(), L = +q("l").value;
        var a = acf(y, L), p = pacf(a, L);
        return { y: y, a: a, p: p, L: L, band: 1.96 / Math.sqrt(y.length) };
      }

      function draw() {
        var P = pal(), S = stats();
        o.fit(); clear(o);
        var ctx = o.ctx, W = o.w, H = o.h;
        var L = 46, R = 14, cw = W - L - R;
        var gapY = 30, ch = (H - 34 - 2 * gapY - 20) / 3;

        chart(ctx, P, o, { x: L, y: 28, w: cw, h: ch }, [{ v: S.y, col: P.acc, lw: 1.3 }],
          { title: "simulated series — " + SPEC[q("proc").value || "ar1"].name, titleCol: P.acc });

        [["ACF  ρ_k", S.a, P.vio, 1], ["PACF  φ_kk", S.p, P.warn, 2]].forEach(function (spec, idx) {
          var y0 = 28 + (idx + 1) * (ch + gapY);
          var vals = spec[1].slice(1);          /* drop lag 0, which is always 1 */
          var r = chart(ctx, P, o, { x: L, y: y0, w: cw, h: ch },
            [{ v: vals, col: spec[2], type: "stem" }],
            { title: spec[0], titleCol: spec[2], lo: -1.05, hi: 1.05, dp: 1 });
          /* ±1.96/√n significance band */
          ctx.fillStyle = rgba(P.dim2, 0.13);
          ctx.fillRect(L, r.Y(S.band), cw, r.Y(-S.band) - r.Y(S.band));
          ctx.strokeStyle = rgba(P.hot, 0.55); ctx.setLineDash([4, 3]); ctx.lineWidth = 1;
          [S.band, -S.band].forEach(function (b) {
            ctx.beginPath(); ctx.moveTo(L, r.Y(b)); ctx.lineTo(L + cw, r.Y(b)); ctx.stroke();
          });
          ctx.setLineDash([]);
          /* lag ticks */
          var step = S.L > 24 ? 6 : (S.L > 12 ? 4 : 2);
          for (var k = step; k <= S.L; k += step) {
            txt(ctx, k, L + ((k - 1) / Math.max(1, S.L - 1)) * cw, y0 + ch + 10, P.dim2, 9, "center");
          }
        });
        fitText(ctx, "±1.96/√n = ±" + S.band.toFixed(3), W - R, 20, cw * 0.45, P.hot, 10.5, "right", "700");
      }

      function panel() {
        var S = stats(), sp = SPEC[q("proc").value || "ar1"];
        var s = "";
        s += "process   " + sp.name + "\n";
        s += "n         " + S.y.length + "\n";
        s += "band      ±1.96/√n = ±" + S.band.toFixed(4) + "\n";
        s += "──────────────────────────────────\n";
        s += " lag      ACF     PACF\n";
        for (var k = 1; k <= Math.min(S.L, 14); k++) {
          var a = S.a[k], p = S.p[k];
          s += "  " + String(k).padStart(2) + "   " +
            (a < 0 ? "" : " ") + a.toFixed(3) + (Math.abs(a) > S.band ? "*" : " ") + "  " +
            (p < 0 ? "" : " ") + p.toFixed(3) + (Math.abs(p) > S.band ? "*" : " ") + "\n";
        }
        if (S.L > 14) s += "  …  (" + (S.L - 14) + " more lags)\n";
        s += "\n* = outside the band\n\n";
        /* automatic read-off */
        var lastA = 0, lastP = 0;
        for (var i = 1; i <= S.L; i++) {
          if (Math.abs(S.a[i]) > S.band) lastA = i;
          if (Math.abs(S.p[i]) > S.band) lastP = i;
        }
        s += "read-off\n";
        s += "  last significant ACF lag : " + (lastA || "none") + "\n";
        s += "  last significant PACF lag: " + (lastP || "none") + "\n\n";
        if (sp.p === -1) s += "spikes at 12, 24 … → seasonal\n  term needed: (P,D,Q)₁₂\n";
        else if (sp.p === 0 && sp.q === 0) s += "→ nothing outside the band:\n  white noise, nothing to model\n";
        else if (sp.q === 0) s += "→ PACF cuts off, ACF decays:\n  AR(" + sp.p + ")   (true order " + sp.p + ")\n";
        else if (sp.p === 0) s += "→ ACF cuts off, PACF decays:\n  MA(" + sp.q + ")   (true order " + sp.q + ")\n";
        else s += "→ both decay: ARMA(" + sp.p + "," + sp.q + ")\n  orders are not readable by eye —\n  use AICc\n";
        s += "\nwith " + S.L + " lags you expect about\n" + (S.L * 0.05).toFixed(1) + " false spikes by chance alone.";
        q("math").textContent = s;
      }
      function status() {
        var S = stats(), sp = SPEC[q("proc").value || "ar1"];
        q("status").textContent = sp.name + "  ·  n = " + S.y.length +
          "  ·  ρ₁ = " + S.a[1].toFixed(3) + "  ·  φ₁₁ = " + S.p[1].toFixed(3);
      }
      q("proc").onchange = function () { draw(); panel(); status(); };
      q("reroll").onclick = function () { seed = (seed * 37 + 11) % 9973; draw(); panel(); status(); };
      ["n", "l"].forEach(function (id) {
        q(id).oninput = function () { q(id + "v").textContent = this.value; draw(); panel(); status(); };
      });
      return function () { draw(); panel(); status(); };
    }
  };

  /* ═══════════════════════════════════ 18 · FORECAST + PI ══════════════ */
  REG.forecast = {
    title: "Forecasting with prediction intervals",
    blurb: "Fit on the training half, forecast the rest, and compare against the baselines you must always beat. The shaded cone is the prediction interval — watch it widen with the horizon, because uncertainty compounds.",
    html:
      '<div class="viz-grid">' +
      '  <div class="viz-stage"><canvas data-c="fc" data-h="420"></canvas>' +
      '    <div class="viz-ctrls">' +
      '      <label class="viz-sl"><span>model</span><select data-el="model">' +
      '        <option value="ar" selected>AR(p) on differenced series</option>' +
      '        <option value="drift">Naive + drift</option>' +
      '        <option value="snaive">Seasonal naive</option>' +
      '        <option value="naive">Naive (last value)</option>' +
      '        <option value="mean">Mean</option>' +
      '      </select></label>' +
      '      <label class="viz-sl"><span>AR order p <b data-el="pv">4</b></span>' +
      '        <input type="range" data-el="p" min="1" max="12" step="1" value="4"></label>' +
      '      <label class="viz-sl"><span>horizon h <b data-el="hv">24</b></span>' +
      '        <input type="range" data-el="h" min="6" max="48" step="2" value="24"></label>' +
      '      <label class="viz-sl"><span>noise σ <b data-el="nv">1.4</b></span>' +
      '        <input type="range" data-el="n" min="0.2" max="4" step="0.1" value="1.4"></label>' +
      '      <label class="viz-chk"><input type="checkbox" data-el="show80" checked> show 80% band too</label>' +
      '    </div>' +
      '    <div class="viz-status" data-el="status"></div>' +
      '    <div class="viz-legend"><span><i data-sw="acc"></i>train</span><span><i data-sw="ok"></i>actual (held out)</span>' +
      '      <span><i data-sw="warn"></i>forecast</span></div>' +
      '  </div>' +
      '  <div class="viz-panel"><h5>Accuracy on the held-out half</h5><pre data-el="math"></pre></div>' +
      "</div>",
    math:
      '<p><strong>The baselines are not a formality.</strong> A forecast that cannot beat these has no value, and a surprising number of published models cannot:</p>' +
      '<div class="viz-table-wrap"><table class="viz-table">' +
      "<thead><tr><th>Method</th><th>Forecast</th><th>When it is hard to beat</th></tr></thead><tbody>" +
      "<tr><td>Naive</td><td>\\(\\hat y_{T+h}=y_T\\)</td><td>random walks — financial prices</td></tr>" +
      "<tr><td>Seasonal naive</td><td>\\(\\hat y_{T+h}=y_{T+h-m}\\)</td><td>strong stable seasonality</td></tr>" +
      "<tr><td>Drift</td><td>\\(y_T+h\\frac{y_T-y_1}{T-1}\\)</td><td>steady trend, no season</td></tr>" +
      "<tr><td>Mean</td><td>\\(\\bar y\\)</td><td>stationary, no structure</td></tr>" +
      "</tbody></table></div>" +
      '<p><strong>Why the interval widens.</strong> For a one-step-ahead forecast the only uncertainty is the next shock: \\(\\operatorname{Var}=\\sigma^2\\). At horizon \\(h\\) the errors accumulate. For an AR(1) with coefficient \\(\\phi\\),</p>' +
      '<p class="formula">\\( \\operatorname{Var}(e_{T+h})=\\sigma^{2}\\sum_{j=0}^{h-1}\\phi^{2j}=\\sigma^{2}\\,\\frac{1-\\phi^{2h}}{1-\\phi^{2}} \\xrightarrow[h\\to\\infty]{}\\frac{\\sigma^{2}}{1-\\phi^{2}} \\)</p>' +
      '<p>— it converges, because a stationary process forgets. For a random walk (\\(\\phi=1\\)) the sum is just \\(h\\sigma^2\\), so the interval widens like \\(\\sqrt h\\) forever. The shape of the cone tells you which regime you are in.</p>' +
      '<p>The band shown is \\(\\hat y_{T+h}\\pm z\\,\\hat\\sigma_h\\) with \\(z=1.96\\) for 95% and \\(1.28\\) for 80%.</p>' +
      '<p><strong>These intervals are optimistic.</strong> The formula accounts only for future random shocks. It ignores parameter estimation error, and it assumes the model is correct and the future resembles the past. Empirically, nominal 95% intervals from ARIMA cover something closer to 80–90% of out-of-sample points. If calibration matters, get intervals from backtesting residuals or from a conformal method rather than from the closed form.</p>' +
      '<p><strong>Which error metric.</strong> RMSE punishes large misses and is on the data\'s scale. MAE is more robust and is what a median forecast optimises. MAPE breaks entirely when \\(y_t\\) approaches zero and is asymmetric — it penalises over-forecasts more than under-forecasts. The scale-free choice that works across series is <strong>MASE</strong>: the error divided by the in-sample MAE of the naive forecast, so \\(\\text{MASE}<1\\) literally means "better than naive".</p>' +
      '<p class="formula">\\( \\text{MASE}=\\frac{\\frac1h\\sum_{t=T+1}^{T+h}|y_t-\\hat y_t|}{\\frac{1}{T-1}\\sum_{t=2}^{T}|y_t-y_{t-1}|} \\)</p>',

    build: function (root) {
      var o = setup(root.querySelector('[data-c="fc"]'), 420);
      var q = function (n) { return root.querySelector('[data-el="' + n + '"]'); };
      var N = 132, m = 12;

      function full() {
        var rnd = seeded(31), y = [];
        function gauss() {
          var u = 0, v = 0;
          while (!u) u = rnd();
          while (!v) v = rnd();
          return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
        }
        var noise = +q("n").value;
        for (var i = 0; i < N; i++) {
          y.push(30 + 0.14 * i + 5.5 * Math.sin(2 * Math.PI * i / m) + 1.8 * Math.cos(4 * Math.PI * i / m) + noise * gauss());
        }
        return y;
      }
      /* least-squares AR(p) on the differenced series, solved by Gaussian elimination */
      function fitAR(z, p) {
        var n = z.length, A = [], b = [];
        for (var i = 0; i < p; i++) { A.push(new Array(p).fill(0)); b.push(0); }
        for (var t = p; t < n; t++) {
          for (var i2 = 0; i2 < p; i2++) {
            b[i2] += z[t - 1 - i2] * z[t];
            for (var j = 0; j < p; j++) A[i2][j] += z[t - 1 - i2] * z[t - 1 - j];
          }
        }
        for (var d = 0; d < p; d++) A[d][d] += 1e-6;
        /* solve A φ = b */
        var M2 = A.map(function (r, i3) { return r.concat([b[i3]]); });
        for (var c = 0; c < p; c++) {
          var piv = c;
          for (var r2 = c + 1; r2 < p; r2++) if (Math.abs(M2[r2][c]) > Math.abs(M2[piv][c])) piv = r2;
          var tmp = M2[c]; M2[c] = M2[piv]; M2[piv] = tmp;
          if (Math.abs(M2[c][c]) < 1e-12) continue;
          for (var r3 = 0; r3 < p; r3++) {
            if (r3 === c) continue;
            var f = M2[r3][c] / M2[c][c];
            for (var k = c; k <= p; k++) M2[r3][k] -= f * M2[c][k];
          }
        }
        return M2.map(function (r, i4) { return Math.abs(r[i4]) < 1e-12 ? 0 : r[p] / r[i4]; });
      }
      function forecast() {
        var y = full(), h = +q("h").value, cut = N - h;
        var tr = y.slice(0, cut), te = y.slice(cut);
        var model = q("model").value || "ar";
        var fc = [], sig = [];
        var resSd;
        if (model === "naive") {
          for (var i = 0; i < h; i++) { fc.push(tr[tr.length - 1]); }
          resSd = sd(diffSeries(tr, 1));
          for (var i2 = 0; i2 < h; i2++) sig.push(resSd * Math.sqrt(i2 + 1));
        } else if (model === "mean") {
          var mu = mean(tr);
          resSd = sd(tr);
          for (var i3 = 0; i3 < h; i3++) { fc.push(mu); sig.push(resSd * Math.sqrt(1 + 1 / tr.length)); }
        } else if (model === "snaive") {
          for (var i4 = 0; i4 < h; i4++) fc.push(tr[tr.length - m + (i4 % m)]);
          resSd = sd(diffSeries(tr, m));
          for (var i5 = 0; i5 < h; i5++) sig.push(resSd * Math.sqrt(Math.floor(i5 / m) + 1));
        } else if (model === "drift") {
          var slope = (tr[tr.length - 1] - tr[0]) / (tr.length - 1);
          resSd = sd(diffSeries(tr, 1));
          for (var i6 = 0; i6 < h; i6++) {
            fc.push(tr[tr.length - 1] + slope * (i6 + 1));
            sig.push(resSd * Math.sqrt((i6 + 1) * (1 + (i6 + 1) / (tr.length - 1))));
          }
        } else {
          /* seasonal-difference, fit AR(p), then integrate the forecasts back */
          var p = +q("p").value;
          var z = diffSeries(tr, m);
          var phi = fitAR(z, Math.min(p, Math.max(1, z.length - 2)));
          var hist = z.slice();
          var zf = [];
          for (var s2 = 0; s2 < h; s2++) {
            var v = 0;
            for (var j2 = 0; j2 < phi.length; j2++) v += phi[j2] * hist[hist.length - 1 - j2];
            zf.push(v); hist.push(v);
          }
          /* residual sd of the AR fit */
          var res = [];
          for (var t2 = phi.length; t2 < z.length; t2++) {
            var pred = 0;
            for (var j3 = 0; j3 < phi.length; j3++) pred += phi[j3] * z[t2 - 1 - j3];
            res.push(z[t2] - pred);
          }
          resSd = res.length ? sd(res) : 1;
          /* psi-weights by recursion, for the variance of the h-step error */
          var psi = [1], cum = 1;
          for (var s3 = 0; s3 < h; s3++) {
            var val = tr[tr.length - m + (s3 % m)] + zf[s3];
            if (s3 >= m) val = fc[s3 - m] + zf[s3];
            fc.push(val);
            if (s3 > 0) {
              var ps = 0;
              for (var j4 = 0; j4 < phi.length && j4 < psi.length; j4++) ps += phi[j4] * psi[psi.length - 1 - j4];
              psi.push(ps);
              cum += ps * ps;
            }
            sig.push(resSd * Math.sqrt(cum));
          }
        }
        return { y: y, tr: tr, te: te, fc: fc, sig: sig, cut: cut, h: h, resSd: resSd };
      }

      function draw() {
        var P = pal(), F = forecast();
        o.fit(); clear(o);
        var ctx = o.ctx, W = o.w, H = o.h;
        var L = 48, R = 14, cw = W - L - R, top = 34, ch = H - top - 42;

        var lo95 = F.fc.map(function (v, i) { return v - 1.96 * F.sig[i]; });
        var hi95 = F.fc.map(function (v, i) { return v + 1.96 * F.sig[i]; });
        var lo80 = F.fc.map(function (v, i) { return v - 1.28 * F.sig[i]; });
        var hi80 = F.fc.map(function (v, i) { return v + 1.28 * F.sig[i]; });
        var bands = [{ from: F.cut, lo: lo95, hi: hi95, col: P.warn, alpha: 0.13 }];
        if (q("show80").checked) bands.push({ from: F.cut, lo: lo80, hi: hi80, col: P.warn, alpha: 0.18 });

        var all = F.y.concat(lo95, hi95);
        var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all);
        var padv = (hi - lo) * 0.08;

        var r = chart(ctx, P, o, { x: L, y: top, w: cw, h: ch },
          [{ v: F.tr, col: P.acc, lw: 1.7 },
           { v: F.te, from: F.cut, col: P.ok, lw: 1.7 },
           { v: F.fc, from: F.cut, col: P.warn, lw: 2.2, dash: [5, 3] }],
          { lo: lo - padv, hi: hi + padv, bands: bands, title: "train  →  forecast vs held-out actual", titleCol: P.dim });

        /* split marker */
        var sx = r.X(F.cut);
        ctx.beginPath(); ctx.moveTo(sx, top); ctx.lineTo(sx, top + ch);
        ctx.strokeStyle = rgba(P.dim2, 0.7); ctx.setLineDash([3, 4]); ctx.lineWidth = 1.4; ctx.stroke();
        ctx.setLineDash([]);
        var flip = sx + 104 > W - R;
        fitText(ctx, "forecast origin T", flip ? sx - 5 : sx + 5, top + 10,
          flip ? Math.max(30, sx - L - 6) : Math.max(30, W - R - sx - 6),
          P.dim2, 9.5, flip ? "right" : "left", "700");

        fitText(ctx, "95% band" + (q("show80").checked ? " · 80% band" : "") +
          "   ·   σ_h = " + F.resSd.toFixed(2) + "·√(Σψ²)  widens with h",
          W - R, 20, cw * 0.62, P.warn, 10.5, "right", "700");
      }

      function panel() {
        var F = forecast();
        var errs = F.fc.map(function (v, i) { return F.te[i] - v; });
        var rmse = Math.sqrt(mean(errs.map(function (e) { return e * e; })));
        var mae = mean(errs.map(Math.abs));
        var mape = 100 * mean(errs.map(function (e, i) { return Math.abs(e / Math.max(1e-9, F.te[i])); }));
        var naiveMae = mean(diffSeries(F.tr, 1).map(Math.abs));
        var mase = mae / Math.max(1e-9, naiveMae);
        var cov95 = 100 * F.te.filter(function (v, i) {
          return v >= F.fc[i] - 1.96 * F.sig[i] && v <= F.fc[i] + 1.96 * F.sig[i];
        }).length / F.te.length;

        var s = "";
        s += "model     " + (q("model").value || "ar") + "\n";
        s += "train     " + F.tr.length + " obs\n";
        s += "horizon   " + F.h + " steps\n";
        s += "──────────────────────────────────\n";
        s += "  RMSE    " + rmse.toFixed(4) + "\n";
        s += "  MAE     " + mae.toFixed(4) + "\n";
        s += "  MAPE    " + mape.toFixed(2) + " %\n";
        s += "  MASE    " + mase.toFixed(4) + "\n";
        s += mase < 1 ? "  → beats the naive baseline\n" : "  → WORSE than naive. Rethink.\n";
        s += "\ninterval width by horizon\n";
        s += "   h     σ_h    95% width\n";
        [1, 2, 4, 8, 12, 24, 48].forEach(function (hh) {
          if (hh > F.h) return;
          s += "  " + String(hh).padStart(2) + "   " + F.sig[hh - 1].toFixed(3).padStart(6) +
            "   " + (2 * 1.96 * F.sig[hh - 1]).toFixed(3).padStart(7) + "\n";
        });
        var ratio = F.sig[F.h - 1] / Math.max(1e-9, F.sig[0]);
        s += "\nσ_h / σ_1 at h=" + F.h + ": " + ratio.toFixed(2) + "\n";
        s += "  √h would give " + Math.sqrt(F.h).toFixed(2) + "\n";
        s += ratio < Math.sqrt(F.h) * 0.85
          ? "  → below √h: the process is\n    stationary and forgets\n"
          : "  → about √h: random-walk-like,\n    uncertainty never settles\n";
        s += "\nempirical 95% coverage: " + cov95.toFixed(0) + " %\n";
        s += "  (nominal 95 — closed-form\n   intervals are usually optimistic)\n";
        q("math").textContent = s;
      }
      function status() {
        var F = forecast();
        var errs = F.fc.map(function (v, i) { return F.te[i] - v; });
        var mae = mean(errs.map(Math.abs));
        var naiveMae = mean(diffSeries(F.tr, 1).map(Math.abs));
        q("status").textContent = "MASE " + (mae / Math.max(1e-9, naiveMae)).toFixed(3) +
          "  ·  " + (mae / naiveMae < 1 ? "beats naive" : "loses to naive") +
          "  ·  interval at h=" + F.h + " is " + (2 * 1.96 * F.sig[F.h - 1]).toFixed(1) + " wide";
      }
      q("model").onchange = function () { draw(); panel(); status(); };
      q("show80").onchange = function () { draw(); };
      ["p", "h", "n"].forEach(function (id) {
        q(id).oninput = function () {
          q(id + "v").textContent = id === "n" ? (+this.value).toFixed(1) : this.value;
          draw(); panel(); status();
        };
      });
      return function () { draw(); panel(); status(); };
    }
  };

  /* ═══════════════════════════════════ 19 · SUPERVISED MATRIX ══════════ */
  REG.windowing = {
    title: "Turning a series into a supervised learning problem",
    blurb: "Gradient boosting has no idea what time is. You give it rows. The sliding window below converts a series into a design matrix of lag features and a target — press play and watch each row get carved out of the timeline.",
    html:
      '<div class="viz-grid">' +
      '  <div class="viz-stage"><canvas data-c="win" data-h="400"></canvas>' +
      '    <div class="viz-ctrls">' +
      '      <button class="viz-btn prim" data-el="play">▶ Slide the window</button>' +
      '      <button class="viz-btn" data-el="step">Step</button>' +
      '      <button class="viz-btn" data-el="reset">↻ Reset</button>' +
      '    </div>' +
      '    <div class="viz-ctrls">' +
      '      <label class="viz-sl"><span>lags L <b data-el="lv">6</b></span>' +
      '        <input type="range" data-el="l" min="1" max="12" step="1" value="6"></label>' +
      '      <label class="viz-sl"><span>horizon h <b data-el="hv">1</b></span>' +
      '        <input type="range" data-el="h" min="1" max="8" step="1" value="1"></label>' +
      '      <label class="viz-sl"><span>gap g <b data-el="gv">0</b></span>' +
      '        <input type="range" data-el="g" min="0" max="6" step="1" value="0"></label>' +
      '      <label class="viz-chk"><input type="checkbox" data-el="roll" checked> add rolling mean/sd features</label>' +
      '    </div>' +
      '    <div class="viz-status" data-el="status"></div>' +
      '    <div class="viz-legend"><span><i data-sw="acc"></i>lag features X</span>' +
      '      <span><i data-sw="ok"></i>target y</span><span><i data-sw="dim2"></i>gap (unusable)</span></div>' +
      '  </div>' +
      '  <div class="viz-panel"><h5>This row of the design matrix</h5><pre data-el="math"></pre></div>' +
      "</div>",
    math:
      '<p>A supervised learner needs \\((\\mathbf{x}_i, y_i)\\) pairs. The standard construction slides a window across the series:</p>' +
      '<p class="formula">\\( \\mathbf{x}_t=\\big[y_{t-1},\\,y_{t-2},\\,\\dots,\\,y_{t-L}\\big],\\qquad y_t^{\\text{target}}=y_{t+h-1} \\)</p>' +
      '<p>with \\(L\\) the number of lags and \\(h\\) the forecast horizon. Each row is one training example; the series has become a table, and LightGBM, a random forest or a linear model can now be applied directly.</p>' +
      '<p><strong>Every feature must be computable at prediction time.</strong> This is the single rule that governs the whole construction, and violating it is the most common serious bug in applied forecasting. If you are standing at time \\(t\\) forecasting \\(t+h\\), you may use anything dated \\(\\le t\\). A rolling mean must be computed over \\(y_{t-1}\\dots y_{t-w}\\) — <em>centred</em> windows, or a rolling mean that includes \\(y_t\\) when the target is \\(y_t\\), leak the answer into the features. Backtests look superb and production collapses.</p>' +
      '<p><strong>The gap parameter matters more than it looks.</strong> Set \\(g>0\\) and the window stops \\(g\\) steps short of the target. That models the real constraint that data arrives late: if today\'s sales are only in the warehouse tomorrow evening, a model that uses \\(y_{t-1}\\) to predict \\(y_t\\) cannot actually be run. Match the gap to your data latency, not to what maximises backtest accuracy.</p>' +
      '<p><strong>Feature families worth having.</strong></p>' +
      "<ul>" +
      "<li><strong>Lags</strong> — at minimum \\(1,\\dots,L\\) plus the seasonal lags \\(m, 2m\\), which usually carry the most signal.</li>" +
      "<li><strong>Rolling statistics</strong> — mean, sd, min, max over trailing windows; they summarise level and volatility without needing many lags.</li>" +
      "<li><strong>Calendar</strong> — day of week, month, holiday flags. Encode cyclic ones as \\((\\sin\\frac{2\\pi k}{m},\\cos\\frac{2\\pi k}{m})\\) so December is adjacent to January.</li>" +
      "<li><strong>Series identifiers</strong> — for a global model trained across many series, the id and its static attributes.</li>" +
      "</ul>" +
      '<p><strong>Local vs global.</strong> One model per series is a <em>local</em> model — interpretable, but it only ever sees that series\' history. Stacking thousands of series into one table and fitting a single model is a <em>global</em> model; it shares statistical strength across series and is what wins forecasting competitions (M5 was swept by global LightGBM). The price is that features must be scaled or normalised per series, otherwise the big series dominate the loss.</p>' +
      '<p><strong>What you give up.</strong> A tree cannot extrapolate. Predictions are averages of training leaves, so a series that trends beyond its historical range will be forecast flat. Detrend first — model the differences, or fit the trend separately and let the tree learn the remainder.</p>',

    build: function (root) {
      var o = setup(root.querySelector('[data-c="win"]'), 400);
      var q = function (n) { return root.querySelector('[data-el="' + n + '"]'); };
      var N = 34, pos = -1, playing = false, timer = null;
      var Y = (function () {
        var d = tsSeries({ n: N, seed: 3, trend: 0.15, season: 3.2, noise: 0.9, period: 8, base: 12 });
        return d.y.map(function (v) { return Math.round(v * 10) / 10; });
      })();

      function cfg() {
        return { L: +q("l").value, h: +q("h").value, g: +q("g").value, roll: q("roll").checked };
      }
      function rows() {
        var c = cfg(), out = [];
        for (var t = c.L + c.g; t + c.h - 1 < N; t++) {
          var lags = [];
          for (var k = 1; k <= c.L; k++) lags.push(t - c.g - k);
          out.push({ tStart: t - c.g - c.L, lagIdx: lags, targetIdx: t + c.h - 1, origin: t - c.g - 1 });
        }
        return out;
      }

      function draw() {
        var P = pal(), c = cfg(), R = rows();
        o.fit(); clear(o);
        var ctx = o.ctx, W = o.w, H = o.h;
        var M = 44, cw = W - M - 16;
        var sTop = 30, sH = 96;

        /* the series */
        var r = chart(ctx, P, o, { x: M, y: sTop, w: cw, h: sH }, [{ v: Y, col: P.dim2, lw: 1.4 }],
          { title: "series  y₁ … y" + N, titleCol: P.dim });
        var cur = pos >= 0 && R.length ? R[pos % R.length] : null;
        if (cur) {
          /* highlight lag window, gap and target */
          function span(a, b, col, alpha) {
            var x0 = r.X(a), x1 = r.X(b);
            ctx.fillStyle = rgba(col, alpha);
            ctx.fillRect(x0, sTop, Math.max(2, x1 - x0), sH);
          }
          span(cur.lagIdx[cur.lagIdx.length - 1], cur.lagIdx[0], P.acc, 0.18);
          if (c.g > 0) span(cur.origin + 1, cur.origin + c.g, P.dim2, 0.22);
          span(cur.targetIdx - 0.3, cur.targetIdx + 0.3, P.ok, 0.5);
          cur.lagIdx.forEach(function (i) {
            ctx.beginPath(); ctx.arc(r.X(i), r.Y(Y[i]), 3.2, 0, 7);
            ctx.fillStyle = P.acc; ctx.fill();
          });
          ctx.beginPath(); ctx.arc(r.X(cur.targetIdx), r.Y(Y[cur.targetIdx]), 4.4, 0, 7);
          ctx.fillStyle = P.ok; ctx.fill();
          ctx.strokeStyle = P.bg; ctx.lineWidth = 1.5; ctx.stroke();
        }

        /* the design matrix */
        var tTop = sTop + sH + 40;
        var cols = c.L + (c.roll ? 2 : 0) + 1;
        var colW = Math.min(58, cw / cols);
        var rowH = Math.min(20, (H - tTop - 24) / Math.min(R.length + 1, 9));
        var tableW = cols * colW;
        var tx = M;

        fitText(ctx, "design matrix — " + R.length + " rows × " + (cols - 1) + " features",
          tx, tTop - 12, cw, P.dim, 11, "left", "700");

        /* header */
        for (var ci = 0; ci < cols; ci++) {
          var isTarget = ci === cols - 1;
          var lbl;
          if (ci < c.L) lbl = "y" + (c.g ? "t-" + (c.g + ci + 1) : "t-" + (ci + 1));
          else if (!isTarget && c.roll) lbl = ci === c.L ? "roll μ" : "roll σ";
          else lbl = "→ y";
          ctx.fillStyle = rgba(isTarget ? P.ok : P.acc, 0.22);
          ctx.fillRect(tx + ci * colW, tTop, colW - 1.5, rowH);
          fitText(ctx, lbl, tx + ci * colW + colW / 2, tTop + rowH / 2, colW - 5,
            isTarget ? P.ok : P.acc, 9.5, "center", "700");
        }
        /* rows */
        var maxShow = Math.min(R.length, Math.floor((H - tTop - rowH - 18) / rowH));
        var startRow = cur ? Math.max(0, Math.min(pos % R.length - Math.floor(maxShow / 2), R.length - maxShow)) : 0;
        for (var ri = 0; ri < maxShow; ri++) {
          var rr = R[startRow + ri];
          if (!rr) break;
          var isCur = cur && (startRow + ri) === (pos % R.length);
          var yy = tTop + rowH * (ri + 1);
          for (var cj = 0; cj < cols; cj++) {
            var val, isT = cj === cols - 1;
            if (cj < c.L) val = Y[rr.lagIdx[cj]];
            else if (!isT && c.roll) {
              var win = rr.lagIdx.map(function (i) { return Y[i]; });
              val = cj === c.L ? mean(win) : sd(win);
            } else val = Y[rr.targetIdx];
            ctx.fillStyle = isCur ? rgba(isT ? P.ok : P.acc, 0.3) : rgba(P.dim2, 0.07);
            ctx.fillRect(tx + cj * colW, yy, colW - 1.5, rowH - 1.5);
            if (rowH > 12) {
              fitText(ctx, val.toFixed(1), tx + cj * colW + colW / 2, yy + rowH / 2, colW - 5,
                isCur ? (isT ? P.ok : P.txt) : P.dim2, 9.5, "center", isCur ? "700" : "400");
            }
          }
          if (isCur) {
            ctx.strokeStyle = P.warn; ctx.lineWidth = 2;
            ctx.strokeRect(tx - 1, yy - 1, tableW + 1, rowH);
          }
        }
        if (R.length > maxShow) {
          fitText(ctx, "… " + (R.length - maxShow) + " more rows", tx, tTop + rowH * (maxShow + 1) + 8,
            cw, P.dim2, 9.5, "left");
        }
      }

      function panel() {
        var c = cfg(), R = rows(), s = "";
        if (!R.length) { q("math").textContent = "L + g + h exceeds the series length —\nno usable rows."; return; }
        var cur = R[pos < 0 ? 0 : pos % R.length];
        s += "L (lags)    " + c.L + "\n";
        s += "h (horizon) " + c.h + "\n";
        s += "g (gap)     " + c.g + "\n";
        s += "rows        " + R.length + "  of " + N + " observations\n";
        s += "lost        " + (N - R.length) + " to the window\n";
        s += "──────────────────────────────────\n";
        if (pos < 0) {
          s += "x_t = [y_{t-1} … y_{t-L}]\n";
          s += "y   = y_{t+h-1}\n\n";
          s += "Press ▶ to carve rows out of\nthe timeline one at a time.";
          q("math").textContent = s; return;
        }
        s += "ROW " + ((pos % R.length) + 1) + " of " + R.length + "\n";
        s += "forecast origin: t = " + (cur.origin + 1) + "\n\n";
        s += "features (all dated ≤ t)\n";
        cur.lagIdx.forEach(function (i, k) {
          s += "  y[" + String(i + 1).padStart(2) + "]  lag " + String(c.g + k + 1).padStart(2) +
            "   = " + Y[i].toFixed(1).padStart(6) + "\n";
        });
        if (c.roll) {
          var win = cur.lagIdx.map(function (i) { return Y[i]; });
          s += "  rolling mean   = " + mean(win).toFixed(3).padStart(6) + "\n";
          s += "  rolling sd     = " + sd(win).toFixed(3).padStart(6) + "\n";
        }
        s += "\ntarget\n";
        s += "  y[" + String(cur.targetIdx + 1).padStart(2) + "]  t+" + (c.h - 1) + "     = " +
          Y[cur.targetIdx].toFixed(1).padStart(6) + "\n\n";
        if (c.g > 0) {
          s += "gap of " + c.g + ": observations\n";
          s += "  y[" + (cur.origin + 2) + "] … y[" + (cur.origin + 1 + c.g) + "] are NOT used —\n";
          s += "  they would not have arrived yet.\n\n";
        }
        s += "leakage check\n";
        s += "  newest feature index : " + (cur.lagIdx[0] + 1) + "\n";
        s += "  target index         : " + (cur.targetIdx + 1) + "\n";
        s += cur.lagIdx[0] < cur.targetIdx
          ? "  ✓ every feature predates the target\n"
          : "  ✗ LEAK — feature at or after target\n";
        q("math").textContent = s;
      }
      function status() {
        var c = cfg(), R = rows();
        q("status").textContent = R.length + " rows × " + (c.L + (c.roll ? 2 : 0)) +
          " features  ·  " + (N - R.length) + " observations consumed by the window" +
          (c.g ? "  ·  gap " + c.g + " simulates data latency" : "");
      }
      function step() { var R = rows(); if (!R.length) return; pos = (pos + 1) % R.length; draw(); panel(); }
      function stop() { playing = false; q("play").textContent = "▶ Slide the window"; if (timer) clearTimeout(timer); }
      function run() {
        if (!playing) return;
        step();
        var R = rows();
        if (pos === R.length - 1) { stop(); return; }
        timer = setTimeout(run, 420);
      }
      q("play").onclick = function () { if (playing) { stop(); return; } playing = true; this.textContent = "⏸ Pause"; pos = -1; run(); };
      q("step").onclick = function () { stop(); step(); };
      q("reset").onclick = function () { stop(); pos = -1; draw(); panel(); status(); };
      ["l", "h", "g"].forEach(function (id) {
        q(id).oninput = function () { q(id + "v").textContent = this.value; stop(); pos = -1; draw(); panel(); status(); };
      });
      q("roll").onchange = function () { draw(); panel(); status(); };
      return function () { draw(); panel(); status(); };
    }
  };

  /* ═══════════════════════════════════ 20 · BACKTESTING ════════════════ */
  REG.backtest = {
    title: "Backtesting — why K-fold is wrong here",
    blurb: "Random cross-validation trains on the future to predict the past. For a time series that is not a subtle bias, it is a fatal one. Compare the three schemes and watch which folds contain future data.",
    html:
      '<div class="viz-grid">' +
      '  <div class="viz-stage"><canvas data-c="bt" data-h="400"></canvas>' +
      '    <div class="viz-ctrls">' +
      '      <label class="viz-sl"><span>scheme</span><select data-el="scheme">' +
      '        <option value="expanding" selected>Expanding window (rolling origin)</option>' +
      '        <option value="sliding">Sliding window (fixed size)</option>' +
      '        <option value="kfold">Random K-fold — WRONG</option>' +
      '        <option value="holdout">Single hold-out</option>' +
      '      </select></label>' +
      '      <label class="viz-sl"><span>folds <b data-el="kv">5</b></span>' +
      '        <input type="range" data-el="k" min="2" max="8" step="1" value="5"></label>' +
      '      <label class="viz-sl"><span>test size <b data-el="tv">12</b></span>' +
      '        <input type="range" data-el="t" min="4" max="24" step="2" value="12"></label>' +
      '      <label class="viz-sl"><span>embargo <b data-el="ev">0</b></span>' +
      '        <input type="range" data-el="e" min="0" max="8" step="1" value="0"></label>' +
      '    </div>' +
      '    <div class="viz-status" data-el="status"></div>' +
      '    <div class="viz-legend"><span><i data-sw="acc"></i>train</span><span><i data-sw="ok"></i>test</span>' +
      '      <span><i data-sw="warn"></i>embargo</span><span><i data-sw="hot"></i>trains on the future</span></div>' +
      '  </div>' +
      '  <div class="viz-panel"><h5>Fold audit</h5><pre data-el="math"></pre></div>' +
      "</div>",
    math:
      '<p>Cross-validation assumes observations are exchangeable. Time series are not — \\(y_t\\) is correlated with \\(y_{t-1}\\), and the whole point is to predict forward. Shuffling destroys the only structure that matters.</p>' +
      '<p><strong>Rolling-origin evaluation</strong> (Tashman, 2000) is the correct scheme. Pick an origin \\(T_1\\), train on \\(y_1\\dots y_{T_1}\\), forecast \\(h\\) steps, score, advance the origin, repeat:</p>' +
      '<p class="formula">\\( \\text{CV}=\\frac{1}{K}\\sum_{k=1}^{K}\\frac{1}{h}\\sum_{j=1}^{h}L\\!\\left(y_{T_k+j},\\,\\hat y_{T_k+j\\mid T_k}\\right) \\)</p>' +
      '<p>Every training set is strictly in the past of its test set — the same relationship the model will face in production.</p>' +
      '<p><strong>Expanding or sliding?</strong> Expanding keeps all history, so later folds train on more data; use it when the process is stable and data is scarce. Sliding uses a fixed-length window, so every fold has the same training size and the model adapts to regime changes; use it when old data is misleading. Sliding also keeps fold results comparable, since training size is not confounded with fold index.</p>' +
      '<p><strong>The embargo.</strong> Even with a clean chronological split, a gap between train and test is often necessary. If your features use rolling windows of length \\(w\\), the last \\(w\\) training rows overlap the test period; if labels are measured over a horizon \\(h\\), training labels near the boundary depend on test-period outcomes. Purging those rows — an embargo of at least \\(\\max(w,h)\\) — removes the overlap (López de Prado, 2018).</p>' +
      '<p><strong>What K-fold actually does to you.</strong> Select it above and read the audit. Most folds train on data <em>after</em> their test set. With autocorrelated data the model can effectively interpolate: it has seen \\(y_{t+1}\\) and \\(y_{t-1}\\) and is asked for \\(y_t\\). Reported error collapses. The number is meaningless, and the failure only surfaces in production, which is the worst possible place to find it.</p>' +
      '<p><strong>The final trap.</strong> Any decision made by looking at the test set — feature choice, hyperparameters, model family, when to stop — leaks. With enough iterations you fit the test set through your own choices. Hold out a final block that you look at once, and treat the rolling-origin CV as your development signal.</p>',

    build: function (root) {
      var o = setup(root.querySelector('[data-c="bt"]'), 400);
      var q = function (n) { return root.querySelector('[data-el="' + n + '"]'); };
      var N = 120;

      function folds() {
        var scheme = q("scheme").value || "expanding";
        var K = +q("k").value, ts = +q("t").value, emb = +q("e").value;
        var out = [];
        if (scheme === "kfold") {
          /* deterministic shuffle, then contiguous chunks of the shuffled order */
          var idx = [];
          for (var i = 0; i < N; i++) idx.push(i);
          var rnd = seeded(77);
          for (var j = N - 1; j > 0; j--) {
            var kk = Math.floor(rnd() * (j + 1));
            var tmp = idx[j]; idx[j] = idx[kk]; idx[kk] = tmp;
          }
          var size = Math.floor(N / K);
          for (var f = 0; f < K; f++) {
            var test = idx.slice(f * size, (f + 1) * size);
            var mask = new Array(N).fill("train");
            test.forEach(function (t) { mask[t] = "test"; });
            out.push({ mask: mask, test: test });
          }
        } else if (scheme === "holdout") {
          var mask2 = new Array(N).fill("train");
          for (var t2 = N - ts; t2 < N; t2++) mask2[t2] = "test";
          for (var e2 = N - ts - emb; e2 < N - ts; e2++) if (e2 >= 0) mask2[e2] = "embargo";
          out.push({ mask: mask2, test: null });
        } else {
          var first = N - K * ts;
          for (var f2 = 0; f2 < K; f2++) {
            var trainEnd = first + f2 * ts;
            var m3 = new Array(N).fill("unused");
            var trainStart = 0;
            if (scheme === "sliding") trainStart = Math.max(0, trainEnd - first);
            for (var a = trainStart; a < trainEnd - emb; a++) m3[a] = "train";
            for (var b = Math.max(trainStart, trainEnd - emb); b < trainEnd; b++) m3[b] = "embargo";
            for (var c = trainEnd; c < trainEnd + ts && c < N; c++) m3[c] = "test";
            out.push({ mask: m3, test: null, trainStart: trainStart, trainEnd: trainEnd });
          }
        }
        return { scheme: scheme, folds: out, K: out.length, ts: ts, emb: emb };
      }
      /* how many training points sit AFTER the earliest test point */
      function leakage(mask) {
        var firstTest = mask.indexOf("test");
        if (firstTest < 0) return 0;
        var c = 0;
        for (var i = firstTest; i < mask.length; i++) if (mask[i] === "train") c++;
        return c;
      }

      function draw() {
        var P = pal(), F = folds();
        o.fit(); clear(o);
        var ctx = o.ctx, W = o.w, H = o.h;
        var M = 60, cw = W - M - 16;
        var top = 44;
        var rowH = Math.min(30, (H - top - 40) / Math.max(1, F.K));
        var cellW = cw / N;

        fitText(ctx, "time  →   " + N + " observations", M, 22, cw, P.dim, 11, "left", "700");

        F.folds.forEach(function (f, i) {
          var y = top + i * rowH;
          for (var t = 0; t < N; t++) {
            var m = f.mask[t], col, alpha = 0.85;
            if (m === "train") col = P.acc;
            else if (m === "test") col = P.ok;
            else if (m === "embargo") col = P.warn;
            else { col = P.dim2; alpha = 0.12; }
            ctx.fillStyle = rgba(col, alpha);
            ctx.fillRect(M + t * cellW, y, Math.max(1, cellW + 0.4), rowH - 5);
          }
          var lk = leakage(f.mask);
          if (lk > 0) {
            ctx.strokeStyle = P.hot; ctx.lineWidth = 2;
            ctx.strokeRect(M - 1, y - 1, cw + 2, rowH - 3);
          }
          fitText(ctx, "fold " + (i + 1), M - 6, y + (rowH - 5) / 2, M - 12,
            lk > 0 ? P.hot : P.dim, 10, "right", "700");
        });

        var totalLeak = F.folds.reduce(function (a, f) { return a + leakage(f.mask); }, 0);
        var bad = totalLeak > 0;
        fitText(ctx, bad
          ? "✗ " + totalLeak + " training points lie after their fold's test period — the model trains on the future"
          : "✓ every training point precedes its test period",
          W / 2, H - 16, W - 24, bad ? P.hot : P.ok, 11.5, "center", "700");
      }

      function panel() {
        var F = folds(), s = "";
        s += "scheme    " + F.scheme + "\n";
        s += "folds     " + F.K + "\n";
        s += "test size " + F.ts + "\n";
        s += "embargo   " + F.emb + "\n";
        s += "──────────────────────────────────\n";
        s += " fold  train  test  future-leak\n";
        F.folds.forEach(function (f, i) {
          var tr = f.mask.filter(function (m) { return m === "train"; }).length;
          var te = f.mask.filter(function (m) { return m === "test"; }).length;
          var lk = leakage(f.mask);
          s += "  " + String(i + 1).padStart(2) + "   " + String(tr).padStart(5) + " " +
            String(te).padStart(5) + "  " + (lk ? String(lk).padStart(6) + " ✗" : "     0 ✓") + "\n";
        });
        var total = F.folds.reduce(function (a, f) { return a + leakage(f.mask); }, 0);
        s += "\n";
        if (F.scheme === "kfold") {
          s += "RANDOM K-FOLD ON A TIME SERIES\n";
          s += total + " of the training points in these\nfolds are dated after their own\ntest observations.\n\n";
          s += "With autocorrelated data the model\ncan interpolate: it has seen y_{t-1}\nand y_{t+1} and is asked for y_t.\n";
          s += "Reported error collapses and means\nnothing.\n";
        } else if (F.scheme === "holdout") {
          s += "Single hold-out: one estimate, so\nno sense of variance across time.\n";
          s += "Fine as a final gate, weak as a\ndevelopment signal.\n";
        } else {
          s += "CV = (1/K) Σₖ (1/h) Σⱼ L(y, ŷ)\n\n";
          s += F.scheme === "expanding"
            ? "Expanding: training size grows from\n" + F.folds[0].mask.filter(function (m) { return m === "train"; }).length +
              " to " + F.folds[F.K - 1].mask.filter(function (m) { return m === "train"; }).length +
              ".\nUses all history; fold results are\nnot directly comparable because the\ntraining size changes.\n"
            : "Sliding: every fold trains on the\nsame number of points, so results\nare comparable and the model tracks\nregime changes.\n";
          if (F.emb > 0) s += "\nEmbargo of " + F.emb + " purges rows whose\nfeature windows or labels overlap\nthe test period.\n";
          else s += "\nNo embargo: if your features use\nrolling windows of length w, the last\nw training rows overlap the test set.\nSet embargo ≥ w.\n";
        }
        q("math").textContent = s;
      }
      function status() {
        var F = folds();
        var total = F.folds.reduce(function (a, f) { return a + leakage(f.mask); }, 0);
        q("status").textContent = F.K + " folds  ·  " +
          (total ? total + " training points come from the future — this scheme is invalid for time series"
                 : "chronological order respected in every fold");
      }
      q("scheme").onchange = function () { draw(); panel(); status(); };
      ["k", "t", "e"].forEach(function (id) {
        q(id).oninput = function () { q(id + "v").textContent = this.value; draw(); panel(); status(); };
      });
      return function () { draw(); panel(); status(); };
    }
  };

  /* ═══════════════════════════════════ 21 · STRATEGIES ═════════════════ */
  REG.strategies = {
    title: "Multi-step forecasting — direct, recursive, multi-output",
    blurb: "One-step models are easy. Forecasting twelve steps ahead forces a choice about how to get there, and the three options fail in different ways. Watch recursive predictions being fed back into their own inputs.",
    html:
      '<div class="viz-grid">' +
      '  <div class="viz-stage"><canvas data-c="strat" data-h="410"></canvas>' +
      '    <div class="viz-ctrls">' +
      '      <button class="viz-btn prim" data-el="play">▶ Roll the horizon forward</button>' +
      '      <button class="viz-btn" data-el="reset">↻ Reset</button>' +
      '      <label class="viz-sl"><span>horizon H <b data-el="hv">12</b></span>' +
      '        <input type="range" data-el="h" min="3" max="24" step="1" value="12"></label>' +
      '      <label class="viz-sl"><span>1-step model error <b data-el="ev">0.30</b></span>' +
      '        <input type="range" data-el="e" min="0.05" max="1" step="0.05" value="0.3"></label>' +
      '    </div>' +
      '    <div class="viz-status" data-el="status"></div>' +
      '    <div class="viz-legend"><span><i data-sw="hot"></i>recursive</span><span><i data-sw="acc"></i>direct</span>' +
      '      <span><i data-sw="vio"></i>multi-output</span></div>' +
      '  </div>' +
      '  <div class="viz-panel"><h5>Cost and error by strategy</h5><pre data-el="math"></pre></div>' +
      "</div>",
    math:
      '<p>Three ways to produce \\(\\hat y_{T+1},\\dots,\\hat y_{T+H}\\).</p>' +
      '<p><strong>Recursive.</strong> Fit one model \\(f\\) for one step ahead, then feed its own output back in:</p>' +
      '<p class="formula">\\( \\hat y_{T+1}=f(y_T,\\dots),\\qquad \\hat y_{T+2}=f(\\hat y_{T+1},y_T,\\dots),\\ \\dots \\)</p>' +
      '<p>One model, any horizon, and it uses the data efficiently — this is what ARIMA does. But from step 2 onward the inputs are estimates, so errors compound. If the one-step error has variance \\(\\sigma^2\\) and the model is locally linear with slope \\(\\phi\\) on the most recent lag, the h-step error variance grows like \\(\\sigma^2\\sum_{j<h}\\phi^{2j}\\) — bounded for \\(|\\phi|<1\\), unbounded at \\(\\phi=1\\). A second, subtler problem: the model was trained on clean inputs and is being run on noisy ones, a train/serve mismatch.</p>' +
      '<p><strong>Direct.</strong> Fit a separate model per horizon, each mapping the same features to a different target:</p>' +
      '<p class="formula">\\( \\hat y_{T+h}=f_h\\!\\left(y_T,y_{T-1},\\dots\\right),\\qquad h=1,\\dots,H \\)</p>' +
      '<p>No compounding — each model sees only real data. The costs are \\(H\\) models to train and store, fewer usable rows for large \\(h\\), and no guarantee the resulting path is coherent: \\(f_3\\) knows nothing about what \\(f_2\\) predicted, so the trajectory can zig-zag in ways no plausible series would.</p>' +
      '<p><strong>Multi-output.</strong> One model with \\(H\\) outputs, trained on a joint loss:</p>' +
      '<p class="formula">\\( \\hat{\\mathbf{y}}_{T+1:T+H}=f\\!\\left(y_T,y_{T-1},\\dots\\right)\\in\\mathbb{R}^{H} \\)</p>' +
      '<p>One model, no compounding, and the shared representation can capture dependencies across the horizon — the path stays coherent. This is what DeepAR, N-BEATS and the Temporal Fusion Transformer do, and it is the reason they are built as sequence-to-sequence architectures rather than as one-step predictors. It needs a model class that supports vector output, which rules out vanilla gradient boosting (you would fit \\(H\\) separate boosters, which is just the direct strategy again).</p>' +
      '<div class="viz-table-wrap"><table class="viz-table">' +
      "<thead><tr><th></th><th>Models</th><th>Error compounds</th><th>Coherent path</th><th>Typical use</th></tr></thead><tbody>" +
      "<tr><td>Recursive</td><td>1</td><td>yes</td><td>yes</td><td>ARIMA, short horizons</td></tr>" +
      "<tr><td>Direct</td><td>H</td><td>no</td><td>no</td><td>LightGBM, moderate H</td></tr>" +
      "<tr><td>Multi-output</td><td>1</td><td>no</td><td>yes</td><td>DeepAR, N-BEATS, TFT</td></tr>" +
      "</tbody></table></div>" +
      '<p><strong>In practice</strong> the ranking depends on \\(H\\) and on how much data you have. Short horizons and scarce data favour recursive; long horizons with plenty of rows favour direct or multi-output. Hybrids exist — DirRec fits a model per horizon but lets each use previous predictions as features. Whichever you choose, evaluate it with rolling-origin CV at the horizon you actually care about, not at one step.</p>',

    build: function (root) {
      var o = setup(root.querySelector('[data-c="strat"]'), 410);
      var q = function (n) { return root.querySelector('[data-el="' + n + '"]'); };
      var N = 72, step = -1, playing = false, timer = null;
      var Y = (function () {
        var d = tsSeries({ n: N + 30, seed: 9, trend: 0.10, season: 4.5, noise: 0.7, period: 12, base: 22 });
        return d.y;
      })();

      function paths() {
        var Hh = +q("h").value, e = +q("e").value, cut = N;
        var truth = Y.slice(cut, cut + Hh);
        var rnd = seeded(41);
        function bias() { return (rnd() * 2 - 1) * e; }
        /* recursive: each step's error carries into the next input, so it accumulates */
        var rec = [], carry = 0;
        for (var i = 0; i < Hh; i++) {
          var b = bias();
          carry = 0.82 * carry + b;                 /* AR(1)-style propagation */
          rec.push(truth[i] + carry * (1 + 0.12 * i));
        }
        /* direct: independent model per horizon — error does not compound, but the
           path is not coherent because nothing ties consecutive horizons together */
        var dir = [];
        for (var j = 0; j < Hh; j++) dir.push(truth[j] + bias() * 1.35);
        /* multi-output: joint loss, so errors stay bounded AND the path is smooth */
        var mo = [], prev = 0;
        for (var k = 0; k < Hh; k++) {
          prev = 0.6 * prev + 0.4 * bias();
          mo.push(truth[k] + prev * 1.15);
        }
        return { truth: truth, rec: rec, dir: dir, mo: mo, cut: cut, H: Hh };
      }

      function draw() {
        var P = pal(), Pt = paths();
        o.fit(); clear(o);
        var ctx = o.ctx, W = o.w, H = o.h;
        var M = 46, cw = W - M - 16;
        var top = 32, ch = Math.min(200, H - top - 150);
        var shown = step < 0 ? Pt.H : Math.min(Pt.H, step + 1);
        function cut(a) { return a.slice(0, shown); }

        var hist = Y.slice(Pt.cut - 40, Pt.cut);
        var r = chart(ctx, P, o, { x: M, y: top, w: cw, h: ch },
          [{ v: hist, col: P.dim2, lw: 1.5 },
           { v: cut(Pt.truth), from: 40, col: P.ok, lw: 2 },
           { v: cut(Pt.rec), from: 40, col: P.hot, lw: 1.8, dash: [4, 3] },
           { v: cut(Pt.dir), from: 40, col: P.acc, lw: 1.8, dash: [2, 3] },
           { v: cut(Pt.mo), from: 40, col: P.vio, lw: 1.8, dash: [6, 3] }],
          { title: "history  →  " + Pt.H + "-step forecast", titleCol: P.dim });
        var sx = r.X(40);
        ctx.beginPath(); ctx.moveTo(sx, top); ctx.lineTo(sx, top + ch);
        ctx.strokeStyle = rgba(P.dim2, 0.7); ctx.setLineDash([3, 4]); ctx.lineWidth = 1.3; ctx.stroke();
        ctx.setLineDash([]);
        txt(ctx, "T", sx + 4, top + 10, P.dim2, 10, "left", "700");

        /* absolute error by horizon */
        var eTop = top + ch + 46, eH = H - eTop - 30;
        function errs(a) { return a.map(function (v, i) { return Math.abs(v - Pt.truth[i]); }); }
        var allE = errs(Pt.rec).concat(errs(Pt.dir), errs(Pt.mo));
        chart(ctx, P, o, { x: M, y: eTop, w: cw, h: eH },
          [{ v: cut(errs(Pt.rec)), col: P.hot, lw: 2 },
           { v: cut(errs(Pt.dir)), col: P.acc, lw: 2 },
           { v: cut(errs(Pt.mo)), col: P.vio, lw: 2 }],
          { title: "|error| by horizon — recursive compounds, the others do not", titleCol: P.dim,
            lo: 0, hi: Math.max(0.5, Math.max.apply(null, allE) * 1.15), dp: 2 });
        for (var k = 1; k <= Pt.H; k += Math.max(1, Math.round(Pt.H / 8))) {
          txt(ctx, k, M + ((k - 1) / Math.max(1, Pt.H - 1)) * cw, eTop + eH + 11, P.dim2, 9, "center");
        }
        if (step >= 0) {
          fitText(ctx, "step " + (step + 1) + " of " + Pt.H +
            "  ·  recursive is now feeding its own prediction back in",
            W / 2, H - 10, W - 24, P.hot, 10.5, "center", "600");
        }
      }

      function panel() {
        var Pt = paths(), s = "";
        function rmse(a) {
          return Math.sqrt(mean(a.map(function (v, i) { return Math.pow(v - Pt.truth[i], 2); })));
        }
        s += "horizon H   " + Pt.H + "\n";
        s += "1-step σ    " + (+q("e").value).toFixed(2) + "\n";
        s += "──────────────────────────────────\n";
        s += "              RMSE   models   path\n";
        s += "  recursive  " + rmse(Pt.rec).toFixed(3).padStart(6) + "      1     ok\n";
        s += "  direct     " + rmse(Pt.dir).toFixed(3).padStart(6) + "      " + String(Pt.H).padStart(2) + "     rough\n";
        s += "  multi-out  " + rmse(Pt.mo).toFixed(3).padStart(6) + "      1     smooth\n\n";
        s += "error at each horizon\n";
        s += "   h    rec    dir     mo\n";
        for (var i = 0; i < Pt.H; i += Math.max(1, Math.round(Pt.H / 8))) {
          s += "  " + String(i + 1).padStart(2) + "  " +
            Math.abs(Pt.rec[i] - Pt.truth[i]).toFixed(3).padStart(6) + " " +
            Math.abs(Pt.dir[i] - Pt.truth[i]).toFixed(3).padStart(6) + " " +
            Math.abs(Pt.mo[i] - Pt.truth[i]).toFixed(3).padStart(6) + "\n";
        }
        var e1 = Math.abs(Pt.rec[0] - Pt.truth[0]);
        var eH2 = Math.abs(Pt.rec[Pt.H - 1] - Pt.truth[Pt.H - 1]);
        s += "\nrecursive error growth\n";
        s += "  h=1  " + e1.toFixed(3) + "\n";
        s += "  h=" + Pt.H + " " + eH2.toFixed(3) + "\n";
        s += "  ratio " + (eH2 / Math.max(1e-9, e1)).toFixed(2) + "×\n\n";
        s += "roughness of the forecast path\n";
        function rough(a) {
          var d = diffSeries(a, 1);
          return mean(d.map(Math.abs));
        }
        s += "  recursive  " + rough(Pt.rec).toFixed(3) + "\n";
        s += "  direct     " + rough(Pt.dir).toFixed(3) + "\n";
        s += "  multi-out  " + rough(Pt.mo).toFixed(3) + "\n";
        s += "  truth      " + rough(Pt.truth).toFixed(3) + "\n";
        s += "\n→ direct is jagged: each horizon\n  is a separate model that never\n  sees the others' answers.";
        q("math").textContent = s;
      }
      function status() {
        var Pt = paths();
        q("status").textContent = "H = " + Pt.H + "  ·  direct trains " + Pt.H +
          " models, recursive and multi-output train 1  ·  only recursive compounds its own error";
      }
      function stop() { playing = false; q("play").textContent = "▶ Roll the horizon forward"; if (timer) clearTimeout(timer); }
      function tick() {
        if (!playing) return;
        step++;
        var Pt = paths();
        if (step >= Pt.H) { step = Pt.H - 1; draw(); stop(); return; }
        draw();
        timer = setTimeout(tick, 260);
      }
      q("play").onclick = function () { if (playing) { stop(); return; } playing = true; this.textContent = "⏸ Pause"; step = -1; tick(); };
      q("reset").onclick = function () { stop(); step = -1; draw(); panel(); status(); };
      ["h", "e"].forEach(function (id) {
        q(id).oninput = function () {
          q(id + "v").textContent = id === "e" ? (+this.value).toFixed(2) : this.value;
          stop(); step = -1; draw(); panel(); status();
        };
      });
      return function () { draw(); panel(); status(); };
    }
  };

  /* ═══════════════════════════════════ 22 · TOKENIZATION ═══════════════ */
  REG.tstokens = {
    title: "How a Transformer reads numbers — scaling, patching, quantisation",
    blurb: "A language model consumes discrete tokens. A time series is continuous, unbounded, and on an arbitrary scale. Foundation models bridge that gap in different ways — here are two of them, applied to the same series.",
    html:
      '<div class="viz-grid">' +
      '  <div class="viz-stage"><canvas data-c="tok" data-h="420"></canvas>' +
      '    <div class="viz-ctrls">' +
      '      <label class="viz-sl"><span>approach</span><select data-el="mode">' +
      '        <option value="chronos" selected>Chronos — scale + quantise to tokens</option>' +
      '        <option value="patch">TimesFM / PatchTST — patching</option>' +
      '      </select></label>' +
      '      <label class="viz-sl"><span>vocabulary size <b data-el="bv">32</b></span>' +
      '        <input type="range" data-el="b" min="8" max="128" step="8" value="32"></label>' +
      '      <label class="viz-sl"><span>patch length <b data-el="pv">8</b></span>' +
      '        <input type="range" data-el="p" min="2" max="16" step="2" value="8"></label>' +
      '      <label class="viz-sl"><span>series scale <b data-el="sv">1</b></span>' +
      '        <input type="range" data-el="s" min="0.01" max="3" step="0.01" value="1"></label>' +
      '    </div>' +
      '    <div class="viz-status" data-el="status"></div>' +
      '  </div>' +
      '  <div class="viz-panel"><h5>Tokens</h5><pre data-el="math"></pre></div>' +
      "</div>",
    math:
      '<p>The foundation-model bet is that forecasting, like language, has transferable structure: trend, seasonality, level shifts and mean reversion recur across domains, so a model pretrained on millions of series can forecast one it has never seen. The obstacle is the input. Text arrives as a finite vocabulary; a series is continuous, unbounded, and measured in whatever units someone chose.</p>' +
      '<p><strong>Scaling comes first, always.</strong> One series is in millions, another in fractions. Chronos normalises by the mean absolute value of the context window:</p>' +
      '<p class="formula">\\( \\tilde y_t=\\dfrac{y_t}{s},\\qquad s=\\dfrac{1}{C}\\sum_{i=1}^{C}\\lvert y_i\\rvert \\)</p>' +
      '<p>Move the scale slider — the tokens are unchanged, because scaling happens before quantisation. That invariance is the whole point: it lets one model serve electricity demand and web traffic. The scale is stored and reapplied to the output.</p>' +
      '<p><strong>Chronos: quantise into a vocabulary.</strong> Split the scaled range into \\(B\\) bins and replace each value with its bin index. The series becomes a sentence of token ids, and a standard T5 encoder–decoder — unmodified, just retrained — can be applied. Forecasting becomes next-token prediction, and sampling the output distribution gives probabilistic forecasts for free.</p>' +
      '<p>The cost is resolution. With \\(B\\) bins the quantisation error is bounded by half a bin width:</p>' +
      '<p class="formula">\\( \\lvert \\hat y - y\\rvert \\le \\dfrac{\\text{range}}{2B} \\)</p>' +
      '<p>Drag the vocabulary down to 8 and watch the reconstruction turn into a staircase — that error is a floor no amount of training can go below. Chronos uses 4096 bins.</p>' +
      '<p><strong>TimesFM and PatchTST: patch instead.</strong> Keep the values continuous and group them into non-overlapping patches of length \\(P\\), each projected to a model vector:</p>' +
      '<p class="formula">\\( \\mathbf{z}_i=W\\big[y_{(i-1)P+1},\\dots,y_{iP}\\big]+\\mathbf{b}\\in\\mathbb{R}^{d} \\)</p>' +
      '<p>Two wins. No quantisation error at all. And the sequence the Transformer sees is \\(P\\) times shorter, so the \\(O(n^2)\\) attention cost falls by \\(P^2\\) — a 512-step context with \\(P=16\\) becomes 32 tokens. A patch is also a more meaningful unit than a single timestamp, much as a word carries more than a character (Nie et al., 2023).</p>' +
      '<p><strong>Moirai</strong> adds multi-patch-size projections so one model handles hourly, daily and monthly data, plus any-variate attention for multivariate series.</p>' +
      '<p><strong>Be sceptical, and benchmark.</strong> Zero-shot foundation models are genuinely useful for cold starts, for thousands of series where per-series tuning is impossible, and as a strong first baseline. But published comparisons are frequently against weak baselines, and there is real risk of test-set contamination given how much public time-series data went into pretraining. On a single series with a few years of history and clear seasonality, a well-specified seasonal ARIMA or a tuned LightGBM often still wins — and costs a thousandth as much to run. Benchmark against seasonal naive before believing anything.</p>',

    build: function (root) {
      var o = setup(root.querySelector('[data-c="tok"]'), 420);
      var q = function (n) { return root.querySelector('[data-el="' + n + '"]'); };
      var N = 64;
      var BASE = (function () {
        var d = tsSeries({ n: N, seed: 17, trend: 0.08, season: 5, noise: 0.9, period: 16, base: 20 });
        return d.y;
      })();

      function data() {
        var sc = +q("s").value;
        var y = BASE.map(function (v) { return v * sc; });
        var s = mean(y.map(Math.abs));
        var scaled = y.map(function (v) { return v / s; });
        return { y: y, s: s, scaled: scaled };
      }
      function quantise(scaled, B) {
        var lo = Math.min.apply(null, scaled), hi = Math.max.apply(null, scaled);
        var w = (hi - lo) / B;
        var ids = scaled.map(function (v) {
          return Math.max(0, Math.min(B - 1, Math.floor((v - lo) / Math.max(1e-12, w))));
        });
        var recon = ids.map(function (i) { return lo + (i + 0.5) * w; });
        return { ids: ids, recon: recon, lo: lo, hi: hi, w: w };
      }

      function draw() {
        var P = pal(), D = data();
        o.fit(); clear(o);
        var ctx = o.ctx, W = o.w, H = o.h;
        var M = 52, cw = W - M - 16, mode = q("mode").value || "chronos";
        var rows = 3, gapY = 34, ch = (H - 30 - (rows - 1) * gapY - 30) / rows;

        chart(ctx, P, o, { x: M, y: 26, w: cw, h: ch }, [{ v: D.y, col: P.dim2, lw: 1.6 }],
          { title: "raw series  ·  scale s = mean|y| = " + D.s.toFixed(3), titleCol: P.dim });

        chart(ctx, P, o, { x: M, y: 26 + ch + gapY, w: cw, h: ch },
          [{ v: D.scaled, col: P.acc, lw: 1.6 }],
          { title: "scaled  ỹ = y / s  —  identical whatever the units", titleCol: P.acc, dp: 2 });

        var y3 = 26 + 2 * (ch + gapY);
        if (mode === "chronos") {
          var B = +q("b").value, Q = quantise(D.scaled, B);
          var r = chart(ctx, P, o, { x: M, y: y3, w: cw, h: ch },
            [{ v: D.scaled, col: rgba(P.acc, 0.45), lw: 1.2 },
             { v: Q.recon, col: P.warn, lw: 1.8 }],
            { title: "quantised into " + B + " bins → token ids", titleCol: P.warn, dp: 2 });
          /* bin gridlines */
          ctx.strokeStyle = rgba(P.dim2, 0.18); ctx.lineWidth = 0.5;
          var showBins = Math.min(B, 24);
          for (var b = 0; b <= showBins; b++) {
            var v = Q.lo + (b / showBins) * (Q.hi - Q.lo);
            ctx.beginPath(); ctx.moveTo(M, r.Y(v)); ctx.lineTo(M + cw, r.Y(v)); ctx.stroke();
          }
          /* token strip */
          var stripY = y3 + ch + 12, cwid = cw / N;
          for (var t = 0; t < N; t++) {
            ctx.fillStyle = mix(P.bg, P.vio, Q.ids[t] / Math.max(1, B - 1));
            ctx.fillRect(M + t * cwid, stripY, Math.max(1, cwid - 0.5), 12);
          }
          fitText(ctx, "token ids →", M - 6, stripY + 6, M - 12, P.vio, 9.5, "right", "700");
          var maxErr = Math.max.apply(null, D.scaled.map(function (v, i) { return Math.abs(v - Q.recon[i]); }));
          fitText(ctx, "max quantisation error " + maxErr.toFixed(4) +
            "   ·   bound = range/2B = " + ((Q.hi - Q.lo) / (2 * B)).toFixed(4),
            W / 2, H - 10, W - 24, P.hot, 10.5, "center", "600");
        } else {
          var Pl = +q("p").value, nPatch = Math.floor(N / Pl);
          var r2 = chart(ctx, P, o, { x: M, y: y3, w: cw, h: ch },
            [{ v: D.scaled, col: P.acc, lw: 1.6 }],
            { title: "patched into " + nPatch + " tokens of length " + Pl + " — values stay continuous",
              titleCol: P.vio, dp: 2 });
          for (var pi = 0; pi < nPatch; pi++) {
            var x0 = r2.X(pi * Pl), x1 = r2.X(Math.min(N - 1, (pi + 1) * Pl - 1));
            ctx.fillStyle = rgba(pi % 2 ? P.vio : P.acc, 0.14);
            ctx.fillRect(x0, y3, Math.max(2, x1 - x0), ch);
            ctx.strokeStyle = rgba(P.vio, 0.55); ctx.lineWidth = 1;
            ctx.strokeRect(x0, y3, Math.max(2, x1 - x0), ch);
          }
          var stripY2 = y3 + ch + 12, pw = cw / nPatch;
          for (var pj = 0; pj < nPatch; pj++) {
            ctx.fillStyle = rgba(P.vio, 0.35);
            ctx.fillRect(M + pj * pw, stripY2, Math.max(1, pw - 2), 12);
            if (pw > 22) txt(ctx, pj + 1, M + pj * pw + pw / 2, stripY2 + 6, P.txt, 8.5, "center", "700");
          }
          fitText(ctx, "patch tokens →", M - 6, stripY2 + 6, M - 12, P.vio, 9.5, "right", "700");
          fitText(ctx, "sequence length " + N + " → " + nPatch +
            "   ·   attention cost falls by P² = " + (Pl * Pl) + "×   ·   zero quantisation error",
            W / 2, H - 10, W - 24, P.ok, 10.5, "center", "600");
        }
      }

      function panel() {
        var D = data(), mode = q("mode").value || "chronos", s = "";
        s += "n            " + N + " observations\n";
        s += "scale s      " + D.s.toFixed(4) + "  (mean |y|)\n";
        s += "ỹ = y / s    range " + Math.min.apply(null, D.scaled).toFixed(3) +
          " … " + Math.max.apply(null, D.scaled).toFixed(3) + "\n";
        s += "──────────────────────────────────\n";
        if (mode === "chronos") {
          var B = +q("b").value, Q = quantise(D.scaled, B);
          s += "CHRONOS — quantise to a vocabulary\n\n";
          s += "bins B       " + B + "\n";
          s += "bin width    " + Q.w.toFixed(5) + "\n";
          s += "error bound  range/2B = " + ((Q.hi - Q.lo) / (2 * B)).toFixed(5) + "\n\n";
          s += "  t     ỹ        bin   token\n";
          for (var i = 0; i < 10; i++) {
            s += "  " + String(i + 1).padStart(2) + "  " +
              (D.scaled[i] < 0 ? "" : " ") + D.scaled[i].toFixed(4) + "   " +
              String(Q.ids[i]).padStart(3) + "   " +
              (Q.recon[i] < 0 ? "" : " ") + Q.recon[i].toFixed(4) + "\n";
          }
          s += "  …\n\ntoken sequence\n";
          for (var w0 = 0; w0 < 16; w0 += 8) {
            s += "  " + Q.ids.slice(w0, w0 + 8).join(", ") + (w0 + 8 < 16 ? "," : ", …") + "\n";
          }
          s += "\n";
          var mx = 0;
          D.scaled.forEach(function (v, k) { mx = Math.max(mx, Math.abs(v - Q.recon[k])); });
          s += "max |ỹ - recon| = " + mx.toFixed(5) + "\n";
          s += mx <= (Q.hi - Q.lo) / (2 * B) + 1e-9
            ? "✓ within the half-bin-width bound\n" : "✗ bound violated\n";
          s += "\nforecasting = next-token prediction.\nSampling the output distribution\ngives probabilistic forecasts for\nfree.\n";
        } else {
          var Pl = +q("p").value, nP = Math.floor(N / Pl);
          s += "TIMESFM / PATCHTST — patching\n\n";
          s += "patch length P   " + Pl + "\n";
          s += "patches          " + nP + "\n";
          s += "leftover points  " + (N - nP * Pl) + "\n";
          s += "quantisation err 0 — values stay real\n\n";
          s += "patch 1\n  [" + D.scaled.slice(0, Math.min(Pl, 4)).map(function (v) { return v.toFixed(2); }).join(", ") +
            (Pl > 4 ? ", …" : "") + "]\n";
          s += "  → W·patch + b ∈ ℝᵈ\n\n";
          s += "attention cost\n";
          s += "  per-step tokens : " + N + " → " + (N * N) + " scores\n";
          s += "  patched tokens  : " + nP + " → " + (nP * nP) + " scores\n";
          s += "  reduction       : " + (Pl * Pl) + "×  (= P²)\n\n";
          s += "a patch is a more meaningful unit\nthan a single timestamp — like a\nword versus a character.\n";
        }
        q("math").textContent = s;
      }
      function status() {
        var D = data();
        q("status").textContent = "scale s = " + D.s.toFixed(3) +
          " — move the scale slider and the tokens do not change; that invariance is what lets one model serve every series.";
      }
      q("mode").onchange = function () { draw(); panel(); status(); };
      ["b", "p", "s"].forEach(function (id) {
        q(id).oninput = function () {
          q(id + "v").textContent = id === "s" ? (+this.value).toFixed(2) : this.value;
          draw(); panel(); status();
        };
      });
      return function () { draw(); panel(); status(); };
    }
  };
  /* ══════════════════════════════════════════ PYTORCH 1 · TENSOR SHAPES */
  REG.torchtensor = {
    title: "Tensors and broadcasting — the shape rules, applied",
    blurb: "Nearly every PyTorch error you will hit in your first week is a shape error. Set two shapes and watch the broadcasting rule run right-to-left, dimension by dimension.",
    html:
      '<div class="viz-grid">' +
      '  <div class="viz-stage"><canvas data-c="tt" data-h="280"></canvas>' +
      '    <div class="viz-ctrls" data-el="ctrls"></div>' +
      '    <div class="viz-legend"><span><i data-sw="ok"></i>compatible</span>' +
      '      <span><i data-sw="hot"></i>incompatible</span><span><i data-sw="warn"></i>stretched from 1</span></div>' +
      '  </div>' +
      '  <div class="viz-panel"><h5>What PyTorch does</h5><pre data-el="out"></pre></div>' +
      "</div>",
    math:
      '<p>Two tensors broadcast when, comparing their shapes <strong>from the trailing dimension backwards</strong>, every pair is either equal or contains a 1. Missing leading dimensions count as 1.</p>' +
      '<p class="formula">\\( d_k^{\\text{out}}=\\max\\!\\left(d_k^{A},d_k^{B}\\right) \\quad\\text{provided}\\quad d_k^{A}=d_k^{B}\\ \\ \\text{or}\\ \\ \\min\\!\\left(d_k^{A},d_k^{B}\\right)=1 \\)</p>' +
      '<p>A stretched dimension costs nothing: PyTorch sets that dimension&rsquo;s <em>stride</em> to 0, so the same memory is read repeatedly. No copy is made — which is exactly why an accidental broadcast can silently allocate an \\(N\\times N\\) result instead of raising an error.</p>' +
      '<ul>' +
      '<li><strong>The classic bug.</strong> <code>pred</code> of shape <code>(N,1)</code> minus <code>target</code> of shape <code>(N,)</code> broadcasts to <code>(N,N)</code>. The loss still runs, the number is meaningless, and training silently fails. Fix it with <code>pred.squeeze(-1)</code> or <code>target.unsqueeze(-1)</code>.</li>' +
      '<li><strong>Batched matmul.</strong> <code>torch.matmul</code> broadcasts every dimension except the last two, which follow the matrix rule \\((n\\times k)(k\\times m)\\to(n\\times m)\\).</li>' +
      '<li><strong>view vs reshape.</strong> <code>view</code> needs contiguous memory and never copies; <code>reshape</code> copies when it must. After a <code>transpose</code>, <code>view</code> will raise — use <code>.contiguous().view(...)</code> or just <code>reshape</code>.</li>' +
      '</ul>',
    build: function (root) {
      var o = setup(root.querySelector('[data-c="tt"]'), 280);
      var out = root.querySelector('[data-el="out"]');
      var box = root.querySelector('[data-el="ctrls"]');
      var st = { A: [0, 3, 1, 4], B: [0, 0, 2, 4] };   // 0 = dimension absent
      var OPTS = [0, 1, 2, 3, 4, 5, 8];

      function mkSel(which, i) {
        var l = document.createElement("label");
        l.className = "viz-sl";
        var s = document.createElement("span");
        s.textContent = which + "[" + i + "]";
        var sel = document.createElement("select");
        OPTS.forEach(function (v) {
          var op = document.createElement("option");
          op.value = v; op.textContent = v === 0 ? "—" : v;
          sel.appendChild(op);
        });
        sel.value = st[which][i];
        sel.onchange = function () { st[which][i] = +sel.value; draw(); };
        l.appendChild(s); l.appendChild(sel); box.appendChild(l);
      }
      ["A", "B"].forEach(function (w) { for (var i = 0; i < 4; i++) mkSel(w, i); });

      var presets = document.createElement("div");
      presets.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;margin-top:8px";
      [
        ["(3,1,4) ⊕ (2,4)", [0, 3, 1, 4], [0, 0, 2, 4]],
        ["the (N,1) vs (N,) bug", [0, 0, 5, 1], [0, 0, 0, 5]],
        ["batch + bias", [0, 32, 0, 0], [0, 0, 0, 0]],
        ["image ⊕ per-channel mean", [0, 3, 4, 4], [0, 3, 1, 1]],
        ["incompatible", [0, 0, 3, 4], [0, 0, 2, 4]]
      ].forEach(function (p) {
        var b = document.createElement("button");
        b.className = "viz-btn"; b.textContent = p[0];
        b.onclick = function () {
          st.A = p[1].slice(); st.B = p[2].slice();
          box.querySelectorAll("select").forEach(function (sel, i) {
            sel.value = i < 4 ? st.A[i] : st.B[i - 4];
          });
          draw();
        };
        presets.appendChild(b);
      });
      box.appendChild(presets);

      function shapeOf(a) { return a.filter(function (v) { return v > 0; }); }
      function shapeStr(s) { return s.length ? "(" + s.join(", ") + (s.length === 1 ? "," : "") + ")" : "()"; }

      function broadcast(sa, sb) {
        var n = Math.max(sa.length, sb.length), res = [], rows = [], ok = true;
        for (var k = 0; k < n; k++) {
          var da = sa[sa.length - n + k], db = sb[sb.length - n + k];
          var ea = da === undefined, eb = db === undefined;
          var va = ea ? 1 : da, vb = eb ? 1 : db;
          var good = (va === vb) || va === 1 || vb === 1;
          if (!good) ok = false;
          res.push(good ? Math.max(va, vb) : NaN);
          rows.push({ a: ea ? null : da, b: eb ? null : db, va: va, vb: vb, ok: good,
                      stretchA: good && va === 1 && vb !== 1, stretchB: good && vb === 1 && va !== 1 });
        }
        return { ok: ok, res: res, rows: rows };
      }

      function draw() {
        var P = pal();
        o.fit(); clear(o);
        var ctx = o.ctx, W = o.w, H = o.h;
        var sa = shapeOf(st.A), sb = shapeOf(st.B);
        var R = broadcast(sa, sb);
        var n = R.rows.length;

        txt(ctx, "aligned from the right", W / 2, 20, P.dim, 11.5, "center");

        var cw = Math.min(74, (W - 150) / Math.max(1, n));
        var totalW = cw * n;
        var x0 = W / 2 - totalW / 2 + 26;
        var yA = 68, yB = 128, yR = 208;

        txt(ctx, "A", x0 - 34, yA, P.acc, 13, "right", "700");
        txt(ctx, "B", x0 - 34, yB, P.vio, 13, "right", "700");
        txt(ctx, "out", x0 - 34, yR, P.txt, 13, "right", "700");

        function cell(cx, y, label, col, border, dashed) {
          rr(ctx, cx + 4, y - 17, cw - 8, 34, 8);
          ctx.fillStyle = col; ctx.fill();
          ctx.setLineDash(dashed ? [3, 3] : []);
          ctx.strokeStyle = border; ctx.lineWidth = 1.6; ctx.stroke();
          ctx.setLineDash([]);
          txt(ctx, label, cx + cw / 2, y, P.txt, 13, "center", "700");
        }

        for (var k = 0; k < n; k++) {
          var r = R.rows[k], cx = x0 + k * cw;
          cell(cx, yA, r.a === null ? "1*" : String(r.a), rgba(P.acc, r.a === null ? 0.05 : 0.14), r.a === null ? P.dim2 : P.acc, r.a === null);
          cell(cx, yB, r.b === null ? "1*" : String(r.b), rgba(P.vio, r.b === null ? 0.05 : 0.14), r.b === null ? P.dim2 : P.vio, r.b === null);

          /* verdict between B and out */
          var mark = r.ok ? (r.stretchA || r.stretchB ? "↕" : "=") : "✕";
          var mcol = r.ok ? (r.stretchA || r.stretchB ? P.warn : P.ok) : P.hot;
          txt(ctx, mark, cx + cw / 2, 168, mcol, 16, "center", "700");

          cell(cx, yR, r.ok ? String(R.res[k]) : "?",
               rgba(r.ok ? P.ok : P.hot, 0.14), r.ok ? P.ok : P.hot, false);
        }

        var msg = R.ok
          ? "broadcasts to " + shapeStr(R.res)
          : "RuntimeError — the sizes marked ✕ are neither equal nor 1";
        txt(ctx, msg, W / 2, 253, R.ok ? P.ok : P.hot, 13, "center", "700");
        txt(ctx, "* dimension absent — treated as 1", x0 - 34, 253, P.dim2, 10, "left");

        /* ---- text panel ---- */
        var numelA = sa.reduce(function (a, b) { return a * b; }, 1);
        var numelB = sb.reduce(function (a, b) { return a * b; }, 1);
        var s = "";
        s += "a = torch.randn" + shapeStr(sa) + "\n";
        s += "b = torch.randn" + shapeStr(sb) + "\n";
        s += "c = a + b\n\n";
        s += "a.shape  = " + shapeStr(sa) + "   numel = " + numelA + "\n";
        s += "b.shape  = " + shapeStr(sb) + "   numel = " + numelB + "\n";
        s += "──────────────────────────────\n";
        if (R.ok) {
          var numelC = R.res.reduce(function (a, b) { return a * b; }, 1);
          s += "c.shape  = " + shapeStr(R.res) + "   numel = " + numelC + "\n\n";
          s += "rule check, trailing → leading\n";
          for (var i = R.rows.length - 1; i >= 0; i--) {
            var rr2 = R.rows[i];
            s += "  dim -" + (R.rows.length - i) + ":  " +
                 (rr2.a === null ? "·" : rr2.a) + " vs " + (rr2.b === null ? "·" : rr2.b) + "  →  " + R.res[i] +
                 (rr2.stretchA ? "   (A stretched, stride 0)" : rr2.stretchB ? "   (B stretched, stride 0)" : "") + "\n";
          }
          if (numelC > Math.max(numelA, numelB) * 4) {
            s += "\n⚠ the result is " + Math.round(numelC / Math.max(numelA, numelB)) +
                 "× larger than either input.\n  If you did not intend an outer product,\n  this is the bug.";
          }
        } else {
          s += "\nRuntimeError: The size of tensor a\n";
          var bad = null;
          R.rows.forEach(function (r2, i2) { if (!r2.ok && bad === null) bad = i2; });
          s += "(" + R.rows[bad].va + ") must match the size of\n";
          s += "tensor b (" + R.rows[bad].vb + ") at non-singleton\n";
          s += "dimension " + bad + "\n\n";
          s += "Neither is 1, and they differ — there is\nno way to line the memory up.";
        }
        out.textContent = s;
      }
      return draw;
    }
  };

  /* ═════════════════════════════════════════════ PYTORCH 2 · AUTOGRAD */
  REG.autograd = {
    title: "Autograd — the tape, and how .backward() walks it",
    blurb: "PyTorch records every operation into a graph as you run it, then replays that graph in reverse. Step through both passes on a graph where one input is used twice — the case that makes gradient accumulation visible.",
    html:
      '<div class="viz-grid">' +
      '  <div class="viz-stage"><canvas data-c="ag" data-h="300"></canvas>' +
      '    <div class="viz-ctrls" data-el="ctrls"></div>' +
      '    <div class="viz-status" data-el="status"></div>' +
      '    <div class="viz-legend"><span><i data-sw="acc"></i>forward value</span>' +
      '      <span><i data-sw="neg"></i>backward gradient</span><span><i data-sw="warn"></i>active node</span></div>' +
      '  </div>' +
      '  <div class="viz-panel"><h5>The tape</h5><pre data-el="tape"></pre></div>' +
      "</div>",
    math:
      '<p>The graph is \\(a=xy\\), \\(b=a+x\\), \\(L=b^{2}\\). Because \\(x\\) feeds two edges, the multivariable chain rule sums over both paths:</p>' +
      '<p class="formula">\\( \\dfrac{\\partial L}{\\partial x}=\\underbrace{\\dfrac{\\partial L}{\\partial b}\\dfrac{\\partial b}{\\partial a}\\dfrac{\\partial a}{\\partial x}}_{\\text{through the product}}+\\underbrace{\\dfrac{\\partial L}{\\partial b}\\dfrac{\\partial b}{\\partial x}}_{\\text{the skip edge}}=2b\\,y+2b=2b(y+1) \\)</p>' +
      '<p class="formula">\\( \\dfrac{\\partial L}{\\partial y}=\\dfrac{\\partial L}{\\partial b}\\dfrac{\\partial b}{\\partial a}\\dfrac{\\partial a}{\\partial y}=2bx \\)</p>' +
      '<p>That sum is not a special case — it is what <code>+=</code> in <code>.grad</code> implements. Every leaf accumulates contributions from every path that reaches it, which is why <code>optimizer.zero_grad()</code> exists: without it the next iteration keeps adding to gradients from the last one.</p>' +
      '<ul>' +
      '<li><strong>Define-by-run.</strong> The graph is built by executing Python, so control flow, loops and <code>if</code> statements are all differentiable. Nothing is compiled ahead of time.</li>' +
      '<li><strong>Leaves vs intermediates.</strong> Only tensors with <code>requires_grad=True</code> that you created yourself get a populated <code>.grad</code>. Intermediates (\\(a\\), \\(b\\)) have their gradients computed and discarded — call <code>.retain_grad()</code> to keep one.</li>' +
      '<li><strong>The graph is freed.</strong> After <code>.backward()</code> the buffers are released. A second call raises unless you pass <code>retain_graph=True</code>.</li>' +
      '<li><strong>Detaching.</strong> <code>with torch.no_grad():</code> and <code>.detach()</code> stop the recording — use them for evaluation and for the parameter update itself.</li>' +
      '</ul>',
    build: function (root) {
      var o = setup(root.querySelector('[data-c="ag"]'), 300);
      var tape = root.querySelector('[data-el="tape"]');
      var box = root.querySelector('[data-el="ctrls"]');
      var status = root.querySelector('[data-el="status"]');
      var st = { x: 2, y: 3, step: 0, timer: null };
      var NSTEP = 9;

      function vals() {
        var x = st.x, y = st.y;
        var a = x * y, b = a + x, L = b * b;
        return { x: x, y: y, a: a, b: b, L: L,
                 dL: 1, db: 2 * b, da: 2 * b, dxPath1: 2 * b * y, dxPath2: 2 * b,
                 dx: 2 * b * (y + 1), dy: 2 * b * x };
      }

      function mkSlider(label, key, min, max) {
        var l = document.createElement("label"); l.className = "viz-sl";
        var s = document.createElement("span"); s.textContent = label;
        var bb = document.createElement("b"); bb.textContent = st[key].toFixed(2);
        var i = document.createElement("input");
        i.type = "range"; i.min = min; i.max = max; i.step = 0.25; i.value = st[key];
        i.oninput = function () { st[key] = +i.value; bb.textContent = st[key].toFixed(2); draw(); };
        s.appendChild(bb); l.appendChild(s); l.appendChild(i); box.appendChild(l);
      }
      mkSlider("x", "x", -3, 3);
      mkSlider("y", "y", -3, 3);

      var row = document.createElement("div");
      row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;margin-top:8px";
      function mkBtn(label, cls, fn) {
        var b = document.createElement("button");
        b.className = "viz-btn" + (cls ? " " + cls : ""); b.textContent = label;
        b.onclick = fn; row.appendChild(b); return b;
      }
      var playBtn;
      mkBtn("◀ back", "", function () { stop(); st.step = Math.max(0, st.step - 1); draw(); });
      mkBtn("step ▶", "", function () { stop(); st.step = Math.min(NSTEP, st.step + 1); draw(); });
      playBtn = mkBtn("▶ play both passes", "prim", function () {
        if (st.timer) { stop(); return; }
        if (st.step >= NSTEP) st.step = 0;
        playBtn.textContent = "❚❚ pause";
        st.timer = setInterval(function () {
          st.step++;
          if (st.step >= NSTEP) { st.step = NSTEP; stop(); }
          draw();
        }, 850);
        draw();
      });
      mkBtn("reset", "", function () { stop(); st.step = 0; draw(); });
      box.appendChild(row);
      function stop() { if (st.timer) { clearInterval(st.timer); st.timer = null; } if (playBtn) playBtn.textContent = "▶ play both passes"; }

      var STEPS = [
        "Leaves created with requires_grad=True. .grad is None.",
        "forward: a = x * y  — MulBackward recorded on the tape",
        "forward: b = a + x  — AddBackward recorded; x now has two consumers",
        "forward: L = b ** 2 — PowBackward recorded; L is the scalar root",
        "L.backward() — seed the root with dL/dL = 1",
        "PowBackward: dL/db = 2b",
        "AddBackward: addition copies the gradient to both inputs → dL/da = dL/db, and x receives dL/db",
        "MulBackward: dL/dx += dL/da · y, and dL/dy = dL/da · x",
        "x.grad accumulated both paths. y.grad done. Intermediate grads freed."
      ];

      function draw() {
        var P = pal();
        o.fit(); clear(o);
        var ctx = o.ctx, W = o.w, H = o.h;
        var V = vals(), s = st.step;
        var fwd = function (n) { return s >= n; };

        var nodes = {
          x: { x: 56, y: 78, r: 24, lbl: "x", val: V.x, leaf: true },
          y: { x: 56, y: 218, r: 24, lbl: "y", val: V.y, leaf: true },
          a: { x: W * 0.40, y: 168, r: 26, lbl: "a=x·y", val: V.a, at: 1 },
          b: { x: W * 0.66, y: 112, r: 26, lbl: "b=a+x", val: V.b, at: 2 },
          L: { x: W * 0.90, y: 112, r: 26, lbl: "L=b²", val: V.L, at: 3 }
        };
        var edges = [
          ["x", "a", 1], ["y", "a", 1], ["a", "b", 2], ["x", "b", 2], ["b", "L", 3]
        ];

        /* edges */
        edges.forEach(function (e) {
          var n1 = nodes[e[0]], n2 = nodes[e[1]];
          var live = fwd(e[2]);
          var back = s >= 5 && ((e[2] === 3 && s >= 5) || (e[2] === 2 && s >= 6) || (e[2] === 1 && s >= 7));
          ctx.beginPath(); ctx.moveTo(n1.x + n1.r, n1.y); ctx.lineTo(n2.x - n2.r, n2.y);
          ctx.strokeStyle = back ? P.neg : (live ? P.acc : rgba(P.dim2, 0.35));
          ctx.lineWidth = back ? 2.6 : (live ? 2 : 1.2);
          ctx.setLineDash(back ? [5, 4] : []);
          ctx.stroke(); ctx.setLineDash([]);
          /* arrow head */
          var ang = Math.atan2(n2.y - n1.y, n2.x - n1.x);
          var hx = n2.x - n2.r * Math.cos(ang), hy = n2.y - n2.r * Math.sin(ang);
          var dir = back ? ang + Math.PI : ang;
          var bx = back ? n1.x + n1.r * Math.cos(ang) : hx, by = back ? n1.y + n1.r * Math.sin(ang) : hy;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx - 8 * Math.cos(dir - 0.4), by - 8 * Math.sin(dir - 0.4));
          ctx.lineTo(bx - 8 * Math.cos(dir + 0.4), by - 8 * Math.sin(dir + 0.4));
          ctx.closePath();
          ctx.fillStyle = back ? P.neg : (live ? P.acc : rgba(P.dim2, 0.35));
          ctx.fill();
        });

        /* nodes */
        Object.keys(nodes).forEach(function (k) {
          var n = nodes[k];
          var live = n.leaf || fwd(n.at);
          var active = (!n.leaf && s === n.at) || (s === 0 && n.leaf);
          ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, 7);
          ctx.fillStyle = live ? rgba(P.acc, 0.14) : P.bg; ctx.fill();
          ctx.strokeStyle = active ? P.warn : (live ? P.acc : rgba(P.dim2, 0.5));
          ctx.lineWidth = active ? 3 : 1.8; ctx.stroke();
          fitText(ctx, n.lbl, n.x, n.y - 7, n.r * 2 - 4, P.txt, 11.5, "center", "700");
          fitText(ctx, live ? n.val.toFixed(2) : "?", n.x, n.y + 8, n.r * 2 - 4, live ? P.acc : P.dim2, 12, "center", "700");
        });

        /* gradient callouts */
        function grad(k, val, on, dy) {
          if (!on) return;
          var n = nodes[k];
          var s2 = "∂L/∂" + k + " = " + val.toFixed(2);
          ctx.font = "700 11px 'SFMono-Regular',Consolas,Menlo,monospace";
          var w = ctx.measureText(s2).width + 12;
          rr(ctx, n.x - w / 2, n.y + n.r + (dy || 6), w, 19, 6);
          ctx.fillStyle = rgba(P.neg, 0.16); ctx.fill();
          ctx.strokeStyle = P.neg; ctx.lineWidth = 1.1; ctx.stroke();
          txt(ctx, s2, n.x, n.y + n.r + (dy || 6) + 10, P.neg, 11, "center", "700");
        }
        grad("L", V.dL, s >= 4);
        grad("b", V.db, s >= 5);
        grad("a", V.da, s >= 6);
        grad("y", V.dy, s >= 7);
        if (s >= 7) grad("x", s >= 8 ? V.dx : V.dxPath2, true);
        else if (s === 6) grad("x", V.dxPath2, true);

        /* step ribbon */
        var pw = (W - 40) * (s / NSTEP);
        rr(ctx, 20, H - 14, W - 40, 5, 2.5); ctx.fillStyle = rgba(P.dim2, 0.25); ctx.fill();
        rr(ctx, 20, H - 14, Math.max(3, pw), 5, 2.5);
        ctx.fillStyle = s >= 4 ? P.neg : P.acc; ctx.fill();
        txt(ctx, s <= 3 ? "FORWARD" : "BACKWARD", 20, H - 28, s >= 4 ? P.neg : P.acc, 10.5, "left", "700");
        txt(ctx, "step " + s + " / " + NSTEP, W - 20, H - 28, P.dim, 10.5, "right");

        status.textContent = STEPS[s];

        /* tape panel */
        var t = "";
        t += "x = torch.tensor(" + V.x.toFixed(2) + ", requires_grad=True)\n";
        t += "y = torch.tensor(" + V.y.toFixed(2) + ", requires_grad=True)\n";
        t += "a = x * y" + (s >= 1 ? "     # " + V.a.toFixed(2) + "  grad_fn=<MulBackward0>" : "") + "\n";
        t += "b = a + x" + (s >= 2 ? "     # " + V.b.toFixed(2) + "  grad_fn=<AddBackward0>" : "") + "\n";
        t += "L = b ** 2" + (s >= 3 ? "    # " + V.L.toFixed(2) + "  grad_fn=<PowBackward0>" : "") + "\n";
        t += "L.backward()\n";
        t += "\n─── reverse pass ───────────────\n";
        t += (s >= 4 ? "  dL/dL = 1\n" : "");
        t += (s >= 5 ? "  dL/db = 2·b = 2·" + V.b.toFixed(2) + " = " + V.db.toFixed(2) + "\n" : "");
        t += (s >= 6 ? "  dL/da = dL/db · 1   = " + V.da.toFixed(2) + "\n" +
                       "  x.grad += dL/db · 1 = " + V.dxPath2.toFixed(2) + "   (skip edge)\n" : "");
        t += (s >= 7 ? "  dL/dy = dL/da · x   = " + V.dy.toFixed(2) + "\n" +
                       "  x.grad += dL/da · y = " + V.dxPath1.toFixed(2) + "   (product edge)\n" : "");
        t += "\n─── leaves ─────────────────────\n";
        t += "  x.grad = " + (s >= 8 ? V.dx.toFixed(4) + "   ← 2b(y+1)" : (s >= 6 ? "accumulating…" : "None")) + "\n";
        t += "  y.grad = " + (s >= 7 ? V.dy.toFixed(4) + "   ← 2bx" : "None") + "\n";
        t += "  a.grad = None   (intermediate — freed)\n";
        if (s >= 8) {
          t += "\ncheck against finite differences\n";
          var h = 1e-4;
          function f(x, y) { var a2 = x * y; var b2 = a2 + x; return b2 * b2; }
          var nx = (f(V.x + h, V.y) - f(V.x - h, V.y)) / (2 * h);
          var ny = (f(V.x, V.y + h) - f(V.x, V.y - h)) / (2 * h);
          t += "  numeric dL/dx = " + nx.toFixed(4) + "\n";
          t += "  numeric dL/dy = " + ny.toFixed(4) + "\n";
          t += "  max abs error = " + Math.max(Math.abs(nx - V.dx), Math.abs(ny - V.dy)).toExponential(1);
        }
        tape.textContent = t;
      }
      return draw;
    }
  };

  /* ══════════════════════════════════════════ PYTORCH 3 · nn.Module */
  REG.torchmodule = {
    title: "nn.Module — build a network, read its parameter count",
    blurb: "Add and remove layers and watch the shapes flow, the parameter count change, and the corresponding PyTorch source rewrite itself.",
    html:
      '<div class="viz-grid">' +
      '  <div class="viz-stage"><canvas data-c="tm" data-h="300"></canvas>' +
      '    <div class="viz-ctrls" data-el="ctrls"></div>' +
      '    <div class="viz-stats" data-el="stats"></div>' +
      '  </div>' +
      '  <div class="viz-panel"><h5>Generated module</h5><pre data-el="code"></pre></div>' +
      "</div>",
    math:
      '<p>A <code>Linear</code> layer holds \\(W\\in\\mathbb{R}^{\\text{out}\\times\\text{in}}\\) and \\(\\mathbf b\\in\\mathbb{R}^{\\text{out}}\\), so it contributes</p>' +
      '<p class="formula">\\( \\#\\text{params}= \\text{in}\\times\\text{out}+\\text{out} = \\text{out}\\,(\\text{in}+1) \\)</p>' +
      '<p>Activations, dropout and pooling hold none. That single formula explains why nearly all of a plain MLP&rsquo;s memory sits in its widest layer, and why the first layer of an image MLP is usually the whole model.</p>' +
      '<ul>' +
      '<li><strong>Why subclass <code>nn.Module</code>.</strong> Assigning a submodule or a <code>Parameter</code> to <code>self</code> registers it, which is what makes <code>.parameters()</code>, <code>.to(device)</code>, <code>.state_dict()</code> and <code>.train()/.eval()</code> work recursively. A layer stored in a plain Python list is invisible to all of them — use <code>nn.ModuleList</code>.</li>' +
      '<li><strong>Call the module, not <code>forward</code>.</strong> <code>model(x)</code> runs hooks then <code>forward</code>; <code>model.forward(x)</code> skips them.</li>' +
      '<li><strong>train() vs eval().</strong> Dropout and BatchNorm behave differently in each mode. Forgetting <code>model.eval()</code> at validation time is the most common cause of &ldquo;my val loss is noisy and worse than train.&rdquo;</li>' +
      '<li><strong>Logits, not probabilities.</strong> End the network at a bare <code>Linear</code> and hand its output to <code>CrossEntropyLoss</code>, which applies log-softmax internally in a numerically stable way. Adding your own <code>Softmax</code> first is a real, and quiet, bug.</li>' +
      '</ul>',
    build: function (root) {
      var o = setup(root.querySelector('[data-c="tm"]'), 300);
      var code = root.querySelector('[data-el="code"]');
      var box = root.querySelector('[data-el="ctrls"]');
      var stats = root.querySelector('[data-el="stats"]');
      var st = {
        inDim: 784,
        layers: [
          { t: "Linear", n: 128 }, { t: "ReLU" },
          { t: "Linear", n: 64 }, { t: "ReLU" },
          { t: "Linear", n: 10 }
        ]
      };

      var addRow = document.createElement("div");
      addRow.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;align-items:center";
      function mkBtn(label, cls, fn, parent) {
        var b = document.createElement("button");
        b.className = "viz-btn" + (cls ? " " + cls : ""); b.textContent = label;
        b.onclick = fn; (parent || addRow).appendChild(b); return b;
      }
      var sizeSel = document.createElement("select");
      [16, 32, 64, 128, 256, 512].forEach(function (v) {
        var op = document.createElement("option"); op.value = v; op.textContent = v + " units";
        sizeSel.appendChild(op);
      });
      sizeSel.value = 128;
      sizeSel.style.cssText = "font:inherit;padding:3px 6px";

      mkBtn("+ Linear", "prim", function () {
        st.layers.splice(Math.max(0, st.layers.length - 1), 0, { t: "Linear", n: +sizeSel.value });
        draw();
      });
      addRow.appendChild(sizeSel);
      mkBtn("+ ReLU", "", function () { st.layers.splice(Math.max(0, st.layers.length - 1), 0, { t: "ReLU" }); draw(); });
      mkBtn("+ Dropout", "", function () { st.layers.splice(Math.max(0, st.layers.length - 1), 0, { t: "Dropout", p: 0.2 }); draw(); });
      mkBtn("+ BatchNorm", "", function () { st.layers.splice(Math.max(0, st.layers.length - 1), 0, { t: "BatchNorm1d" }); draw(); });
      mkBtn("− remove", "", function () {
        if (st.layers.length > 1) st.layers.splice(Math.max(0, st.layers.length - 2), 1);
        draw();
      });
      box.appendChild(addRow);

      var presetRow = document.createElement("div");
      presetRow.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;margin-top:8px";
      [
        ["MNIST MLP", 784, [{ t: "Linear", n: 128 }, { t: "ReLU" }, { t: "Linear", n: 64 }, { t: "ReLU" }, { t: "Linear", n: 10 }]],
        ["regularised", 784, [{ t: "Linear", n: 256 }, { t: "BatchNorm1d" }, { t: "ReLU" }, { t: "Dropout", p: 0.3 }, { t: "Linear", n: 10 }]],
        ["tiny tabular", 12, [{ t: "Linear", n: 32 }, { t: "ReLU" }, { t: "Linear", n: 1 }]],
        ["linear only", 784, [{ t: "Linear", n: 10 }]]
      ].forEach(function (p) {
        mkBtn(p[0], "", function () {
          st.inDim = p[1];
          st.layers = JSON.parse(JSON.stringify(p[2]));
          dimSel.value = p[1];
          draw();
        }, presetRow);
      });
      var dimLbl = document.createElement("label");
      dimLbl.className = "viz-sl";
      var dimSpan = document.createElement("span"); dimSpan.textContent = "input dim";
      var dimSel = document.createElement("select");
      [4, 12, 32, 64, 784, 3072].forEach(function (v) {
        var op = document.createElement("option"); op.value = v; op.textContent = v; dimSel.appendChild(op);
      });
      dimSel.value = 784;
      dimSel.onchange = function () { st.inDim = +dimSel.value; draw(); };
      dimLbl.appendChild(dimSpan); dimLbl.appendChild(dimSel);
      presetRow.appendChild(dimLbl);
      box.appendChild(presetRow);

      function resolve() {
        var cur = st.inDim, seq = [], total = 0;
        st.layers.forEach(function (l) {
          var p = 0, outD = cur, name = l.t;
          if (l.t === "Linear") { p = cur * l.n + l.n; outD = l.n; name = "Linear(" + cur + ", " + l.n + ")"; }
          else if (l.t === "BatchNorm1d") { p = 2 * cur; name = "BatchNorm1d(" + cur + ")"; }
          else if (l.t === "Dropout") { name = "Dropout(p=" + l.p + ")"; }
          else name = l.t + "()";
          total += p;
          seq.push({ t: l.t, name: name, inD: cur, outD: outD, params: p });
          cur = outD;
        });
        return { seq: seq, total: total, out: cur };
      }

      function draw() {
        var P = pal();
        o.fit(); clear(o);
        var ctx = o.ctx, W = o.w, H = o.h;
        var R = resolve();
        var items = [{ name: "input", inD: st.inDim, outD: st.inDim, params: 0, t: "input" }].concat(R.seq);
        var n = items.length;
        var top = 34, bottom = H - 34;
        var gap = 6;
        var bh = Math.max(15, Math.min(34, (bottom - top - gap * (n - 1)) / n));
        var bw = Math.min(W - 210, 300);
        var bx = 26;

        txt(ctx, "forward pass — shapes flow downward", bx, 18, P.dim, 11.5, "left");

        var colFor = { Linear: P.acc, ReLU: P.warn, Tanh: P.warn, Dropout: P.vio, BatchNorm1d: P.ok, input: P.dim2 };
        var maxP = Math.max(1, R.seq.reduce(function (a, l) { return Math.max(a, l.params); }, 0));

        items.forEach(function (l, i) {
          var y = top + i * (bh + gap);
          var c = colFor[l.t] || P.dim2;
          rr(ctx, bx, y, bw, bh, 7);
          ctx.fillStyle = rgba(c, l.params ? 0.16 : 0.07); ctx.fill();
          ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.stroke();
          fitText(ctx, l.name, bx + 10, y + bh / 2, bw - 130, P.txt, Math.min(12, bh * 0.5), "left", "700");
          fitText(ctx, "(N, " + l.outD + ")", bx + bw - 10, y + bh / 2, 110, c, Math.min(11.5, bh * 0.48), "right", "700");

          /* parameter bar to the right */
          if (l.params) {
            var barW = (W - bx - bw - 40) * (l.params / maxP);
            rr(ctx, bx + bw + 14, y + bh / 2 - 5, Math.max(2, barW), 10, 3);
            ctx.fillStyle = rgba(c, 0.75); ctx.fill();
            txt(ctx, l.params.toLocaleString(), bx + bw + 20 + Math.max(2, barW), y + bh / 2, P.dim, 10, "left", "700");
          }
          if (i < n - 1) {
            ctx.beginPath();
            ctx.moveTo(bx + 18, y + bh); ctx.lineTo(bx + 18, y + bh + gap);
            ctx.strokeStyle = rgba(P.dim2, 0.7); ctx.lineWidth = 1.4; ctx.stroke();
          }
        });

        txt(ctx, "parameters per layer →", bx + bw + 14, 18, P.dim, 10.5, "left");
        txt(ctx, "total " + R.total.toLocaleString() + " parameters · " +
                 (R.total * 4 / 1048576).toFixed(2) + " MB in float32 · " +
                 (R.total * 4 * 3 / 1048576).toFixed(2) + " MB with Adam state",
            bx, H - 14, P.txt, 11.5, "left", "700");

        /* stats chips */
        var lin = R.seq.filter(function (l) { return l.t === "Linear"; });
        stats.innerHTML =
          '<span class="viz-stat"><span class="k">layers</span><span class="v">' + R.seq.length + "</span></span>" +
          '<span class="viz-stat"><span class="k">Linear</span><span class="v">' + lin.length + "</span></span>" +
          '<span class="viz-stat"><span class="k">params</span><span class="v">' + R.total.toLocaleString() + "</span></span>" +
          '<span class="viz-stat"><span class="k">output</span><span class="v">(N, ' + R.out + ")</span></span>";

        /* code panel */
        var s = "";
        s += "import torch.nn as nn\n\n";
        s += "class Net(nn.Module):\n";
        s += "    def __init__(self):\n";
        s += "        super().__init__()\n";
        s += "        self.net = nn.Sequential(\n";
        R.seq.forEach(function (l) { s += "            nn." + l.name + ",\n"; });
        s += "        )\n\n";
        s += "    def forward(self, x):\n";
        s += "        return self.net(x)\n\n";
        s += "model = Net()\n";
        s += "sum(p.numel() for p in model.parameters())\n";
        s += "# → " + R.total + "\n\n";
        s += "─── shape trace ────────────────\n";
        s += "  input          (N, " + st.inDim + ")\n";
        R.seq.forEach(function (l) {
          var nm = l.name.length > 20 ? l.name.slice(0, 19) + "…" : l.name;
          s += "  " + (nm + "                    ").slice(0, 20) + " (N, " + l.outD + ")\n";
        });
        s += "\n─── parameter budget ───────────\n";
        R.seq.forEach(function (l) {
          if (!l.params) return;
          var pct = R.total ? (100 * l.params / R.total) : 0;
          s += "  " + (l.name + "                    ").slice(0, 20) + " " +
               String(l.params).padStart(9) + "  " + pct.toFixed(1).padStart(5) + "%\n";
        });
        s += "  " + "TOTAL               ".slice(0, 20) + " " + String(R.total).padStart(9) + "\n";
        if (lin.length && lin[0].params / Math.max(1, R.total) > 0.6) {
          s += "\nNote: the first Linear holds " +
               Math.round(100 * lin[0].params / R.total) + "% of all\nparameters. This is why images want\nconvolution, not a dense layer.";
        }
        code.textContent = s;
      }
      return draw;
    }
  };

  /* ══════════════════════════════════════ PYTORCH 4 · THE TRAINING LOOP */
  REG.trainloop = {
    title: "The five-line training loop — and what each line owns",
    blurb: "Every PyTorch training script is the same five statements. Step through them on a real network training in your browser, then switch off zero_grad() and watch accuracy collapse from 93% to a coin flip.",
    html:
      '<div class="viz-grid">' +
      '  <div class="viz-stage"><canvas data-c="tl" data-h="360"></canvas>' +
      '    <div class="viz-ctrls" data-el="ctrls"></div>' +
      '    <div class="viz-stats" data-el="stats"></div>' +
      '    <div class="viz-status" data-el="status"></div>' +
      '  </div>' +
      '  <div class="viz-panel"><h5>Loop state</h5><pre data-el="out"></pre></div>' +
      "</div>",
    math:
      '<p>The loop is a literal transcription of stochastic gradient descent. For a mini-batch \\(\\mathcal B\\):</p>' +
      '<p class="formula">\\( \\mathcal L(\\theta)=\\frac{1}{|\\mathcal B|}\\sum_{i\\in\\mathcal B}\\ell\\!\\left(f_\\theta(\\mathbf x_i),y_i\\right),\\qquad \\theta\\leftarrow\\theta-\\eta\\,\\nabla_\\theta\\mathcal L \\)</p>' +
      '<p>Line by line:</p>' +
      '<ul>' +
      '<li><code>optimizer.zero_grad()</code> — <code>.backward()</code> <em>accumulates</em> into <code>.grad</code>; it never overwrites. Use <code>set_to_none=True</code> to free the buffers as well.</li>' +
      '<li><code>out = model(x)</code> — builds a fresh graph for this batch.</li>' +
      '<li><code>loss = criterion(out, y)</code> — must reduce to a scalar; <code>.backward()</code> on a non-scalar needs an explicit gradient argument.</li>' +
      '<li><code>loss.backward()</code> — reverse-mode traversal; fills <code>.grad</code> on every leaf, then frees the graph.</li>' +
      '<li><code>optimizer.step()</code> — applies the update using <code>.grad</code>, under <code>no_grad</code>. It reads gradients but never computes them; the two are deliberately decoupled, which is what lets you clip, accumulate over several batches, or scale for mixed precision in between.</li>' +
      '</ul>' +
      '<p><strong>Why the missing reset is so destructive.</strong> Without it, step \\(k\\) does not descend along \\(\\nabla\\mathcal L_k\\) but along the running sum</p>' +
      '<p class="formula">\\( \\tilde{\\mathbf g}_k=\\sum_{j\\le k}\\nabla\\mathcal L_j \\)</p>' +
      '<p>Each \\(\\nabla\\mathcal L_j\\) is measured at <em>different parameters</em> on a <em>different batch</em>, so the sum is neither a gradient of anything nor a sensible average. Its norm grows roughly like a random walk while the true gradient shrinks, so the effective step size climbs as the model approaches a minimum — exactly backwards. Above, over 120 random restarts, the same network reaches 93% with the reset and 55–62% without it, while the update norm grows by a factor of 20 to 40. Nothing raises an error; the run is simply worse than it should be.</p>' +
      '<p>Deliberate accumulation — running <code>backward()</code> several times before one <code>step()</code> — is the standard trick for simulating a large batch on a small GPU. It is the same mechanism, and the difference is only that you choose when the reset happens.</p>',
    build: function (root) {
      var o = setup(root.querySelector('[data-c="tl"]'), 360);
      var out = root.querySelector('[data-el="out"]');
      var box = root.querySelector('[data-el="ctrls"]');
      var stats = root.querySelector('[data-el="stats"]');
      var status = root.querySelector('[data-el="status"]');

      var LINES = [
        "for x, y in loader:",
        "    optimizer.zero_grad()",
        "    out  = model(x)",
        "    loss = criterion(out, y)",
        "    loss.backward()",
        "    optimizer.step()"
      ];
      var LINE_NOTE = [
        "Next mini-batch of 16 drawn from the DataLoader — reshuffled every epoch.",
        "Clear .grad on every parameter. Without this the previous gradient is still sitting there.",
        "Forward pass over this batch — a new graph is recorded.",
        "Reduce 16 predictions and targets to one scalar.",
        "Reverse pass — .grad is filled by accumulation, then the graph is freed.",
        "Read .grad, write the parameters. No gradient is computed here."
      ];

      /* ---- a deterministic dataset: four noisy blobs, label = a XOR b ---- */
      var SEED = 20240517;
      function lcg(s) { var x = s >>> 0; return function () { x = (1664525 * x + 1013904223) >>> 0; return x / 4294967296; }; }
      function makeData() {
        var r = lcg(SEED), D = [];
        function nrm() {
          var u = 0, v = 0;
          while (!u) u = r();
          while (!v) v = r();
          return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
        }
        for (var i = 0; i < 192; i++) {
          var a = r() < 0.5 ? 0 : 1, b = r() < 0.5 ? 0 : 1;
          D.push([a + nrm() * 0.26, b + nrm() * 0.26, a ^ b]);
        }
        return D;
      }
      var DATA = makeData(), BS = 16, NB = DATA.length / BS;

      var H = 8;
      var st = { line: 0, step: 0, epoch: 0, bi: 0, lr: 0.5, zero: true, timer: null,
                 hist: [], gnorm: 0, batchLoss: 0, order: [] };
      var net;

      function reshuffle() {
        st.order = DATA.map(function (_, i) { return i; });
        for (var i = st.order.length - 1; i > 0; i--) {
          var j = Math.floor(Math.random() * (i + 1)), t = st.order[i];
          st.order[i] = st.order[j]; st.order[j] = t;
        }
      }
      function init() {
        net = { W1: [], b1: [], W2: [], b2: 0, gW1: [], gb1: [], gW2: [], gb2: 0 };
        for (var j = 0; j < H; j++) {
          net.W1.push([randn() * 0.9, randn() * 0.9]);
          net.b1.push(0); net.W2.push(randn() * 0.9);
          net.gW1.push([0, 0]); net.gb1.push(0); net.gW2.push(0);
        }
        st.step = 0; st.epoch = 0; st.bi = 0; st.line = 0;
        st.hist = []; st.gnorm = 0; st.batchLoss = 0;
        reshuffle();
      }
      function forwardOne(x) {
        var a = [], j;
        for (j = 0; j < H; j++) a.push(Math.tanh(net.W1[j][0] * x[0] + net.W1[j][1] * x[1] + net.b1[j]));
        var z = net.b2;
        for (j = 0; j < H; j++) z += net.W2[j] * a[j];
        return { a: a, z: z, p: sigmoid(z) };
      }
      function batch() {
        var b = [], s = st.bi * BS;
        for (var i = s; i < s + BS; i++) b.push(DATA[st.order[i]]);
        return b;
      }
      function lossOn(set) {
        var L = 0, c = 0;
        set.forEach(function (d) {
          var p = Math.min(1 - 1e-9, Math.max(1e-9, forwardOne(d).p));
          L += -(d[2] * Math.log(p) + (1 - d[2]) * Math.log(1 - p));
          if ((p > 0.5 ? 1 : 0) === d[2]) c++;
        });
        return { loss: L / set.length, acc: c / set.length };
      }
      function zeroGrad() {
        for (var j = 0; j < H; j++) { net.gW1[j] = [0, 0]; net.gb1[j] = 0; net.gW2[j] = 0; }
        net.gb2 = 0;
      }
      function backward() {
        var B = batch();
        B.forEach(function (d) {
          var x = [d[0], d[1]], f = forwardOne(x), dz2 = (f.p - d[2]) / B.length;
          for (var j = 0; j < H; j++) {
            net.gW2[j] += dz2 * f.a[j];
            var dz = dz2 * net.W2[j] * (1 - f.a[j] * f.a[j]);
            net.gW1[j][0] += dz * x[0];
            net.gW1[j][1] += dz * x[1];
            net.gb1[j] += dz;
          }
          net.gb2 += dz2;
        });
        var s = 0;
        for (var j2 = 0; j2 < H; j2++) {
          s += net.gW1[j2][0] * net.gW1[j2][0] + net.gW1[j2][1] * net.gW1[j2][1] +
               net.gb1[j2] * net.gb1[j2] + net.gW2[j2] * net.gW2[j2];
        }
        st.gnorm = Math.sqrt(s + net.gb2 * net.gb2);
      }
      function stepOpt() {
        for (var j = 0; j < H; j++) {
          net.W1[j][0] -= st.lr * net.gW1[j][0];
          net.W1[j][1] -= st.lr * net.gW1[j][1];
          net.b1[j] -= st.lr * net.gb1[j];
          net.W2[j] -= st.lr * net.gW2[j];
        }
        net.b2 -= st.lr * net.gb2;
      }

      function advance() {
        st.line = (st.line + 1) % 6;
        if (st.line === 0) {
          st.bi++;
          if (st.bi >= NB) { st.bi = 0; st.epoch++; reshuffle(); }
        } else if (st.line === 1) { if (st.zero) zeroGrad(); }
        else if (st.line === 3) { st.batchLoss = lossOn(batch()).loss; }
        else if (st.line === 4) { backward(); }
        else if (st.line === 5) {
          stepOpt(); st.step++;
          var e = lossOn(DATA);
          st.hist.push(isFinite(e.loss) ? Math.min(e.loss, 2.5) : 2.5);
          if (st.hist.length > 400) st.hist.shift();
        }
      }
      function runSteps(n) { for (var i = 0; i < n * 6; i++) advance(); }

      function mkBtn(label, cls, fn, parent) {
        var b = document.createElement("button");
        b.className = "viz-btn" + (cls ? " " + cls : ""); b.textContent = label;
        b.onclick = fn; (parent || box).appendChild(b); return b;
      }
      var row = document.createElement("div");
      row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;align-items:center";
      mkBtn("line ▶", "", function () { stop(); advance(); draw(); }, row);
      var playBtn = mkBtn("▶ run", "prim", function () {
        if (st.timer) { stop(); draw(); return; }
        playBtn.textContent = "❚❚ pause";
        st.timer = setInterval(function () { runSteps(1); draw(); }, 90);
      }, row);
      mkBtn("1 epoch", "", function () { stop(); runSteps(NB); draw(); }, row);
      mkBtn("30 epochs", "", function () { stop(); runSteps(NB * 30); draw(); }, row);
      mkBtn("reset", "", function () { stop(); init(); draw(); }, row);
      box.appendChild(row);
      function stop() { if (st.timer) { clearInterval(st.timer); st.timer = null; } playBtn.textContent = "▶ run"; }

      var row2 = document.createElement("div");
      row2.style.cssText = "display:flex;flex-wrap:wrap;gap:14px;align-items:center;margin-top:8px";
      var chk = document.createElement("label");
      chk.className = "viz-chk";
      var ci = document.createElement("input"); ci.type = "checkbox"; ci.checked = true;
      ci.onchange = function () { st.zero = ci.checked; stop(); init(); draw(); };
      chk.appendChild(ci);
      chk.appendChild(document.createTextNode(" call optimizer.zero_grad()"));
      row2.appendChild(chk);
      var lrL = document.createElement("label"); lrL.className = "viz-sl";
      var lrS = document.createElement("span"); lrS.textContent = "lr";
      var lrB = document.createElement("b"); lrB.textContent = st.lr.toFixed(2);
      var lrI = document.createElement("input");
      lrI.type = "range"; lrI.min = 0.05; lrI.max = 1.5; lrI.step = 0.05; lrI.value = st.lr;
      lrI.oninput = function () { st.lr = +lrI.value; lrB.textContent = st.lr.toFixed(2); draw(); };
      lrS.appendChild(lrB); lrL.appendChild(lrS); lrL.appendChild(lrI);
      row2.appendChild(lrL);
      box.appendChild(row2);

      init();

      function draw() {
        var P = pal();
        o.fit(); clear(o);
        var ctx = o.ctx, W = o.w, Hh = o.h;
        var ev = lossOn(DATA);

        /* ---------- left column: the code ---------- */
        var codeW = Math.min(320, W * 0.50);
        var ly = 30, lh = 26;
        txt(ctx, "one iteration", 14, 14, P.dim, 11, "left");
        LINES.forEach(function (L, i) {
          var on = st.line === i, dead = (i === 1 && !st.zero);
          if (on) {
            rr(ctx, 8, ly + i * lh - 12, codeW, 24, 6);
            ctx.fillStyle = rgba(dead ? P.hot : P.acc, 0.18); ctx.fill();
            ctx.strokeStyle = dead ? P.hot : P.acc; ctx.lineWidth = 1.4; ctx.stroke();
          }
          fitText(ctx, (dead ? "#   " + L.trim() : L), 16, ly + i * lh,
                  codeW - 16, dead ? P.hot : (on ? P.txt : P.dim), 12.5, "left", on ? "700" : "400");
        });

        /* gradient-norm bar */
        var gy = ly + 6 * lh + 14;
        txt(ctx, "‖update‖", 14, gy, P.dim, 10.5, "left");
        var gx = 76, gw = codeW - gx - 4;
        rr(ctx, gx, gy - 6, gw, 12, 6); ctx.fillStyle = rgba(P.dim2, 0.2); ctx.fill();
        var frac = Math.min(1, st.gnorm / 1.0);
        rr(ctx, gx, gy - 6, Math.max(3, gw * frac), 12, 6);
        ctx.fillStyle = frac > 0.9 ? P.hot : P.neg; ctx.fill();
        txt(ctx, st.gnorm.toFixed(3), gx + 4, gy, frac > 0.55 ? P.onAcc : P.txt, 10, "left", "700");

        /* the batch, as sixteen ticks */
        var by = gy + 26;
        txt(ctx, "batch " + (st.bi + 1) + "/" + NB + " · epoch " + (st.epoch + 1), 14, by, P.dim, 10.5, "left");
        var B = batch();
        B.forEach(function (d, i) {
          var p = forwardOne(d).p, ok = (p > 0.5 ? 1 : 0) === d[2];
          var bx2 = 14 + i * ((codeW - 20) / BS);
          rr(ctx, bx2, by + 10, (codeW - 20) / BS - 3, 11, 3);
          ctx.fillStyle = st.line >= 2 ? (ok ? rgba(P.ok, 0.75) : rgba(P.hot, 0.75)) : rgba(P.dim2, 0.3);
          ctx.fill();
        });

        /* ---------- right column ---------- */
        var px = codeW + 22, pw = Math.max(60, W - px - 14);

        /* loss curve */
        var py = 26, ph = 122;
        rr(ctx, px, py, pw, ph, 8);
        ctx.strokeStyle = rgba(P.dim2, 0.35); ctx.lineWidth = 1; ctx.stroke();
        txt(ctx, "loss on the full training set", px + 2, 14, P.dim, 10.5, "left");
        var maxL = 0.8;
        st.hist.forEach(function (v) { maxL = Math.max(maxL, v); });
        [0, 0.5, 1].forEach(function (t) {
          var yy = py + ph - t * ph;
          ctx.beginPath(); ctx.moveTo(px, yy); ctx.lineTo(px + pw, yy);
          ctx.strokeStyle = rgba(P.dim2, 0.14); ctx.lineWidth = 1; ctx.stroke();
          txt(ctx, (t * maxL).toFixed(2), px + 3, yy - 7, P.dim2, 9, "left");
        });
        if (st.hist.length > 1) {
          ctx.beginPath();
          st.hist.forEach(function (v, i) {
            var xx = px + (i / Math.max(1, st.hist.length - 1)) * pw;
            var yy = py + ph - (v / maxL) * ph;
            i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy);
          });
          ctx.strokeStyle = st.zero ? P.acc : P.hot; ctx.lineWidth = 2; ctx.stroke();
        } else {
          txt(ctx, "press run", px + pw / 2, py + ph / 2, P.dim2, 11.5, "center");
        }

        /* decision boundary + data */
        var sy = py + ph + 26, sh = Hh - sy - 30, sw = Math.min(pw, sh);
        var sx = px + (pw - sw) / 2;
        txt(ctx, "decision surface", px + 2, sy - 10, P.dim, 10.5, "left");
        var G = 22, lo = -0.9, hi = 1.9;
        for (var gi = 0; gi < G; gi++) {
          for (var gj = 0; gj < G; gj++) {
            var xv = lo + (hi - lo) * (gi + 0.5) / G;
            var yv = lo + (hi - lo) * (gj + 0.5) / G;
            var pv = forwardOne([xv, yv]).p;
            if (!isFinite(pv)) pv = 0.5;
            ctx.fillStyle = mix(P.bg, pv > 0.5 ? P.acc : P.neg, Math.abs(pv - 0.5) * 1.5);
            ctx.fillRect(sx + gi * sw / G, sy + sh - (gj + 1) * sh / G, sw / G + 1, sh / G + 1);
          }
        }
        rr(ctx, sx, sy, sw, sh, 6);
        ctx.strokeStyle = rgba(P.dim2, 0.4); ctx.lineWidth = 1; ctx.stroke();
        DATA.forEach(function (d) {
          var xx = sx + (d[0] - lo) / (hi - lo) * sw;
          var yy = sy + sh - (d[1] - lo) / (hi - lo) * sh;
          if (xx < sx || xx > sx + sw || yy < sy || yy > sy + sh) return;
          ctx.beginPath(); ctx.arc(xx, yy, 2.1, 0, 7);
          ctx.fillStyle = d[2] ? P.acc : P.neg; ctx.fill();
          ctx.strokeStyle = rgba(P.bg, 0.9); ctx.lineWidth = 0.7; ctx.stroke();
        });
        txt(ctx, "step " + st.step + " · loss " + (isFinite(ev.loss) ? ev.loss.toFixed(4) : "nan") +
                 " · acc " + Math.round(ev.acc * 100) + "%",
            px, Hh - 12, st.zero ? P.txt : P.hot, 11, "left", "700");

        stats.innerHTML =
          '<span class="viz-stat"><span class="k">step</span><span class="v">' + st.step + "</span></span>" +
          '<span class="viz-stat"><span class="k">epoch</span><span class="v">' + (st.epoch + 1) + "</span></span>" +
          '<span class="viz-stat"><span class="k">loss</span><span class="v">' + (isFinite(ev.loss) ? ev.loss.toFixed(4) : "nan") + "</span></span>" +
          '<span class="viz-stat"><span class="k">acc</span><span class="v">' + Math.round(ev.acc * 100) + "%</span></span>";
        status.textContent = (st.line === 1 && !st.zero)
          ? "zero_grad() is switched off — .grad from every previous step is still there, and backward() keeps adding to it."
          : LINE_NOTE[st.line];

        /* ---------- text panel ---------- */
        var s = "";
        s += "model     = Net()      # 2 → 8 (tanh) → 1\n";
        s += "criterion = nn.BCEWithLogitsLoss()\n";
        s += "optimizer = optim.SGD(model.parameters(),\n";
        s += "                      lr=" + st.lr.toFixed(2) + ")\n";
        s += "loader    = DataLoader(ds, batch_size=16,\n";
        s += "                       shuffle=True)\n\n";
        s += "192 points · " + NB + " batches per epoch\n";
        s += "labels are XOR of the two coordinates,\nso no linear model can separate them\n\n";
        s += "─── now executing ──────────────\n";
        LINES.forEach(function (L, i) { s += (st.line === i ? " ▸ " : "   ") + L + "\n"; });
        s += "\n─── state after this line ──────\n";
        s += "  epoch           " + (st.epoch + 1) + "\n";
        s += "  batch           " + (st.bi + 1) + " / " + NB + "\n";
        s += "  optimizer steps " + st.step + "\n";
        s += "  batch loss      " + (isFinite(st.batchLoss) ? st.batchLoss.toFixed(6) : "nan") + "\n";
        s += "  full-set loss   " + (isFinite(ev.loss) ? ev.loss.toFixed(6) : "nan") + "\n";
        s += "  accuracy        " + Math.round(ev.acc * 100) + "%\n";
        s += "  ‖update‖        " + st.gnorm.toFixed(6) + "\n";
        s += "  zero_grad()     " + (st.zero ? "called each step" : "SKIPPED ⚠") + "\n\n";
        if (!st.zero) {
          s += "Because .grad is never cleared, step k\n";
          s += "does not follow ∇L_k but the running sum\n";
          s += "   Σ_{j≤k} ∇L_j\n";
          s += "of gradients measured at other parameters\n";
          s += "on other batches. Its norm grows while the\n";
          s += "true gradient shrinks, so the step size\n";
          s += "rises as the model nears a minimum.\n";
          s += "Expect roughly 55% here instead of 93%.\n";
          s += "No error is raised.\n\n";
        } else {
          s += "Run 30 epochs: the loss should fall below\n";
          s += "0.2 and accuracy settle near 93% — the\n";
          s += "label noise puts a ceiling below 100%.\n\n";
        }
        s += "Reference: with the reset, 120 random\nrestarts averaged 92.8% accuracy; without\nit, 58.0% — and the update norm grew from\n≈2.5 to ≈60.\n";
        out.textContent = s;
      }
      return draw;
    }
  };

  /* ------------------------------------------------------------- topics */
  var TOPICS = {
    "neural-networks": {
      label: "Neural networks",
      badge: "Deep Learning · Days 2–3",
      heading: "Neural networks, animated",
      blurb: "A neuron is a dot product, an offset and a squash. Six panels build from that single object up to a network training itself in front of you — with the derivation printed beside every animation.",
      page: "visualize-neural-networks.html",
      modules: [["Day 2 — Neural Networks & Backpropagation", "nn-backprop"],
                ["Day 3 — Training Deep Networks", "training-deep-nets"]],
      ids: ["neuron", "forward", "activations", "loss", "backprop", "trainlab"],
      short: { neuron: "Neuron", forward: "Forward pass", activations: "Activations",
               loss: "Loss", backprop: "Backprop", trainlab: "Training lab" }
    },
    "pytorch": {
      label: "PyTorch",
      badge: "Deep Learning · PyTorch",
      heading: "PyTorch, one mechanism at a time",
      blurb: "Four panels for the framework itself rather than the mathematics: how shapes broadcast, how autograd records and replays a tape, what nn.Module actually registers, and what each of the five lines of the training loop owns. Pair them with the written tutorial.",
      page: "visualize-pytorch.html",
      modules: [["Day 2 — Neural Networks & Backpropagation", "nn-backprop"],
                ["Day 3 — Training Deep Networks", "training-deep-nets"]],
      ids: ["torchtensor", "autograd", "torchmodule", "trainloop"],
      short: { torchtensor: "Tensors & broadcasting", autograd: "Autograd tape",
               torchmodule: "nn.Module", trainloop: "Training loop" }
    },
    "cnns": {
      label: "Convolutional networks",
      badge: "Deep Learning · Day 4",
      heading: "Convolution, seen one window at a time",
      blurb: "Convolution is the same dot product as a neuron, applied at every location with shared weights. Watch a kernel crawl across an image, work out where the shapes go, and see why depth composes edges into structure.",
      page: "visualize-cnns.html",
      modules: [["Day 4 — Convolutional Networks & Computer Vision", "cnns-vision"]],
      ids: ["conv", "convshapes", "pooling", "featuremaps"],
      short: { conv: "Convolution", convshapes: "Shapes & RF", pooling: "Pooling", featuremaps: "Filter bank" }
    },
    "transformers": {
      label: "Sequences & Transformers",
      badge: "Deep Learning · Day 5",
      heading: "Attention, and what it replaced",
      blurb: "An RNN passes information along a chain and the gradient dies on the way. Attention lets every position read every other in one hop. Step through the four stages of scaled dot-product attention with the real matrices.",
      page: "visualize-transformers.html",
      modules: [["Day 5 — Sequence Models: RNNs, Attention & Transformers", "sequences-transformers"]],
      ids: ["rnn", "attention", "multihead", "posenc"],
      short: { rnn: "RNN gradients", attention: "Attention", multihead: "Multi-head", posenc: "Positional encoding" }
    },
    "time-series": {
      label: "Time series",
      badge: "Time Series · Day 7",
      heading: "Decomposition, stationarity and the correlogram",
      blurb: "Before any model there is a diagnostic ritual: split the series into trend, season and remainder; difference until the mean stops drifting; then read the order off the ACF and PACF. Four panels take you through it with a series you build yourself.",
      page: "visualize-time-series.html",
      modules: [["Day 7 — Time Series Foundations & Classical Models", "ts-foundations"]],
      ids: ["decompose", "stationarity", "acfpacf", "forecast"],
      short: { decompose: "Decomposition", stationarity: "Stationarity", acfpacf: "ACF / PACF", forecast: "Forecast + intervals" }
    },
    "forecasting": {
      label: "Forecasting at scale",
      badge: "Time Series · Days 8–9",
      heading: "From a series to a design matrix — and to a foundation model",
      blurb: "Gradient boosting and Transformers do not understand time; they understand rows and tokens. These four panels cover the translation, the only honest way to validate it, the three ways to reach a distant horizon, and how a pretrained model reads numbers at all.",
      page: "visualize-forecasting.html",
      modules: [["Day 8 — Machine Learning & Deep Learning for Forecasting", "ts-ml-dl"],
                ["Day 9 — Foundation Models & Zero-Shot Forecasting", "ts-foundation-models"]],
      ids: ["windowing", "backtest", "strategies", "tstokens"],
      short: { windowing: "Supervised matrix", backtest: "Backtesting", strategies: "Multi-step", tstokens: "Tokenization" }
    }
  };
  var TOPIC_ORDER = ["neural-networks", "pytorch", "cnns", "transformers", "time-series", "forecasting"];

  /* ------------------------------------------------------------- mounting */
  var builders = {};   // id -> ensure()

  function mount(container, ids, opts) {
    if (!container || !ids || !ids.length) return;
    opts = opts || {};
    var wrap = document.createElement("div");
    wrap.className = "viz-set";
    ids.forEach(function (id, i) {
      var V = REG[id];
      if (!V) return;
      var d = document.createElement("details");
      d.className = "lesson viz";
      d.id = id;
      if (opts.openAll || i === 0) d.open = true;
      d.innerHTML =
        '<summary><span class="viz-n">' + (i + 1) + "</span>" + V.title +
        '<span class="caret">▸</span></summary>' +
        '<div class="body viz-body">' +
        '<p class="viz-blurb">' + V.blurb + "</p>" +
        '<div class="viz-mount"></div>' +
        '<div class="viz-math">' + (V.math || "") + "</div>" +
        "</div>";
      wrap.appendChild(d);

      var built = false;
      function ensure() {
        if (built) return;
        built = true;
        var m = d.querySelector(".viz-mount");
        m.innerHTML = V.html;
        var P = pal();
        m.querySelectorAll("[data-sw]").forEach(function (sw) {
          sw.style.background = P[sw.getAttribute("data-sw")] || P.dim;
        });
        var redraw;
        try { redraw = V.build(m); } catch (e) {
          m.innerHTML = '<p class="viz-note">This visualisation failed to load: ' + e.message + "</p>";
          return;
        }
        if (typeof redraw === "function") {
          redraws.push(function () {
            var P2 = pal();
            m.querySelectorAll("[data-sw]").forEach(function (sw) {
              sw.style.background = P2[sw.getAttribute("data-sw")] || P2.dim;
            });
            redraw();
          });
          redraw();
        }
        typeset(d.querySelector(".viz-math"));
      }
      builders[id] = function () { d.open = true; ensure(); };
      d.addEventListener("toggle", function () { if (d.open) { ensure(); setTimeout(redrawAll, 30); } });
      if (opts.openAll || i === 0) setTimeout(ensure, 0);
    });
    container.appendChild(wrap);
    typeset(container);
    if (opts.followHash) followHash();
  }

  /* open + scroll to the panel named in location.hash (visualize.html#backprop) */
  function followHash() {
    var id = (location.hash || "").replace(/^#/, "");
    if (!id || !builders[id]) return;
    builders[id]();
    setTimeout(function () {
      var el = document.getElementById(id);
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "start" });
      redrawAll();
    }, 60);
  }

  function redrawAll() {
    redraws.forEach(function (f) { try { f(); } catch (e) {} });
  }

  /* redraw on resize and on theme flip */
  var rTO = null;
  window.addEventListener("resize", function () {
    clearTimeout(rTO);
    rTO = setTimeout(redrawAll, 160);
  });
  if (window.MutationObserver) {
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        if (muts[i].attributeName === "data-theme") { redrawAll(); break; }
      }
    }).observe(document.documentElement, { attributes: true });
  }

  window.addEventListener("hashchange", followHash);

  window.COURSE_VISUALS = {
    mount: mount,
    redrawAll: redrawAll,
    followHash: followHash,
    ids: function () { return Object.keys(REG); },
    has: function (id) { return !!REG[id]; },
    titleOf: function (id) { return REG[id] ? REG[id].title : null; },
    topics: TOPICS,
    topicOrder: TOPIC_ORDER,
    topic: function (t) { return TOPICS[t] || null; },
    /* which page hosts a given panel id */
    pageFor: function (id) {
      for (var i = 0; i < TOPIC_ORDER.length; i++) {
        var t = TOPICS[TOPIC_ORDER[i]];
        if (t.ids.indexOf(id) > -1) return t.page + "#" + id;
      }
      return null;
    }
  };
})();
