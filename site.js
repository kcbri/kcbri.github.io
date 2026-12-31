const $=(q,n=document)=>n.querySelector(q),$$=(q,n=document)=>[...n.querySelectorAll(q)];
const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});   // 한국 날짜
const kdate=d=>{const [y,m,n]=d.split('-').map(Number);return !n?`${y}년 ${m}월`:`${y}년 ${m}월 ${n}일 ${'일월화수목금토'[new Date(Date.UTC(y,m-1,n)).getUTCDay()]}요일`};
const still=matchMedia('(prefers-reduced-motion:reduce)');

// 전체메뉴 창
{
 const box=$('.full');   // 중국어 쪽에는 없다
 if(box)$('.all').addEventListener('click',()=>box.showModal());
 if(box)box.addEventListener('click',e=>{if(e.target===box||e.target.closest('.x,a'))box.close()});
}
// 휴대폰에서 옆으로 긴 작은 메뉴는 지금 보고 있는 항목이 보이게 민다
{const ul=$('aside ul'),on=ul&&$('[aria-current]',ul);if(on)ul.scrollLeft=on.offsetLeft-ul.offsetLeft-16}
addEventListener('pageshow',e=>{if(e.persisted)$$('dialog[open]').forEach(d=>d.close())});
// 조금 내리면 '맨 위로' 단추가 나온다
{const b=$('.to-top'),f=()=>b.classList.toggle('on',scrollY>300);addEventListener('scroll',f,{passive:true});f();b.addEventListener('click',e=>{e.preventDefault();scrollTo({top:0})})}

// ───────── 구글 시트에서 글 불러오기 ─────────
// 먼저 저장된 내용(data.js)이나 지난번에 읽은 내용을 보여 주고, 시트를 읽어 달라진 것이 있으면 바꿔 그린다. 시트를 읽지 못하면 저장된 내용이 그대로 보인다
const K=window.KCBRI||{sheet:'',data:{}},NEED={공지행사:'게시일',언론보도:'매체',월례연구회:'발표자',사진:'행사명',임원:'소속',저서:'출판사',산학세미나:'발표자',연구센터:'책임자',시상:'수상자',기관회원:'로고'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const iso=s=>{const m=String(s||'').match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);return m?`${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`:''};   // 2026-11-11, 2026. 11. 11, 2026/11/11 모두 읽는다
const web=s=>/^https?:\/\/\S+$/i.test(s=String(s||'').trim())?s:'';
// 사진 칸에는 구글 드라이브 공유 주소나 assets의 파일 이름을 적는다
const pic=(s,big)=>{s=String(s||'').trim();const id=(s.match(/drive\.google\.com\/(?:file\/d\/|(?:open|uc|thumbnail)\?(?:.*&)?id=)([\w-]{20,})/)||[])[1];if(id)return `https://drive.google.com/thumbnail?id=${id}&sz=w${big?1800:1000}`;if(/^assets\/[\w.-]+$/.test(s))return big?s:s.replace(/^(assets\/(?:event|poster)-.*)\.jpg$/,'$1-s.jpg');return web(s)};
const a=(u,h,c='')=>`<a${c?` class="${c}"`:''} href="${esc(u)}"${web(u)?' target="_blank" rel="noopener"':''}>${h}</a>`;
const OUT='<i class="out" aria-hidden="true"></i><span class="vh"> 새 창에서 열림</span>',tail=t=>{t=esc(t);const i=t.lastIndexOf(' ')+1;return `${t.slice(0,i)}<span class="nw">${t.slice(i)}${OUT}</span>`};
const parse=t=>{const out=[];let row=[],v='',q=false;for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c==='"'){if(t[i+1]==='"'){v+='"';i++}else q=false}else v+=c}else if(c==='"')q=true;else if(c===','){row.push(v);v=''}else if(c==='\n'){row.push(v);out.push(row);row=[];v=''}else if(c!=='\r')v+=c}if(v||row.length){row.push(v);out.push(row)}const [head=[],...rows]=out,list=rows.filter(r=>r.some(x=>x.trim())).map(r=>Object.fromEntries(head.map((h,i)=>[h.trim(),(r[i]||'').trim()]).filter(x=>x[0])));list.head=head.map(h=>h.trim());return list};
const store=(t,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem('kcbri:'+t));localStorage.setItem('kcbri:'+t,JSON.stringify(v))}catch{return null}};
const now={},get=t=>now[t]??=(K.sheet&&store(t))||K.data[t]||[];
const pull=async t=>{
 const r=await fetch(`https://docs.google.com/spreadsheets/d/${K.sheet}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(t)}`);if(!r.ok)return false;
 const rows=parse(await r.text());if(!rows.head.includes(NEED[t])||JSON.stringify(rows)===JSON.stringify(get(t)))return false;
 now[t]=rows;store(t,rows);return true;
};
const newest=(x,y)=>x.d<y.d?1:x.d>y.d?-1:0;
const ids=(list,c)=>{const seen={};return list.map(x=>{const k=c+x.d.replaceAll('-','');seen[k]=(seen[k]||0)+1;return {...x,id:k+(seen[k]>1?'-'+seen[k]:'')}})};
const news=()=>ids(get('공지행사').map(r=>({d:iso(r.게시일),k:r.구분||'공지',t:r.제목,b:r.내용||'',e:iso(r.행사일),u:web(r.링크)})).filter(r=>r.d&&r.t).sort(newest),'n');
const press=()=>get('언론보도').map(r=>({d:iso(r.날짜),k:r.구분||'보도',m:r.매체,n:r.이름,t:r.제목,u:web(r.링크)})).filter(r=>r.d&&r.t).sort(newest);
// 날짜가 정해지지 않은 달은 2027-02처럼 달만 적는다. 그 달이 끝날 때까지 다음 연구회로 본다
const month=s=>{const m=String(s||'').match(/(\d{4})\D+(\d{1,2})(?!\d)/);return m?`${m[1]}-${m[2].padStart(2,'0')}`:''},until=d=>d.length<8?d+'-31':d;
const meets=()=>get('월례연구회').map(r=>({d:iso(r.날짜)||month(r.날짜),t:r.주제||'',w:r.발표자?r.발표자+(r.소속?`(${r.소속})`:''):''})).filter(r=>r.d).sort((x,y)=>-newest(x,y));
const albums=()=>ids(get('사진').map(r=>({d:iso(r.날짜),t:r.행사명,p:r.장소||'',s:(r.사진||'').split(/[\s,]+/).filter(x=>pic(x))})).filter(r=>r.d&&r.t&&r.s.length).sort(newest),'e');
const nextMeet=()=>meets().find(m=>until(m.d)>=today);
const industry=()=>get('산학세미나').map(r=>({d:iso(r.날짜),t:r.제목||'',w:r.발표자||'',p:r.장소||''})).filter(r=>r.d&&r.t).sort(newest);
// 행사일이 남은 글은 가까운 행사부터 맨 위에 '예정'으로 고정하고, 날짜가 지나면 저절로 작성일 자리로 내려간다
const posts=()=>{const l=news(),up=l.filter(x=>x.e>=today).sort((x,y)=>x.e<y.e?-1:1);return [...up.map(x=>({...x,up:true})),...l.filter(x=>!(x.e>=today))]};
const here=()=>decodeURIComponent(location.hash.slice(1));

// 게시판: 쪽 번호, 한 쪽에 보이는 글 수, 제목 검색. rows는 [구분, 제목 HTML, 날짜, 검색할 글, 맨 위에 고정할지]
const board=(box,rows)=>{
 const s=box.state||={per:10,page:1,q:''};
 if(!box.firstChild){
  box.className='bbs';box.innerHTML=`<div class="tool"><select aria-label="한 쪽에 보이는 글 수"><option value="10">10개씩</option><option value="20">20개씩</option></select></div><table class="board"><thead><tr><th scope="col">번호</th><th scope="col">구분</th><th scope="col">제목</th><th scope="col">날짜</th></tr></thead><tbody></tbody></table><nav class="pages" aria-label="쪽 번호"></nav><form class="find" role="search"><label for="q">제목</label><input id="q" type="search" placeholder="검색어를 입력해 주세요"><button type="submit" aria-label="검색"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.500 5.500"/></svg></button></form>`;
  $('select',box).addEventListener('change',e=>{s.per=+e.target.value;s.page=1;board(box,box.rows)});
  const find=()=>{s.q=$('#q',box).value.trim().toLowerCase();s.page=1;board(box,box.rows)};$('.find',box).addEventListener('submit',e=>{e.preventDefault();find()});$('#q',box).addEventListener('search',find);
 }
 box.rows=rows;const all=rows.map((r,i)=>[rows.length-i,...r]),hit=s.q?all.filter(r=>r[4].toLowerCase().includes(s.q)):all,last=Math.max(1,Math.ceil(hit.length/s.per));s.page=Math.min(s.page,last);
 $('tbody',box).innerHTML=hit.slice((s.page-1)*s.per,s.page*s.per).map(r=>`<tr${r[5]?' class="up"':''}><td class="no">${r[5]?'<em>예정</em>':r[0]}</td><td class="k">${esc(r[1])}</td><td class="t">${r[2]}</td><td class="d">${r[3]}</td></tr>`).join('')||`<tr class="none"><td colspan="4">${s.q?'찾는 글이 없습니다.':'아직 등록된 글이 없습니다.'}</td></tr>`;
 $('.pages',box).replaceChildren(...Array.from({length:last},(_,i)=>{const b=document.createElement('button');b.type='button';b.textContent=i+1;b.setAttribute('aria-label',`${i+1}쪽`);if(i+1===s.page)b.setAttribute('aria-current','page');b.addEventListener('click',()=>{s.page=i+1;board(box,box.rows);box.scrollIntoView({block:'start'})});return b}));
};
// 글 본문: 빈 줄은 문단, '일시 | 내용' 줄은 표, '그림 | 주소 | 설명'은 그림, '## 발표' 아래 '이름 | 소속 | 제목 | 링크이름 주소' 줄은 발표 목록이 된다
const inline=t=>esc(t).replace(/https?:\/\/[^\s<]+/g,u=>`<a class="u" href="${u}" target="_blank" rel="noopener">${u}</a>`);
const body=t=>String(t).trim().split(/\n\s*\n/).map(p=>{
 const L=p.split('\n').map(x=>x.trim()).filter(Boolean),cells=l=>l.split(' | ').map(x=>x.trim());if(!L.length)return '';
 if(/^그림 \| /.test(L[0])){const [,src,alt='']=cells(L[0]);return pic(src,1)?`<a class="pic" href="${esc(pic(src,1))}" target="_blank" rel="noopener"><img src="${esc(pic(src,1))}" alt="${esc(alt)}"></a>`:''}
 if(/^## /.test(L[0]))return `<h3>${esc(L[0].slice(3))}</h3><ul class="talks">${L.slice(1).map(l=>{const [n,o='',t='',...ls]=cells(l),rs=ls.map(x=>[x.slice(0,x.lastIndexOf(' ')),web(x.slice(x.lastIndexOf(' ')+1))]).filter(x=>x[1]);return `<li><div><b>${esc(n)}</b><span>${esc(o)}</span></div><div><p>${esc(t)}</p>${rs.length?`<p class="ref">${rs.map(x=>a(x[1],esc(x[0])+OUT)).join('')}</p>`:''}</div></li>`}).join('')}</ul>`;
 if(L.every(l=>l.includes(' | ')))return `<table class="info"><tbody>${L.map(l=>{const [k,...v]=cells(l);return `<tr><th scope="row">${esc(k)}</th><td>${inline(v.join(' | ')).replace(/\[(.+?)\]/g,'<small>$1</small>')}</td></tr>`}).join('')}</tbody></table>`;
 return `<p>${L.map(inline).join(' <br>')}</p>`;
}).join('');
const headOf=(t,dl)=>`<div class="view-head"><h2>${esc(t)}</h2><dl>${dl.filter(x=>x[1]).map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div>`;
const thumb=x=>`<img src="${esc(pic(x))}" alt="" loading="lazy">`;
const names=rows=>`<ul class="names">${rows.map(r=>`<li><b>${esc(r.이름)}</b><span>${esc(r.소속)}</span></li>`).join('')}${'<li class="pad" aria-hidden="true"></li>'.repeat((3-rows.length%3)%3)}</ul>`;

const rings=(c,h)=>`<svg class="art" viewBox="0 0 150 210" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g transform="translate(98 158) rotate(-24) scale(1 .62)"><g fill="none" stroke="${c}">${[22,28,34,40,46,70,77,84,91,98].map(r=>`<circle r="${r}"/>`).join('')}</g><path d="M-4 18L10 5L97 89L67 89Z" fill="${h}"/></g></svg>`;
const shelf=()=>`<ul class="books">${get('저서').filter(r=>r.제목).map((r,i)=>{const img=pic(r.표지,1),u=web(r.링크),c=['navy','yellow','red'][i%3],inner=`<div class="cover">${img?`<img src="${esc(img)}" alt="" loading="lazy">`:rings(...[['#b9c4ea','#d23420'],['#d8c06a','#d23420'],['#e9b8b0','#fdda4d']][i%3])+`<b>${esc(r.제목)}</b><small>${esc(r.저자)}</small>`}</div><div class="note">${r.소개?`<em>${esc(r.소개)}</em>`:''}<strong>${esc(r.제목)}</strong>${r.부제?`<span>${esc(r.부제)}</span>`:''}<p>${esc(r.저자)}<br>${esc([r.출판사,r.연도].filter(Boolean).join(', '))}</p>${u?`<i class="buy">${/yes24/i.test(u)?'YES24에서 보기':'책 보기'}${OUT}</i>`:''}</div>`;return `<li class="${c}">${u?a(u,inner):`<div class="a">${inner}</div>`}</li>`}).join('')}</ul>`;

const years=(rows,of,li)=>[...new Set(rows.map(of))].map(y=>`<section class="year"><h2>${esc(y)}</h2><ul>${rows.filter(r=>of(r)===y).map(li).join('')}</ul></section>`).join('');
const face=r=>{const img=pic(r.그림,1);return `<figure class="face">${img?`<img src="${esc(img)}" alt="" width="700" height="300">`:''}<b>${esc(r.이름).replace(/^KCBRI /,'<small lang="en">KCBRI</small>')}</b></figure>`};

const ABC=['고문','이사'];   // 이름을 가나다 순으로 보여 주는 직함
const VIEWS={
 'home-news':[['공지행사'],n=>{n.innerHTML=`<ul>${posts().slice(0,7).map(x=>`<li>${a('notice.html#'+x.id,`<time datetime="${x.d}">${x.d}</time><em${x.up?'':' class="no"'}>${x.up?'예정':esc(x.k)}</em><span>${esc(x.t)}</span>`)}</li>`).join('')}</ul>`}],
 'home-press':[['언론보도'],n=>{n.innerHTML=`<ul>${press().slice(0,7).map(x=>`<li>${a(x.u||'press.html',`<time datetime="${x.d}">${x.d}</time><em class="no">${esc(x.m)}</em><span>${esc((x.n?x.n+', ':'')+x.t.replace(/「[^」]+」\s*/,''))}</span>`)}</li>`).join('')}</ul>`}],
 'home-gallery':[['사진'],n=>{const al=albums(),p=al.map(x=>[x,x.s[0]]);for(const x of al)if(x.s[1])p.push([x,x.s.at(-1)]);n.innerHTML=`<ul>${p.slice(0,3).map(([x,s])=>`<li>${a('gallery.html#'+x.id,`${thumb(s)}<span>[${x.d}]<br>${esc(x.t)}</span>`)}</li>`).join('')}</ul>`}],
 press:[['언론보도'],n=>board(n,press().map(x=>{const t=(x.n?x.n+', ':'')+x.t,h=`<span class="md">[${esc(x.m)}]</span> `;return [x.k,x.u?a(x.u,h+tail(t)):h+esc(t),x.d,x.m+t]}))],
 news:[['공지행사','사진'],n=>{
  const list=posts(),p=list.find(x=>x.id===here());document.querySelector('article').classList.toggle('reading',!!p);
  if(p){const al=p.e&&albums().find(x=>x.d===p.e);n.innerHTML=headOf(p.t,[['작성일',p.d],['행사일',p.e]])+`<div class="txt">${body(p.b)||'<p></p>'}</div><div class="back"><a class="btn dark" href="#">목록</a>${al?`<a class="btn line" href="gallery.html#${al.id}">행사 사진 보기</a>`:''}${p.u?a(p.u,'관련 링크 열기'+OUT,'btn line'):''}</div>`;n.board=null;return}
  if(!n.board){n.innerHTML='<div></div>';n.board=n.lastElementChild}
  board(n.board,list.map(x=>[x.k,`<a href="#${x.id}">${esc(x.t)}</a>`,x.d,x.t+x.b,x.up]));
 }],
 gallery:[['사진'],n=>{
  const al=albums(),x=al.find(x=>x.id===here());document.querySelector('article').classList.toggle('reading',!!x);
  n.innerHTML=x?headOf(x.t,[['일자',x.d],['장소',x.p]])+`<div class="shots">${x.s.map((s,i)=>`<a href="${esc(pic(s,1))}" target="_blank" rel="noopener"><img src="${esc(pic(s))}" alt="${esc(x.t)} ${/poster/.test(s)?'포스터':'사진 '+(i+1)}" loading="lazy"></a>`).join('')}</div><div class="back"><a class="btn dark" href="#">목록</a></div>`
   :`<ul class="gal">${al.map(x=>`<li><a href="#${x.id}">${thumb(x.s[0])}<b>${esc(x.t)}</b><span>${x.d}</span></a></li>`).join('')}</ul>`;
 }],
 books:[['저서'],n=>{n.innerHTML=shelf()}],
 // 모든 쪽 맨 아래의 기관과 기업 로고. 다섯 개까지는 한 줄로 두고, 여섯 개부터는 왼쪽으로 흐른다. 로고 칸이 비면 이름을 글자로 보여 준다
 partners:[['기관회원'],n=>{const r=get('기관회원').filter(r=>r.이름),flow=r.length>5,row=copy=>r.map(r=>{const img=pic(r.로고,1),u=web(r.링크),x=img?`<img src="${esc(img)}" alt="${copy?'':esc(r.이름)}">`:`<b>${esc(r.이름)}</b>`;return `<li${copy?' aria-hidden="true"':''}>${u?`<a href="${esc(u)}" target="_blank" rel="noopener"${copy?' tabindex="-1"':''}>${x}</a>`:x}</li>`}).join('');n.innerHTML=r.length?`<div class="wrap${flow?' flow':''}"><ul style="--s:${r.length*5}s">${row()}${flow?row(1):''}</ul></div>`:''}],
 clock:[['월례연구회'],n=>n.draw?.()],
 // 산학세미나와 수상자: 해마다 묶어 최근 것부터 보인다
 industry:[['산학세미나'],n=>{const r=industry();n.innerHTML=r.length?years(r,x=>x.d.slice(0,4),x=>`<li><time datetime="${x.d}">${+x.d.slice(5,7)}. ${+x.d.slice(8)}.</time><div><b>${esc(x.t)}</b><span>${esc([x.w,x.p].filter(Boolean).join(', '))}</span></div></li>`):'<p class="none-box">첫 세미나 일정이 정해지면 이곳에 올립니다.</p>'}],
 centers:[['연구센터'],n=>{n.innerHTML=`<ul class="centers">${get('연구센터').filter(r=>r.이름).map(r=>{const l=$$('.gnb li li a').find(x=>x.textContent===r.이름),h=`${face(r)}<div><p>${esc(r.소개)}</p></div>`;return `<li>${l?a(l.getAttribute('href'),h):`<div class="a">${h}</div>`}</li>`}).join('')}</ul>`}],
 center:[['연구센터'],n=>{const r=get('연구센터').find(r=>r.이름===n.dataset.name);n.innerHTML=r?`${face(r)}${body(r.소개).replace('<p>','<p class="say">')}<table class="info"><tbody>${[['연구 주제',r.주제],['책임자',r.책임자],['모임',r.모임]].filter(x=>x[1]).map(x=>`<tr><th scope="row">${x[0]}</th><td>${esc(x[1])}</td></tr>`).join('')}</tbody></table>`:''}],
 award:[['시상'],n=>{n.innerHTML=get('시상').filter(r=>r.상===n.dataset.name&&!r.수상자&&r.내용).map(r=>body(r.내용).replaceAll('<p>','<p class="say">')).join('')}],
 winners:[['시상'],n=>{const k=n.dataset.name,r=get('시상').filter(r=>r.수상자&&(!k||r.상===k)).sort((x,y)=>x.연도<y.연도?1:-1);n.innerHTML=r.length?(k?'<h2 class="h">역대 수상자</h2>':'')+years(r,x=>x.연도,x=>`<li>${k?(pic(x.사진)?`<img src="${esc(pic(x.사진))}" alt="" loading="lazy">`:''):`<time>${esc(x.상)}</time>`}<div><b>${esc(x.수상자)}</b><span>${esc([x.소속,x.내용].filter(Boolean).join(', '))}</span></div></li>`):k?'':'<p class="none-box">첫 수상자는 시상 뒤에 이곳에 올립니다.</p>'}],
 topics:[['월례연구회'],n=>{const r=meets().filter(m=>m.t);n.innerHTML=r.length?`<h2 class="h">발표 주제</h2><table class="grid sched"><thead><tr><th scope="col">날짜</th><th scope="col">주제</th><th scope="col">발표자</th></tr></thead><tbody>${r.map(m=>`<tr><td class="nw">${kdate(m.d)}</td><td class="l">${esc(m.t)}</td><td>${esc(m.w)}</td></tr>`).join('')}</tbody></table>`:''}],
 people:[['임원','연구센터'],n=>{
  const all=get('임원').filter(r=>r.이름),abc=(x,y)=>x.이름.localeCompare(y.이름,'ko'),of=k=>{const l=all.filter(r=>r.구분===k);return ABC.includes(k)?l.sort(abc):l},one=r=>`${r.비고?esc(r.비고)+' ':''}${esc(r.이름)} <small>(${esc(r.소속)})</small>`,line=(k,id='')=>of(k).length?`<h2 class="h"${id}><i>${k.length===2?k[0]+'<u></u>'+k[1]:k}${ABC.includes(k)&&of(k).length>1?'<small>(가나다 순)</small>':''}</i><div>${of(k).map(r=>`<span>${one(r)}</span>`).join('')}</div></h2>`:'';
  const com=[...new Set(of('분과위원장').map(r=>r.비고))].filter(Boolean),node=k=>of(k)[0]?`<div class="node"><span>${k}</span><b>${esc(of(k)[0].이름)}</b></div>`:'';
  n.innerHTML=`<div class="chart">${node('원장')}${node('부원장')}<ul>${[['운영위원회','#operating'],['분과위원회','#committees',com.map(c=>[c,'#committees'])],['연구센터','centers.html',get('연구센터').filter(r=>r.이름).map(r=>[r.이름.replace(/^KCBRI\s+/,''),$$('.gnb li li a').find(x=>x.textContent===r.이름)?.getAttribute('href')||'centers.html'])],['사무국','#office']].map(([t,h,l])=>`<li><a href="${h}">${t}</a>${l&&l.length?`<ol>${l.map(([c,u])=>`<li><a href="${u}">${esc(c)}</a></li>`).join('')}</ol>`:''}</li>`).join('')}</ul></div><div class="ones">${['이사장','원장','부원장','고문','자문위원'].map(k=>line(k)).join('')}</div><h2 class="h">이사 <small>(가나다 순)</small></h2>${names(of('이사'))}<h2 class="h" id="operating">운영위원회</h2>${names(of('운영위원'))}<h2 class="h" id="committees">분과위원회</h2><table class="info"><tbody>${com.map(c=>`<tr><th scope="row">${esc(c)}</th><td>${of('분과위원장').filter(r=>r.비고===c).map(r=>`위원장 <b>${esc(r.이름)}</b> <small>${esc(r.소속)}</small>`).join('<br>')}</td></tr>`).join('')}</tbody></table><div class="ones">${line('사무국',' id="office"')}</div>`;
  if(!n.once){n.once=true;if(here())document.getElementById(here())?.scrollIntoView()}
 }],
};
const spots=$$('[data-v]'),draw=(tabs)=>{$$('[data-need]').forEach(n=>n.hidden=!get(n.dataset.need).length);spots.forEach(n=>{const [need,f]=VIEWS[n.dataset.v];if(!tabs||need.some(t=>tabs.includes(t)))f(n)});document.dispatchEvent(new Event('drawn'))};

// 월례연구회 달력: 처음에는 다음 연구회 달을 가리키고, 달을 누르면 바늘과 글이 함께 바뀐다. 바늘은 시계 방향으로만 돈다
{
 const clock=$('.clock');
 if(clock)clock.draw=()=>{
  const nx=nextMeet(),every=meets(),year=(nx||every.at(-1)||{d:today}).d.slice(0,4),list=every.filter(m=>m.d.startsWith(year)),of=m=>list.find(x=>+x.d.slice(5,7)===m),svg=$('svg',clock),q=n=>$(`[data-${n}]`,clock),months=[];
  svg.replaceChildren();
  const add=(tag,attr,parent,text)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const k in attr)n.setAttribute(k,attr[k]);if(text)n.textContent=text;parent.append(n);return n};
  for(const [r,w] of [[262,74],[118,60]])add('circle',{cx:400,cy:400,r,fill:'none',stroke:'#dc3a24','stroke-width':w},svg);
  const hand=add('path',{class:'hand',d:'M382 418V108L418 72V418Z',fill:'#fdda4d'},svg),next=nx?+nx.d.slice(5,7):0;let aim=0,play=null;
  const stab=(from,to,spin,beat,shake)=>{
   if(play)play.cancel();play=null;hand.style.transform=`rotate(${to}deg)`;if(still.matches)return;
   const all=spin+beat*shake.length,at=(a,t,easing)=>({transform:`rotate(${a}deg)`,offset:Math.min(1,t/all),easing});
   const run=play=hand.animate([at(from,0,'cubic-bezier(.4,0,.75,.7)'),at(to,spin,'ease-out'),...shake.map((d,i)=>at(to+d,spin+beat*(i+1),i===shake.length-2?'ease-in':'ease-in-out'))],all);
   run.onfinish=()=>{if(play===run)play=null};
  };
  const choose=m=>{
   if(m!==aim){const t=new DOMMatrix(getComputedStyle(hand).transform),from=Math.atan2(t.b,t.a)*180/Math.PI,to=m*30+360*Math.ceil((from-m*30)/360);stab(from,to,260+(to-from)*.8,44,[4,-3.4,2.8,-2.3,1.9,-1.5,0]);aim=m}
   months.forEach((g,i)=>g.setAttribute('aria-pressed',i+1===m));
   const x=of(m),date=x?kdate(x.d):`${m}월은 여름휴가입니다`;
   q('label').textContent=m===next?'다음 월례연구회':`${m}월 월례연구회`;q('big').textContent=x&&x.t||date;
   q('note').replaceChildren(...(x&&x.t?[date,x.w]:x?[x.d.length<8?'날짜와 주제는 추후 공지합니다':'주제는 추후 공지합니다']:[]).filter(Boolean).map(t=>{const s=document.createElement('span');s.textContent=t;return s}));
  };
  for(let m=1;m<=12;m++){
   const t=m*Math.PI/6,x=400+388*Math.sin(t)-(m===10?9:0),y=400-388*Math.cos(t),d=of(m),g=add('g',{class:'m'+(d?'':' off'),role:'button',tabindex:0,'aria-label':d?kdate(d.d):`${m}월 휴회`},svg);
   add('circle',{cx:x,cy:y,r:46,fill:'transparent'},g);add('text',{x,y},g,m+'월');
   g.addEventListener('mousedown',e=>e.preventDefault());g.addEventListener('click',()=>choose(m));g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(m)}});months.push(g);
  }
  hand.style.transform='rotate(0deg)';
  requestAnimationFrame(()=>requestAnimationFrame(()=>{const f=next||12;aim=f;stab(0,f*30+720,1200,48,[8,-6,5,-4.4,4,-3.5,3,-2.5,0]);choose(f)}));
 };
}
draw();
addEventListener('hashchange',()=>{if($('[data-v=news],[data-v=gallery]')){draw();scrollTo({top:0,behavior:'instant'})}});
if(K.sheet){const tabs=[...new Set([...spots.flatMap(n=>VIEWS[n.dataset.v][0]),...$$('[data-need]').map(n=>n.dataset.need)])];Promise.all(tabs.map(t=>pull(t).then(ok=>ok&&t,()=>false))).then(r=>{r=r.filter(Boolean);if(r.length)draw(r)})}

// 휴대폰 주메뉴: 옆으로 밀어 보는 한 줄이다. 지금 보는 메뉴가 화면에 들어오게 하고, 끝까지 밀면 오른쪽 흐림을 걷는다
{
 const g=$('.gnb'),on=$('.gnb .on'),end=()=>g.classList.toggle('end',g.scrollLeft+g.clientWidth>=g.scrollWidth-4);
 if(on)g.scrollLeft=on.offsetLeft-(g.clientWidth-on.offsetWidth)/2;g.addEventListener('scroll',end,{passive:true});addEventListener('resize',end);end();
}
// 첫 화면 큰 화면: 첫 장면은 14초, 나머지는 6초마다 넘어간다. 화살표, 아래 네모, 손가락으로 넘기고 멈춤 단추로 세운다
{
 const hero=$('.hero');
 if(hero){
  const stop=$('.pause',hero),bar=$('.dots',hero);let all=[],dots=[],n=0,timer=0,run=!still.matches,x=null;
  const go=i=>{n=(i+all.length)%all.length;all.forEach((s,k)=>{s.classList.toggle('on',k===n);s.inert=k!==n});hero.classList.toggle('light',all[n].matches('.s-yellow'));dots.forEach((d,k)=>k===n?d.setAttribute('aria-current','true'):d.removeAttribute('aria-current'));wait()};
  const wait=()=>{clearTimeout(timer);if(run&&!document.hidden)timer=setTimeout(()=>go(n+1),n?6000:14000)};
  const show=()=>{stop.classList.toggle('off',!run);hero.classList.toggle('still',!run);stop.setAttribute('aria-label',run?'자동 넘김 멈춤':'자동 넘김 시작')};
  const count=()=>{all=$$('.slide:not([hidden])',hero);dots.forEach(d=>d.remove());dots=all.map((_,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',`${i+1}번째 화면`);b.addEventListener('click',()=>go(i));stop.before(b);return b});go(Math.min(n,all.length-1))};
  hero.classList.add('js');$('.prev',hero).addEventListener('click',()=>go(n-1));$('.nav.next',hero).addEventListener('click',()=>go(n+1));stop.addEventListener('click',()=>{run=!run;show();wait()});
  hero.addEventListener('focusin',()=>clearTimeout(timer));hero.addEventListener('focusout',wait);document.addEventListener('visibilitychange',wait);
  hero.addEventListener('touchstart',e=>x=e.touches[0].clientX,{passive:true});hero.addEventListener('touchend',e=>{const d=e.changedTouches[0].clientX-x;if(Math.abs(d)>45)go(n+(d<0?1:-1))});
  show();count();document.addEventListener('drawn',count);
 }
}

// 복사 단추. 자동 복사가 막힌 브라우저에서는 예전 방식으로 복사한다
const copier=(btn,what,close)=>{
 const name=btn.textContent;let timer=0,done=false;const reset=()=>{clearTimeout(timer);done=false;btn.textContent=name};
 btn.setAttribute('aria-live','polite');
 btn.addEventListener('click',async()=>{
  if(done&&close)return close();const {text,node}=what();let ok=true;
  try{await navigator.clipboard.writeText(text)}catch{const set=e=>{e.clipboardData.setData('text/plain',text);e.preventDefault()};getSelection().selectAllChildren(node);document.addEventListener('copy',set);ok=document.execCommand('copy');document.removeEventListener('copy',set)}
  reset();btn.textContent=ok?'복사 완료':'직접 복사해 주세요';done=ok;if(ok&&!close)timer=setTimeout(reset,2000);
 });
 return reset;
};
$$('.copy').forEach(b=>copier(b,()=>({text:b.dataset.copy,node:$('[data-no]',b.parentNode)})));
const closable=box=>{let down=null;box.addEventListener('pointerdown',e=>down=e.target);box.addEventListener('click',e=>{if(e.target.closest('.x')||(e.target===box&&down===box))box.close()})};
const X='<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
// 메일 주소: 누르면 주소와 복사 단추가 있는 창을 띄운다
{
 const asks=$$('[data-ask]');
 if(asks.length){
  const box=document.createElement('dialog');let text='';box.className='ask';box.setAttribute('aria-labelledby','ask-t');
  box.innerHTML=`<div><h2 id="ask-t"></h2><p class="tell"></p><p><span><b></b><small></small></span><button class="btn" type="button">복사하기</button></p><button class="x" type="button" aria-label="닫기">${X}</button></div>`;document.body.append(box);
  const reset=copier($('.btn',box),()=>({text,node:$('b',box)}),()=>box.close());closable(box);
  asks.forEach(a=>a.addEventListener('click',e=>{e.preventDefault();reset();const to=a.href.replace(/^mailto:|\?.*$/g,''),cc=decodeURIComponent((a.href.match(/[?&]cc=([^&]+)/)||[])[1]||'');text=[to,cc].filter(Boolean).join(', ');$('b',box).textContent=to;$('small',box).textContent=cc?'참조(CC) '+cc:'';$('h2',box).textContent=a.dataset.title||(a.textContent===to?'메일 주소':a.textContent);const t=$('.tell',box);t.textContent=a.dataset.tell||'';t.hidden=!a.dataset.tell;box.showModal()}));
 }
}
// ───────── 정회원 로그인, 회원정보 관리, 회원자료 ─────────
// 확인은 모두 회원관리 시트에 붙은 프로그램(회원로그인/Code.gs)이 한다. 자료 목록과 파일은 로그인한 뒤에만 받아 오고, 이 홈페이지에는 들어 있지 않다
{
 const forms=$$('form.login'),spots=$$('[data-files]'),locks=spots.map(n=>n.innerHTML),mine=$('[data-me]'),lock=mine?.innerHTML,link=$('.strip .s2:not([lang])'),join=link&&$('.strip .s1');
 const call=async q=>{const r=await fetch(K.member,{method:'POST',body:JSON.stringify(q)});return r.json()},LATER='연결하지 못했습니다. 잠시 후 다시 시도해 주세요.';
 const me={get v(){try{return K.member?JSON.parse(localStorage.getItem('kcbri:me')):null}catch{return null}},set v(x){try{x?localStorage.setItem('kcbri:me',JSON.stringify({key:x.key,name:x.name})):localStorage.removeItem('kcbri:me')}catch{}}};
 // 비밀번호는 이 기기에서 되돌릴 수 없는 값으로 바꾼 뒤에 보낸다. 적은 글자 그대로는 어디에도 보내거나 저장하지 않는다
 const seal=async(mail,pw)=>{const e=new TextEncoder(),k=await crypto.subtle.importKey('raw',e.encode(pw.normalize('NFC')),'PBKDF2',false,['deriveBits']),b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:e.encode('kcbri:'+mail.trim().toLowerCase()),iterations:310000},k,256);return btoa(String.fromCharCode(...new Uint8Array(b)))};
 const box=document.createElement('dialog');box.className='ask';box.setAttribute('aria-labelledby','soon-t');box.innerHTML='<div><h2 id="soon-t">회원 로그인은 준비 중입니다</h2><button class="btn solo" type="button">확인</button></div>';document.body.append(box);closable(box);$('.btn',box).addEventListener('click',()=>box.close());
 const TIP={pass:'아이디는 가입할 때 적은 이메일입니다.',find:'가입할 때 적은 이메일로 임시 비밀번호를 보내드립니다.',temp:'정회원으로 등록된 이메일이면 임시 비밀번호를 보냈습니다. 10분 안에 적어 주세요. 오지 않으면 사무국으로 문의해 주세요.',mail:'비밀번호 없이 이메일만 적어 주세요. 메일로 6자리 번호를 보내드립니다.',code:'정회원으로 등록된 이메일이면 6자리 번호를 보냈습니다. 오지 않으면 사무국으로 문의해 주세요.',in:''};
 const had=()=>{try{return !!localStorage.getItem('kcbri:pw')}catch{return false}},mark=()=>{try{localStorage.setItem('kcbri:pw','1')}catch{}};   // 이 기기에서 비밀번호를 쓴 적이 있는지만 적어 둔다
 const kept={get(m){try{const k=JSON.parse(localStorage.getItem('kcbri:list'));return k&&k.key===m.key?k.files:null}catch{return null}},set(m,l){try{m?localStorage.setItem('kcbri:list',JSON.stringify({key:m.key,files:l})):localStorage.removeItem('kcbri:list')}catch{}}};   // 자료 목록을 이 기기에 적어 두고 다음에 바로 보여 준다
 const out=()=>{me.v=null;kept.set(null);paint()};
 let load=null;const list=m=>load||=call({act:'list',key:m.key}).finally(()=>{load=null});
 const ahead=async m=>{if(spots.length||kept.get(m))return;try{const r=await list(m);if(r.out)out();else if(!r.error)kept.set(m,r.files||[])}catch{}};   // 로그인하면 자료 목록을 미리 받아 두어, 회원자료를 열 때 기다리지 않게 한다
 let want=location.hash==='#new';   // 비밀번호 찾기로 들어온 사람에게는 새 비밀번호 칸을 바로 보여 준다
 const step=(f,k,find=false)=>{f.at=k;f.find=find;if(k!=='in')$('[data-title]',f).textContent=find?'비밀번호 찾기':'정회원 로그인';$$('[data-step]',f).forEach(d=>d.hidden=d.dataset.step!==k);$$('[data-on]',f).forEach(n=>n.hidden=!n.dataset.on.split(' ').includes(k));$$('.way [data-go]',f).forEach(b=>b.setAttribute('aria-pressed',(b.dataset.go==='pass')===(k==='pass'||find)));$('.tip',f).textContent=TIP[find?k==='mail'?'find':'temp':k];const w=find?'임시 비밀번호':'인증번호',i=$('[data-step=code] input',f);$('[data-step=mail] button',f).textContent=w+' 받기';i.placeholder=w+' 6자리';$('[data-step=code] label',f).textContent=w};
 const paint=()=>{
  const m=me.v;if(link){link.textContent=m?'로그아웃':'로그인';join.textContent=m?'회원정보':'회원가입';join.href=m?'member.html':'join-guide.html';}
  forms.forEach(f=>{step(f,m?'in':had()?'pass':'mail');$('[data-title]',f).textContent=m?`${m.name}님, 반갑습니다`:'정회원 로그인'});
  spots.forEach((n,i)=>{if(m)files(n,m);else n.innerHTML=locks[i]});if(mine){if(m)info(m);else mine.innerHTML=lock}if(m)ahead(m);
 };
 const ask=async(n,q,wait)=>{n.innerHTML=`<p class="none-box">${wait}</p>`;let r;try{r=await (typeof q==='function'?q():call(q))}catch{r={error:LATER}}if(r.out){out();return null}if(r.error){n.innerHTML=`<p class="none-box">${esc(r.error)}</p>`;return null}return r};
 const table=(n,all)=>{
  const kind=n.dataset.files,list=all.filter(f=>f.kind===kind).sort((x,y)=>x.date<y.date?1:-1),by=list.some(f=>f.by),who=kind==='발표자료'?'발표자':'저자';
  n.innerHTML=list.length?`<table class="grid sched"><thead><tr><th scope="col">날짜</th><th scope="col">제목</th>${by?`<th scope="col">${who}</th>`:''}<th scope="col">자료</th></tr></thead><tbody>${list.map(f=>`<tr><td class="nw">${esc(iso(f.date)||f.date)}</td><td class="l">${esc(f.title)}</td>${by?`<td>${esc(f.by||'')}</td>`:''}<td class="nw"><button class="chip" type="button" data-id="${esc(f.id)}">내려받기</button></td></tr>`).join('')}</tbody></table>`:'<p class="none-box">자료를 준비하고 있습니다.</p>';
 };
 const files=async(n,m)=>{   // 서버가 답하는 데 몇 초 걸린다. 적어 둔 목록이 있으면 먼저 보여 주고, 받은 뒤 달라졌을 때만 다시 그린다
  const old=kept.get(m);let r;
  if(old){table(n,old);try{r=await list(m)}catch{return}if(r.out)return out();if(r.error)return}
  else{r=await ask(n,()=>list(m),'자료를 불러오고 있습니다. 몇 초 걸립니다.');if(!r)return}
  const now=r.files||[];kept.set(m,now);if(!old||JSON.stringify(old)!==JSON.stringify(now))table(n,now);
 };
 // 회원정보 관리: 비밀번호가 없으면 정하는 칸이 바로 나오고, 있으면 '바꾸기'를 눌렀을 때만 나온다. 방금 인증번호로 들어온 사람에게는 지금 비밀번호를 묻지 않는다
 const info=async(m,note='')=>{
  const r=await ask(mine,{act:'me',key:m.key},'회원정보를 불러오고 있습니다.');if(r)show(r,note,!r.pw||want);
 };
 const show=(r,note,open)=>{
  const row=(id,t,ac)=>`<tr><th scope="row"><label for="${id}">${t}</label></th><td><input id="${id}" type="password" autocomplete="${ac}"></td></tr>`;
  mine.innerHTML=`<h2 class="h">회원정보</h2><table class="info"><tbody>${[['이름',r.name],['이메일',r.mail],['이용 기한',r.until&&kdate(r.until)+'까지']].filter(x=>x[1]).map(x=>`<tr><th scope="row">${x[0]}</th><td>${esc(x[1])}</td></tr>`).join('')}${open?'':'<tr><th scope="row">비밀번호</th><td><button class="chip" type="button" data-pw>바꾸기</button></td></tr>'}</tbody></table>`+(open?`<h2 class="h">${r.ask?'비밀번호 바꾸기':r.pw?'새 비밀번호 정하기':'비밀번호 정하기'}</h2><form class="setpw" novalidate><input class="vh" type="text" autocomplete="username" value="${esc(r.mail)}" tabindex="-1" aria-hidden="true" readonly><table class="info"><tbody>${r.ask?row('pw0','지금 비밀번호','current-password'):''}${row('pw1','새 비밀번호','new-password')}${row('pw2','새 비밀번호 확인','new-password')}</tbody></table><p class="tip" aria-live="polite">${r.pw?'8자 이상으로 적어 주세요.':'8자 이상으로 정하시면 다음부터 이메일과 비밀번호로 로그인합니다.'}</p><button class="btn" type="submit">저장</button></form>`:`${note?`<p class="saved" role="status">${esc(note)}</p>`:''}<a class="btn" href="slides.html">회원자료 보기</a>`);
  if(!open)return $('[data-pw]',mine).addEventListener('click',()=>{show(r,'',true);$('.setpw input:not(.vh)',mine).focus()});
  const f=$('form',mine),say=$('.tip',f),v=id=>$('#'+id,f)?.value||'',b=$('button',f),bad=(t,id)=>{say.classList.add('bad');say.textContent=t;$('#'+id,f)?.focus()};
  f.addEventListener('submit',async e=>{
   e.preventDefault();if(r.ask&&!v('pw0'))return bad('지금 비밀번호를 적어 주세요.','pw0');if(v('pw1').length<8)return bad('새 비밀번호는 8자 이상이어야 합니다.','pw1');if(v('pw1').toLowerCase()===r.mail)return bad('이메일과 다른 비밀번호로 정해 주세요.','pw1');if(v('pw1')!==v('pw2'))return bad('새 비밀번호 두 개가 서로 다릅니다.','pw2');
   b.disabled=true;say.classList.remove('bad');say.textContent='저장하고 있습니다.';let x;
   try{x=await call({act:'password',key:me.v.key,pass:await seal(r.mail,v('pw1')),old:r.ask?await seal(r.mail,v('pw0')):''})}catch{x={error:LATER}}
   b.disabled=false;if(x.out)return out();if(x.error)return bad(x.error,r.ask?'pw0':'pw1');me.v=x;mark();want=false;if(location.hash==='#new')history.replaceState(null,'',location.pathname);info(x,r.pw?'비밀번호를 바꿨습니다. 다른 기기에서는 새 비밀번호로 다시 로그인해 주세요.':'비밀번호를 저장했습니다. 다음부터 이메일과 비밀번호로 로그인하시면 됩니다.');
  });
 };
 spots.forEach(n=>n.addEventListener('click',async e=>{
  const b=e.target.closest('[data-id]'),m=me.v;if(!b||!m)return;const t=b.textContent;b.disabled=true;b.textContent='받는 중';
  try{const r=await call({act:'file',key:m.key,id:b.dataset.id});if(r.out)return out();if(r.error)throw new Error(r.error);
   const u=URL.createObjectURL(new Blob([Uint8Array.from(atob(r.data),c=>c.charCodeAt(0))],{type:r.type})),l=document.createElement('a');l.href=u;l.download=r.name;l.click();setTimeout(()=>URL.revokeObjectURL(u),6e4);b.textContent=t}
  catch(x){b.textContent='다시 받기';b.title=x.message}
  b.disabled=false;
 }));
 forms.forEach(f=>{
  const say=$('.tip',f),at=k=>$(`[data-step=${k}]`,f);let mail='';
  $$('[data-go]',f).forEach(b=>b.addEventListener('click',()=>{const now=$('input[type=email]:not([hidden])',at(f.at)||f)?.value||mail,k=b.dataset.go;step(f,k,'find' in b.dataset);const i=$('input',at(k));if(now)i.value=now;i.focus()}));
  $('[data-out]',f).addEventListener('click',out);
  f.addEventListener('submit',async e=>{
   e.preventDefault();if(!K.member)return box.showModal();const k=f.at,d=at(k),b=$('button',d),[i,p]=$$('input',d);if(!i)return;
   if(k!=='code'){mail=i.value.trim();if(!/^\S+@\S+\.\S+$/.test(mail)){say.textContent='이메일 주소를 확인해 주세요.';return i.focus()}if(p&&!p.value){say.textContent='비밀번호를 적어 주세요.';return p.focus()}}
   const temp=k==='pass'&&/^\d{6}$/.test(p.value.trim());   // 비밀번호는 8자 이상이므로, 숫자 여섯 자리는 메일로 받은 임시 비밀번호다
   b.disabled=true;say.textContent='확인하고 있습니다.';let r;
   try{r=await call(temp?{act:'enter',mail,code:p.value}:k==='pass'?{act:'login',mail,pass:await seal(mail,p.value)}:k==='mail'?{act:'code',mail,find:f.find}:{act:'enter',mail,code:i.value})}catch{r={error:LATER}}
   b.disabled=false;if(r.error){say.textContent=temp||f.find?r.error.replace('인증번호','임시 비밀번호'):r.error;return (p||i).focus()}
   if(k==='mail'){step(f,'code',f.find);return $('input',at('code')).focus()}
   if(p){p.value='';mark()}else i.value='';me.v=r;want=temp||(k==='code'&&f.find);if((!r.pw||want)&&!mine)location.href='member.html'+(want?'#new':'');else paint();
  });
 });
 link?.addEventListener('click',e=>{if(me.v){e.preventDefault();out()}});paint();
}
// 행사 사진과 포스터: 누르면 크게 띄운다. 화살표, 방향키, 손가락으로 넘긴다
if($('[data-v=news],[data-v=gallery]')){
 const box=document.createElement('dialog'),ic=d=>`<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;let pics=[],n=0,x=null;
 box.className='view';box.setAttribute('aria-label','사진 크게 보기');
 box.innerHTML=`<img alt=""><p aria-live="polite"></p><button type="button" data-go="-1" aria-label="이전 사진">${ic('M12.5 4l-6 6 6 6')}</button><button type="button" data-go="1" aria-label="다음 사진">${ic('M7.5 4l6 6-6 6')}</button><button class="x" type="button" aria-label="닫기">${X}</button>`;document.body.append(box);
 const show=i=>{n=(i+pics.length)%pics.length;const p=pics[n],g=$('img',box);g.src=p.href;g.alt=$('img',p).alt;$('p',box).textContent=`${n+1} / ${pics.length}`;new Image().src=pics[(n+1)%pics.length].href};
 $('#main').addEventListener('click',e=>{const p=e.target.closest('.shots a,.pic');if(!p||e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();pics=$$('.shots a,.pic');box.classList.toggle('one',pics.length<2);show(pics.indexOf(p));box.showModal()});closable(box);
 $$('[data-go]',box).forEach(b=>b.addEventListener('click',()=>show(n+ +b.dataset.go)));
 box.addEventListener('keydown',e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d&&pics.length>1){e.preventDefault();show(n+d)}});
 box.addEventListener('touchstart',e=>x=e.touches.length>1?null:e.touches[0].clientX,{passive:true});box.addEventListener('touchend',e=>{if(x===null)return;const d=e.changedTouches[0].clientX-x;x=null;if(Math.abs(d)>50&&pics.length>1)show(n+(d<0?1:-1))});
}
