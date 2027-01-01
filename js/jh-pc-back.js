/* 태블릿·PC 화면 전환: PC 화면을 연 적이 있는 탭과 태블릿에서만 움직임 (js/jh-head.js 와 class.html 이 불러옴) */
(function(){try{
var S=sessionStorage, m=location.pathname.match(/^\/(en|vi|ja|th|zh-tw|zh|es|hy)(?=\/|$)/), l=m?(m[1]==='zh-tw'?'zh-TW':m[1]):null;
var TX={ko:'PC 버전으로 보기',en:'View PC version',vi:'Xem bản PC',ja:'PC版で見る',th:'ดูเวอร์ชัน PC',zh:'查看电脑版','zh-TW':'查看電腦版',es:'Ver versión PC',hy:'ԱՀ տարբերակ'};
function tab(){return navigator.maxTouchPoints>0&&Math.min(screen.width,screen.height)>=600&&Math.max(screen.width,screen.height)>=1000;}
function land(){return matchMedia('(orientation:landscape)').matches;}
function lang(){return l||(location.pathname==='/class'&&document.documentElement.getAttribute('data-jhlang'))||'ko';}
function url(){var g=lang(),p=location.pathname.replace(/^\/(en|vi|ja|th|zh-tw|zh|es|hy)(?=\/|$)/,'').replace(/\/$/,'').replace(/^\//,'').split('/')[0],o=[],b;
if(!p){b=document.querySelector('.subOpen #subPage10[aria-hidden="false"]')||location.hash==='#sub10'?'faq':document.querySelector('.subOpen #subPage17[aria-hidden="false"]')||location.hash==='#sub17'?'booking':'';p=b;}
if(p)o.push('p='+p);if(p==='class')['apply','ask'].forEach(function(k){if(new RegExp('[?&]'+k+'=1').test(location.search))o.push(k+'=1');});if(g!=='ko')o.push('l='+g);return '/api/pc'+(o.length?'?'+o.join('&'):'');}
function go(f){if(f)S.setItem('jhPcF',f);location.replace(url());}
function chk(){var c=location.pathname==='/class';if(c&&(/[?&]pc=0/.test(location.search)||!S.getItem('jhPcV')))return;if((tab()&&land()||c&&innerWidth>=1200&&matchMedia('(pointer:fine)').matches)&&!/^\/([a-z-]+\/)?web-design/.test(location.pathname)&&S.getItem('jhPcF')!=='m'&&!/\/video\/./.test(location.pathname)&&!document.querySelector('.fs video'))go();}
if(window.__jhPcNow){go('pc');return;}
chk();
/* 기기를 돌리면 직접 고른 것은 지우고 방향에 맞춤 */
matchMedia('(orientation:landscape)').addEventListener('change',function(){if(!tab())return;S.removeItem('jhPcF');setTimeout(chk,150);});
function btn(){
/* 휴대폰은 떠 있는 버튼 없이 맨 아래 글씨로만 (js/jh-head.js). 온라인 수강 페이지는 관리자 기기에서만 여기서 넣음 */
var K=location.pathname==='/class'&&localStorage.getItem('jhAdmDevice')==='1';
if(navigator.maxTouchPoints>0&&!/Windows|CrOS/.test(navigator.userAgent)&&!tab()){if(location.pathname!=='/class'||localStorage.getItem('jhAdmDevice')!=='1')return;
[].forEach.call(document.querySelectorAll('p'),function(e){if(e.textContent.indexOf('All Right Reserved')<0||e.querySelector('.jhPcLk'))return;var a=document.createElement('a');a.className='jhPcLk';a.href='#';a.textContent=(TX[lang()]||TX.ko);a.style.cssText='display:table;margin:10px auto 0;padding:8px 14px;color:#b98a9f;font-size:12px;line-height:1.3;text-decoration:underline;text-underline-offset:3px';a.onclick=function(v){v.preventDefault();S.setItem('jhPcV','1');go('pc');};e.appendChild(a);});return;}
/* 태블릿은 항상, PC는 모바일 버전을 골랐을 때 떠 있는 버튼으로 */
if(!K&&(location.pathname==='/class'||S.getItem('jhPcF')!=='m'&&!tab())||/web-design/.test(location.pathname)||!K&&/[?&]pc=0/.test(location.search))return;var b=document.createElement('button');b.type='button';b.id='jhPcBack';b.textContent='🖥️ '+(TX[lang()]||TX.ko);b.style.cssText='position:fixed;left:12px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:60;border:1.5px solid #f48fb1;border-radius:99px;background:#fff;color:#c2185b;font:700 14px/1.2 -apple-system,BlinkMacSystemFont,"Noto Sans KR",sans-serif;padding:11px 15px;box-shadow:0 6px 18px rgba(120,20,70,.25);cursor:pointer';b.onclick=function(){go('pc');};document.body.appendChild(b);}
if(document.body)btn();else document.addEventListener('DOMContentLoaded',btn);
}catch(e){}})();
