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
  var big=function(e){return P!=='price'&&e.offsetHeight>1300&&e.children.length>1&&(e.matches('section.sect,.jhRvList,.jhGal,.jhCoursePhotos,[class*="Gallery"]')||(e.tagName==='DIV'&&!e.className));};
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
  /* 맨 아래 공통 안내(브랜드 사진·간편 문의·평점·요약 카드·맺음말)는 PC에서 안 보이게 */
  var hid=document.createElement('div');hid.hidden=true;hid.className='pcHid';hid.style.setProperty('display','none','important');
  cards=cards.filter(function(d,i){var e=d.firstElementChild,x=cards[i+1];if(e.matches('.equip-photo,.jhInqToggleBtn,.jhRstInq,.jhPointCards,.closing,.jhRate')||e.matches('.item')&&x&&x.firstElementChild.matches('.jhRate')){d.__hd=1;}if(P==='course'){var c=function(y){return y&&!y.querySelector('.sect-h,video')&&y.querySelector('.jhRate,.jhPointCards');},m=d.querySelector('.equip-photo');if(d.querySelector('.jhInqFormPanel')&&!d.querySelector('.sect-h')||c(d)||c(x)&&x.querySelector('.jhRate')&&!d.querySelector('img,video,.sect-h'))d.__hd=1;else if(m)m.style.setProperty('display','none','important');}return true;}).filter(function(d){if(d.__hd)hid.appendChild(d);return !d.__hd;});
  w.appendChild(hid);
  w.insertBefore(box,w.firstChild);
  if(P==='price'&&priceRows(box,cards)) return;
  if(!/^(price|faq|booking)$/.test(P)) return rows(w,box,cards);
  var n=0;function put(){var k=innerWidth>=1680?4:3;n=k;var cs=[];box.querySelectorAll(':scope>.pcCol').forEach(function(c){c.__old=1;});for(var i=0;i<k;i++){var c=document.createElement('div');c.className='pcCol';box.appendChild(c);cs.push(c);}
    cards.forEach(function(d){var m=cs[0];cs.forEach(function(c){if(c.offsetHeight<m.offsetHeight-40)m=c;});m.appendChild(d);});[].slice.call(box.children).forEach(function(c){if(c.__old)c.remove();});}
  put();window.addEventListener('load',function(){setTimeout(function(){var h=[].map.call(box.children,function(c){return c.lastElementChild?c.lastElementChild.getBoundingClientRect().bottom:0;});if(Math.max.apply(0,h)-Math.min.apply(0,h)>900&&scrollY<300)put();},900);});
  window.addEventListener('resize',function(){var k=innerWidth>=1680?4:3;if(k!==n)put();});
}
/* 가격: 01번부터 번호 순서대로, 계산기는 가격표 다음에. 안내와 후기를 높이가 비슷한 것끼리 줄 맞춰 놓음 */
function priceRows(box,cards){
  var f=function(q){return cards.filter(function(d){return d.firstElementChild.matches(q);})[0];},s=function(n){return cards.filter(function(d){var i=d.querySelector('.sect-h .idx');return i&&i.textContent.trim()===n;})[0];};
  var C={calc:f('#mCalc,.jhPrCalc'),a2:s('02'),a3:s('03'),a4:s('04'),a5:s('05'),a6:s('06'),a1:s('01'),inc:f('.jhPrInc'),next:f('.jhPrNext'),opt:f('.jhOptBox'),vid:f('.jhVidCta'),knot:f('.jhKnotBox'),ba:f('.jhPrBA'),rv:f('.jhPrRv'),nt:f('.jhNotice')};
  for(var q in C)if(!C[q]){if(/^a\d$/.test(q))return false;delete C[q];}
  var full=C.calc&&C.inc&&C.next&&C.opt&&C.knot&&C.ba&&C.rv, used=Object.keys(C).map(function(q){return C[q];}),rest=cards.filter(function(d){return used.indexOf(d)<0;});
  box.className='pcRows pcPr';var n=0;
  function put(){var k=innerWidth>=1680?4:3,old=[].slice.call(box.children);n=k;
    var L=full?(k===4?[[['a1',2],['a2','inc'],['a3','next']],[['a4'],['calc'],['a5',2]],[['a6',2],['knot'],['ba','vid']],[['opt',2],['rv'],['nt']]]
      :[[['a1',2],['a2','inc']],[['a3','next'],['a4'],['calc']],[['a5',2],['rv']],[['a6',2],['knot']],[['opt',2],['ba','vid']]])
      :(k===4?[[['a1'],['a2'],['a3'],['a4']],[['a5',2],['a6',2]]]:[[['a1'],['a2'],['a3']],[['a4'],['a5',2]],[['a6',2],['nt']]]).concat([[['inc','next'],['opt'],['calc']],[['knot'],['ba'],['rv','vid']]]);
    L=L.map(function(r){return r.map(function(c){return c.filter(function(x){return typeof x==='number'||C[x];});}).filter(function(c){return typeof c[0]==='string';});}).filter(function(r){return r.length;});
    L.forEach(function(r){var row=document.createElement('div');row.className='pcRow';
      r.forEach(function(c){var sp=typeof c[1]==='number'?c[1]:1,ks=c.filter(function(x){return typeof x==='string';}),h=document.createElement('div');h.className='pcStk';h.style.flex=sp+' 1 '+(20*(sp-1))+'px';
        ks.forEach(function(x){var d=C[x],e=d.firstElementChild;e.classList.toggle('pcFlow',sp>1);if(sp>1)e.style.setProperty('column-count',sp);else e.style.removeProperty('column-count');h.appendChild(d);});row.appendChild(h);});
      box.appendChild(row);});
    if(C.nt&&!C.nt.closest('.pcPr>.pcRow')||C.nt&&old.some(function(o){return o.contains(C.nt);})){var z=document.createElement('div');z.className='pcRow';z.style.display='none';z.appendChild(C.nt);box.appendChild(z);}
    if(rest.length){var t=document.createElement('div');t.className='pcRow';rest.forEach(function(d){t.appendChild(d);});box.appendChild(t);}
    old.forEach(function(o){o.remove();}); }
  put();window.addEventListener('resize',function(){var k=innerWidth>=1680?4:3;if(k!==n)put();});return true;
}
/* 주제별로 끊어 왼쪽→오른쪽 줄 단위로 놓음. 긴 이야기(영상+글)는 옆으로 펼쳐 한 줄 높이에 맞춤 */
function rows(w,box,cards){
  box.className='pcRows';
  /* 사진 바로 뒤에 오는 설명 글은 따로 떼지 않고 그 사진 아래에 붙임 */
  if(P!=='course')cards=cards.filter(function(d,i){var v=cards[i-1];if(!v||v.__tx||d.querySelector('.sect-h,video,img:not(.jhCapClean)')||!d.textContent.trim()||d.textContent.trim().length>760||v.matches('.jhNtC')||!v.querySelector('video,img:not(.jhCapClean)')||v.querySelector('.jhPromoTr,.item p')||v.textContent.trim().length>60)return true;
    while(d.firstChild)v.appendChild(d.firstChild);v.__tx=1;v.classList.add('pcTx');return false;});
  /* 수강 페이지: 넘기는 사진을 맨 위에 모두 펼쳐 놓음 */
  cards=cards.filter(function(d){if(P!=='course'||!d.querySelector('.jhEP3'))return true;d.className='pcWide';w.insertBefore(d,box);return false;});
  var med=function(d){return [].some.call(d.querySelectorAll('video,img:not(.jhCapClean)'),function(x){var q=x.closest('.equip-photo');return !q||q.style.display!=='none';});}, kE=-1;
  var eq=cards.filter(function(d){return d.firstElementChild.matches('.equip-photo');});cards=cards.filter(function(d){return eq.indexOf(d)<0;});
  for(var z0=cards.length-1;z0>0&&cards[z0].firstElementChild.matches('.equip-photo,.jhInqToggleBtn,.jhRstInq,.jhPointCards,.closing,.jhRate,.item');z0--)kE=z0;
  var tail=eq.concat(kE<0?[]:cards.slice(kE)), S=[{h:null,c:[]}];
  (kE<0?cards:cards.slice(0,kE)).forEach(function(d){var h=d.querySelector('.sect-h');if(h)S.push({h:h,c:[d]});else S[S.length-1].c.push(d);});
  /* 사진이 셋 이상인 주제만 제목을 가로로 길게. 한두 장짜리는 카드 안 제목 그대로 이어서 놓음 */
  var G=[],cur=null;S.forEach(function(s){ if(!s.c.length)return;
    if(s.h&&s.c.length>3){var b=document.createElement('div'),f=s.c[0];b.className='pcSec';b.appendChild(s.h);if(!med(f)){b.appendChild(f);f.className='pcSecT';s.c.shift();}G.push({b:b,c:s.c});cur=null;}
    else{if(!cur||cur.b||s.h&&!cur.n){cur={b:null,c:[],n:!!s.h};G.push(cur);} /* 번호(01~)가 시작되면 새 줄에서 */cur.c=cur.c.concat(s.c);} });
  if(G[1]&&!G[0].b&&G[0].c.length===1){G[1].c.unshift(G[0].c[0]);G.shift();}
  var gl=G[G.length-1];if(tail.length&&gl&&!gl.b&&gl.c.length<2&&G.length>1){tail=gl.c.concat(tail);G.pop();}
  cards.forEach(function(d){if(!d.__tx&&!d.querySelector('.jhPhTtl,.sect-h,.item,.jhPromoTr'))d.classList.add('ph');});
  var one=function(d){return d.querySelectorAll('video,img:not(.jhCapClean)').length===1&&!d.querySelector('.sect-h');}; /* 사진·영상 하나 + 글: 글은 아래로 */
  function inner(d){var e=d,c;for(;;){c=[].filter.call(e.children,function(x){return !/SCRIPT|STYLE/.test(x.tagName)&&!x.matches('.sect-h,.jhPhTtl');});if(c.length===1&&!/^(P|IMG|VIDEO|UL)$/.test(c[0].tagName)&&c[0].children.length)e=c[0];else return e;}}
  /* 사진·영상이 칸을 다 채우면, 설명 글은 마지막 칸 밑이 아니라 사진들 아래에 가로로 넓게 */
  function under(d){var e=d.__in,t=[].filter.call(e.children,function(x){return !/SCRIPT|STYLE/.test(x.tagName)&&!x.matches('.jhPhTtl,.sect-h,.jhVidMore');}),z=t[t.length-1],isM=function(x){return x.matches('video,img')||!!x.querySelector('video,img:not(.jhCapClean)');};if(!z)return;z.classList.remove('pcUnd');if(d.__s>1&&z.matches('.jhPromoTr')&&!isM(z)&&t.length-1>=d.__s&&t.slice(0,-1).every(isM))z.classList.add('pcUnd');}
  var n=0;function put(){var k=innerWidth>=1680?4:3,W=(box.clientWidth-20*(k-1))/k;n=k;
    var old=[].slice.call(box.children), me=document.createElement('div');me.className='pcRow';me.style.cssText='visibility:hidden;display:block;width:'+W+'px';box.appendChild(me);
    G.forEach(function(g){g.c.forEach(function(d){var e=d.__in||(d.__in=inner(d));e.classList.remove('pcFlow');e.style.removeProperty('column-count');d.style.flex='';me.appendChild(d);d.__h=d.offsetHeight;d.__fx=d.__h>(one(d)?1700:d.__tx?1250:940)&&e.children.length>1;});});
    G.forEach(function(g){ if(g.b)box.appendChild(g.b);var R=[],r=[],left=k;
      var end=function(){if(!r.length)return;if(left){var x=r.filter(function(c){return c.__fx;}).sort(function(a,b){return b.__h/b.__s-a.__h/a.__s;})[0];while(x&&left&&x.__h/(x.__s+1)>500&&!x.__tx&&x.__s<[].filter.call(x.__in.children,function(y){return !y.matches('.sect-h,.jhPhTtl,.jhVidMore,script,style');}).length){x.__s++;left--;}}R.push([r,left]);r=[];left=k;};
      g.c.forEach(function(d){var s=d.__fx?Math.min(d.__tx?2:k,Math.max(2,Math.round(d.__h/760))):1; if(s>left){if(d.__h/left<(P==='course'?1000:1180))s=left;else end();} if(!left){end();s=Math.min(s,k);} d.__s=s;r.push(d);left-=s;if(!left)end();});end();
      var z=R.length;if(z>1&&R[z-1][0].length===1&&R[z-1][0][0].__s===1&&R[z-2][0].length>2)R[z-1][0].unshift(R[z-2][0].pop());
      R.forEach(function(x){var q=document.createElement('div');q.className='pcRow';x[0].forEach(function(d){d.style.flex='0 0 '+(W*d.__s+20*(d.__s-1))+'px';if(d.__s>1){d.__in.classList.add('pcFlow');d.__in.style.setProperty('column-count',d.__s);}under(d);q.appendChild(d);});box.appendChild(q);});
    });
    if(tail.length){var t=document.createElement('div');t.className='pcCols pcTail';var cs=[];for(var i=0;i<3;i++){var c=document.createElement('div');c.className='pcCol';t.appendChild(c);cs.push(c);}box.appendChild(t);tail.forEach(function(d){var m=cs[0];cs.forEach(function(c){if(c.offsetHeight<m.offsetHeight-40)m=c;});m.appendChild(d);});}
    me.remove();old.forEach(function(o){if(!o.classList.contains('pcSec'))o.remove();}); }
  put();window.addEventListener('load',function(){setTimeout(function(){if(scrollY<300)put();},900);});
  window.addEventListener('resize',function(){var k=innerWidth>=1680?4:3;if(k!==n)put();});
}
/* 윈도우에 없는 새 이모티콘은 네모로 깨져 보여서 비슷한 것으로 바꿔 보여 줌 */
if(/Windows/.test(navigator.userAgent)){var EM={'\u{1FA76}':'\u{1F90D}','\u{1F979}':'\u{1F97A}','\u{1FA77}':'\u{1F497}','\u{1FAF6}':'\u{1F495}','\u{1FA84}':'\u{1F496}','\u{1FAA1}':'\u{1F9F5}'},ER=/[\u{1FA76}\u{1F979}\u{1FA77}\u{1FAF6}\u{1FA84}\u{1FAA1}]/gu,em=function(){var t=document.createTreeWalker(document.body,4),n;while(n=t.nextNode()){ER.lastIndex=0;if(ER.test(n.nodeValue)&&!/^(SCRIPT|STYLE)$/.test(n.parentNode.tagName))n.nodeValue=n.nodeValue.replace(ER,function(c){return EM[c];});}};document.addEventListener('DOMContentLoaded',function(){setTimeout(em,0);});window.addEventListener('load',function(){em();setTimeout(em,1500);});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(go,0);});else go();
}catch(e){document.documentElement.classList.remove('jhPC');var h=document.getElementById('jhPcHide');if(h)h.remove();}})();
