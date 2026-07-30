/* =========================================================================
   projects.js — renders the project ladder.

   State (localStorage "ai-intensive-projects-v1"):
     { <projectId>: { m: [<milestoneIndex>, …], v: { <metricKey>: "0.78" } } }

   `m` drives the checklist and every progress readout; `v` feeds the resume
   bullet generator, which substitutes {key} placeholders live.
   ========================================================================= */
(function(){
  "use strict";

  var STORE   = "ai-intensive-projects-v1";
  var PROJECTS = window.PROJECTS, META = window.PROJECT_META, PATHS = window.PROJECT_PATHS;
  var TRACKS  = window.TRACKS, MODULES = window.COURSE_MODULES;

  var TIER_COLOR = {
    "Foundation": "#64748b",
    "Core":       "#2563eb",
    "Advanced":   "#7c3aed",
    "Flagship":   "#d97706"
  };

  function esc(s){
    return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;")
                    .replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  }
  function load(){ try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch(e){ return {}; } }
  function save(){ localStorage.setItem(STORE, JSON.stringify(state)); }

  var state = load();
  function st(id){
    if(!state[id]) state[id] = { m: [], v: {} };
    if(!state[id].m) state[id].m = [];
    if(!state[id].v) state[id].v = {};
    return state[id];
  }
  function checked(id, i){ return st(id).m.indexOf(i) > -1; }

  function moduleTitle(mid){
    var m = MODULES.filter(function(x){ return x.id === mid; })[0];
    return m ? m.day + " · " + m.title : mid;
  }

  /* ---------------- theme ---------------- */
  document.getElementById("theme-toggle").addEventListener("click", function(){
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    if(dark){ document.documentElement.removeAttribute("data-theme"); localStorage.setItem("ai-intensive-theme","light"); }
    else { document.documentElement.setAttribute("data-theme","dark"); localStorage.setItem("ai-intensive-theme","dark"); }
  });

  /* ---------------- header content ---------------- */
  document.getElementById("pj-tagline").textContent = META.tagline;

  document.getElementById("pj-rules").innerHTML =
    '<h2 class="pj-rules-h">Five rules that make a project resume-grade</h2>' +
    '<div class="pj-rule-grid">' +
    META.rules.map(function(r, i){
      return '<div class="pj-rule"><span class="pj-rule-n">' + (i+1) + '</span>' +
             '<h4>' + esc(r.h) + '</h4><p>' + esc(r.p) + '</p></div>';
    }).join("") + '</div>';

  document.getElementById("pj-paths").innerHTML =
    '<h2 class="pj-rules-h" style="margin-top:34px">Three ways to sequence them</h2>' +
    '<div class="pj-path-grid">' +
    PATHS.map(function(p){
      var steps = p.ids.map(function(id, i){
        var pr = PROJECTS.filter(function(x){ return x.id === id; })[0];
        return '<a href="#' + id + '" class="pj-step">' +
               '<b>' + pr.n + '</b> ' + esc(pr.title.split(":").pop().trim()) + '</a>' +
               (i < p.ids.length - 1 ? '<span class="pj-arrow">→</span>' : '');
      }).join("");
      return '<div class="pj-path"><h4>' + esc(p.name) + '</h4>' +
             '<p class="pj-who">' + esc(p.who) + '</p>' +
             '<div class="pj-steps">' + steps + '</div>' +
             '<p class="pj-note">' + esc(p.note) + '</p></div>';
    }).join("") + '</div>';

  /* ---------------- project cards ---------------- */
  function bulletHtml(p, tpl){
    return tpl.replace(/\{(\w+)\}/g, function(_, k){
      var v = st(p.id).v[k];
      return v ? '<b class="pj-filled">' + esc(v) + '</b>'
               : '<span class="pj-blank" title="Fill in the metric above">' + esc(k) + '</span>';
    });
  }

  function cardHtml(p){
    var tc = TIER_COLOR[p.tier], trk = TRACKS[p.track];
    var doneN = st(p.id).m.length, totalN = p.milestones.length;
    var pct = Math.round(100 * doneN / totalN);

    var prereqs = p.prereq.map(function(mid){
      return '<a class="pj-prereq" href="module.html?id=' + esc(mid) + '">' + esc(moduleTitle(mid)) + '</a>';
    }).join("");

    var milestones = p.milestones.map(function(t, i){
      return '<label class="pj-ms' + (checked(p.id,i) ? ' on' : '') + '">' +
             '<input type="checkbox" data-p="' + esc(p.id) + '" data-i="' + i + '"' +
             (checked(p.id,i) ? ' checked' : '') + '>' +
             '<span class="pj-ms-n">' + (i+1) + '</span>' +
             '<span class="pj-ms-t">' + esc(t) + '</span></label>';
    }).join("");

    var inputs = p.metrics.map(function(m){
      var v = st(p.id).v[m.key] || "";
      return '<label class="pj-metric"><span>' + esc(m.label) + '</span>' +
             '<input type="text" data-p="' + esc(p.id) + '" data-k="' + esc(m.key) + '"' +
             ' placeholder="' + esc(m.ph) + '" value="' + esc(v) + '"></label>';
    }).join("");

    var bullets = p.bullets.map(function(b, i){
      return '<li><span class="pj-bullet-text" id="b-' + esc(p.id) + '-' + i + '">' +
             bulletHtml(p, b) + '</span></li>';
    }).join("");

    var rubric = p.rubric.map(function(r){
      return '<tr><td>' + esc(r.level) + '</td><td>' + esc(r.text) + '</td></tr>';
    }).join("");

    return '' +
    '<div class="pj-card" id="' + esc(p.id) + '" data-tier="' + esc(p.tier) + '"' +
    ' data-hay="' + esc((p.title + " " + p.hook + " " + p.dataset.name + " " + p.tier + " " + trk.label).toLowerCase()) + '">' +
      '<span class="stripe" style="background:' + tc + '"></span>' +

      '<div class="pj-head">' +
        '<div class="pj-head-l">' +
          '<div class="pj-tags">' +
            '<span class="badge" style="background:' + tc + '">' + esc(p.tier) + '</span>' +
            '<span class="badge" style="background:' + trk.color + '">' + esc(trk.label) + '</span>' +
            '<span class="pj-time">' + esc(p.time) + '</span>' +
          '</div>' +
          '<h3><span class="pj-num">' + p.n + '</span>' + esc(p.title) + '</h3>' +
          '<p class="pj-hook">' + esc(p.hook) + '</p>' +
        '</div>' +
        '<div class="pj-head-r">' +
          '<div class="pj-ring"><span id="ring-' + esc(p.id) + '">' + pct + '%</span></div>' +
          '<button class="pj-toggle" data-toggle="' + esc(p.id) + '">Open ▾</button>' +
        '</div>' +
      '</div>' +

      '<div class="pj-edge"><b>What makes this stand out.</b> ' + esc(p.edge) + '</div>' +

      '<div class="pj-body" hidden>' +

        '<div class="pj-sec"><h5>Dataset</h5>' +
          '<div class="pj-ds">' +
            '<a class="pj-ds-name" href="' + esc(p.dataset.url) + '" target="_blank" rel="noopener">' + esc(p.dataset.name) + ' ↗</a>' +
            '<div class="pj-ds-meta">' + esc(p.dataset.size) + ' · <span class="pj-lic">' + esc(p.dataset.license) + '</span></div>' +
            '<p>' + esc(p.dataset.note) + '</p>' +
            '<div class="pj-alt"><b>Alternative:</b> <a href="' + esc(p.alt.url) + '" target="_blank" rel="noopener">' +
              esc(p.alt.name) + ' ↗</a> — ' + esc(p.alt.why) + '</div>' +
          '</div>' +
        '</div>' +

        '<div class="pj-sec"><h5>Prerequisite modules</h5><div class="pj-prereqs">' + prereqs + '</div></div>' +

        '<div class="pj-sec"><h5>Objectives</h5><ul class="pj-obj">' +
          p.objectives.map(function(o){ return '<li>' + esc(o) + '</li>'; }).join("") +
        '</ul></div>' +

        '<div class="pj-sec"><h5>Milestones <span class="pj-count" id="cnt-' + esc(p.id) + '">' +
          doneN + '/' + totalN + '</span></h5>' +
          '<div class="pj-mslist">' + milestones + '</div>' +
        '</div>' +

        '<div class="pj-sec"><h5>Starter code</h5>' +
          '<div class="pj-code"><button class="copy-btn" data-copy="' + esc(p.id) + '">Copy</button>' +
          '<pre id="code-' + esc(p.id) + '">' + esc(p.starter.code) + '</pre></div>' +
        '</div>' +

        '<div class="pj-sec"><h5>Done-ness rubric</h5>' +
          '<table class="rubric"><tbody>' + rubric + '</tbody></table>' +
        '</div>' +

        '<div class="pj-sec pj-resume"><h5>Resume bullets</h5>' +
          '<p class="pj-resume-note">Fill in your real numbers and the bullets below rewrite themselves. Blanks stay highlighted until you do — a bullet without a number is not worth shipping.</p>' +
          '<div class="pj-metrics">' + inputs + '</div>' +
          '<ul class="pj-bullets" id="bl-' + esc(p.id) + '">' + bullets + '</ul>' +
          '<button class="btn ghost pj-copy-bullets" data-bullets="' + esc(p.id) + '">Copy bullets as plain text</button>' +
        '</div>' +

        '<div class="pj-two">' +
          '<div><h5>Stretch goals</h5><ul class="pj-obj">' +
            p.stretch.map(function(s){ return '<li>' + esc(s) + '</li>'; }).join("") + '</ul></div>' +
          '<div><h5>Common ways this goes wrong</h5><ul class="pj-obj pj-bad">' +
            p.pitfalls.map(function(s){ return '<li>' + esc(s) + '</li>'; }).join("") + '</ul></div>' +
        '</div>' +

      '</div>' +
    '</div>';
  }

  document.getElementById("pj-list").innerHTML = PROJECTS.map(cardHtml).join("");

  /* ---------------- progress ---------------- */
  function renderProgress(){
    var done = 0, total = 0, started = 0;
    PROJECTS.forEach(function(p){
      var d = st(p.id).m.length;
      done += d; total += p.milestones.length;
      if(d > 0) started++;
    });
    var pct = total ? Math.round(100*done/total) : 0;
    document.getElementById("pj-pct").textContent = pct;
    document.getElementById("pj-bar").style.width = pct + "%";
    document.getElementById("pj-done").textContent = done;
    document.getElementById("pj-total").textContent = total;
    document.getElementById("pj-started").textContent = started;

    document.getElementById("pj-stats").innerHTML = PROJECTS.map(function(p){
      var d = st(p.id).m.length, n = p.milestones.length;
      var q = n ? Math.round(100*d/n) : 0, c = TIER_COLOR[p.tier];
      return '<div class="track-stat"><span class="dot" style="background:' + c + '"></span>' +
             '<span class="lbl"><a href="#' + esc(p.id) + '" style="color:inherit;text-decoration:none">' +
             p.n + '. ' + esc(p.title.split(":").pop().trim().slice(0,28)) + '</a></span>' +
             '<span class="mini"><i style="width:' + q + '%;background:' + c + '"></i></span>' +
             '<span class="num">' + d + '/' + n + '</span></div>';
    }).join("");
  }
  renderProgress();

  function renderCardProgress(pid){
    var p = PROJECTS.filter(function(x){ return x.id === pid; })[0];
    var d = st(pid).m.length, n = p.milestones.length;
    document.getElementById("cnt-" + pid).textContent = d + "/" + n;
    document.getElementById("ring-" + pid).textContent = Math.round(100*d/n) + "%";
    renderProgress();
  }

  function renderBullets(pid){
    var p = PROJECTS.filter(function(x){ return x.id === pid; })[0];
    p.bullets.forEach(function(b, i){
      document.getElementById("b-" + pid + "-" + i).innerHTML = bulletHtml(p, b);
    });
  }

  /* ---------------- interaction (delegated) ---------------- */
  var list = document.getElementById("pj-list");

  list.addEventListener("change", function(e){
    var t = e.target;
    if(t.matches('input[type=checkbox][data-p]')){
      var pid = t.dataset.p, i = parseInt(t.dataset.i, 10), s = st(pid);
      var at = s.m.indexOf(i);
      if(t.checked && at === -1) s.m.push(i);
      if(!t.checked && at > -1) s.m.splice(at, 1);
      t.closest(".pj-ms").classList.toggle("on", t.checked);
      save(); renderCardProgress(pid);
    }
  });

  list.addEventListener("input", function(e){
    var t = e.target;
    if(t.matches('input[type=text][data-k]')){
      var pid = t.dataset.p;
      var val = t.value.trim();
      if(val) st(pid).v[t.dataset.k] = val; else delete st(pid).v[t.dataset.k];
      save(); renderBullets(pid);
    }
  });

  list.addEventListener("click", function(e){
    var t = e.target;

    var tog = t.closest("[data-toggle]");
    if(tog){
      var card = document.getElementById(tog.dataset.toggle);
      var body = card.querySelector(".pj-body");
      var open = body.hasAttribute("hidden");
      if(open) body.removeAttribute("hidden"); else body.setAttribute("hidden","");
      tog.textContent = open ? "Close ▴" : "Open ▾";
      card.classList.toggle("open", open);
      return;
    }

    var cp = t.closest("[data-copy]");
    if(cp){
      copy(document.getElementById("code-" + cp.dataset.copy).textContent, cp, "Copy");
      return;
    }

    var cb = t.closest("[data-bullets]");
    if(cb){
      var pid = cb.dataset.bullets;
      var txt = Array.prototype.map.call(
        document.querySelectorAll("#bl-" + pid + " .pj-bullet-text"),
        function(el){ return "• " + el.textContent; }
      ).join("\n");
      copy(txt, cb, "Copy bullets as plain text");
      return;
    }
  });

  function copy(text, btn, label){
    var restore = function(ok){
      btn.textContent = ok ? "Copied ✓" : "Press ⌘C";
      setTimeout(function(){ btn.textContent = label; }, 1400);
    };
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(function(){ restore(true); }, function(){ restore(false); });
    } else {
      var ta = document.createElement("textarea");
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); restore(true); } catch(err){ restore(false); }
      document.body.removeChild(ta);
    }
  }

  /* ---------------- filters ---------------- */
  var activeTier = "all", term = "";
  function applyFilters(){
    document.querySelectorAll(".pj-card").forEach(function(el){
      var okT = activeTier === "all" || el.dataset.tier === activeTier;
      var okS = !term || el.dataset.hay.indexOf(term) > -1;
      el.style.display = (okT && okS) ? "" : "none";
    });
  }
  document.querySelectorAll(".filters .chip").forEach(function(chip){
    chip.addEventListener("click", function(){
      document.querySelectorAll(".filters .chip").forEach(function(c){ c.classList.remove("active"); });
      chip.classList.add("active");
      activeTier = chip.dataset.f; applyFilters();
    });
  });
  document.getElementById("pj-search").addEventListener("input", function(e){
    term = e.target.value.toLowerCase().trim(); applyFilters();
  });

  /* open a card when linked to directly (#p4-load-forecasting) */
  function openFromHash(){
    var id = location.hash.slice(1);
    if(!id) return;
    var card = document.getElementById(id);
    if(!card || !card.classList.contains("pj-card")) return;
    var body = card.querySelector(".pj-body");
    if(body.hasAttribute("hidden")){
      body.removeAttribute("hidden");
      card.classList.add("open");
      card.querySelector("[data-toggle]").textContent = "Close ▴";
    }
    card.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  window.addEventListener("hashchange", openFromHash);
  openFromHash();

  /* ---------------- reset ---------------- */
  document.getElementById("reset-projects").addEventListener("click", function(e){
    e.preventDefault();
    if(confirm("Reset all project milestones and saved resume metrics?")){
      localStorage.removeItem(STORE);
      location.reload();
    }
  });
})();
