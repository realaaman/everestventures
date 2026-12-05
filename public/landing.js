/* This script can load after the page's load event (next/script), so run now if it already fired. */
function onReady(fn){if(document.readyState==='complete'){fn()}else{window.addEventListener('load',fn)}}

// mobile menu
var burger=document.getElementById('burger'),hdr=document.getElementById('hdr');
burger.addEventListener('click',function(){hdr.classList.toggle('open')});
document.querySelectorAll('#mobileMenu a').forEach(function(a){a.addEventListener('click',function(){hdr.classList.remove('open')})});

// header shadow on scroll
window.addEventListener('scroll',function(){hdr.classList.toggle('scrolled',window.scrollY>8)});

// tabs
document.querySelectorAll('.tab').forEach(function(t){
  t.addEventListener('click',function(){
    document.querySelectorAll('.tab').forEach(function(x){x.classList.remove('active')});
    t.classList.add('active');
    var on=t.getAttribute('data-tab');
    document.getElementById('panel-biz').style.display=(on==='biz')?'grid':'none';
    document.getElementById('panel-agency').style.display=(on==='agency')?'grid':'none';
  });
});

// pricing toggle
// pricing: each card has its own "Pay yearly" switch
document.querySelectorAll('.pv-card').forEach(function(card){
  var sw=card.querySelector('.pv-yr-in');if(!sw)return;
  sw.addEventListener('change',function(){
    var k=sw.checked?'data-a':'data-m';
    card.querySelectorAll('[data-m][data-a]').forEach(function(el){
      if(el.tagName==='A'){el.setAttribute('href',el.getAttribute(k));return}
      el.innerHTML=el.getAttribute(k);el.classList.remove('pv-flip');void el.offsetWidth;el.classList.add('pv-flip');
    });
    // The launch offer is for monthly plans: hide its ribbon on yearly.
    card.querySelectorAll('[data-mo]').forEach(function(el){el.style.visibility=sw.checked?'hidden':''});
  });
});
// Launch offer: tick the countdowns; once it's over, drop the offer and show plain prices.
(function(){
  var cds=document.querySelectorAll('.pv-cd[data-end]');if(!cds.length)return;
  var end=+cds[0].getAttribute('data-end');
  function over(){
    document.querySelectorAll('.pv-offer').forEach(function(el){el.remove()});
    document.querySelectorAll('[data-m-plain]').forEach(function(el){
      el.setAttribute('data-m',el.getAttribute('data-m-plain'));
      var card=el.closest('.pv-card'),sw=card&&card.querySelector('.pv-yr-in');
      if(!sw||!sw.checked)el.innerHTML=el.getAttribute('data-m-plain');
    });
  }
  function pad(n){return n<10?'0'+n:''+n}
  function tick(){
    var left=end-Date.now();
    if(left<=0){over();return false}
    var d=Math.floor(left/864e5),h=Math.floor(left/36e5)%24,m=Math.floor(left/6e4)%60,s=Math.floor(left/1e3)%60;
    document.querySelectorAll('.pv-cd').forEach(function(c){
      c.querySelector('[data-u=d]').textContent=d;c.querySelector('[data-u=h]').textContent=pad(h);
      c.querySelector('[data-u=m]').textContent=pad(m);c.querySelector('[data-u=s]').textContent=pad(s);
    });
    return true;
  }
  if(tick()){var t=setInterval(function(){if(!tick())clearInterval(t)},1000)}
})();
// The date the trial turns into a paid plan, in the visitor's own calendar.
(function(){
  var d=new Date(Date.now()+7*864e5).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
  document.querySelectorAll('.pv-date').forEach(function(el){el.textContent=d});
})();
// Pricing cards rise in as they scroll into view.
(function(){
  var cards=document.querySelectorAll('.pv-card');if(!cards.length)return;
  if(!('IntersectionObserver' in window)){cards.forEach(function(c){c.classList.add('pv-in')});return}
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('pv-in');io.unobserve(e.target)}})},{threshold:.12});
  cards.forEach(function(c){io.observe(c)});
})();

// hero scan simulation
function runScan(e){
  e.preventDefault();
  // Hero form → the real scan, carrying whatever they typed (name, Maps link or website).
  var url=document.getElementById('url').value.trim();
  window.location.href='/scan'+(url?'?q='+encodeURIComponent(url):'');
  return false;
}
/* Original hero demo animation, kept for reference (no longer triggered by the form). */
function runScanDemo(e){
  e.preventDefault();
  var scanning=document.getElementById('scanning'),result=document.getElementById('result'),badge=document.getElementById('scanBadge');
  result.style.display='none';scanning.style.display='flex';badge.textContent='Scanning…';
  // reset ring
  document.getElementById('ringArc').style.strokeDashoffset=314;document.getElementById('ringNum').textContent='0';
  setTimeout(function(){
    scanning.style.display='none';result.style.display='block';badge.textContent='Live scan';
    animateScore(42);
    var rows=document.querySelectorAll('#result .rowq');
    rows.forEach(function(r,i){setTimeout(function(){r.classList.add('show')},200+i*180)});
  },1600);
  return false;
}
function animateScore(target){
  var arc=document.getElementById('ringArc'),num=document.getElementById('ringNum');
  if(!arc||!num)return;
  var C=314,off=C-(target/100)*C;
  requestAnimationFrame(function(){arc.style.strokeDashoffset=off});
  var cur=0,step=Math.max(1,Math.round(target/35));
  var iv=setInterval(function(){cur+=step;if(cur>=target){cur=target;clearInterval(iv)}num.textContent=cur},26);
}

// count-up stats on view
var seen=false;
function counters(){
  if(seen)return;var s=document.querySelector('.stats');if(!s)return;
  var r=s.getBoundingClientRect();
  if(r.top<window.innerHeight-60){
    seen=true;
    document.querySelectorAll('[data-count]').forEach(function(el){
      var target=parseFloat(el.getAttribute('data-count')),dec=parseInt(el.getAttribute('data-dec')||'0'),suf=el.getAttribute('data-suffix')||'';
      var cur=0,steps=40,inc=target/steps,n=0;
      var iv=setInterval(function(){n++;cur+=inc;if(n>=steps){cur=target;clearInterval(iv)}el.textContent=cur.toFixed(dec)+suf},22);
    });
  }
}
window.addEventListener('scroll',counters);onReady(counters);
// reveal hero rows initially
onReady(function(){animateScore(42);document.querySelectorAll('#result .rowq').forEach(function(r,i){setTimeout(function(){r.classList.add('show')},300+i*180)})});

/* ===== scroll progress bar ===== */
var sb=document.getElementById('scrollbar');
window.addEventListener('scroll',function(){
  var h=document.documentElement;var max=h.scrollHeight-h.clientHeight;
  sb.style.width=(max>0?(h.scrollTop/max*100):0)+'%';
});

/* ===== scroll reveal ===== */
(function(){
  var sel='.sec-head,.steps .step,.features .feature,.prices .plan,.quotes .quote,.faq details,.stats .stat,.preview,.tour,.cta,.agency';
  var els=[].slice.call(document.querySelectorAll(sel));
  els.forEach(function(el){el.classList.add('reveal')});
  document.querySelectorAll('.steps .step,.features .feature,.prices .plan,.quotes .quote,.stats .stat').forEach(function(el,i){el.style.transitionDelay=((i%4)*0.08)+'s'});
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12});
    els.forEach(function(el){io.observe(el)});
  } else { els.forEach(function(el){el.classList.add('in')}); }
})();

/* ===== helpers ===== */
function countTo(id,from,to,ms){var el=document.getElementById(id);if(!el)return;var t0=performance.now();(function f(t){var p=Math.min(1,(t-t0)/ms);el.textContent=Math.round(from+(to-from)*p);if(p<1)requestAnimationFrame(f);})(t0);}
var PLAY_SVG='<svg width="15" height="15" viewBox="0 0 24 24" fill="#FBF7F0"><path d="M7 5l12 7-12 7z"/></svg>';
var PAUSE_SVG='<svg width="15" height="15" viewBox="0 0 24 24" fill="#FBF7F0"><rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></svg>';

/* ===== sound engine =====
   Music: /audio/ambient.mp3 (original, generated by scripts/gen_audio.py), looped gaplessly
   via Web Audio, low volume, OFF by default. Win: /audio/win.mp3 on the tour's final step. */
var AC=null,master=null,musicBus=null,sfxBus=null,soundOn=false,musicSrc=null,buffers={};
var MUSIC_VOL=0.22,SFX_VOL=0.55;
function ensureAudio(){if(AC)return;try{AC=new (window.AudioContext||window.webkitAudioContext)();
  master=AC.createGain();master.gain.value=0;master.connect(AC.destination);
  musicBus=AC.createGain();musicBus.gain.value=MUSIC_VOL;musicBus.connect(master);
  sfxBus=AC.createGain();sfxBus.gain.value=SFX_VOL;sfxBus.connect(master);
  loadBuf('ambient','/audio/ambient.mp3').then(startMusic);loadBuf('win','/audio/win.mp3');
}catch(e){}}
function loadBuf(name,url){
  if(buffers[name])return Promise.resolve(buffers[name]);
  return fetch(url).then(function(r){return r.arrayBuffer()})
    .then(function(ab){return new Promise(function(res,rej){AC.decodeAudioData(ab,res,rej)})})
    .then(function(b){buffers[name]=b;return b}).catch(function(){});
}
function startMusic(){if(!AC||musicSrc||!buffers.ambient)return;
  musicSrc=AC.createBufferSource();musicSrc.buffer=buffers.ambient;musicSrc.loop=true;
  musicSrc.connect(musicBus);musicSrc.start();}
function blip(freq){if(!soundOn||!AC)return;var t=AC.currentTime;var o=AC.createOscillator();o.type='triangle';o.frequency.value=freq;var g=AC.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.18,t+0.02);g.gain.exponentialRampToValueAtTime(0.001,t+0.35);o.connect(g);g.connect(sfxBus);o.start(t);o.stop(t+0.4);}
function playWin(){if(!soundOn||!AC||!buffers.win)return;var t=AC.currentTime;
  var s=AC.createBufferSource();s.buffer=buffers.win;s.connect(sfxBus);s.start(t+0.05);
  /* duck the music under the fanfare, then bring it back */
  musicBus.gain.cancelScheduledValues(t);musicBus.gain.setTargetAtTime(MUSIC_VOL*0.3,t,0.08);
  musicBus.gain.setTargetAtTime(MUSIC_VOL,t+buffers.win.duration-0.4,0.6);}
var soundBtn=document.getElementById('sound');
soundBtn.addEventListener('click',function(){
  ensureAudio();if(AC&&AC.state==='suspended')AC.resume();
  soundOn=!soundOn;soundBtn.classList.toggle('on',soundOn);
  soundBtn.querySelector('.lbl').textContent=soundOn?'Sound on':'Sound off';
  if(soundOn&&AC){startMusic();master.gain.setTargetAtTime(1,AC.currentTime,0.4);blip(392);}
  else if(AC){master.gain.setTargetAtTime(0,AC.currentTime,0.3);}
});

/* ===== confetti burst (win step) ===== */
function confetti(host){
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var cv=document.createElement('canvas');cv.className='confetti';host.appendChild(cv);
  var w=cv.width=host.clientWidth,h=cv.height=host.clientHeight,ctx=cv.getContext('2d');
  var cols=['#D4500F','#FF7A2E','#2E9E6B','#E7D9F4','#15130F','#FFC24B'],ps=[];
  for(var i=0;i<110;i++)ps.push({x:w*0.5,y:h*0.42,vx:(Math.random()-0.5)*13,vy:-Math.random()*11-3,
    r:Math.random()*Math.PI,vr:(Math.random()-0.5)*0.3,s:5+Math.random()*6,c:cols[i%cols.length]});
  var t0=performance.now();
  (function tick(now){var el=now-t0;ctx.clearRect(0,0,w,h);ctx.globalAlpha=Math.max(0,1-el/2600);
    ps.forEach(function(p){p.vy+=0.32;p.vx*=0.99;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.r);ctx.fillStyle=p.c;ctx.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);ctx.restore();});
    if(el<2600)requestAnimationFrame(tick);else cv.remove();})(t0);
}

/* ===== product tour player ===== */
(function(){
  var scrs=[].slice.call(document.querySelectorAll('.scr'));
  var trks=[].slice.call(document.querySelectorAll('.trk'));
  if(!scrs.length)return;
  var pbar=document.querySelector('.pbar i'),playBtn=document.getElementById('tourPlay');
  var idx=-1,timer=null,DUR=4400,playing=false,lastWin=0;
  function hooks(i){
    if(i===1)countTo('tourScore',0,42,1200);
    if(i===4){countTo('winScore',42,78,1500);
      var now=Date.now();if(now-lastWin>1500){lastWin=now;setTimeout(function(){if(idx===4){playWin();confetti(document.querySelector('.tour-screen'));}},900);}
      var hs=[22,34,30,48,66,86];
      document.querySelectorAll('#winBars .bar').forEach(function(b,k){b.style.height='10%';setTimeout(function(){b.style.height=hs[k]+'%'},140+k*120);});
    }
  }
  function show(i){
    idx=i;
    scrs.forEach(function(s,k){s.classList.toggle('show',k===i)});
    trks.forEach(function(t,k){t.classList.toggle('active',k===i)});
    pbar.style.transition='none';pbar.style.width='0%';void pbar.offsetWidth;
    if(playing){pbar.style.transition='width '+DUR+'ms linear';pbar.style.width='100%';}
    hooks(i);blip(294+i*49);
  }
  function next(){show((idx+1)%scrs.length);}
  function start(){if(playing)return;playing=true;playBtn.innerHTML=PAUSE_SVG;show(idx<0?0:idx);timer=setInterval(next,DUR);}
  function stop(){playing=false;playBtn.innerHTML=PLAY_SVG;clearInterval(timer);pbar.style.transition='none';}
  playBtn.innerHTML=PLAY_SVG;
  playBtn.addEventListener('click',function(){playing?stop():start();});
  trks.forEach(function(t,k){t.addEventListener('click',function(){stop();show(k);start();});});
  show(0);
  var tourEl=document.querySelector('.tour');
  if('IntersectionObserver' in window){
    var started=false;
    var io2=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting&&!started){started=true;start();}})},{threshold:.35});
    io2.observe(tourEl);
  } else { start(); }
})();

// How it works: explainer video play overlay
(function () {
  var v = document.getElementById('hxVideo'), b = document.getElementById('hxPlay');
  if (!v || !b) return;
  b.addEventListener('click', function () { b.style.display = 'none'; v.controls = true; v.muted = false; v.play(); });
  v.addEventListener('play', function () { b.style.display = 'none'; v.controls = true; });
  document.querySelectorAll('[data-play-demo]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); v.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(function () { b.click(); }, 650); });
  });
})();
