/* =========================================================================
   pytorch-tutorial.js — table of contents, scrollspy, per-chapter progress
   and copy buttons for the PyTorch tutorial page.

   The chapters themselves are plain HTML in pytorch.html; this file only
   reads <section class="pt-chapter" id="…" data-title="…"> and wires it up.
   Progress is stored in localStorage and is included in the course export.
   ========================================================================= */
(function () {
  "use strict";

  var KEY = "ai-intensive-pytorch-v1";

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

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  var read = load();

  var chapters = [].slice.call(document.querySelectorAll(".pt-chapter"));
  if (!chapters.length) return;

  /* ---------------------------------------------------------------- TOC */
  var tocBox = document.getElementById("pt-toc-links");
  var links = [];
  chapters.forEach(function (sec, i) {
    var numEl = sec.querySelector(".pt-num");
    var a = document.createElement("a");
    a.href = "#" + sec.id;
    a.innerHTML = '<span class="pt-toc-n">' + (numEl ? numEl.textContent : "&bull;") + "</span>" +
                  "<span>" + (sec.getAttribute("data-title") || sec.id) + "</span>";
    tocBox.appendChild(a);
    links.push(a);
  });

  /* ------------------------------------------------- per-chapter "read" */
  var totalEl = document.getElementById("pt-total-n");
  var doneEl = document.getElementById("pt-done-n");
  if (totalEl) totalEl.textContent = chapters.length;

  function refresh() {
    var n = 0;
    chapters.forEach(function (sec, i) {
      var on = !!read[sec.id];
      if (on) n++;
      links[i].classList.toggle("done", on);
      var btn = sec.querySelector(".pt-done");
      if (btn) {
        btn.classList.toggle("is-done", on);
        btn.textContent = on ? "✓ Marked read" : "Mark chapter read";
      }
    });
    if (doneEl) doneEl.textContent = n;
  }

  chapters.forEach(function (sec) {
    var btn = document.createElement("button");
    btn.className = "pt-done";
    btn.type = "button";
    btn.addEventListener("click", function () {
      if (read[sec.id]) delete read[sec.id]; else read[sec.id] = true;
      save(read); refresh();
    });
    sec.appendChild(btn);
  });

  var reset = document.getElementById("pt-reset");
  if (reset) reset.addEventListener("click", function (e) {
    e.preventDefault();
    read = {}; save(read); refresh();
  });

  refresh();

  /* -------------------------------------------------------- copy buttons */
  document.querySelectorAll(".pt-code").forEach(function (box) {
    var pre = box.querySelector("pre");
    if (!pre) return;
    var b = document.createElement("button");
    b.className = "copy-btn";
    b.type = "button";
    b.textContent = "Copy";
    b.addEventListener("click", function () {
      var text = pre.textContent;
      var done = function () {
        b.textContent = "Copied";
        setTimeout(function () { b.textContent = "Copy"; }, 1400);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { fallback(text, done); });
      } else fallback(text, done);
    });
    box.appendChild(b);
  });

  function fallback(text, done) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.cssText = "position:fixed;left:-9999px;top:0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); done(); } catch (e) {}
    document.body.removeChild(ta);
  }

  /* ----------------------------------------------------------- scrollspy */
  function spy() {
    var best = 0;
    chapters.forEach(function (sec, i) {
      if (sec.getBoundingClientRect().top <= 140) best = i;
    });
    links.forEach(function (a, i) { a.classList.toggle("on", i === best); });
  }
  window.addEventListener("scroll", spy, { passive: true });
  window.addEventListener("resize", spy, { passive: true });
  spy();
})();
