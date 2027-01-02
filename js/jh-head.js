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
/*PCGO*/
/* PC·가로 태블릿으로 오면 PC 화면으로 (빌드할 때 각 페이지 맨 위에도 넣음. 검색 로봇, 모바일 버전을 고른 탭은 제외) */
(function(){try{if(window.__jhPc||window.__jhGo||top!==self)return;var S=sessionStorage,n=navigator,A=n.userAgent,mn=Math.min(screen.width,screen.height),mx=Math.max(screen.width,screen.height);
if(/bot|crawl|spider|slurp|yeti|daum|lighthouse|inspectiontool|facebookexternal|scrap|preview/i.test(A)||S.getItem('jhPcF')==='m')return;
var pc=matchMedia('(pointer:fine)').matches&&matchMedia('(hover:hover)').matches&&innerWidth>=1200&&!/Android|iPhone|iPad|Mobile/i.test(A), tb=n.maxTouchPoints>0&&mn>=600&&mx>=1000&&matchMedia('(orientation:landscape)').matches;if(!pc&&!tb&&S.getItem('jhPcF')!=='pc')return;
var F=/^\/(en|vi|ja|th|zh-tw|zh|es|hy)(?=\/|$)/,m=location.pathname.match(F),l=m?(m[1]==='zh-tw'?'zh-TW':m[1]):'',p=location.pathname.replace(F,'').replace(/\.html$/,'').replace(/^\/+|\/+$/g,''),h=location.hash;if(p==='index')p='';
if(!l&&!document.documentElement.hasAttribute('data-jhlang')){var g=localStorage.getItem('jhLang');if(g&&g!=='ko')return;}
var q='';if(p==='class'){if(!S.getItem('jhPcV')||/[?&]pc=0/.test(location.search))return;l=(location.search.match(/[?&]lang=([A-Za-z-]{2,5})/)||[])[1]||localStorage.getItem('jhClassLang')||'';if(l==='ko')l='';if(l==='zh-CN')l='zh';['apply','ask'].forEach(function(k){if(new RegExp('[?&]'+k+'=1').test(location.search))q+='&'+k+'=1';});}
else if(!/^(|price|gallery|video|review|suggestion|slim-braid|color-point|restoration|retouch|black-color-cut|care|course|web-design|video\/[\w-]+)$/.test(p))return;
if(h){if(p||!/^#sub1[07]$/.test(h))return;p=h==='#sub10'?'faq':'booking';}
window.__jhGo=1;if(!/joo92\.com/.test(document.referrer))S.setItem('jhR0',document.referrer||'-');var s=location.search.match(/[?&]src=([\w-]{1,30})/);if(s)S.setItem('jhS0',s[1]);
var c=document.createElement('style');c.textContent='html{background:#ffe9f2!important}body{visibility:hidden!important}';document.head.appendChild(c);setTimeout(function(){c.remove();},5000);
location.replace('/api/pc'+(p||l?'?':'')+(p?'p='+p+q:'')+(l?(p?'&':'')+'l='+l:''));}catch(e){}})();
/*PCGO-END*/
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
window.jhCapSync=function(v,c){var e=parseFloat(c.getAttribute('data-end'));if(!e)return;function u(){c.style.opacity=(v.currentTime<e)?'1':'0';}v.addEventListener('timeupdate',u);v.addEventListener('seeked',u);u();};function init(){var vs=document.querySelectorAll('video.jhVid[data-src]');if(!vs.length)return;vs.forEach(function(v){var c=v.parentNode&&v.parentNode.querySelector('.jhVidCap');if(c)window.jhCapSync(v,c);});
 if(!('IntersectionObserver' in window)){vs.forEach(function(v){v.src=v.getAttribute('data-src');v.removeAttribute('data-src');v.play&&v.play().catch(function(){});});return;}
 var io=new IntersectionObserver(function(es){es.forEach(function(e){var v=e.target;
  if(e.isIntersecting){if(v.getAttribute('data-src')){v.src=v.getAttribute('data-src');v.removeAttribute('data-src');}var pr=v.play&&v.play();if(pr&&pr.catch)pr.catch(function(){});}
  else if(!v.paused){v.pause();}});},{rootMargin:'200px 0px'});
 vs.forEach(function(v){v.muted=true;io.observe(v);v.style.cursor='pointer';v.addEventListener('click',function(){big(v);});});}
function big(v){var src=v.getAttribute('data-src')||v.currentSrc||v.src;if(!src||document.getElementById('jhVidOv'))return;v.pause();var sy=window.scrollY||document.documentElement.scrollTop||0,srO=null;try{srO=history.scrollRestoration;history.scrollRestoration='manual';}catch(e){}
 var o=document.createElement('div');o.id='jhVidOv';o.style.cssText='position:fixed;inset:0;z-index:2147483000;background:#000;display:flex;align-items:center;justify-content:center;touch-action:manipulation;-webkit-user-select:none;user-select:none';
 var w=document.createElement('video');w.src=src;w.setAttribute('playsinline','');w.playsInline=true;w.loop=true;w.muted=false;w.controls=false;w.disablePictureInPicture=true;w.setAttribute('disablepictureinpicture','');w.setAttribute('disableremoteplayback','');w.setAttribute('controlslist','nodownload noplaybackrate noremoteplayback nofullscreen');
 w.style.cssText='width:100%;height:100%;object-fit:cover;display:block;pointer-events:none';
 var pi=document.createElement('div');pi.style.cssText='position:absolute;left:50%;top:50%;width:76px;height:76px;margin:-38px 0 0 -38px;border-radius:50%;background:rgba(0,0,0,.45);display:none;align-items:center;justify-content:center;pointer-events:none';pi.innerHTML='<svg width="34" height="34" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="#fff"/></svg>';
 var x=document.createElement('button');x.type='button';x.setAttribute('aria-label','close');x.style.cssText='position:absolute;right:16px;bottom:calc(max(18px,env(safe-area-inset-bottom)) + 94px);width:44px;height:44px;border:0;border-radius:50%;background:rgba(0,0,0,.45);color:#fff;font-size:28px;line-height:44px;padding:0;cursor:pointer';x.textContent='×';
 var bar=document.createElement('div');bar.style.cssText='position:absolute;left:0;right:0;bottom:0;padding:18px 18px max(18px,env(safe-area-inset-bottom));background:linear-gradient(transparent,rgba(0,0,0,.5))';
 var r=document.createElement('input');r.type='range';r.min=0;r.max=1000;r.value=0;r.style.cssText='width:100%;accent-color:#f48fb1;margin:0';bar.appendChild(r);
 var mb=document.createElement('button');mb.type='button';mb.setAttribute('aria-label','mute');mb.style.cssText='position:absolute;right:14px;bottom:calc(max(18px,env(safe-area-inset-bottom)) + 150px);width:48px;height:48px;display:flex;border:0;border-radius:50%;background:rgba(0,0,0,.45);padding:0;align-items:center;justify-content:center;cursor:pointer';var sOn='<svg width="24" height="24" viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z" fill="#fff"/></svg>',sOff='<svg width="24" height="24" viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.6 3l2.9-2.9-1.4-1.4-2.9 2.9-2.9-2.9-1.4 1.4 2.9 2.9-2.9 2.9 1.4 1.4 2.9-2.9 2.9 2.9 1.4-1.4z" fill="#fff"/></svg>';function mi(){mb.innerHTML=w.muted?sOff:sOn;}mi();w.addEventListener('volumechange',mi);mb.addEventListener('click',function(e){e.stopPropagation();w.muted=!w.muted;});var tb=v.closest&&v.closest('.jhVidBox'),te=tb&&tb.querySelector('.jhPhTtl'),tt=document.createElement('div');tt.textContent=te?te.textContent.trim():'';tt.style.cssText='position:absolute;left:66px;right:66px;top:max(14px,env(safe-area-inset-top));min-height:44px;display:flex;align-items:center;justify-content:center;text-align:center;color:#fff;font-size:17px;font-weight:700;line-height:1.35;word-break:keep-all;pointer-events:none;text-shadow:0 1px 4px rgba(0,0,0,.6)';o.appendChild(w);o.appendChild(pi);o.appendChild(x);o.appendChild(mb);if(v.hasAttribute('data-noaudio'))mb.style.display='none';document.body.appendChild(o);
 var hs=document.documentElement.style.overflow;document.documentElement.style.overflow='hidden';
 o.addEventListener('contextmenu',function(e){e.preventDefault();});var pc=v.parentNode&&v.parentNode.querySelector('.jhVidCap'),ct=null,cr=0.044;if(pc){try{cr=parseFloat(getComputedStyle(pc).fontSize)/(v.offsetWidth||1)||0.044;}catch(e){}ct=pc.cloneNode(true);ct.removeAttribute('data-i18n');ct.removeAttribute('data-i18n-html');o.appendChild(ct);window.jhCapSync&&window.jhCapSync(w,ct);}var tr=pc?(parseFloat(pc.getAttribute('data-top'))||0.2844):0.2844;function fit(){var W=window.innerWidth,H=window.innerHeight,va=(w.videoWidth||+v.getAttribute('width')||540)/(w.videoHeight||+v.getAttribute('height')||960),cv=W/H>0.75||va>0.6;w.style.objectFit=cv?'contain':'cover';if(ct){var vw=w.videoWidth||+v.getAttribute('width')||540,vh=w.videoHeight||+v.getAttribute('height')||960,sc=cv?Math.min(W/vw,H/vh):Math.max(W/vw,H/vh);ct.style.top=((H-vh*sc)/2+vh*sc*tr)+'px';var fs=Math.min(vw*sc,W)*cr;ct.style.fontSize=fs+'px';var mw=W-24;if(ct.scrollWidth>mw){fs=fs*mw/ct.scrollWidth;ct.style.fontSize=fs+'px';}var cb=ct.getBoundingClientRect(),mbr=mb.getBoundingClientRect();if(cb.bottom>mbr.top&&cb.top<mbr.bottom+64){var tw=0;[].forEach.call(ct.childNodes,function(){});mw=W-136;var r2=document.createRange();r2.selectNodeContents(ct);tw=r2.getBoundingClientRect().width;if(tw>mw)ct.style.fontSize=(fs*mw/tw)+'px';}}}w.addEventListener('loadedmetadata',function(){fit();});fit();window.addEventListener('resize',fit);
 var drag=false;w.addEventListener('timeupdate',function(){if(!drag&&w.duration)r.value=Math.round(w.currentTime/w.duration*1000);});
 r.addEventListener('input',function(){drag=true;if(w.duration)w.currentTime=r.value/1000*w.duration;});r.addEventListener('change',function(){drag=false;});
 r.addEventListener('click',function(e){e.stopPropagation();});bar.addEventListener('click',function(e){e.stopPropagation();});
 o.addEventListener('click',function(){if(w.paused){w.play().catch(function(){});}else{w.pause();}});
 function mv(){pi.style.display=w.paused?'flex':'none';}w.addEventListener('play',mv);w.addEventListener('pause',mv);w.addEventListener('volumechange',mv);mv();
 var done=false;function close(fromPop){if(done)return;done=true;try{w.pause();w.removeAttribute('src');w.load();}catch(e){}o.remove();document.documentElement.style.overflow=hs;window.removeEventListener('popstate',onPop);window.removeEventListener('resize',fit);
  if(document.fullscreenElement&&document.exitFullscreen)document.exitFullscreen().catch(function(){});if(!fromPop&&history.state&&history.state.jhVid)history.back();function rs(){var de=document.documentElement,sb=de.style.scrollBehavior;de.style.scrollBehavior='auto';de.scrollTop=sy;document.body.scrollTop=sy;de.style.scrollBehavior=sb;}rs();requestAnimationFrame(rs);[60,150,300,600,1000].forEach(function(t){setTimeout(rs,t);});setTimeout(function(){try{if(srO)history.scrollRestoration=srO;}catch(e){}},1200);v.muted=true;var p=v.play&&v.play();if(p&&p.catch)p.catch(function(){});}
 function onPop(){close(true);}
 x.addEventListener('click',function(e){e.stopPropagation();close(false);});
 try{history.pushState({jhVid:1},'',location.href);}catch(e){}window.addEventListener('popstate',onPop);
 document.addEventListener('fullscreenchange',function fc(){if(!document.fullscreenElement){document.removeEventListener('fullscreenchange',fc);close(false);}});
 
 if(o.requestFullscreen){o.requestFullscreen({navigationUI:'hide'}).catch(function(){});}
 var p=w.play();if(p&&p.catch)p.catch(function(){w.muted=true;w.play().catch(function(){});});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
}catch(e){}})();

/* 홈페이지 방문 기록 (숫자 집계용, 개인정보 저장 안 함 · 관리자 기기는 제외) */
(function(){try{
 if(window.__jhGo||/^\/(admin|api)/.test(location.pathname))return;
 if(localStorage.getItem('jhAdmDevice')==='1')return;
 var m=location.pathname.match(/^\/(en|ja|zh-tw|zh|vi|th|es|hy)(\/|$)/i), l=m?m[1].toLowerCase():'ko'; if(l==='zh-tw')l='zh-TW';
 var t=new Date(Date.now()+9*3600e3).toISOString().slice(0,10), od=localStorage.getItem('jhVisitDay'), u=od!==t; if(u)localStorage.setItem('jhVisitDay',t);
 function rid(){ return Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4); }
 var sid=sessionStorage.getItem('jhSid'); if(!sid){ sid=rid(); sessionStorage.setItem('jhSid',sid); sessionStorage.setItem('jhRv',od?(od===t?2:1):0); } var rv=+sessionStorage.getItem('jhRv')||0; /* 0 처음 · 1 전에 왔던 사람 · 2 오늘 다시 온 사람 */
 var vid=rid(), shown=Date.now(), visMs=0, visAt=document.visibilityState==='visible'?Date.now():0, durSent=0;
 function post(o){ var d=JSON.stringify(o); try{ if(navigator.sendBeacon&&navigator.sendBeacon('/api/track',new Blob([d],{type:'text/plain'})))return; }catch(e){} try{ fetch('/api/track',{method:'POST',body:d,keepalive:true,headers:{'Content-Type':'text/plain'}}); }catch(e){} }
 var src=(location.search.match(/[?&]src=([\w-]{1,30})/)||[])[1]||'', r0=''; try{ r0=sessionStorage.getItem('jhR0')||''; src=src||sessionStorage.getItem('jhS0')||''; sessionStorage.removeItem('jhR0'); sessionStorage.removeItem('jhS0'); }catch(e){} if(src&&/[?&]src=/.test(location.search)){ try{ var cu=new URL(location.href); cu.searchParams.delete('src'); history.replaceState(history.state,'',cu.pathname+cu.search+cu.hash); }catch(e){} }
 /* PC처럼 접속하는 아이패드·갤럭시탭 구분: 손가락 터치 + 맥/리눅스 표시 */
 function dev(){ var n=navigator, a=n.userAgent||''; if((n.maxTouchPoints||0)>1&&/Macintosh|X11; Linux/i.test(a)&&!/CrOS/.test(a)) return Math.min(screen.width,screen.height)>=600?'tablet':'phone'; return ''; }
 function pv(){ var o={p:location.pathname,l:l,r:r0==='-'?'':r0||document.referrer||'',u:u,rv:rv,vid:vid,sid:sid,d:dev()}; if(src){o.s=src;src='';} gone=false; post(o); if(document.visibilityState!=='visible') bye(); }
 function dur(){ var ms=visMs+(visAt?Date.now()-visAt:0); if(ms-durSent<1000) return; durSent=ms; post({t:'dur',vid:vid,ms:Math.round(ms)}); }
 document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='hidden'){ if(visAt){ visMs+=Date.now()-visAt; visAt=0; } dur(); bye(); } else { visAt=Date.now(); beat(); } });
 window.addEventListener('pagehide',function(){ if(visAt){ visMs+=Date.now()-visAt; visAt=0; } dur(); bye(); });
 /* 현재 접속자: 화면을 보고 있는 동안 40초마다 알림. 1시간 동안 아무것도 안 만지면 멈춤 */
 var act=Date.now(), gone=true; function beat(){ if(document.visibilityState!=='visible'||Date.now()-act>3600000) return; gone=false; post({t:'live',rv:rv,p:location.pathname,l:l,vid:vid,sid:sid,d:dev()}); }
 function bye(){ if(gone) return; gone=true; post({t:'bye',vid:vid,sid:sid}); }
 ['pointerdown','scroll','keydown'].forEach(function(e){ window.addEventListener(e,function(){ act=Date.now(); },{passive:true,capture:true}); }); setInterval(beat,40000); window.addEventListener('pageshow',function(e){ if(e.persisted) beat(); });
 document.addEventListener('click',function(e){ var a=e.target.closest&&e.target.closest('a[href],[onclick*="jhSendInquiry"]'); if(!a)return; var k='', h=a.getAttribute('href')||'', oc=a.getAttribute('onclick')||''; if(oc.indexOf('jhGoToInquiry')>=0) return;
   var f=oc.match(/jhSendInquiry\(this,\s*'(\w+)'/); if(f){ if(window.jhInqNeedsGuide&&jhInqNeedsGuide(a,f[1])) return; k='form_'+f[1]; }
   else if(/pf\.kakao\.com|kakao\.com\/_/.test(h)) k='kakao'; else if(/line\.me/.test(h)) k='line'; else if(/^tel:/.test(h)) k='tel'; else if(/^sms:/.test(h)) k='sms';
   else if(/ig\.me/.test(h)) k='dm'; else if(/instagram\.com/.test(h)) k='insta'; else if(/place\.naver|map\.naver|naver\.me/.test(h)) k='place'; else if(/blog\.naver/.test(h)) k='blog';
   if(k) post({t:'click',k:k,p:location.pathname,l:l,sid:sid}); },true);
 window.jhTrackClick=function(k){ post({t:'click',k:k,p:location.pathname,l:l,sid:sid}); };
 if(document.readyState==='complete')setTimeout(pv,300); else window.addEventListener('load',function(){ setTimeout(pv,300); });
}catch(e){}})();
/* 문의 양식 미작성 + '바로 상담하기' 미체크 상태에서 채팅 버튼을 누르면 안내 팝업 */
(function(){try{
 var CHAT={kakao:1,line:1,sms:1,instagram:1};
 var ROLES=['name','phone','date','time','length','volume','color','desiredLength','style','note','route'];
 var M={
  ko:['문의 방법을 먼저 선택해 주세요','“문의 양식 작성없이 바로 상담하기”에 체크하거나, 문의 양식을 작성한 뒤 버튼을 눌러주세요.','☑ 바로 상담하기로 진행','✍ 문의 양식 작성하기'],
  en:['Please choose how to inquire first','Check “Consult directly without filling out the form,” or fill out the inquiry form and then tap the button.','☑ Continue with quick consultation','✍ Fill out the form'],
  ja:['まずお問い合わせ方法をお選びください','「フォームを入力せずにすぐ相談する」にチェックするか、お問い合わせフォームを入力してからボタンを押してください。','☑ すぐ相談するで進む','✍ フォームを入力する'],
  zh:['请先选择咨询方式','请勾选“不填写表单直接咨询”，或填写咨询表单后再点击按钮。','☑ 直接咨询','✍ 填写咨询表单'],
  'zh-TW':['請先選擇諮詢方式','請勾選「不填寫表單直接諮詢」，或填寫諮詢表單後再點擊按鈕。','☑ 直接諮詢','✍ 填寫諮詢表單'],
  vi:['Vui lòng chọn cách liên hệ trước','Hãy tích vào “Tư vấn ngay không cần điền mẫu”, hoặc điền mẫu liên hệ rồi nhấn nút.','☑ Tiếp tục tư vấn ngay','✍ Điền mẫu liên hệ'],
  th:['กรุณาเลือกวิธีสอบถามก่อน','ติ๊ก “ปรึกษาทันทีโดยไม่ต้องกรอกแบบฟอร์ม” หรือกรอกแบบฟอร์มแล้วกดปุ่ม','☑ ปรึกษาทันที','✍ กรอกแบบฟอร์ม'],
  es:['Primero elige cómo consultar','Marca “Consultar directamente sin llenar el formulario”, o llena el formulario y luego toca el botón.','☑ Seguir con consulta rápida','✍ Llenar el formulario'],
  hy:['Նախ ընտրեք հարցման եղանակը','Նշեք «Խորհրդակցել առանց ձևաթուղթը լրացնելու» կամ լրացրեք ձևաթուղթը և սեղմեք կոճակը։','☑ Շարունակել արագ խորհրդատվությամբ','✍ Լրացնել ձևաթուղթը']};
 function lang(){ var l=document.documentElement.getAttribute('data-jhlang')||document.documentElement.lang||'ko'; return M[l]?l:(M[l.slice(0,2)]?l.slice(0,2):'ko'); }
 function isEmpty(panel){
  var q=panel.querySelector('[data-role="quickConsult"]'); if(!q||q.checked||q.style.display==='none') return false;
  var dl=panel.querySelector('[data-role="dateLater"]'), nn=panel.querySelector('[data-role="noteNone"]');
  if((dl&&dl.checked)||(nn&&nn.checked)) return false;
  for(var i=0;i<ROLES.length;i++){ var el=panel.querySelector('[data-role="'+ROLES[i]+'"]'); if(el&&String(el.value||'').trim()) return false; }
  return true; }
 window.jhInqNeedsGuide=function(btn,type){ if(!CHAT[type]) return false; var p=btn&&btn.closest&&btn.closest('.jhInqFormPanel'); return !!(p&&isEmpty(p)); };
 function css(){ if(document.getElementById('jhInqGuideCss')) return; var s=document.createElement('style'); s.id='jhInqGuideCss';
  s.textContent='#jhInqGuide{position:fixed;inset:0;z-index:99999;background:rgba(30,10,20,.45);display:flex;align-items:center;justify-content:center;padding:22px}'+
  '#jhInqGuide .gBox{width:100%;max-width:360px;background:#fff;border-radius:20px;padding:24px 20px 18px;box-shadow:0 14px 40px rgba(0,0,0,.25);text-align:center;animation:jhGIn .18s ease-out}'+
  '#jhInqGuide .gIc{font-size:34px;line-height:1;margin-bottom:8px}#jhInqGuide .gT{font-size:18px;font-weight:900;color:#c2185b;margin-bottom:8px;word-break:keep-all}'+
  '#jhInqGuide .gD{font-size:15px;color:#4a4a55;line-height:1.55;margin-bottom:16px;word-break:keep-all}'+
  '#jhInqGuide .gBox{position:relative}#jhInqGuide .gX{position:absolute;top:10px;right:10px;width:34px!important;height:34px;padding:0!important;margin:0!important;border:0;border-radius:50%!important;background:#f5f0f3;color:#8a7a84;font-size:17px!important;font-weight:700;line-height:34px;text-align:center;box-shadow:none}#jhInqGuide button.gQ,#jhInqGuide button.gF{display:block;width:100%;padding:14px;border-radius:12px;font-size:16px;font-weight:800;margin-top:8px;cursor:pointer}'+
  '#jhInqGuide .gQ{background:#ec4899;color:#fff;border:1px solid #d63384;box-shadow:0 4px 10px rgba(236,72,153,.3)}#jhInqGuide .gF{background:#fff;color:#c2185b;border:1px solid #f48fb1}'+
  '@keyframes jhGIn{from{transform:scale(.92);opacity:0}to{transform:none;opacity:1}}'+
  '.jhQcPulse{animation:jhQcP 1s ease-in-out 3;border-radius:10px}@keyframes jhQcP{0%,100%{box-shadow:0 0 0 0 rgba(236,72,153,0)}50%{box-shadow:0 0 0 6px rgba(236,72,153,.35);background:#fff0f6}}';
  document.head.appendChild(s); }
 function close(){ var g=document.getElementById('jhInqGuide'); if(g) g.remove(); }
 function show(btn,type,orig){
  css(); close(); var t=M[lang()], panel=btn.closest('.jhInqFormPanel');
  var g=document.createElement('div'); g.id='jhInqGuide';
  g.innerHTML='<div class="gBox" role="dialog" aria-modal="true"><button type="button" class="gX" aria-label="close">✕</button><div class="gIc">💬</div><div class="gT"></div><div class="gD"></div><button type="button" class="gQ"></button><button type="button" class="gF"></button></div>';
  g.querySelector('.gT').textContent=t[0]; g.querySelector('.gD').textContent=t[1]; g.querySelector('.gQ').textContent=t[2]; g.querySelector('.gF').textContent=t[3];
  g.addEventListener('click',function(e){ if(e.target===g) close(); }); g.querySelector('.gX').onclick=close;
  g.querySelector('.gQ').onclick=function(){ close(); var q=panel.querySelector('[data-role="quickConsult"]'); if(q){ q.checked=true; if(window.jhToggleQuickConsult) jhToggleQuickConsult(q); }
   try{ window.jhTrackClick&&jhTrackClick('form_'+type); }catch(e){} orig.call(window,btn,type); };
  g.querySelector('.gF').onclick=function(){ close(); var n=panel.querySelector('[data-role="name"]'); var lb=panel.querySelector('[data-role="quickConsult"]'); lb=lb&&(lb.closest('label')||lb.parentNode);
   if(lb){ lb.classList.remove('jhQcPulse'); void lb.offsetWidth; lb.classList.add('jhQcPulse'); }
   if(n){ var y=n.getBoundingClientRect().top+window.scrollY-200; window.scrollTo({top:y,behavior:'smooth'}); setTimeout(function(){ try{n.focus({preventScroll:true});}catch(e){} },450); } };
  document.body.appendChild(g); }
 function wrap(){ var o=window.jhSendInquiry; if(typeof o==='function'&&!o.__jhG){
  var w=function(btn,type){ if(window.jhInqNeedsGuide(btn,type)) return show(btn,type,o); return o.apply(this,arguments); }; w.__jhG=1; w.__o=o; window.jhSendInquiry=w; }
  var gi=window.jhGoToInquiry; if(typeof gi==='function'&&!gi.__jhG){
   var gw=function(el){ var r=gi.apply(this,arguments); if(r!==false) return r;
    var hr=el.getAttribute('href')||'', type=/ig\.me|instagram/.test(hr)?'instagram':(/line\.me/.test(hr)?'line':'kakao');
    var scope=el.closest('[id^="subPage"]')||document, panel=null;
    scope.querySelectorAll('.jhInqFormPanel').forEach(function(pn){ if(!panel&&pn.offsetParent!==null) panel=pn; });
    if(panel&&isEmpty(panel)){ var b=panel.querySelector('[onclick*="jhSendInquiry(this,\''+type+'\'"]'); var send=window.jhSendInquiry&&window.jhSendInquiry.__o;
     if(b&&send) setTimeout(function(){ show(b,type,send); },650); }
    return false; }; gw.__jhG=1; window.jhGoToInquiry=gw; } }
 if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',wrap); else wrap();
 window.addEventListener('load',wrap);
}catch(e){}})();
/* 영상 위 글자를 정해진 시간(data-t0초)부터만 보이기 */
(function(){try{document.addEventListener('timeupdate',function(e){var v=e.target;if(!v||v.tagName!=='VIDEO'||!v.parentNode)return;var c=v.parentNode.querySelectorAll('[data-t0]');for(var i=0;i<c.length;i++){var t1=c[i].getAttribute('data-t1'),on=v.currentTime>=parseFloat(c[i].getAttribute('data-t0'))&&(!t1||v.currentTime<parseFloat(t1));if(on!==c[i].classList.contains('jhOn'))c[i].classList.toggle('jhOn',on);}},true);}catch(e){}})();
/* 히어로가 화면에 보이면 부드럽게 등장 */
(function(){try{function go(){var ws=document.querySelectorAll('.welcomeWrap');if(!ws.length)return;if(!('IntersectionObserver' in window)){ws.forEach(function(w){w.classList.add('jhHeroOn');});return;}var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('jhHeroOn');io.unobserve(e.target);}});},{threshold:.25});ws.forEach(function(w){io.observe(w);});}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();}catch(e){}})();
/* 홈페이지 제작 팝업 (index만) */
(function(){try{function go(){var P={web:['jhWebPop','wpMore','wpHide','wpClose','jhWebPopHide'],event:['jhEvtPop','epMore','epHide','epClose','jhEvtPopHide'],class:['jhClsPop','opMore','opHide','opClose','jhClsPopHide']},oc=null;if(!document.getElementById('jhWebPop')&&!document.getElementById('jhEvtPop'))return;var d=new Date(),t=d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(),which=null,tm=false,done=false;
function show(){if(done||!tm||!which)return;done=true;var c=P[which];if(!c)return;var p=document.getElementById(c[0]);if(!p)return;try{if(localStorage.getItem(c[4])===t)return;}catch(e){}
if(which==='class'){if(oc){if(oc.xE!==undefined&&(document.documentElement.getAttribute('data-jhlang')||document.documentElement.lang||'ko')!=='ko')oc.x=oc.xE;['n','d','x'].forEach(function(k){p.querySelectorAll('[data-oc="'+k+'"]').forEach(function(e){if(oc[k]){e.textContent=oc[k];}else if(k==='x')e.closest('small').hidden=true;});});}
p.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a.e3S');if(a)a.href='/class?apply=1&lang='+(document.documentElement.getAttribute('data-jhlang')||document.documentElement.lang||'ko');});}
var cd=p.querySelector('.wpCard'),mr=document.getElementById(c[1]);if(cd&&mr)cd.addEventListener('click',function(e){if(e.target.closest('a,button'))return;location.href=mr.href;});
function close(){p.hidden=true;document.documentElement.style.overflow='';}
document.getElementById(c[3]).onclick=close;document.getElementById(c[2]).onclick=function(){try{localStorage.setItem(c[4],t);}catch(e){}close();};p.addEventListener('click',function(e){if(e.target===p)close();});p.hidden=false;}
fetch('/api/track?cfg=1',{cache:'no-store'}).then(function(r){return r.json();}).then(function(c){which=c.pop||(c.webPop!==false?'web':'off');oc=c.oc||null;show();}).catch(function(){});setTimeout(function(){tm=true;show();},1200);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();}catch(e){}})();

/* 사진·영상 크게 보기: 영상일 때 2배속(2X) 버튼 */
(function(){try{
  function init(){
    var lb=document.getElementById('jhLb'); if(!lb||lb.__spd) return; lb.__spd=1;
    var st=lb.querySelector('.jhLbStage'); if(!st) return;
    var b=document.createElement('button'); b.type='button'; b.className='jhLbSpd'; b.setAttribute('aria-label','2x speed'); b.textContent='2X'; b.hidden=true;
    lb.appendChild(b);
    /* 멈춤·재생 버튼 */
    var pb=document.createElement('button'); pb.type='button'; pb.className='jhLbPau'; pb.hidden=true; lb.appendChild(pb);
    function cv(){ var v=st.querySelectorAll('video'); return v[v.length-1]; }
    function pic(){ var v=cv(),p=!!v&&v.paused&&pb.__h; pb.innerHTML=p?'<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M7.5 4.5v15l12.5-7.5z"/></svg>':'<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><rect x="6" y="5" width="4.2" height="14" rx="1"/><rect x="13.8" y="5" width="4.2" height="14" rx="1"/></svg>'; pb.setAttribute('aria-label',p?'play':'pause'); pb.classList.toggle('on',p); }
    ['click','touchstart','touchend','pointerdown','pointerup','mousedown'].forEach(function(ev){ pb.addEventListener(ev,function(e){ e.stopPropagation(); if(ev==='click'){ e.preventDefault(); var v=cv(); if(!v) return; if(v.paused){ pb.__h=false; var p=v.play(); if(p&&p.catch) p.catch(function(){}); } else { pb.__h=true; v.pause(); } pic(); } },true); });
    ['play','pause'].forEach(function(ev){ st.addEventListener(ev,function(e){ if(ev==='play'&&e.target===cv()) pb.__h=false; pic(); },true); });
    var fast=false;
    function vids(){ return st.querySelectorAll('video'); }
    function apply(){ var v=vids(); b.hidden=pb.hidden=!v.length; pic(); b.classList.toggle('on',fast); for(var i=0;i<v.length;i++){ try{ v[i].playbackRate=fast?2:1; }catch(e){} } }
    ['click','touchstart','touchend','pointerdown','pointerup','mousedown'].forEach(function(ev){ b.addEventListener(ev,function(e){ e.stopPropagation(); if(ev==='click'){ e.preventDefault(); fast=!fast; apply(); } },true); });
    new MutationObserver(function(){ apply(); }).observe(st,{childList:true,subtree:true});
    new MutationObserver(function(){ if(!lb.classList.contains('open')){ fast=false; pb.__h=false; pb.hidden=true; document.querySelectorAll('video').forEach(function(v){ try{ v.playbackRate=1; }catch(e){} }); b.hidden=true; b.classList.remove('on'); } else apply(); }).observe(lb,{attributes:true,attributeFilter:['class']});
    document.addEventListener('ratechange',function(e){ if(fast&&lb.classList.contains('open')&&st.contains(e.target)&&e.target.playbackRate!==2){ try{e.target.playbackRate=2;}catch(_){} } },true);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
  setTimeout(init,1500);
}catch(e){}})();

/* 영상 페이지 '관련 페이지 더 보기' → 해당 영상 위치로 이동 (?v=파일명) */
(function(){try{
  var u=new URL(location.href),k=u.searchParams.get('v'); if(!k) return;
  u.searchParams.delete('v'); try{history.replaceState(history.state,'',u.pathname+u.search+u.hash);}catch(e){}
  function find(){var vs=document.querySelectorAll('video.jhVid');for(var i=0;i<vs.length;i++){var v=vs[i],s=(v.getAttribute('data-src')||v.getAttribute('src')||'')+(v.getAttribute('poster')||'');if(s.indexOf(k)>-1&&v.offsetParent)return v;}return null;}
  function go(){var v=find();if(!v)return false;var box=v.closest('.jhVidBox')||v;var hd=document.querySelector('header');var off=(hd?hd.getBoundingClientRect().height:70)+12;window.scrollTo({top:box.getBoundingClientRect().top+window.pageYOffset-off,behavior:'auto'});return true;}
  var n=0,user=false;['touchstart','wheel','keydown'].forEach(function(e){window.addEventListener(e,function(){user=true;},{once:true,passive:true});});
  function tick(){if(user)return;go();if(++n<8)setTimeout(tick,n<3?250:500);}
  if('scrollRestoration' in history)history.scrollRestoration='manual';
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(tick,100);});else setTimeout(tick,100);
  window.addEventListener('load',function(){if(!user)setTimeout(go,50);});
}catch(e){}})();

/* 홈 팝업·홈페이지 제작 페이지: 사진 카드 넘기기 (점 표시·자동 넘김·끝없이 반복) */
(function(){try{function init(){document.querySelectorAll('.jhEP3').forEach(run);}
function run(p){var t=p&&p.querySelector('.e3Tr');if(!t||t.__on)return;t.__on=1;
var ds=p.querySelectorAll('.e3D i'),n=ds.length,cf=t.firstElementChild.cloneNode(true),cl=t.lastElementChild.cloneNode(true);[cf,cl].forEach(function(c){c.setAttribute('aria-hidden','true');c.tabIndex=-1;});t.appendChild(cf);t.insertBefore(cl,t.firstElementChild);
var c=t.children,user=false,tm=0,still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function step(){return c[1].offsetLeft-c[0].offsetLeft;}
function at(){return Math.round(t.scrollLeft/step());}
function dots(){var k=(at()-1+n)%n;for(var i=0;i<n;i++)ds[i].classList.toggle('on',i===k);}
function jump(i){t.scrollTo({left:step()*i,behavior:'instant'});}
function settle(){var i=at();if(i===0)jump(n);else if(i===n+1)jump(1);dots();}
t.addEventListener('scroll',function(){dots();clearTimeout(tm);tm=setTimeout(settle,130);},{passive:true});
['touchstart','pointerdown','wheel'].forEach(function(e){t.addEventListener(e,function(){user=true;},{passive:true});});
function open(){if(!p.hidden){jump(1);dots();}}
if(p.classList.contains('jhWP')){var lock=function(){document.documentElement.classList.toggle('jhLock',!!document.querySelector('.jhWP:not([hidden])'));};new MutationObserver(lock).observe(p,{attributes:true,attributeFilter:['hidden']});lock();
var go=function(d){user=true;t.scrollTo({left:step()*(at()+d),behavior:still?'instant':'smooth'});},sx=0,sy=0,mv=0,wt=0;
p.addEventListener('wheel',function(e){if(Math.abs(e.deltaY)<=Math.abs(e.deltaX))return;e.preventDefault();if(Math.abs(e.deltaY)<12||Date.now()-wt<600)return;wt=Date.now();go(e.deltaY>0?1:-1);},{passive:false});
/* 위로 밀면 다음, 아래로 밀면 이전 사진: 카드가 손가락을 따라 위아래로 움직임 (좌우는 원래대로) */
var V=null,H=0,ax='',t0=0,anim=false;
function vOn(){var i=at(),q=c[i],r=q.getBoundingClientRect(),B=t.parentNode.getBoundingClientRect();V=document.createElement('div');V.className='e3V';H=r.height;V.style.cssText='left:'+(r.left-B.left)+'px;top:'+(r.top-B.top)+'px;width:'+r.width+'px;height:'+H+'px';
var w=document.createElement('div');[-1,0,1].forEach(function(d){var x=c[(i-1+d+n)%n+1].cloneNode(true);x.removeAttribute('aria-hidden');[].forEach.call(x.querySelectorAll('img'),function(m){m.loading='eager';});x.style.top=d*100+'%';w.appendChild(x);});V.appendChild(w);V.i=i;t.parentNode.appendChild(V);}
function vTo(y){if(V)V.firstChild.style.transform='translateY('+y+'px)';}
function vEnd(y,ms){var d=Math.abs(y)>H*.16||(Math.abs(y)>24&&ms<350)?(y<0?1:-1):0,L=V;if(!L)return;anim=true;mv=Date.now();L.firstChild.style.transition='transform '+(still?0:.26)+'s ease-out';vTo(-d*H);setTimeout(function(){if(d)jump((L.i-1+d+n)%n+1);dots();requestAnimationFrame(function(){requestAnimationFrame(function(){L.remove();});});V=null;anim=false;},still?0:270);}
p.addEventListener('touchstart',function(e){if(anim||V){ax='n';return;}ax=e.touches.length===1&&!e.target.closest('button')?'':'n';sx=e.touches[0].clientX;sy=e.touches[0].clientY;t0=Date.now();},{passive:true});
p.addEventListener('touchmove',function(e){var x=e.touches[0].clientX-sx,y=e.touches[0].clientY-sy,T=e.target.closest('.e3Tr');if(ax===''&&Math.abs(x)+Math.abs(y)>3){ax=Math.abs(y)>Math.abs(x)*.8?'y':'x';if(ax==='y'){user=true;vOn();}}
if((ax!=='x'||!T)&&e.cancelable)e.preventDefault();if(ax==='y'&&V&&!anim){V.y=Math.max(-H,Math.min(H,y));vTo(V.y);}},{passive:false});
['touchend','touchcancel'].forEach(function(k){p.addEventListener(k,function(){if(ax==='y'&&V&&!anim)vEnd(V.y||0,Date.now()-t0);ax='n';},{passive:true});});
p.addEventListener('click',function(e){if(Date.now()-mv<400){e.preventDefault();e.stopPropagation();}},true);}
new MutationObserver(open).observe(p,{attributes:true,attributeFilter:['hidden']});open();window.addEventListener('resize',open);
if(!still&&!p.classList.contains('e3In'))setInterval(function(){if(p.hidden||user||document.hidden)return;t.scrollTo({left:step()*(at()+1),behavior:'smooth'});},3500);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();}catch(e){}})();

/* 홈페이지 제작 페이지: 카드를 누르면 화면 전체로 크게 보기 (폭에 꽉 차게 · 두 손가락/두 번 톡으로 더 확대해 상하좌우 이동) */
(function(){try{function init(){var sec=document.querySelector('.e3In[data-src]')||document.querySelector('.e3In.lg');if(!sec||sec.__fs)return;sec.__fs=1;var tr=sec.querySelector('.e3Tr'),sd=sec.dataset.src&&document.querySelector(sec.dataset.src),src=[].filter.call((sd||tr).children,function(c){return c.getAttribute('aria-hidden')!=='true';}),n=src.length,k=0,box=null,busy=false;
function btn(c,t,l,f){var b=document.createElement('button');b.type='button';b.className=c;b.textContent=t;b.setAttribute('aria-label',l);b.onclick=function(e){e.stopPropagation();f();};box.appendChild(b);}
var V=null;
function put(){var W=innerWidth,H=innerHeight,w=V.w*V.z,h=V.h*V.z;V.x0=V.x1=(W-w)/2;if(w>W+1){V.x0=W-w-8;V.x1=8;}var top=V.z>V.b*1.05?60:8;V.y0=V.y1=(H-h)/2;if(h>H-15){V.y1=top;V.y0=Math.min(top,H-h-104);}V.x=Math.min(V.x1,Math.max(V.x0,V.x));V.y=Math.min(V.y1,Math.max(V.y0,V.y));V.c.style.transform='translate('+V.x+'px,'+V.y+'px) scale('+V.z+')';}
function zoom(z,cx,cy){z=Math.min(V.b*3,Math.max(V.b,z));var r=z/V.z;V.x=cx-(cx-V.x)*r;V.y=cy-(cy-V.y)*r;V.z=z;put();}
function flip(cx,cy){V.c.style.transition='transform .22s ease';var c=V.c;setTimeout(function(){c.style.transition='';},240);zoom(V.z>V.b*1.05?V.b:V.b*1.8,cx,cy);}
function fit(c,b){var B=c.querySelector('.lgB'),v=c.querySelector('.lgV'),g=v.querySelector('.wpInds');if(innerWidth>innerHeight&&innerHeight<=560)return;
var h=(innerHeight-16)/b,m=g?Math.min(170,h*.36):Math.min(150,h*.25),t=B.scrollHeight;c.__h=h;c.style.setProperty('height',h+'px','important');if(t>h-m){var bz=Math.max(.5,(h-m-46)/(t-40));B.style.zoom=bz;B.style.paddingBottom=46/bz+'px';}
if(g){var a=v.clientHeight-30;if(g.offsetHeight>a){var q=Math.max(.5,a/g.offsetHeight);g.style.width=(c.__w-32)/q+'px';g.style.right='auto';g.style.zoom=q;var q2=(v.clientHeight-30)/(g.getBoundingClientRect().height||1);if(q2<1)g.style.zoom=q*q2;g.style.setProperty('top',16/g.style.zoom+'px','important');g.style.left=16/g.style.zoom+'px';}}}
function size(w){var c=w.firstChild,b=Math.min((innerWidth-36)/c.__w,1.35),hz=(innerHeight-16)/c.__h,low=innerWidth>innerHeight&&innerHeight<=560;if(!low&&hz<b){if(hz>=b*.86)b=hz;else fit(c,b);}V={c:c,w:c.__w,h:c.__h,b:b,z:b,x:0,y:999};put();}
function show(i,dx,dy){if(busy)return;var old=box.querySelector('.lgSl'),o=src[i=(i+n)%n],c=o.cloneNode(true),w=document.createElement('div');k=i;w.className='jhEP3 e3In lg lgSl';c.removeAttribute('role');c.removeAttribute('tabindex');c.__w=o.offsetWidth;c.__h=o.offsetHeight;c.style.width=c.__w+'px';c.style.setProperty('height',c.__h+'px','important');w.appendChild(c);box.insertBefore(w,box.firstChild);size(w);box.querySelector('.fsN').textContent=(k+1)+' / '+n;
if(old){if(w.animate&&(dx||dy)){busy=true;var op={duration:260,easing:'cubic-bezier(.2,.7,.2,1)'},T=function(m){return 'translate('+dx*m+'%,'+dy*m+'%)';};w.animate([{transform:T(100)},{transform:'none'}],op);var a=old.animate([{transform:'none'},{transform:T(-100)}],op),end=function(){if(old.parentNode)old.remove();busy=false;};a.onfinish=end;setTimeout(end,400);}else old.remove();}}
function off(){if(!box)return;box.remove();box=null;busy=false;document.documentElement.classList.remove('jhLock');removeEventListener('keydown',key);var c=tr.children;tr.scrollTo({left:(c[1].offsetLeft-c[0].offsetLeft)*(k+1),behavior:'instant'});}
function close(){if(!box)return;if(history.state&&history.state.lgFs)history.back();else off();}
function key(e){var m={ArrowRight:[1,1,0],ArrowDown:[1,0,1],ArrowLeft:[-1,-1,0],ArrowUp:[-1,0,-1]}[e.key];if(e.key==='Escape')close();else if(m){e.preventDefault();show(k+m[0],m[1],m[2]);}}
function open(i){if(box)return;box=document.createElement('div');box.className='lgFs';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');
btn('fsL','\u2039','previous',function(){show(k-1,-1,0);});btn('fsR','\u203A','next',function(){show(k+1,1,0);});btn('fsU','\u2039','up',function(){show(k-1,0,-1);});btn('fsD','\u203A','down',function(){show(k+1,0,1);});btn('fsX','\u00D7','close',close);
var c=document.createElement('div');c.className='fsN';box.appendChild(c);document.body.appendChild(box);document.documentElement.classList.add('jhLock');
var g=null,last=0;function P(e){var a=e.touches[0],b=e.touches[1];return b?{x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}:{x:a.clientX,y:a.clientY,d:0};}
function begin(e){var q=P(e);g={x:q.x,y:q.y,d:q.d,z:V.z,vx:V.x,vy:V.y,multi:(g&&g.multi)||q.d>0,L:V.x>=V.x1-2,R:V.x<=V.x0+2,T:V.y>=V.y1-2,B:V.y<=V.y0+2,btn:!!e.target.closest('button')};}
box.addEventListener('touchstart',function(e){if(e.touches.length===1)g=null;begin(e);},{passive:true});
box.addEventListener('touchmove',function(e){if(e.cancelable)e.preventDefault();if(!g||busy||g.btn)return;var q=P(e);if(q.d&&g.d){V.x=g.vx;V.y=g.vy;V.z=g.z;zoom(g.z*q.d/g.d,g.x,g.y);V.x+=q.x-g.x;V.y+=q.y-g.y;}else if(!q.d){V.x=g.vx+q.x-g.x;V.y=g.vy+q.y-g.y;}put();},{passive:false});
box.addEventListener('touchend',function(e){if(!g||g.btn)return;if(e.touches.length){begin(e);g.multi=true;return;}var t=e.changedTouches[0],dx=t.clientX-g.x,dy=t.clientY-g.y,m=g;g=null;if(m.multi||busy)return;
if(Math.abs(dx)<10&&Math.abs(dy)<10){var now=Date.now();if(now-last<320){last=0;flip(t.clientX,t.clientY);}else last=now;return;}
if(Math.abs(dx)>Math.abs(dy)){if(dx<-45&&m.R)show(k+1,1,0);else if(dx>45&&m.L)show(k-1,-1,0);}else if(dy<-45&&m.B)show(k+1,0,1);else if(dy>45&&m.T)show(k-1,0,-1);},{passive:true});
box.addEventListener('wheel',function(e){e.preventDefault();V.x-=e.deltaX;V.y-=e.deltaY;put();},{passive:false});box.addEventListener('dblclick',function(e){if(!e.target.closest('button')&&!('ontouchstart' in window))flip(e.clientX,e.clientY);});
addEventListener('keydown',key);show(i,0,0);try{history.pushState({lgFs:1},'');}catch(e){}}
addEventListener('popstate',function(){off();});addEventListener('resize',function(){if(!box||!V||busy)return;if(V.z>V.b*1.05)put();else show(k,0,0);});
function pick(e){var c=e.target.closest('.e3S');if(!c||!tr.contains(c))return;e.preventDefault();var all=[].slice.call(tr.children),i=all.indexOf(c)-(all.length>n?1:0);open((i+n)%n);}
tr.addEventListener('click',pick);tr.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(e);}});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();}catch(e){}})();
/* PC 화면을 연 적이 있는 탭: PC 버전 버튼과 태블릿 방향 전환 */
(function(){try{if(!window.__jhPc&&!window.__jhGo&&(sessionStorage.getItem('jhPcV')||navigator.maxTouchPoints>0&&Math.min(screen.width,screen.height)>=600&&Math.max(screen.width,screen.height)>=1000)){var s=document.createElement('script');s.src='/js/jh-pc-back.js';document.head.appendChild(s);}}catch(e){}})();
/* 휴대폰: 맨 아래 작은 글씨 'PC 버전' */
(function(){try{var n=navigator;if(window.__jhPc||window.__jhGo||!(n.maxTouchPoints>0&&!/Windows|CrOS/.test(n.userAgent))||Math.min(screen.width,screen.height)>=600&&Math.max(screen.width,screen.height)>=1000)return;
var T={ko:'PC 버전',en:'PC version',vi:'Bản PC',ja:'PC版',th:'เวอร์ชัน PC',zh:'电脑版','zh-TW':'電腦版',es:'Versión PC',hy:'ԱՀ տարբերակ'};
function add(){var m=location.pathname.match(/^\/(en|vi|ja|th|zh-tw|zh|es|hy)(?=\/|$)/),g=m?(m[1]==='zh-tw'?'zh-TW':m[1]):'ko';
[].forEach.call(document.querySelectorAll('p,footer,div'),function(e){if(e.children.length>12||e.textContent.length>400||e.textContent.indexOf('All Right Reserved')<0||e.querySelector('.jhPcLk')||[].some.call(e.querySelectorAll('p,div,footer'),function(c){return c.textContent.indexOf('All Right Reserved')>=0;}))return;
var a=document.createElement('a');a.className='jhPcLk';a.href='#';a.rel='nofollow';a.textContent=T[g];a.style.cssText='display:table;margin:10px auto 0;padding:8px 14px;color:#b98a9f;font-size:12px;line-height:1.3;text-decoration:underline;text-underline-offset:3px';
a.onclick=function(v){v.preventDefault();v.stopPropagation();window.__jhPcNow=1;try{sessionStorage.setItem('jhPcV','1');}catch(x){}var s=document.createElement('script');s.src='/js/jh-pc-back.js';document.head.appendChild(s);};e.appendChild(a);});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',add);else add();}catch(e){}})();

/* 사진 크게 보기: 키보드 위·아래 화살표도 이전·다음으로 (화면의 ▲▼ 버튼과 같은 동작) */
document.addEventListener('keydown',function(e){if(e.key!=='ArrowUp'&&e.key!=='ArrowDown'||e.altKey||e.ctrlKey||e.metaKey)return;var L=document.querySelector('#jhLb.open'),b=L&&(e.key==='ArrowUp'?L.querySelector('.jhLbUp')||L.querySelector('.jhLbPrev'):L.querySelector('.jhLbDown')||L.querySelector('.jhLbNext'));if(!b||b.style.display==='none')return;e.preventDefault();e.stopImmediatePropagation();b.click();},true);
