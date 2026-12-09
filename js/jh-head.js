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
/* 하위 페이지: 위로 되돌아갈 때 로고 줄 숨김(제목만), 아래로 읽을 때 표시 */
(function(){try{var last=window.scrollY||0,H=document.documentElement;
window.addEventListener('scroll',function(){var y=window.scrollY||0,b=document.body;
if(b&&b.classList.contains('jhSubPage')){var hd=document.querySelector('header.top');if(hd)H.style.setProperty('--jhHdrH',hd.offsetHeight+'px');}
if(!b||!(b.classList.contains('subOpen')||b.classList.contains('jhSubPage'))||y<120){H.classList.remove('jhHdrHide');last=y;return;}
if(y<last-6){H.classList.add('jhHdrHide');last=y;}else if(y>last+6){H.classList.remove('jhHdrHide');last=y;}
},{passive:true});}catch(e){}})();
