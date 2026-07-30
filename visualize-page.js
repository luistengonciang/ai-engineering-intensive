/* =========================================================================
   visualize-page.js — shared bootstrap for the visualiser pages.

   Each page declares which topic it shows:

       <body data-topic="cnns">          → one topic
       <body data-topic="all">           → the hub, every topic grouped

   and provides two empty hooks:

       <div id="viz-head"></div>         → badge, heading, blurb, module links
       <div id="viz-root"></div>         → the panels

   Everything else (panel definitions, maths, drawing) lives in visuals.js.
   ========================================================================= */
(function () {
  "use strict";

  /* ---------- theme toggle (theme itself is pre-applied by the head script) */
  var tt = document.getElementById("theme-toggle");
  if (tt) tt.addEventListener("click", function () {
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    if (dark) {
      document.documentElement.removeAttribute("data-theme");
      localStorage.setItem("ai-intensive-theme", "light");
    } else {
      document.documentElement.setAttribute("data-theme", "dark");
      localStorage.setItem("ai-intensive-theme", "dark");
    }
  });

  var V = window.COURSE_VISUALS;
  var head = document.getElementById("viz-head");
  var root = document.getElementById("viz-root");
  if (!V || !root) {
    if (root) root.innerHTML = '<p style="color:var(--muted)">visuals.js failed to load — check that it sits next to this file.</p>';
    return;
  }

  var topicKey = document.body.getAttribute("data-topic") || "all";
  var isHub = topicKey === "all";
  var order = V.topicOrder;

  /* ---------- topic switcher, shown on every page ---------- */
  function switcher(active) {
    return '<div class="viz-topics">' +
      '<a href="visualize.html"' + (active === "all" ? ' class="on"' : "") + ">All topics</a>" +
      order.map(function (k) {
        var t = V.topic(k);
        return '<a href="' + t.page + '"' + (active === k ? ' class="on"' : "") + ">" + t.label + "</a>";
      }).join("") +
      "</div>";
  }

  /* ---------- header ---------- */
  if (head) {
    var h = "";
    if (isHub) {
      var totalPanels = order.reduce(function (a, k) { return a + V.topic(k).ids.length; }, 0);
      h += '<div class="mod-head">' +
        '<span class="badge" style="background:#2563eb">Deep Learning · Days 2–5</span>' +
        "<h1>Visualize</h1>" +
        '<div class="meta">' + totalPanels + " interactive panels across " + order.length +
        " topics · works offline · nothing is precomputed</div>" +
        '<p class="summary">Every animation here is driven by the equations printed beside it. The numbers moving ' +
        "through each network are the actual products being evaluated in your browser as you watch — not a " +
        "recording, not a mock-up. Open a panel, press play, then read the derivation underneath.</p></div>";
      h += switcher("all");
      h += '<div class="viz-cards">' + order.map(function (k) {
        var t = V.topic(k);
        return '<a class="viz-card" href="' + t.page + '">' +
          '<span class="viz-card-badge">' + t.badge + "</span>" +
          "<h3>" + t.heading + "</h3>" +
          "<p>" + t.blurb + "</p>" +
          '<span class="viz-card-foot">' + t.ids.length + " panels · " +
          t.ids.map(function (id) { return t.short[id]; }).join(" · ") + "</span></a>";
      }).join("") + "</div>";
    } else {
      var t2 = V.topic(topicKey);
      if (!t2) { root.innerHTML = '<p style="color:var(--muted)">Unknown topic “' + topicKey + '”.</p>'; return; }
      h += '<div class="mod-head">' +
        '<span class="badge" style="background:#2563eb">' + t2.badge + "</span>" +
        "<h1>" + t2.heading + "</h1>" +
        '<div class="meta">' + t2.ids.length + " interactive panels · " +
        t2.modules.map(function (m) {
          return '<a href="module.html?id=' + m[1] + '">' + m[0] + "</a>";
        }).join(" · ") + "</div>" +
        '<p class="summary">' + t2.blurb + "</p></div>";
      h += switcher(topicKey);
    }
    head.innerHTML = h;
  }

  /* ---------- jump bar ---------- */
  var groups = isHub ? order : [topicKey];
  var jump = document.createElement("div");
  jump.className = "viz-jump";
  var jumpHtml = "", counter = 0;
  groups.forEach(function (k) {
    var t = V.topic(k);
    if (isHub) jumpHtml += '<span class="viz-jump-lbl">' + t.label + "</span>";
    t.ids.forEach(function (id) {
      if (!V.has(id)) return;
      counter++;
      jumpHtml += '<a href="#' + id + '">' + (isHub ? "" : counter + " · ") + t.short[id] + "</a>";
    });
  });
  jump.innerHTML = jumpHtml;
  root.parentNode.insertBefore(jump, root);

  /* ---------- mount ---------- */
  groups.forEach(function (k, gi) {
    var t = V.topic(k);
    if (isHub) {
      var hdr = document.createElement("div");
      hdr.className = "viz-group-head" + (gi ? " spaced" : "");
      hdr.innerHTML = "<h2>" + t.label + '</h2><span class="viz-group-meta">' + t.badge +
        ' · <a href="' + t.page + '">open on its own page →</a></span>';
      root.appendChild(hdr);
    }
    var box = document.createElement("div");
    root.appendChild(box);
    V.mount(box, t.ids.filter(function (id) { return V.has(id); }), { followHash: false });
  });
  V.followHash();

  /* ---------- scrollspy ---------- */
  var allIds = [];
  groups.forEach(function (k) {
    V.topic(k).ids.forEach(function (id) { if (V.has(id)) allIds.push(id); });
  });
  var links = [].slice.call(jump.querySelectorAll("a"));
  function spy() {
    var best = 0;
    allIds.forEach(function (id, i) {
      var el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= 150) best = i;
    });
    links.forEach(function (a, i) { a.classList.toggle("on", i === best); });
  }
  window.addEventListener("scroll", spy, { passive: true });
  spy();
})();
