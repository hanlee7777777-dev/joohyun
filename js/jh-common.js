/* 제이주현 공통 기능 — 모든 페이지(한국어+외국어 84개)가 이 파일 하나를 불러옵니다 */
/* 포트폴리오 바 숨김 */
(function(){var h=document.documentElement,last=window.scrollY||0,tk=false;
function ok(){return window.matchMedia('(orientation: portrait) and (max-width: 1023px)').matches;}
function run(){tk=false;var y=window.scrollY||0;if(!ok()){h.classList.remove('barsAutoHideP');last=y;return;}
if(y<=40)h.classList.remove('barsAutoHideP');else if(y>last+4)h.classList.add('barsAutoHideP');else if(y<last-4)h.classList.remove('barsAutoHideP');
var d=document.scrollingElement||h;if(y+window.innerHeight>=d.scrollHeight-20)h.classList.remove('barsAutoHideP');last=y;}
window.addEventListener('scroll',function(){if(!tk){tk=true;requestAnimationFrame(run);}},{passive:true});
window.addEventListener('resize',function(){h.classList.remove('barsAutoHideP');last=window.scrollY||0;});})();
/* OG 이미지 맞춤 */
(function(){function fit(){document.querySelectorAll('.jhOgWrap').forEach(function(w){var t=w.querySelector('.jhOgTxt');if(!t||!t.offsetHeight)return;var k=1;t.style.setProperty('--ogk',1);var H=w.offsetHeight*0.9;function ch(){var c=t.children;if(!c.length)return 0;return c[c.length-1].getBoundingClientRect().bottom-c[0].getBoundingClientRect().top;}while(ch()>H&&k>0.7){k-=0.04;t.style.setProperty('--ogk',k);}});}
function later(){setTimeout(fit,60);setTimeout(fit,400);}
new MutationObserver(later).observe(document.documentElement,{attributes:true,attributeFilter:['data-jhlang']});
window.addEventListener('resize',later);window.addEventListener('load',later);later();})();
/* 맨위로 버튼 */
(function(){var b=document.querySelector('.jhToTop'),t=false;function u(){t=false;b.classList.toggle('show',(window.scrollY||0)>300);}window.addEventListener('scroll',function(){if(!t){t=true;requestAnimationFrame(u);}},{passive:true});u();})();
/* 새로고침 시 화면·위치 유지 */
(function(){var K='jhScroll:'+location.pathname;
function curSub(){var a=document.querySelectorAll('[id^="subPage"]');for(var i=0;i<a.length;i++){if(a[i].style.display==='block')return a[i];}return null;}
function save(){try{var s=curSub(),f=[];if(s){var dt=s.querySelectorAll('details');for(var i=0;i<dt.length;i++)if(dt[i].open)f.push(i);}sessionStorage.setItem(K,JSON.stringify({y:window.scrollY||0,sub:s?s.id:'',open:f,t:Date.now()}));}catch(e){}}
window.addEventListener('pagehide',save);window.addEventListener('beforeunload',save);
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')save();});
var nav=(performance.getEntriesByType&&performance.getEntriesByType('navigation')[0])||{};
if(nav.type!=='reload')return;
var d;try{d=JSON.parse(sessionStorage.getItem(K)||'null');}catch(e){}
if(!d)return;
function reopen(){if(!d.sub)return;var s=document.getElementById(d.sub);if(!s)return;
if(s.style.display!=='block'){var a=document.querySelectorAll('[id^="subPage"]');for(var i=0;i<a.length;i++){if(a[i]!==s&&a[i].style.display==='block'){a[i].style.display='none';a[i].setAttribute('aria-hidden','true');}}
var fn=window['openNotice'+d.sub.replace('subPage','')];if(typeof fn==='function'){try{fn();}catch(e){}}
if(s.style.display!=='block'){s.style.display='block';s.setAttribute('aria-hidden','false');document.body.classList.add('subOpen');}}
var dt=s.querySelectorAll('details');(d.open||[]).forEach(function(i){if(dt[i])dt[i].open=true;});}
reopen();window.addEventListener('load',function(){setTimeout(reopen,30);});
if(!d.y)return;
var y=d.y,done=false,n=0;
function go(){if(done)return;window.scrollTo(0,y);if(Math.abs((window.scrollY||0)-y)<4&&n>3)done=true;}
var iv=setInterval(function(){n++;go();if(n>25)clearInterval(iv);},120);
window.addEventListener('load',function(){setTimeout(go,50);setTimeout(go,400);});
['wheel','touchstart','keydown'].forEach(function(ev){window.addEventListener(ev,function(){done=true;clearInterval(iv);},{passive:true,once:true});});
})();

/* 아이폰에서도 누르는 동안 확대(:active)가 작동하도록 */
/* jhActiveTouch */document.addEventListener("touchstart",function(){},{passive:true});

/* 자동차 문구 애니메이션 동기화 — 차가 지나가면 바로 뒤에서 글자가 따라 나타남 (메인·서브·PC·모바일 동일) */
(function(){
  var CYCLE=13000, RUN=8000;
  if(!document.querySelector('.runningDogWrap')) return;
  document.documentElement.classList.add('jhCarSync');
  var t0=performance.now();
  function cx(el){var r=el.getBoundingClientRect();return r.left+r.width/2;}
  function frame(now){
    var t=(now-t0)%CYCLE, p=Math.min(t/RUN,1);
    var wraps=document.querySelectorAll('.runningDogWrap');
    for(var i=0;i<wraps.length;i++){
      var w=wraps[i]; if(!w.offsetParent) continue;
      var wr=w.getBoundingClientRect(), W=wr.width;
      var car=w.querySelector('.runningDog'); if(!car) continue;
      var leftPct=-15+120*p; car.style.left=leftPct+'%'; car.style.transform='scaleX(-1)';
      var carX=wr.left+W*leftPct/100+car.offsetWidth*0.5;   /* 차 중앙 */
      var carRear=wr.left+W*leftPct/100;   /* 차 뒤쪽 */
      var path=w.querySelector('.carTrailSvg path');
      if(path){var f=Math.max(0,Math.min(1,(carX-wr.left)/W));path.style.strokeDashoffset=(100-100*f)+'';}
      var root=w.parentNode, letters=root.querySelectorAll('.carLetter,.wLetter');
      for(var k=0;k<letters.length;k++){var L=letters[k];var on=(t<RUN+50&&p<1)?(carRear>=cx(L)):true;L.style.opacity=on?'1':'0';}
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

/* 태블릿 가로 화면 바 자동 숨김 (휴대폰 가로 화면과 같은 방식) */
(function(){
  var mq=window.matchMedia('(orientation: landscape) and (pointer: coarse) and (min-width: 1024px)');
  var lastY=window.scrollY||0,tick=false,H=document.documentElement;
  function run(){
    tick=false;
    if(!mq.matches){H.classList.remove('jhBarsHideT');lastY=window.scrollY||0;return;}
    var y=window.scrollY||0;
    if(y<=40)H.classList.remove('jhBarsHideT');
    else if(y>lastY+4)H.classList.add('jhBarsHideT');
    else if(y<lastY-4)H.classList.remove('jhBarsHideT');
    lastY=y;
  }
  window.addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(run);}},{passive:true});
  window.addEventListener('resize',run);window.addEventListener('orientationchange',function(){H.classList.remove('jhBarsHideT');lastY=window.scrollY||0;});
})();
