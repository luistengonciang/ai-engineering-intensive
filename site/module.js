/* =========================================================================
   module.js — renders a single module and wires up all interactivity:
   lessons, MathJax, code copy, Pyodide playground, quiz, progress tracking.
   ========================================================================= */
(function(){
  "use strict";
  var STORE_KEY = "ai-intensive-progress-v1";
  function loadProgress(){ try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch(e){ return {}; } }
  function saveProgress(p){ localStorage.setItem(STORE_KEY, JSON.stringify(p)); }

  function esc(s){ return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }
  function qs(name){ var m = new RegExp("[?&]"+name+"=([^&]+)").exec(location.search); return m ? decodeURIComponent(m[1]) : null; }

  // theme toggle (theme itself is pre-applied by the head script)
  var tt = document.getElementById("theme-toggle");
  if (tt) tt.addEventListener("click", function(){
    var dark = document.documentElement.getAttribute("data-theme")==="dark";
    if(dark){ document.documentElement.removeAttribute("data-theme"); localStorage.setItem("ai-intensive-theme","light"); }
    else { document.documentElement.setAttribute("data-theme","dark"); localStorage.setItem("ai-intensive-theme","dark"); }
  });

  var modules = window.COURSE_MODULES, TRACKS = window.TRACKS;
  var id = qs("id");
  var idx = modules.findIndex(function(m){ return m.id === id; });
  if (idx === -1) idx = 0;
  var m = modules[idx];
  var color = TRACKS[m.track].color;
  var progress = loadProgress();
  var root = document.getElementById("mod-root");

  document.title = m.day + " — " + m.title;

  /* ---------- build HTML ---------- */
  var html = "";

  // header
  html += '<div class="mod-head">'+
    '<span class="badge" style="background:'+color+'">'+TRACKS[m.track].label+' · '+m.day+'</span>'+
    '<h1>'+esc(m.title)+'</h1>'+
    '<div class="meta">Estimated time: '+esc(m.hours)+' · Module '+(idx+1)+' of '+modules.length+'</div>'+
    '<p class="summary">'+esc(m.summary)+'</p></div>';

  // completion bar
  var done = !!progress[m.id];
  html += '<div class="complete-bar">'+
    '<span class="txt" id="complete-txt">'+(done?'You completed this module. Nice work.':'Work through the lesson, run the code, take the quiz — then mark it done.')+'</span>'+
    '<button class="toggle-done'+(done?' is-done':'')+'" id="toggle-done">'+(done?'✓ Completed':'Mark module complete')+'</button>'+
    '</div>';

  // objectives
  html += '<div class="card"><h2>Learning objectives</h2><ul class="objectives">'+
    m.objectives.map(function(o){ return '<li>'+esc(o)+'</li>'; }).join("")+'</ul></div>';

  // lessons (accordion; first open)
  html += '<div class="card"><h2>Lesson</h2>';
  m.lessons.forEach(function(l, i){
    html += '<details class="lesson"'+(i===0?' open':'')+'>'+
      '<summary>'+esc(l.title)+'<span class="caret">▸</span></summary>'+
      '<div class="body lesson-block">'+l.html+'</div></details>';
  });
  html += '</div>';

  // link out to the interactive visualiser for modules that have one
  if (m.visualize){
    html += '<div class="card viz-cta"><h2>Visualize it</h2>'+
      '<p>The concepts in this module are animated on the <b>Visualize</b> pages — driven by the same '+
      'equations as the lesson, with every number computed live in your browser rather than precomputed.</p>'+
      '<a class="btn primary" href="'+m.visualize+'">Open the visualiser →</a></div>';
  }

  // playground
  if (m.playground){
    var pg = m.playground;
    html += '<div class="card"><h2>Interactive code playground</h2>'+
      '<p style="color:var(--muted);font-size:14px;margin-bottom:6px">Real Python, running in your browser. Edit it, run it, break it — that\'s the point.</p>'+
      '<div class="playground">'+
        '<div class="pg-head"><span class="pg-title"><span class="dots">'+
          '<i style="background:#ff5f56"></i><i style="background:#ffbd2e"></i><i style="background:#27c93f"></i>'+
          '</span>'+esc(pg.title)+'</span></div>'+
        '<div class="pg-desc">'+esc(pg.description)+'</div>'+
        '<textarea class="pg-editor" id="pg-code" spellcheck="false">'+esc(pg.code)+'</textarea>'+
        '<div class="pg-bar">'+
          '<button class="pg-run" id="pg-run">▶ Run</button>'+
          '<button class="pg-reset" id="pg-reset">Reset</button>'+
          '<span class="pg-status" id="pg-status">Python loads on first run (a few seconds)…</span>'+
        '</div>'+
        '<div class="pg-out" id="pg-out">Output will appear here.</div>'+
      '</div></div>';
  }

  // lab
  html += '<div class="card lab"><h2>Hands-on lab</h2>'+
    '<div class="context"><b>Context:</b> '+esc(m.lab.context)+'</div>'+
    '<p><b>'+esc(m.lab.title)+'</b></p><ol>'+
    m.lab.steps.map(function(s){ return '<li>'+esc(s)+'</li>'; }).join("")+'</ol>'+
    '<div class="deliverable"><b>Deliverable:</b> '+esc(m.lab.deliverable)+'</div></div>';

  // assignment + rubric
  html += '<div class="card assignment"><h2>Assignment</h2>'+
    '<p>'+esc(m.assignment.prompt)+'</p>'+
    '<table class="rubric"><tbody>'+
    m.assignment.rubric.map(function(r){ return '<tr><td>'+esc(r[0])+'</td><td>'+esc(r[1])+'</td></tr>'; }).join("")+
    '</tbody></table></div>';

  // quiz
  html += '<div class="card"><h2>Check your understanding</h2><div id="quiz">';
  m.quiz.forEach(function(q, i){
    html += '<div class="quiz-q" data-correct="'+q.answer+'">'+
      '<p class="q-text"><span class="qnum">Q'+(i+1)+'.</span>'+esc(q.prompt)+'</p>'+
      '<div class="options">'+
      q.options.map(function(o, j){ return '<button class="opt" data-idx="'+j+'">'+esc(o)+'</button>'; }).join("")+
      '</div><p class="explain">'+esc(q.explanation)+'</p></div>';
  });
  html += '</div><div class="quiz-score" id="quiz-score"></div></div>';

  // notes panel (saved locally, per module)
  html += '<div class="card"><h2>My notes</h2>'+
    '<p style="color:var(--muted);font-size:13px;margin-bottom:8px">Jot down insights, questions, or code snippets. Saved in this browser and included in your progress export.</p>'+
    '<textarea id="notes" class="notes-area" placeholder="Your notes for this module…"></textarea>'+
    '<div class="notes-status" id="notes-status"></div></div>';

  // resources + sources
  html += '<div class="card resources"><h2>Required reading</h2><ul>'+
    m.readings.map(function(r){ return '<li><a href="'+r[1]+'" target="_blank" rel="noopener">'+esc(r[0])+'</a></li>'; }).join("")+
    '</ul>'+
    '<div class="src-note"><b>Primary sources / further study:</b><ul style="margin-top:8px">'+
    m.sources.map(function(s){ return '<li><a href="'+s[1]+'" target="_blank" rel="noopener">'+esc(s[0])+'</a></li>'; }).join("")+
    '</ul></div></div>';

  // page nav
  var prev = modules[idx-1], next = modules[idx+1];
  html += '<div class="pagenav">'+
    (prev ? '<a class="secondary" href="module.html?id='+prev.id+'"><small>← '+prev.day+'</small>'+esc(prev.title)+'</a>'
          : '<a class="secondary disabled" href="#"><small>Start</small>Beginning of course</a>')+
    (next ? '<a href="module.html?id='+next.id+'"><small>'+next.day+' →</small>'+esc(next.title)+'</a>'
          : '<a class="disabled" href="#"><small>Done</small>End of course 🎉</a>')+
    '</div>';

  root.innerHTML = html;

  /* ---------- MathJax typeset ---------- */
  if (window.MathJax && window.MathJax.typesetPromise){
    window.MathJax.typesetPromise([root]).catch(function(){});
  }

  /* ---------- add copy buttons to <pre> in lessons ---------- */
  root.querySelectorAll(".lesson-block pre").forEach(function(pre){
    var btn = document.createElement("button");
    btn.className = "copy-btn"; btn.textContent = "Copy";
    btn.addEventListener("click", function(){
      var code = pre.querySelector("code") ? pre.querySelector("code").innerText : pre.innerText;
      navigator.clipboard.writeText(code).then(function(){
        btn.textContent = "Copied!"; setTimeout(function(){ btn.textContent = "Copy"; }, 1500);
      });
    });
    pre.appendChild(btn);
  });

  /* ---------- completion toggle ---------- */
  var toggle = document.getElementById("toggle-done");
  var completeTxt = document.getElementById("complete-txt");
  var markTop = document.getElementById("mark-top");
  function refreshDoneUI(){
    var d = !!progress[m.id];
    toggle.classList.toggle("is-done", d);
    toggle.textContent = d ? "✓ Completed" : "Mark module complete";
    completeTxt.textContent = d ? "You completed this module. Nice work." : "Work through the lesson, run the code, take the quiz — then mark it done.";
    markTop.textContent = d ? "✓ Completed" : "";
  }
  toggle.addEventListener("click", function(){
    progress[m.id] = !progress[m.id];
    if(!progress[m.id]) delete progress[m.id];
    saveProgress(progress);
    refreshDoneUI();
  });
  refreshDoneUI();

  /* ---------- notes (localStorage, per module) ---------- */
  (function(){
    var NOTES_KEY = "ai-intensive-notes-v1";
    function loadNotes(){ try { return JSON.parse(localStorage.getItem(NOTES_KEY)) || {}; } catch(e){ return {}; } }
    var area = document.getElementById("notes");
    var status = document.getElementById("notes-status");
    if (!area) return;
    var notes = loadNotes();
    area.value = notes[m.id] || "";
    var t;
    area.addEventListener("input", function(){
      clearTimeout(t);
      status.textContent = "saving…";
      t = setTimeout(function(){
        var all = loadNotes();
        if (area.value.trim()) all[m.id] = area.value; else delete all[m.id];
        localStorage.setItem(NOTES_KEY, JSON.stringify(all));
        status.textContent = "saved ✓";
        setTimeout(function(){ status.textContent = ""; }, 1200);
      }, 500);
    });
  })();

  /* ---------- quiz logic ---------- */
  var answered = 0, correctCount = 0, totalQ = m.quiz.length;
  root.querySelectorAll(".quiz-q").forEach(function(q){
    var correct = parseInt(q.dataset.correct, 10);
    var opts = q.querySelectorAll(".opt");
    opts.forEach(function(btn){
      btn.addEventListener("click", function(){
        if (q.dataset.answered) return;
        q.dataset.answered = "1"; answered++;
        var pick = parseInt(btn.dataset.idx, 10);
        if (pick === correct){ btn.classList.add("correct"); correctCount++; }
        else {
          btn.classList.add("wrong");
          q.querySelector('.opt[data-idx="'+correct+'"]').classList.add("correct");
        }
        opts.forEach(function(b){ b.disabled = true; });
        q.querySelector(".explain").style.display = "block";
        if (answered === totalQ){
          document.getElementById("quiz-score").textContent =
            "Score: "+correctCount+" / "+totalQ + (correctCount===totalQ ? " — perfect! ✓" : "");
        }
      });
    });
  });

  /* ---------- Pyodide playground ---------- */
  (function initPlayground(){
    var runBtn = document.getElementById("pg-run");
    if (!runBtn) return;
    var codeEl = document.getElementById("pg-code");
    var outEl = document.getElementById("pg-out");
    var statusEl = document.getElementById("pg-status");
    var resetBtn = document.getElementById("pg-reset");
    var original = m.playground.code;
    var pyodide = null, loading = false, mplLoaded = false;

    // snippet that harvests any matplotlib figures as base64 PNGs
    var CAPTURE = [
      "import matplotlib.pyplot as _plt, io as _io, base64 as _b64, json as _json",
      "_imgs=[]",
      "for _n in _plt.get_fignums():",
      "    _f=_plt.figure(_n); _buf=_io.BytesIO()",
      "    _f.savefig(_buf, format='png', dpi=92, bbox_inches='tight', facecolor='white')",
      "    _buf.seek(0); _imgs.append(_b64.b64encode(_buf.read()).decode('ascii'))",
      "_plt.close('all')",
      "_json.dumps(_imgs)"
    ].join("\n");

    resetBtn.addEventListener("click", function(){ codeEl.value = original; outEl.textContent = "Output will appear here."; });

    async function ensurePyodide(){
      if (pyodide) return pyodide;
      statusEl.textContent = "Loading Python runtime…";
      pyodide = await loadPyodide();
      statusEl.textContent = "Loading numpy / scipy / scikit-learn…";
      await pyodide.loadPackage(["numpy","scipy","scikit-learn"]);
      statusEl.textContent = "Ready.";
      return pyodide;
    }

    runBtn.addEventListener("click", async function(){
      if (loading) return;
      loading = true; runBtn.disabled = true; runBtn.textContent = "⏳ Running…";
      outEl.innerHTML = "";
      var usesPlot = /matplotlib|pyplot|\bplt\b/.test(codeEl.value);
      try {
        var py = await ensurePyodide();
        if (usesPlot && !mplLoaded){
          statusEl.textContent = "Loading matplotlib…";
          await py.loadPackage("matplotlib");
          await py.runPythonAsync("import matplotlib; matplotlib.use('AGG')");
          mplLoaded = true;
          statusEl.textContent = "Ready.";
        }
        // capture stdout/stderr into a text buffer we control
        var textBuf = "";
        py.setStdout({ batched: function(s){ textBuf += s + "\n"; } });
        py.setStderr({ batched: function(s){ textBuf += s + "\n"; } });
        outEl.innerHTML = "";
        await py.runPythonAsync(codeEl.value);

        // render captured text
        if (textBuf.trim()){
          var pre = document.createElement("span");
          pre.textContent = textBuf;
          outEl.appendChild(pre);
        }
        // render any matplotlib figures beneath the text
        if (usesPlot){
          var b64 = await py.runPythonAsync(CAPTURE);
          var imgs = JSON.parse(b64);
          imgs.forEach(function(src){
            var img = document.createElement("img");
            img.src = "data:image/png;base64," + src;
            img.className = "pg-fig";
            outEl.appendChild(img);
          });
          if (!textBuf.trim() && imgs.length === 0) outEl.textContent = "(ran with no output)";
        } else if (!textBuf.trim()){
          outEl.textContent = "(ran with no output)";
        }
        statusEl.textContent = "Ready.";
      } catch (err){
        var e = document.createElement("span");
        e.className = "err"; e.textContent = String(err.message || err);
        outEl.appendChild(e);
        statusEl.textContent = "Error — check the traceback above.";
      } finally {
        loading = false; runBtn.disabled = false; runBtn.textContent = "▶ Run";
      }
    });
  })();
})();
