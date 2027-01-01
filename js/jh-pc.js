/* PC 화면: 휴대폰 페이지의 글·사진·가격을 그대로 두고 배치만 PC에 맞게 바꿈 (/api/pc 에서만 불러옴) */
(function(){try{
var H=document.documentElement, P=window.__jhPc||'price';H.classList.add('jhPC','jhPC-'+P);
if(/^video\//.test(P)){P='video1';document.documentElement.classList.add('jhPC-video1');}var A=P==='video1'?'video':P; /* 영상 하나씩 보는 페이지 */
var M=[['gallery','시술 사진 모음집','/gallery'],['video','시술 영상 모음','/video'],['review','고객님 후기','/review'],['suggestion','주현 원장의 제안','/suggestion'],['slim-braid','1mm 슬림 땋기','/slim-braid'],['color-point','컬러·레인보우 포인트','/color-point'],['restoration','붙임머리 복구 솔루션','/restoration'],['price','가격 비용안내','/price'],['booking','예약·오시는 길','/#sub17'],['retouch','리터치·제거 안내','/retouch'],['black-color-cut','블랙빼기·탈색·염색·커트','/black-color-cut'],['care','관리 방법 안내','/care'],['faq','자주 묻는 질문','/#sub10'],['course','붙임머리 수강 교육','/course']];
var I=window.__jhPcI, W=I.t, U=I.u, N=[['','홈'],['gallery','시술 사진'],['video','시술 영상'],['review','고객 후기'],['price','가격'],['booking','예약·오시는 길'],['course','붙임머리 수강']];
function el(h){var d=document.createElement('div');d.innerHTML=h;return d.firstElementChild;}
/* 맨 위 메뉴는 본문을 기다리지 않고 먼저 보여 줌 */
function head(){var hd=el('<div class="pcHd"><div class="pcW"><a class="pcLg" href="'+U('')+'"><small>'+W('티 나지 않는 자연스러움')+'</small>'+W('제이주현 붙임머리')+'</a>'+N.map(function(n){return '<a class="pcNv'+(n[0]===A?' on':'')+'" href="'+U(n[0])+'">'+W(n[1])+'</a>';}).join('')+'</div></div>');hd.querySelector('.pcW').appendChild(I.sel());I.olc(hd.querySelector('a[href*="p=course"]'),'pcNv');return hd;}
window.__jhPcSk=function(){try{var B=document.body,h=window.__jhPcHd=head();B.insertBefore(h,B.firstChild);h.insertAdjacentHTML('afterend','<div class="pcTt" id="jhPcSk" style="min-height:190px"></div>');}catch(e){}};
function go(){try{init();}catch(e){}var h=document.getElementById('jhPcHide');if(h)h.remove();}
function init(){
  var S=document.getElementById('subPage'+({price:12,gallery:14,review:14,course:18,suggestion:8,retouch:14,'slim-braid':7,'color-point':14,'black-color-cut':14,care:14,'class':18,booking:17,faq:10})[P]), R=S||document.body;
  if(S){S.classList.add('pcRoot');S.style.display='block';}
  var main=R.querySelector(S?'main .wrap':'main.wrap'), me=M.filter(function(m){return m[0]===A;})[0]||(P==='web-design'?['web-design','홈페이지 제작','/web-design']:['class','온라인 수강','/class']);
  var t=(R.querySelector('.jhPageH1,.navTitle')||{}).textContent||W(me[1]), sub=R.querySelector('.hero .sub,.heroSection .sub'), wt=R.querySelector('.welcomeText');
  var top=el('<div class="pcTop"></div>');
  var hd=window.__jhPcHd||head(), sk=document.getElementById('jhPcSk');if(sk)sk.remove();
  var tt=el('<div class="pcTt"><h1></h1><p></p><b></b></div>');tt.querySelector('h1').textContent=t.trim();if(sub)tt.querySelector('p').innerHTML=sub.innerHTML;if(wt)tt.querySelector('b').innerHTML=wt.innerHTML.replace(/<br\s*\/?>/gi,' ');
  var mn=el('<div class="pcMn">'+M.map(function(m){return '<a href="'+U(m[0])+'"'+(m[0]===A?' class="on"':'')+'>'+W(m[1])+'</a>';}).join('')+'</div>');
  var ko=I.l==='ko', q=el('<div class="pcQ"><img alt="QR"><span>'+W('휴대폰으로 찍으면')+'<br>'+W('카톡 상담')+'</span><a class="k" target="_blank" rel="noopener" href="https://pf.kakao.com/_DQYZT/chat">'+W('카톡')+'</a><a class="d" target="_blank" rel="noopener" href="https://ig.me/m/j._.joohyun">DM</a><a class="ln2" target="_blank" rel="noopener" href="'+I.line+'">'+W('라인')+'</a></div>');q.querySelector('img').src=ko?window.__jhPcQr||'':I.lineQr;
  var B=document.body;B.insertBefore(mn,B.firstChild);B.insertBefore(tt,mn);B.insertBefore(hd,tt);B.insertBefore(top,hd);B.appendChild(q);(S||B).appendChild(I.mb());if(P==='class'){var sy=function(){var x=document.getElementById('nt').textContent.trim(),h=document.getElementById('hr').innerHTML,w=(document.getElementById('wl')||{}).hidden?'':document.getElementById('wt').innerHTML.replace(/<br\s*\/?>/gi,' ');tt.querySelector('h1').textContent=x||t;tt.querySelector('p').innerHTML=h;tt.querySelector('b').innerHTML=w;tt.querySelector('b').hidden=!w;};sy();['nt','hr','wt'].forEach(function(k){new MutationObserver(sy).observe(document.getElementById(k),{childList:true,subtree:true,characterData:true});});}
  R.querySelectorAll('.priceTable td').forEach(function(d){if(/^₩\s?[\d,]+$/.test(d.textContent.trim())){d.style.whiteSpace='nowrap';d.textContent=d.textContent.trim().replace(/\s/,'');}});
  if(P==='faq'||P==='booking')window.addEventListener('load',function(){setTimeout(function(){try{history.replaceState(history.state,'',location.pathname+(P==='faq'?'#sub10':'#sub17'));}catch(e){}},1200);});
  if(main){main.classList.add('pcMain');if(P==='web-design')web(main,tt);else if(P==='video1'){var vt=main.querySelector('.jhPhTtl');if(vt){tt.querySelector('h1').textContent=vt.textContent.trim();vt.remove();}var vp=tt.querySelector('p');if(!vp.innerHTML)vp.textContent=t.trim();}else if(P!=='video'&&P!=='class')lay(main);}
  /* 안내 페이지끼리는 PC 화면 안에서 이동 */
  document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a||a.target==='_blank'||e.defaultPrevented)return;if(/^\/class\?/.test(a.getAttribute('href'))){e.preventDefault();location.href='/api/pc?p=class'+(/apply=1/.test(a.href)?'&apply=1':'')+(/ask=1/.test(a.href)?'&ask=1':'')+(I.l==='ko'?'':'&l='+I.l);return;}var h=a.getAttribute('href').replace(/^https?:\/\/(www\.)?joo92\.com/,'').replace(/[?].*$/,'').replace(/^\/(en|vi|ja|th|zh-tw|zh|es|hy)(?=\/|#|$)/,'')||'/', m=h==='/'?['','','/']:h==='/web-design'?['web-design']:/^\/video\/[\w-]+$/.test(h)?[h.slice(1)]:M.filter(function(x){return x[2]===h;})[0];if(!m)return;e.preventDefault();location.href=U(m[0]);});
  document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-open]');if(!b||!b.closest('.qBtn,.qBox'))return;var k={'17':'booking','10':'faq'}[b.dataset.open];if(k){e.preventDefault();e.stopImmediatePropagation();location.href=U(k);}},true);
}
/* 홈페이지 제작: 넘기는 카드 5장을 한눈에 펼치고 마지막 칸에 예시·문의 버튼 */
function web(w,tt){var p=tt.querySelector('p');if(!p.innerHTML)p.textContent=W('이 홈페이지가 마음에 드셨나요?');var tr=w.querySelector('.e3Tr'),d=w.querySelector('.wdDemo'),c=w.querySelector('.wdCta');if(!tr||!d||!c)return;var b=document.createElement('div');b.className='pcWd';b.appendChild(d);b.appendChild(c);tr.appendChild(b);tr.querySelectorAll('img').forEach(function(i){i.loading='eager';});}
function lay(w){
  /* 아주 긴 묶음(사진 여러 장이 든 상자)은 작은 카드로 나눔. 제목은 바로 다음 카드에 붙임 */
  var big=function(e){return e.offsetHeight>1300&&e.children.length>1&&(e.matches('section.sect,.jhRvList,.jhGal,.jhCoursePhotos,[class*="Gallery"]')||(e.tagName==='DIV'&&!e.className));};
  function split(e){ if(!big(e)) return [{n:e,h:e.offsetHeight,t:e.matches('.sect-h,.jhPhTtl')}];
    var out=[],cur=null,kids=[].slice.call(e.children).filter(function(c){return !/SCRIPT|STYLE/.test(c.tagName);}).map(split);
    kids.forEach(function(ps){ps.forEach(function(x){ var join=cur&&(cur.t||x.h<90&&!x.t||x.n.matches('.jhPromoTr,p')&&cur.h<1500);
      if(!join){var sh=e.cloneNode(false);sh.removeAttribute('id');cur={n:sh,h:0,t:true};out.push(cur);}
      cur.n.appendChild(x.n);cur.h+=x.h;cur.t=cur.t&&x.t; });});
    e.remove();return out; }
  var L=[];[].slice.call(w.children).forEach(function(e){ if(/SCRIPT|STYLE/.test(e.tagName)||e.matches('.qBox,.foot')) return; L=L.concat(split(e)); });
  var G=[],last=null;L.forEach(function(x){ if(last&&(x.h<3&&!x.n.matches('.jhFeatBox')||last.t)) G[G.length-1].push(x.n); else G.push([x.n]); last=x; });
  if(P==='price'){var f=function(g){var e=g[0];return e.id==='mCalc'||e.querySelector('#mCalc')?0:e.matches('.jhPrCalc')?0:e.querySelector('.priceTable')?1:e.matches('.jhOptBox')?2:e.matches('.jhPrInc')?3:4;};G=G.map(function(g,i){return [g,f(g),i];}).sort(function(a,b){return a[1]-b[1]||a[2]-b[2];}).map(function(x){return x[0];});}
  var box=document.createElement('div');box.className='pcCols';
  var cards=G.map(function(g){var d=document.createElement('div');d.className='pcC'+(g[0].matches('.sect,.item,.sect-h,.jhPrCalc,.jhPrInc,.jhPrRv,.jhPrBA,.jhPrNext,.jhPointCards,.closing,a,button')?' tx':'');g.forEach(function(e){d.appendChild(e);});g[0].style.setProperty('margin-top','0','important');g[0].style.setProperty('top','0','important');return d;});
  w.insertBefore(box,w.firstChild);
  var n=0;function put(){var k=innerWidth>=1680?4:3;n=k;var cs=[];box.querySelectorAll(':scope>.pcCol').forEach(function(c){c.__old=1;});for(var i=0;i<k;i++){var c=document.createElement('div');c.className='pcCol';box.appendChild(c);cs.push(c);}
    cards.forEach(function(d){var m=cs[0];cs.forEach(function(c){if(c.offsetHeight<m.offsetHeight-40)m=c;});m.appendChild(d);});[].slice.call(box.children).forEach(function(c){if(c.__old)c.remove();});}
  put();window.addEventListener('load',function(){setTimeout(function(){var h=[].map.call(box.children,function(c){return c.lastElementChild?c.lastElementChild.getBoundingClientRect().bottom:0;});if(Math.max.apply(0,h)-Math.min.apply(0,h)>900&&scrollY<300)put();},900);});
  window.addEventListener('resize',function(){var k=innerWidth>=1680?4:3;if(k!==n)put();});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(go,0);});else go();
}catch(e){document.documentElement.classList.remove('jhPC');var h=document.getElementById('jhPcHide');if(h)h.remove();}})();
