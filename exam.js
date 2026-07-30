/* =========================================================================
   exam.js — comprehensive final exam across all tracks.
   Samples 25 questions (balanced by track), shuffles options each attempt,
   grades with a per-track breakdown, and records the best score.
   ========================================================================= */
(function(){
  "use strict";
  var BEST_KEY = "ai-intensive-exam-v1";
  var TOTAL = 25, PASS = 0.8, PER_TRACK_MIN = 3;
  var modules = window.COURSE_MODULES, TRACKS = window.TRACKS;
  var root = document.getElementById("exam-root");

  function esc(s){ return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }
  function shuffle(a){ a = a.slice(); for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=a[i];a[i]=a[j];a[j]=t; } return a; }

  // theme toggle
  document.getElementById("theme-toggle").addEventListener("click", function(){
    var dark = document.documentElement.getAttribute("data-theme")==="dark";
    if(dark){ document.documentElement.removeAttribute("data-theme"); localStorage.setItem("ai-intensive-theme","light"); }
    else { document.documentElement.setAttribute("data-theme","dark"); localStorage.setItem("ai-intensive-theme","dark"); }
  });

  // full question pool, tagged by track
  var pool = [];
  modules.forEach(function(m){
    m.quiz.forEach(function(q){
      pool.push({ track: m.track, module: m.title, prompt: q.prompt,
        correct: q.options[q.answer], options: q.options, explanation: q.explanation });
    });
  });

  function buildExam(){
    // balanced sample: PER_TRACK_MIN from each track, then fill to TOTAL
    var byTrack = {};
    pool.forEach(function(q){ (byTrack[q.track] = byTrack[q.track] || []).push(q); });
    var picked = [], usedIdx = new Set();
    Object.keys(byTrack).forEach(function(t){
      shuffle(byTrack[t]).slice(0, PER_TRACK_MIN).forEach(function(q){ picked.push(q); usedIdx.add(q); });
    });
    var rest = shuffle(pool.filter(function(q){ return !usedIdx.has(q); }));
    while(picked.length < TOTAL && rest.length){ picked.push(rest.pop()); }
    picked = shuffle(picked).slice(0, TOTAL);
    // shuffle options per question, remember correct
    return picked.map(function(q){
      var opts = shuffle(q.options);
      return { track:q.track, prompt:q.prompt, explanation:q.explanation,
        options:opts, correctIdx:opts.indexOf(q.correct), chosen:null };
    });
  }

  var exam;
  var answers = {};   // qIndex -> chosen option index

  function render(){
    exam = buildExam(); answers = {};
    var best = null; try { best = JSON.parse(localStorage.getItem(BEST_KEY)); } catch(e){}
    var html = "";
    if (best) html += '<div class="complete-bar"><span class="txt">Best score so far: <b>'+best.pct+'%</b> ('+best.date+')</span></div>';
    html += '<div class="card"><div id="questions">';
    exam.forEach(function(q, i){
      html += '<div class="quiz-q" data-q="'+i+'">'+
        '<p class="q-text"><span class="qnum">Q'+(i+1)+'.</span>'+esc(q.prompt)+
        ' <span class="badge" style="background:'+TRACKS[q.track].color+';font-size:10px;vertical-align:middle">'+TRACKS[q.track].label+'</span></p>'+
        '<div class="options">'+
        q.options.map(function(o, j){ return '<button class="opt" data-q="'+i+'" data-idx="'+j+'">'+esc(o)+'</button>'; }).join("")+
        '</div><p class="explain">'+esc(q.explanation)+'</p></div>';
    });
    html += '</div>'+
      '<div style="display:flex;align-items:center;gap:14px;margin-top:10px;flex-wrap:wrap">'+
      '<button class="btn primary" id="submit">Submit exam</button>'+
      '<span id="answered-count" style="color:var(--muted);font-size:13px"></span></div></div>';
    root.innerHTML = html;

    root.querySelectorAll(".opt").forEach(function(btn){
      btn.addEventListener("click", function(){
        var qi = btn.dataset.q;
        root.querySelectorAll('.opt[data-q="'+qi+'"]').forEach(function(b){ b.style.borderColor=""; b.style.background=""; b.classList.remove("chosen"); });
        btn.style.borderColor = "var(--accent)"; btn.style.background = "rgba(96,165,250,.12)";
        answers[qi] = parseInt(btn.dataset.idx, 10);
        updateCount();
      });
    });
    document.getElementById("submit").addEventListener("click", grade);
    updateCount();
  }

  function updateCount(){
    var n = Object.keys(answers).length;
    document.getElementById("answered-count").textContent = n + " / " + TOTAL + " answered";
  }

  function grade(){
    if (Object.keys(answers).length < TOTAL){
      if(!confirm("You have unanswered questions — submit anyway? Unanswered count as wrong.")) return;
    }
    var correct = 0;
    var trackTotals = {}, trackCorrect = {};
    exam.forEach(function(q, i){
      trackTotals[q.track] = (trackTotals[q.track]||0)+1;
      var chosen = answers[i];
      var qEl = root.querySelector('.quiz-q[data-q="'+i+'"]');
      qEl.querySelectorAll(".opt").forEach(function(b){ b.disabled = true; });
      qEl.querySelector('.opt[data-idx="'+q.correctIdx+'"]').classList.add("correct");
      if (chosen === q.correctIdx){ correct++; trackCorrect[q.track]=(trackCorrect[q.track]||0)+1; }
      else if (chosen !== undefined && chosen !== null){ qEl.querySelector('.opt[data-idx="'+chosen+'"]').classList.add("wrong"); }
      qEl.querySelector(".explain").style.display = "block";
    });
    var pct = Math.round(100*correct/TOTAL);
    var passed = pct >= PASS*100;

    // save best
    var best = null; try { best = JSON.parse(localStorage.getItem(BEST_KEY)); } catch(e){}
    if (!best || pct > best.pct){
      localStorage.setItem(BEST_KEY, JSON.stringify({ pct: pct, date: new Date().toLocaleDateString() }));
    }

    var order = ["foundations","deep-learning","time-series","ai-engineering","capstone","advanced"];
    var breakdown = order.filter(function(t){ return trackTotals[t]; }).map(function(t){
      var c = trackCorrect[t]||0, tt = trackTotals[t];
      return '<div class="track-stat"><span class="dot" style="background:'+TRACKS[t].color+'"></span>'+
        '<span class="lbl">'+TRACKS[t].label+'</span>'+
        '<span class="mini"><i style="width:'+Math.round(100*c/tt)+'%;background:'+TRACKS[t].color+'"></i></span>'+
        '<span class="num">'+c+'/'+tt+'</span></div>';
    }).join("");

    var result = '<div class="card" id="result" style="border-top:4px solid '+(passed?"var(--good)":"var(--bad)")+'">'+
      '<h2 style="border:none;margin-bottom:8px">'+(passed?"✓ Passed":"Keep going")+' — '+pct+'%</h2>'+
      '<p style="color:var(--muted);margin-top:0">You scored '+correct+' out of '+TOTAL+'. '+
      (passed?"Strong, well-rounded understanding across the course.":"Passing is 80%. Review the tracks below where you lost points, then retake — questions and options reshuffle.")+'</p>'+
      '<h3 style="color:var(--text)">By track</h3><div class="track-stats" style="margin-bottom:14px">'+breakdown+'</div>'+
      '<button class="btn primary" id="retake">↻ Retake (new questions)</button></div>';
    root.insertAdjacentHTML("afterbegin", result);
    document.getElementById("retake").addEventListener("click", function(){ render(); window.scrollTo(0,0); });
    document.getElementById("submit").style.display = "none";
    document.getElementById("result").scrollIntoView({ behavior:"smooth" });
  }

  render();
})();
