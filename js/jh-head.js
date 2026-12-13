/* 제이주현 공통(헤드) — 새로고침 위치 유지 */
(function(){try{var n=(performance.getEntriesByType&&performance.getEntriesByType('navigation')[0])||{};if(n.type!=='reload')return;var d=JSON.parse(sessionStorage.getItem('jhScroll:'+location.pathname)||'null');if(!d||!d.y)return;var Y=d.y,stop=false,t0=Date.now();
var st=document.createElement('style');st.id='jhKSHide';st.textContent='html{visibility:hidden!important}';document.head.appendChild(st);
function show(){var e=document.getElementById('jhKSHide');if(e)e.remove();}
var oTo=window.scrollTo.bind(window),oS=window.scroll.bind(window);
function topCall(a){var t=(a[0]&&typeof a[0]==='object')?a[0].top:a[1];return !stop&&(Date.now()-t0<4000)&&(t===0||t===undefined&&a[0]&&a[0].top===undefined);}
window.scrollTo=function(){if(topCall(arguments))return;return oTo.apply(null,arguments);};
window.scroll=function(){if(topCall(arguments))return;return oS.apply(null,arguments);};
function go(){if(!stop)oTo({top:Y,left:0,behavior:'instant'});}
['wheel','touchstart','keydown'].forEach(function(ev){window.addEventListener(ev,function(){stop=true;show();},{passive:true,once:true});});
document.addEventListener('DOMContentLoaded',function(){setTimeout(function(){go();requestAnimationFrame(function(){go();show();});},0);});
window.addEventListener('load',function(){go();setTimeout(go,300);});
var c=0;(function tick(){go();if(++c<90)requestAnimationFrame(tick);})();
setTimeout(show,1200);
}catch(e){}})();
/* 한국어 페이지: 저장된 외국어가 있으면 해당 언어 주소로 바로 이동 (한국어 화면 깜빡임 방지) */
(function(){try{if(document.documentElement.hasAttribute('data-jhlang'))return;
var F={en:'en',ja:'ja',zh:'zh','zh-TW':'zh-tw',vi:'vi',th:'th',es:'es',hy:'hy'};
function url(g){var p=location.pathname.replace(/\.html$/,'').replace(/^\/+|\/+$/g,'');if(p==='index')p='';return '/'+F[g]+(p?'/'+p:'')+location.search+location.hash;}
var l=null;try{l=localStorage.getItem('jhLang');}catch(e){}
if(l&&F[l]){location.replace(url(l));return;}
document.addEventListener('click',function(e){var o=e.target.closest&&e.target.closest('.langOpt[data-lang]');if(!o)return;var g=o.getAttribute('data-lang');if(!F[g])return;e.preventDefault();e.stopImmediatePropagation();try{localStorage.setItem('jhLang',g);}catch(x){}location.href=url(g);},true);
}catch(e){}})();
/* 하위 페이지: 아래로 읽을 때 제목 줄만, 위로 되돌아갈 때 로고 줄도 표시 */
(function(){try{var last=window.scrollY||0,H=document.documentElement;
window.addEventListener('scroll',function(){var y=window.scrollY||0,b=document.body;
if(b&&b.classList.contains('jhSubPage')){var hd=document.querySelector('header.top');if(hd)H.style.setProperty('--jhHdrH',hd.offsetHeight+'px');}
if(!b||!(b.classList.contains('subOpen')||b.classList.contains('jhSubPage'))||y<120){H.classList.remove('jhHdrHide');last=y;return;}
if(y>last+6){H.classList.add('jhHdrHide');last=y;}else if(y<last-6){H.classList.remove('jhHdrHide');last=y;}
},{passive:true});}catch(e){}})();
/* 언어 변경 시 보던 위치 유지 */
(function(){try{
function key(e){return e.getAttribute('data-i18n')||e.getAttribute('data-i18n-html')||(e.tagName==='IMG'?e.getAttribute('src'):'')||'';}
function fixedUp(e){for(var x=e;x&&x!==document.body;x=x.parentElement){var p=getComputedStyle(x).position;if(p==='fixed'||p==='sticky')return true;}return false;}
function list(){return Array.prototype.filter.call(document.querySelectorAll('[data-i18n],[data-i18n-html],img[src]'),function(e){return e.offsetHeight>0&&key(e)&&!e.closest('.jhKoOnly,.jhUsOnly,.jhKoBrand,header.top');});}
function topOff(){var h=document.querySelector('header.top');return h?Math.max(0,h.getBoundingClientRect().bottom):0;}
window.addEventListener('click',function(e){var o=e.target.closest&&e.target.closest('.langOpt[data-lang]');if(!o)return;
 try{sessionStorage.removeItem('jhLangPos');}catch(x){}
 if((window.scrollY||0)<150)return;
 var L=list(),t=topOff()+10,H=window.innerHeight,i,r,el=null;
 for(i=0;i<L.length;i++){r=L[i].getBoundingClientRect();if(r.bottom>t&&r.top<H&&!fixedUp(L[i])){el=L[i];break;}}
 if(!el)return;var k=key(el),n=0;for(var j=0;j<i;j++)if(key(L[j])===k)n++;
 try{sessionStorage.setItem('jhLangPos',JSON.stringify({k:k,n:n,o:r.top,t:Date.now()}));}catch(x){}},true);
var d=null;try{d=JSON.parse(sessionStorage.getItem('jhLangPos')||'null');sessionStorage.removeItem('jhLangPos');}catch(x){}
if(!d||Date.now()-d.t>15000)return;
try{if('scrollRestoration' in history)history.scrollRestoration='manual';}catch(x){}
var stop=false,t0=Date.now(),oTo=window.scrollTo.bind(window),oS=window.scroll.bind(window);
var st=document.createElement('style');st.id='jhLPHide';st.textContent='html{visibility:hidden!important}';document.head.appendChild(st);
function show(){var e=document.getElementById('jhLPHide');if(e)e.remove();}
function topCall(a){var t=(a[0]&&typeof a[0]==='object')?a[0].top:a[1];return !stop&&(Date.now()-t0<4000)&&(t===0||t===undefined&&a[0]&&a[0].top===undefined);}
window.scrollTo=function(){if(topCall(arguments))return;return oTo.apply(null,arguments);};
window.scroll=function(){if(topCall(arguments))return;return oS.apply(null,arguments);};
function go(){if(stop||!document.body)return;var L=list().filter(function(x){return key(x)===d.k;});var e=L[Math.min(d.n,L.length-1)];if(!e)return;oTo({top:Math.max(0,e.getBoundingClientRect().top+window.scrollY-d.o),left:0,behavior:'instant'});}
['wheel','touchstart','keydown'].forEach(function(ev){window.addEventListener(ev,function(){stop=true;show();},{passive:true,once:true});});
document.addEventListener('DOMContentLoaded',function(){setTimeout(function(){go();requestAnimationFrame(function(){go();show();});},0);});
window.addEventListener('load',function(){go();setTimeout(go,300);setTimeout(go,900);});
var c=0;(function tick(){go();if(++c<120)requestAnimationFrame(tick);})();
setTimeout(show,1500);
}catch(e){}})();
/* 영상: 화면 근처에 오면 불러와서 자동 재생, 벗어나면 일시정지 */
(function(){try{
function init(){var vs=document.querySelectorAll('video.jhVid[data-src]');if(!vs.length)return;
 if(!('IntersectionObserver' in window)){vs.forEach(function(v){v.src=v.getAttribute('data-src');v.removeAttribute('data-src');v.play&&v.play().catch(function(){});});return;}
 var io=new IntersectionObserver(function(es){es.forEach(function(e){var v=e.target;
  if(e.isIntersecting){if(v.getAttribute('data-src')){v.src=v.getAttribute('data-src');v.removeAttribute('data-src');}var pr=v.play&&v.play();if(pr&&pr.catch)pr.catch(function(){});}
  else if(!v.paused){v.pause();}});},{rootMargin:'200px 0px'});
 vs.forEach(function(v){v.muted=true;io.observe(v);v.style.cursor='pointer';v.addEventListener('click',function(){big(v);});});}
function isFs(){return document.fullscreenElement||document.webkitFullscreenElement;}
function big(v){if(v.getAttribute('data-src')){v.src=v.getAttribute('data-src');v.removeAttribute('data-src');}
 if(isFs())return;v.muted=false;v.controls=true;try{v.currentTime=0;}catch(x){}var pr=v.play&&v.play();if(pr&&pr.catch)pr.catch(function(){});
 if(v.requestFullscreen){v.requestFullscreen().catch(function(){if(v.webkitEnterFullscreen)v.webkitEnterFullscreen();});}
 else if(v.webkitRequestFullscreen){v.webkitRequestFullscreen();}else if(v.webkitEnterFullscreen){v.webkitEnterFullscreen();}}
function small(v){v.muted=true;v.controls=false;var pr=v.play&&v.play();if(pr&&pr.catch)pr.catch(function(){});}
document.addEventListener('fullscreenchange',function(){if(!isFs())document.querySelectorAll('video.jhVid').forEach(function(v){if(v.controls)small(v);});});
document.addEventListener('webkitfullscreenchange',function(){if(!isFs())document.querySelectorAll('video.jhVid').forEach(function(v){if(v.controls)small(v);});});
document.addEventListener('webkitendfullscreen',function(e){if(e.target&&e.target.classList&&e.target.classList.contains('jhVid'))small(e.target);},true);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
}catch(e){}})();
