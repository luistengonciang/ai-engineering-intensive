/* =========================================================================
   flashcards.js — spaced-repetition review built from every quiz question.
   Leitner system: 5 boxes with growing review intervals. Hard cards (Again)
   drop to box 1; known cards (Got it) move up and come back later.
   ========================================================================= */
(function(){
  "use strict";
  var STORE = "ai-intensive-flashcards-v1";
  var modules = window.COURSE_MODULES, TRACKS = window.TRACKS;
  // box -> minimum days before the card is due again (box 1 = immediately)
  var INTERVALS = [0, 0, 1, 3, 7, 16];   // index by box (1..5)
  var DAY = 86400000;

  function esc(s){ return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }
  function load(){ try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch(e){ return {}; } }
  function save(s){ localStorage.setItem(STORE, JSON.stringify(s)); }

  // theme toggle
  document.getElementById("theme-toggle").addEventListener("click", function(){
    var dark = document.documentElement.getAttribute("data-theme")==="dark";
    if(dark){ document.documentElement.removeAttribute("data-theme"); localStorage.setItem("ai-intensive-theme","light"); }
    else { document.documentElement.setAttribute("data-theme","dark"); localStorage.setItem("ai-intensive-theme","dark"); }
  });

  // build the full deck from all quizzes
  var deck = [];
  modules.forEach(function(m){
    m.quiz.forEach(function(q, i){
      deck.push({
        id: m.id + "-" + i,
        track: m.track,
        module: m.title,
        day: m.day,
        q: q.prompt,
        a: q.options[q.answer],
        exp: q.explanation
      });
    });
  });

  var state = load();
  function cardState(id){ return state[id] || { box: 1, last: 0 }; }
  function isDue(id){
    var cs = cardState(id);
    return Date.now() >= cs.last + INTERVALS[cs.box] * DAY;
  }

  var activeTrack = "all";
  function filteredDeck(){ return deck.filter(function(c){ return activeTrack==="all" || c.track===activeTrack; }); }
  function dueCards(){ return filteredDeck().filter(function(c){ return isDue(c.id); }); }

  // filter chips
  var order = ["all"].concat(Object.keys(TRACKS));
  var labels = { all: "All" };
  Object.keys(TRACKS).forEach(function(t){ labels[t] = TRACKS[t].label; });
  document.getElementById("fc-filters").innerHTML = order.map(function(t){
    return '<button class="chip'+(t==="all"?" active":"")+'" data-t="'+t+'">'+esc(labels[t])+'</button>';
  }).join("");
  document.querySelectorAll("#fc-filters .chip").forEach(function(chip){
    chip.addEventListener("click", function(){
      document.querySelectorAll("#fc-filters .chip").forEach(function(c){ c.classList.remove("active"); });
      chip.classList.add("active");
      activeTrack = chip.dataset.t; queue = null; render();
    });
  });

  function renderStats(){
    var fd = filteredDeck();
    var due = fd.filter(function(c){ return isDue(c.id); }).length;
    var mastered = fd.filter(function(c){ return cardState(c.id).box >= 5; }).length;
    var learning = fd.filter(function(c){ var b = cardState(c.id).box; return b > 1 && b < 5; }).length;
    document.getElementById("fc-stats").innerHTML =
      stat(due, "due now") + stat(learning, "learning") + stat(mastered, "mastered") + stat(fd.length, "total");
  }
  function stat(n, l){ return '<div class="fc-stat"><div class="n">'+n+'</div><div class="l">'+l+'</div></div>'; }

  var queue = null, current = null, flipped = false;

  function render(){
    renderStats();
    var area = document.getElementById("fc-area");
    if (queue === null) queue = dueCards().slice();
    if (!current){
      if (queue.length === 0){
        area.innerHTML = '<div class="fc-done"><div class="big">🎉</div>'+
          '<p><b>All caught up.</b> No cards due in this filter right now.</p>'+
          '<p style="font-size:13px">Come back later — mastered cards return on a spaced schedule — or switch tracks above.</p></div>';
        return;
      }
      current = queue.shift(); flipped = false;
    }
    var c = current, color = TRACKS[c.track].color;
    if (!flipped){
      area.innerHTML =
        '<div class="flashcard" id="card">'+
          '<span class="fc-tag" style="background:'+color+'">'+esc(TRACKS[c.track].label)+'</span>'+
          '<div class="fc-side">Question · '+esc(c.day)+'</div>'+
          '<div class="fc-q">'+esc(c.q)+'</div>'+
          '<div class="fc-hint">Tap the card or press <b>Flip</b> to see the answer. '+queue.length+' more queued.</div>'+
        '</div>'+
        '<button class="fc-flip" id="flip">Flip ↻</button>';
      document.getElementById("flip").addEventListener("click", doFlip);
      document.getElementById("card").addEventListener("click", doFlip);
    } else {
      area.innerHTML =
        '<div class="flashcard">'+
          '<span class="fc-tag" style="background:'+color+'">'+esc(TRACKS[c.track].label)+'</span>'+
          '<div class="fc-side">Answer</div>'+
          '<div class="fc-a">✓ '+esc(c.a)+'</div>'+
          '<div class="fc-exp">'+esc(c.exp)+'</div>'+
          '<div class="fc-hint">Box '+cardState(c.id).box+' of 5 · how well did you know it?</div>'+
        '</div>'+
        '<div class="fc-controls">'+
          '<button class="fc-again" id="again">Again</button>'+
          '<button class="fc-good" id="good">Got it</button>'+
        '</div>';
      document.getElementById("again").addEventListener("click", function(){ grade(false); });
      document.getElementById("good").addEventListener("click", function(){ grade(true); });
    }
  }

  function doFlip(){ flipped = true; render(); }

  function grade(correct){
    var cs = cardState(current.id);
    if (correct) cs.box = Math.min(5, cs.box + 1);
    else { cs.box = 1; queue.push(current); }   // missed -> requeue this session
    cs.last = Date.now();
    state[current.id] = cs; save(state);
    current = null; render();
  }

  document.getElementById("reset-cards").addEventListener("click", function(e){
    e.preventDefault();
    if(confirm("Reset flashcard progress? All cards return to box 1.")){
      localStorage.removeItem(STORE); state = {}; queue = null; current = null; render();
    }
  });

  render();
})();
