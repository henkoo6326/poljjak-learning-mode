(function(){
  function ready(fn){ if(document.readyState!=='loading'){fn();} else {document.addEventListener('DOMContentLoaded',fn);} }
  ready(function(){
    var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target);} });
    }, {threshold:0.12, rootMargin:'0px 0px -8% 0px'}) : null;
    var rev = document.querySelectorAll('.reveal');
    if(io){ rev.forEach(function(el){ io.observe(el); }); } else { rev.forEach(function(el){ el.classList.add('in'); }); }
    var nav = document.querySelector('.nav');
    function onScroll(){ if(nav) nav.classList.toggle('nav-scrolled', window.scrollY > 8); }
    onScroll(); window.addEventListener('scroll', onScroll, {passive:true});
    var tog = document.querySelector('.nav-toggle');
    var menu = document.querySelector('.nav-links');
    if(tog && menu){
      tog.addEventListener('click', function(){ var open = menu.classList.toggle('open'); tog.setAttribute('aria-expanded', open ? 'true' : 'false'); });
      menu.querySelectorAll('a').forEach(function(a){ a.addEventListener('click', function(){ menu.classList.remove('open'); tog.setAttribute('aria-expanded','false'); }); });
    }
  });
})();

/* ===== prototype ===== */

(function(){
  "use strict";

  function init(){
    var root = document.getElementById("demo");
    if(!root || root.dataset.demoInit === "1") return;
    root.dataset.demoInit = "1";

    var canvas = root.querySelector(".demo-canvas");
    if(!canvas) return;
    var ctx = canvas.getContext("2d");
    if(!ctx) return;

    // ---- state ----
    var state = {
      drawing:false,
      hasStroke:false,
      lastX:0, lastY:0,
      dpr: Math.max(1, Math.min(window.devicePixelRatio || 1, 3)),
      imgData:null,
      question:"네 친구는 왜 여기 왔을까?",
      lensTag:"왜?의 렌즈",
      picked:null,
      cardTimer:null
    };

    var hint = root.querySelector("[data-hint]");

    function getVarColor(name, fallback){
      try{
        var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
        return v || fallback;
      }catch(e){ return fallback; }
    }

    function setStrokeStyle(){
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = 7;
      ctx.strokeStyle = getVarColor("--ink", "#171717");
    }

    // ---- canvas sizing (DPR aware, preserves art) ----
    function sizeCanvas(preserve){
      var prev = null;
      if(preserve && state.hasStroke){
        try{ prev = canvas.toDataURL("image/png"); }catch(e){ prev = null; }
      }
      var rect = canvas.getBoundingClientRect();
      var w = Math.max(1, Math.round(rect.width));
      var h = Math.max(1, Math.round(rect.height));
      state.dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 3));
      canvas.width = Math.round(w * state.dpr);
      canvas.height = Math.round(h * state.dpr);
      ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      setStrokeStyle();
      if(prev){
        var im = new Image();
        im.onload = function(){ ctx.drawImage(im, 0, 0, w, h); };
        im.src = prev;
      }
    }

    function cssSize(){
      var rect = canvas.getBoundingClientRect();
      return { w: rect.width, h: rect.height, rect: rect };
    }

    function pointerPos(ev){
      var rect = canvas.getBoundingClientRect();
      return { x: (ev.clientX - rect.left), y: (ev.clientY - rect.top) };
    }

    function markDrawn(){
      if(!state.hasStroke){
        state.hasStroke = true;
        if(hint) hint.classList.add("is-hidden");
      }
    }

    // ---- free drawing ----
    function onDown(ev){
      ev.preventDefault();
      state.drawing = true;
      var p = pointerPos(ev);
      state.lastX = p.x; state.lastY = p.y;
      markDrawn();
      setStrokeStyle();
      ctx.beginPath();
      ctx.arc(p.x, p.y, ctx.lineWidth/2, 0, Math.PI*2);
      ctx.fillStyle = ctx.strokeStyle;
      ctx.fill();
      if(canvas.setPointerCapture && ev.pointerId != null){
        try{ canvas.setPointerCapture(ev.pointerId); }catch(e){}
      }
    }
    function onMove(ev){
      if(!state.drawing) return;
      ev.preventDefault();
      var p = pointerPos(ev);
      ctx.beginPath();
      ctx.moveTo(state.lastX, state.lastY);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      state.lastX = p.x; state.lastY = p.y;
    }
    function onUp(ev){
      if(!state.drawing) return;
      state.drawing = false;
      if(ev && canvas.releasePointerCapture && ev.pointerId != null){
        try{ canvas.releasePointerCapture(ev.pointerId); }catch(e){}
      }
    }

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    // ---- clear ----
    function clearCanvas(){
      ctx.save();
      ctx.setTransform(1,0,0,1,0,0);
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.restore();
      ctx.setTransform(state.dpr,0,0,state.dpr,0,0);
      setStrokeStyle();
      state.hasStroke = false;
      if(hint) hint.classList.remove("is-hidden");
    }

    function drawStar(cx, cy, spikes, outer, inner){
      var rot = Math.PI/2*3;
      var step = Math.PI/spikes;
      ctx.beginPath();
      ctx.moveTo(cx, cy - outer);
      for(var i=0;i<spikes;i++){
        var x = cx + Math.cos(rot)*outer;
        var y = cy + Math.sin(rot)*outer;
        ctx.lineTo(x,y); rot += step;
        x = cx + Math.cos(rot)*inner;
        y = cy + Math.sin(rot)*inner;
        ctx.lineTo(x,y); rot += step;
      }
      ctx.lineTo(cx, cy - outer);
      ctx.closePath();
    }

    // ---- preset drawings ----
    function drawPreset(kind){
      clearCanvas();
      markDrawn();
      var s = cssSize();
      var w = s.w, h = s.h;
      var brand = getVarColor("--brand", "#FF6B3D");
      var ink = getVarColor("--ink", "#171717");
      ctx.save();
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = ink;

      var cx = w/2, cy = h/2, u = Math.min(w,h);

      if(kind === "dragon"){
        ctx.beginPath();
        ctx.moveTo(cx - u*0.32, cy + u*0.06);
        ctx.bezierCurveTo(cx - u*0.15, cy - u*0.22, cx + u*0.10, cy + u*0.22, cx + u*0.30, cy - u*0.10);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx + u*0.32, cy - u*0.12, u*0.11, 0, Math.PI*2);
        ctx.stroke();
        ctx.beginPath();
        ctx.fillStyle = ink;
        ctx.arc(cx + u*0.35, cy - u*0.15, u*0.018, 0, Math.PI*2);
        ctx.fill();
        ctx.strokeStyle = brand;
        var sx = cx - u*0.22, sy = cy - u*0.02;
        for(var i=0;i<3;i++){
          var bx = sx + i*u*0.11;
          ctx.beginPath();
          ctx.moveTo(bx, sy);
          ctx.lineTo(bx + u*0.04, sy - u*0.10);
          ctx.lineTo(bx + u*0.08, sy);
          ctx.stroke();
        }
      } else if(kind === "friend"){
        ctx.beginPath();
        ctx.arc(cx, cy - u*0.12, u*0.16, 0, Math.PI*2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx, cy + u*0.04);
        ctx.lineTo(cx, cy + u*0.24);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - u*0.16, cy + u*0.14);
        ctx.lineTo(cx + u*0.16, cy + u*0.14);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx, cy + u*0.24);
        ctx.lineTo(cx - u*0.10, cy + u*0.36);
        ctx.moveTo(cx, cy + u*0.24);
        ctx.lineTo(cx + u*0.10, cy + u*0.36);
        ctx.stroke();
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.arc(cx - u*0.055, cy - u*0.14, u*0.02, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + u*0.055, cy - u*0.14, u*0.02, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = brand;
        ctx.beginPath();
        ctx.arc(cx, cy - u*0.10, u*0.07, 0.15*Math.PI, 0.85*Math.PI);
        ctx.stroke();
      } else if(kind === "starbot"){
        ctx.strokeStyle = brand;
        drawStar(cx, cy - u*0.10, 5, u*0.15, u*0.065);
        ctx.stroke();
        ctx.strokeStyle = ink;
        ctx.beginPath();
        ctx.rect(cx - u*0.12, cy + u*0.10, u*0.24, u*0.20);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - u*0.06, cy + u*0.30); ctx.lineTo(cx - u*0.06, cy + u*0.38);
        ctx.moveTo(cx + u*0.06, cy + u*0.30); ctx.lineTo(cx + u*0.06, cy + u*0.38);
        ctx.stroke();
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.arc(cx - u*0.05, cy + u*0.18, u*0.02, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + u*0.05, cy + u*0.18, u*0.02, 0, Math.PI*2); ctx.fill();
      }
      ctx.restore();
      setStrokeStyle();
    }

    // ---- steps ----
    var panels = root.querySelectorAll(".demo-panel");
    var dots = root.querySelectorAll(".demo-step-dot");

    function goStep(n){
      panels.forEach(function(p){
        p.classList.toggle("is-active", p.getAttribute("data-panel") === String(n));
      });
      dots.forEach(function(d){
        var dn = parseInt(d.getAttribute("data-dot"),10);
        d.classList.toggle("is-active", dn === n);
        d.classList.toggle("is-done", dn < n);
      });
      var restart = root.querySelector(".demo-restart");
      if(restart) restart.hidden = (n === 1);
    }

    // ---- capture -> hop ----
    var hopImg = root.querySelector(".demo-hop-img");
    var lensThumb = root.querySelector(".demo-lens-thumb");
    var wonderImg = root.querySelector(".demo-wonder-img");

    function capture(){
      var url;
      try{ url = canvas.toDataURL("image/png"); }
      catch(e){ url = null; }
      state.imgData = url;
      if(url){
        if(hopImg) hopImg.src = url;
        if(lensThumb) lensThumb.src = url;
        if(wonderImg) wonderImg.src = url;
      }
    }

    function playHop(){
      if(!hopImg) return;
      hopImg.classList.remove("is-hopping");
      void hopImg.offsetWidth; // reflow to restart animation
      hopImg.classList.add("is-hopping");
    }

    // ---- lens step ----
    var replyBox = root.querySelector("[data-lens-reply]");
    var choices = root.querySelectorAll(".demo-lens-choice");
    var freeForm = root.querySelector("[data-lens-form]");
    var freeInput = root.querySelector("#demo-free-input");
    var cardgen = root.querySelector("[data-cardgen]");
    var wonderCard = root.querySelector("[data-wonder]");
    var wonderQ = root.querySelector("[data-wonder-q]");
    var savedMsg = root.querySelector("[data-saved]");

    var followups = [
      "그 마음이 궁금해.",
      "그다음엔 무슨 일이 있었을까?",
      "그때 네 친구는 어떤 기분이었을까?"
    ];

    function escapeHtml(s){
      return String(s).replace(/[&<>"']/g, function(c){
        return ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"})[c];
      });
    }

    function respond(thought){
      state.picked = thought;
      choices.forEach(function(c){
        c.classList.toggle("is-picked", c.getAttribute("data-choice") === thought);
      });
      var msg = followups[Math.floor(Math.random()*followups.length)];
      if(replyBox){
        replyBox.hidden = false;
        replyBox.innerHTML =
          "“" + escapeHtml(thought) + "” — <strong>" + escapeHtml(msg) +
          "</strong> 이야기가 한 걸음 나아갑니다.";
      }
      generateCard();
    }

    function generateCard(){
      if(!cardgen || !wonderCard) return;
      if(state.cardTimer){ window.clearTimeout(state.cardTimer); state.cardTimer = null; }
      if(wonderQ) wonderQ.textContent = state.question;
      cardgen.hidden = false;
      wonderCard.classList.remove("is-in","is-tucked");
      void wonderCard.offsetWidth;
      wonderCard.classList.add("is-in");
      if(savedMsg){ savedMsg.hidden = true; savedMsg.classList.remove("is-in"); }
      state.cardTimer = window.setTimeout(function(){
        wonderCard.classList.add("is-tucked");
        if(savedMsg){
          savedMsg.hidden = false;
          void savedMsg.offsetWidth;
          savedMsg.classList.add("is-in");
        }
      }, 1400);
    }

    choices.forEach(function(c){
      c.addEventListener("click", function(){
        respond(c.getAttribute("data-choice"));
      });
    });

    if(freeForm){
      freeForm.addEventListener("submit", function(ev){
        ev.preventDefault();
        var v = (freeInput && freeInput.value || "").trim();
        if(!v) return;
        choices.forEach(function(c){ c.classList.remove("is-picked"); });
        respond(v);
      });
    }

    // ---- reset ----
    function resetLens(){
      state.picked = null;
      if(state.cardTimer){ window.clearTimeout(state.cardTimer); state.cardTimer = null; }
      choices.forEach(function(c){ c.classList.remove("is-picked"); });
      if(replyBox){ replyBox.hidden = true; replyBox.innerHTML = ""; }
      if(freeInput) freeInput.value = "";
      if(cardgen) cardgen.hidden = true;
      if(wonderCard) wonderCard.classList.remove("is-in","is-tucked");
      if(savedMsg){ savedMsg.hidden = true; savedMsg.classList.remove("is-in"); }
    }

    function restartAll(){
      clearCanvas();
      resetLens();
      if(hopImg){ hopImg.classList.remove("is-hopping"); hopImg.setAttribute("src",""); }
      state.imgData = null;
      goStep(1);
    }

    // ---- button wiring ----
    root.addEventListener("click", function(ev){
      var btn = ev.target.closest("[data-act]");
      if(btn){
        var act = btn.getAttribute("data-act");
        if(act === "clear"){ clearCanvas(); }
        else if(act === "done"){
          if(!state.hasStroke){ drawPreset("friend"); }
          capture();
          goStep(2);
          window.requestAnimationFrame(playHop);
        }
        else if(act === "back-1"){ goStep(1); }
        else if(act === "to-3"){ resetLens(); goStep(3); }
        else if(act === "restart"){ restartAll(); }
        return;
      }
      var ex = ev.target.closest("[data-example]");
      if(ex){ drawPreset(ex.getAttribute("data-example")); }
    });

    // ---- resize ----
    var rt;
    window.addEventListener("resize", function(){
      window.clearTimeout(rt);
      rt = window.setTimeout(function(){ sizeCanvas(true); }, 150);
    });

    // ---- boot ----
    sizeCanvas(false);
    goStep(1);
  }

  if(document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
