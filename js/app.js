/* Đến với tư tưởng Hồ Chí Minh — app.js (dùng chung mọi trang) */
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const ld=(k,d)=>{try{return JSON.parse(localStorage.getItem('hcm_'+k))??d}catch(e){return d}},sv=(k,v)=>{try{localStorage.setItem('hcm_'+k,JSON.stringify(v))}catch(e){}};
/* ===== CẤU HÌNH: thêm chương mới thì thêm số thứ tự vào AV (stt trong mục lục). SP = stt các chương đặc biệt (không đánh số chương) ===== */
const T=[["Trang trách nhiệm", "Lời nói đầu", "Thừa kế một chí lớn"], ["Gia tài của Bác", "Một ngày hội lớn diễn ra như thế đó...", "Bác đến và đến với Bác"], ["Nỗi bận tâm của Chủ tịch Hồ Chí Minh khi Đảng Cộng sản trở thành đảng cầm quyền"], ["Chủ tịch Hồ Chí Minh và lớp trẻ miền Nam", "Không viết lên trán mà khắc trong tim", "Để đáp ứng mong muốn của Bác Hồ: Cần đầu tư xứng đáng cho giáo dục"], ["Sự lựa chọn ban đầu - sự lựa chọn chung cuộc", "Tư tưởng Hồ Chí Minh sinh khí của một học thuyết"], ["Cái khoảng cách quái ác", "Bảo vệ an ninh, trật tự dưới ánh sáng của Tư tưởng Hồ Chí Minh", "Tư tưởng Hồ Chí Minh: Quy tụ mọi lực lượng để dựng nước và giữ nước", "Tư tưởng Hồ Chí Minh: Đối với kẻ thù phải kiên quyết..."], ["Tư tưởng Hồ Chí Minh là gia tài quý báu", "Chủ tịch Hồ Chí Minh, người khai sinh Nhà nước pháp quyền Việt Nam", "Cụ Hồ đã đến Cà Mau", "“Nâng cao đời sống của nhân dân”", "Tư tưởng Hồ Chí Minh: Tư tưởng chủ đạo sự nghiệp đổi mới"], ["Hiểu tư tưởng Hồ Chí Minh dễ và khó", "Tính thời sự của tư tưởng Hồ Chí Minh", "Đọc lại một bức thư của Bác 56 năm trước", "Đợt nghiên cứu tư tưởng Hồ Chí Minh - đợt tự phê phán..."], ["Tiên tri, tiên lượng", "Lấy dân làm gốc", "Chỉnh đốn nội bộ Đảng", "Có ra đi và có trở về...", "Trong tầm tay"], ["Năm mới nói chuyện thừa kế", "“Xuân này hơn hẳn mấy xuân qua”...", "Sinh viên và việc vào Đảng..."], ["Giải ô chữ Tư tưởng Hồ Chí Minh"]];
const PIDS=['trang-trach-nhiem','loi-gioi-thieu'],AV=[...Array(34).keys()],SP=[33],START=0;
/* ===== CHATBOX AI + ĐA NGÔN NGỮ: cấu hình dùng chung mọi trang (chatbox.js, i18n-nap.js đọc khi tải – cả hai tải sau app.js).
   Máy chủ: api/_cau-hinh.js. Hướng dẫn cho nhóm: cong-cu/HUONG-DAN-NHOM.md ===== */
window.CHATBOX_CAU_HINH={ten:'Trợ lý AI',phuDe:'Hỏi đáp về nội dung cuốn sách',
 loiChao:'Xin chào! Mình là trợ lý AI của sách điện tử “Đến với tư tưởng Hồ Chí Minh”. Bạn có thể hỏi về nội dung các chương, tác giả Trần Bạch Đằng hay cách dùng các công cụ đọc nhé.',
 goiYThem:document.body.dataset.i?['Chương này nói về điều gì?']:[],duLieu:'chat-tra-cuu.json',api:'/api/chat',nutNoi:true,
 nhanAI:'Trả lời bởi AI – có thể chưa chính xác, bạn nên đối chiếu với nội dung sách.'};
window.I18N_CAU_HINH={goc:'./',locales:'./locales/',api:'/api/dich',chenSau:'#bar, #home .nav'};
/* ===== ĐÁNH GIÁ SÁCH: để trống = chỉ lưu trên máy người đọc (localStorage 'hcm_ratings'). Điền địa chỉ (vd. Google Apps Script) để nhận kết quả về cho bạn ===== */
const RATE_URL='';
const L=[];T.forEach((g,gi)=>g.forEach(t=>L.push({t,g:gi})));
const fn=i=>(i<2?PIDS[i]:'c'+(i-1))+'.html',ix=p=>PIDS.includes(p)?PIDS.indexOf(p):+p.slice(1)+1;
const kicker=i=>i<2?'PHẦN MỞ ĐẦU':SP.includes(i)?'CHƯƠNG ĐẶC BIỆT':'CHƯƠNG '+(i-1),lab=i=>i<2?L[i].t:SP.includes(i)?'Chương đặc biệt · '+L[i].t:'Chương '+(i-1)+' · '+L[i].t,pad=n=>String(n).padStart(2,'0');
const fdt=ts=>{const d=new Date(ts);return pad(d.getHours())+':'+pad(d.getMinutes())+' · '+pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear()};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function toast(m){const e=$('#ts');if(!e)return;e.textContent=m;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,2200)}
/* chống sao chép đơn giản (ô nhập liệu và khung chat AI vẫn chép được) */
['copy','cut','contextmenu','dragstart'].forEach(e=>document.addEventListener(e,x=>{if(!(x.target.closest&&x.target.closest('input,textarea,#chatbox')))x.preventDefault()}));
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&'cxsup'.includes(e.key.toLowerCase())&&!(e.target.closest&&e.target.closest('input,textarea,#chatbox')))e.preventDefault()});

/* ===== TIẾNG LẬT GIẤY "soạt soạt": tạo bằng WebAudio (tiếng ồn trắng qua bộ lọc), không cần tệp âm thanh.
   Bật/tắt trong bảng Tùy chỉnh (lưu localStorage 'hcm_sfx'). lat() = lật một trang, mo() = mở sách / sang chương khác. ===== */
const SFX=(()=>{let ac=null,buf=null,out=null;
 const on=()=>ld('sfx',1)!==0;
 const ctx=()=>{try{if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;ac=new A();const n=ac.sampleRate*2;buf=ac.createBuffer(1,n,ac.sampleRate);const ch=buf.getChannelData(0);let b=0;for(let i=0;i<n;i++){b=.6*b+.4*(Math.random()*2-1);ch[i]=b*1.6}out=ac.createGain();out.gain.value=.9;out.connect(ac.destination)}if(ac.state=='suspended')ac.resume();return ac}catch(e){return null}};
 /* một tiếng "soạt": tiếng ồn qua lọc thông dải, tần số quét lên rồi xuống như mép giấy lướt qua */
 const soat=(t,dur,f0,f1,vol)=>{const s=ac.createBufferSource(),hp=ac.createBiquadFilter(),bp=ac.createBiquadFilter(),g=ac.createGain();s.buffer=buf;s.playbackRate.value=.85+Math.random()*.3;
  hp.type='highpass';hp.frequency.value=420;bp.type='bandpass';bp.Q.value=.75;bp.frequency.setValueAtTime(f0,t);bp.frequency.exponentialRampToValueAtTime(f1,t+dur*.55);bp.frequency.exponentialRampToValueAtTime(f0*.7,t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+dur*.22);g.gain.exponentialRampToValueAtTime(vol*.45,t+dur*.6);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.connect(hp);hp.connect(bp);bp.connect(g);g.connect(out);s.start(t,Math.random()*1.2,dur+.05)};
 /* tiếng lạo xạo nhỏ của giấy */
 const xao=(t,dur,n,vol)=>{for(let i=0;i<n;i++){const u=t+Math.random()*dur,s=ac.createBufferSource(),hp=ac.createBiquadFilter(),g=ac.createGain();s.buffer=buf;hp.type='highpass';hp.frequency.value=2200+Math.random()*3000;
  g.gain.setValueAtTime(vol*(.35+Math.random()*.65),u);g.gain.exponentialRampToValueAtTime(.0001,u+.01+Math.random()*.025);s.connect(hp);hp.connect(g);g.connect(out);s.start(u,Math.random()*1.5,.05)}};
 const lat=()=>{if(!on()||!ctx())return false;const t=ac.currentTime+.01;soat(t,.38,850,3000,.55);xao(t+.04,.3,7,.18);soat(t+.24,.24,1900,800,.22);return true};
 const mo=()=>{if(!on()||!ctx())return false;const t=ac.currentTime+.01;soat(t,.3,700,2200,.45);xao(t+.03,.22,5,.15);soat(t+.2,.42,1100,3200,.5);xao(t+.25,.35,8,.16);soat(t+.5,.25,1600,700,.2);return true};
 return{on,lat,mo}})();
/* chuyển trang có tiếng mở sách (chờ chút cho kịp nghe trước khi trang mới tải) */
const navTo=u=>{if(SFX.mo())setTimeout(()=>location.href=u,260);else location.href=u};
/* bấm liên kết tới một chương (mục lục, chatbox…) → có tiếng lật giấy */
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(!a||e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||a.target=='_blank')return;
 const h=a.getAttribute('href');if(!/^(c\d+|loi-gioi-thieu|trang-trach-nhiem)\.html$/.test(h))return;e.preventDefault();navTo(h)});

/* tải ảnh theo tên không đuôi: thử lần lượt jpg, jpeg, png, webp */
function loadImg(bases,cb,fail){const c=[];[].concat(bases).forEach(b=>['png','jpg','jpeg','webp','PNG','JPG','JPEG'].forEach(e=>c.push(b+'.'+e)));let i=0;const m=new Image();m.onload=()=>cb(m.src);m.onerror=()=>{if(++i<c.length)m.src=c[i];else{console.warn('Không tìm thấy ảnh. Đã thử:',c.join(', '));fail&&fail()}};m.src=c[0]}
/* ================= TRANG CHỦ ================= */
function home(){
 $$('#hn a,.more,.ft a[data-p]').forEach(a=>a.onclick=()=>$('#'+a.dataset.p).scrollIntoView({behavior:'smooth'}));
 $('#cv').onclick=()=>{SFX.lat();$('#cv').classList.toggle('f')};
 const ps=ld('pos',null);if(ps&&ps.pid)$('#go span').textContent='Đọc tiếp';
 const go=()=>{if(ps&&ps.pid){sv('jump',{pid:ps.pid,p:ps.p});navTo(fn(ix(ps.pid)))}else navTo(fn(START))};
 $('#go').onclick=$('#go2').onclick=$('#fgo').onclick=go;
 /* mục lục trên trang chủ: hiện 5 mục đầu, bấm "Xem thêm" để hiện hết */
 const cl=$('#chl'),cb=$('#chmore'),NC=5;if(cl&&cb){cl.innerHTML=L.map((x,i)=>'<a class="chi'+(i>=NC?' ex':'')+'"'+(AV.includes(i)?' href="'+fn(i)+'"':'')+'><em>'+kicker(i)+'</em><b>'+esc(x.t)+'</b><span>›</span></a>').join('');
  let op=0;const lb=()=>{cb.textContent=op?'Thu gọn ▴':'Xem thêm '+(L.length-NC)+' mục ▾'};lb();
  cb.onclick=()=>{op=!op;cl.classList.toggle('open',!!op);lb();if(!op)$('#chapters').scrollIntoView({behavior:'smooth'})}}
 let fav=ld('fav',0);const fu=()=>$('#fv').classList.toggle('on',!!fav);fu();$('#fv').onclick=()=>{fav=fav?0:1;sv('fav',fav);fu()};
 $('#sh').onclick=()=>navigator.share?navigator.share({title:document.title,url:location.href}):navigator.clipboard.writeText(location.href).then(()=>alert('Đã sao chép liên kết'));
 $('#send').onclick=()=>{const em=$('#ce').value.trim(),ph=$('#cp').value.trim().replace(/[\s.\-]/g,''),ok=$('#cok');let err='';if(em&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em))err='Email chưa đúng định dạng.';else if(ph&&!/^(0|\+?84)\d{9}$/.test(ph))err='Số điện thoại chưa đúng định dạng.';ok.textContent=err||'Cảm ơn bạn! (Bản thử, chưa kết nối nơi nhận.)';ok.classList.toggle('er',!!err);ok.hidden=false};
 const hs=$('.hs'),hb=$('#hsm');if(hs&&hb){setTimeout(()=>{if(hs.scrollHeight<=hs.clientHeight+2&&!hs.classList.contains('open'))hb.hidden=true},400);hb.onclick=()=>{hs.classList.toggle('open');hb.textContent=hs.classList.contains('open')?'Thu gọn ▴':'Xem thêm ▾'}}
 $$('img[data-base]').forEach(im=>loadImg(im.dataset.base,u=>{im.src=u},()=>im.remove()));
 [['bia1','#cf'],['bia4','#cb']].forEach(([f,s])=>loadImg('assets/img/trang-chu/'+f,u=>{$(s).style.background='url("'+u+'") center/cover no-repeat';$(s).classList.add('img')}));
 loadImg(['assets/trang-chu/trong-dong','assets/img/trang-chu/trong-dong'],u=>{const w=document.createElement('div');w.id='dr';w.innerHTML='<img class="d1" alt="" src="'+u+'"><img class="d2" alt="" src="'+u+'">';$('#home').prepend(w)});
 for(let i=0;i<16;i++){const d=document.createElement('i'),z=3+Math.random()*6;d.style.cssText=`left:${Math.random()*100}%;top:${Math.random()*100}%;width:${z}px;height:${z}px;animation-delay:-${Math.random()*8}s`;$('#dots').appendChild(d)}
}

/* ================= TRANG "VỀ CHÚNG TÔI" ================= */
function about(){const go=()=>{const ps=ld('pos',null);if(ps&&ps.pid){sv('jump',{pid:ps.pid,p:ps.p});navTo(fn(ix(ps.pid)))}else navTo(fn(START))};
 $('#go2').onclick=go;const f=$('#fgo');if(f)f.onclick=go;
 $$('img[data-base]').forEach(im=>loadImg(im.dataset.base,u=>{im.src=u},()=>im.remove()));
 /* thẻ thành viên: bấm (hoặc Enter/Space) để xem công việc phụ trách */
 $$('.mem').forEach(m=>{const t=()=>m.setAttribute('aria-expanded',m.classList.toggle('open'));m.onclick=t;m.onkeydown=e=>{if(e.key=='Enter'||e.key==' '){e.preventDefault();t()}}})}
/* ================= TRANG ĐỌC ================= */
function reader(){
const PID=document.body.dataset.page,cur=+document.body.dataset.i,bk=$('#book');
const DF={fs:17,lh:1.75,ff:"'Times New Roman',serif",th:'light',tc:'',cols:0,sp:3};
let C=Object.assign({},DF,{fp:3,vol:5},ld('c2',{}));
let H=ld('hl2',{}),N=ld('nt2',{}),BM=ld('bm2',[]),P=null,NE=null,LT='toc',Nn=0,M=0,at=0,acc=0,ft,tm,fcT,tx0=null,wl=0;
const PN=['#ps','#ms','#ls'];
const ic=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
$('#ps').innerHTML=`<div class="pr2"><span>Chủ đề</span><div class="sws"><button class="sw0" data-th="light" title="Sáng"></button><button class="sw1" data-th="sepia" title="Sepia"></button><button class="sw2" data-th="dark" title="Tối"></button></div></div>
<div class="pr2"><span>Cỡ chữ</span><div class="stp"><button data-k="fs" data-d="-1">−</button><b id="vf"></b><button data-k="fs" data-d="1">+</button></div></div>
<div class="pr2"><span>Dãn dòng</span><div class="stp"><button data-k="lh" data-d="-1">−</button><b id="vl"></b><button data-k="lh" data-d="1">+</button></div></div>
<div class="pr2"><span>Font chữ</span><select id="ff"><option value="'Times New Roman',serif">Times New Roman</option><option value="'Noto Serif',Georgia,serif">Noto Serif</option><option value="'Lora',Georgia,serif">Lora</option><option value="'Be Vietnam Pro',sans-serif">Be Vietnam Pro</option></select></div>
<div class="pr2"><span>Màu chữ</span><input type="color" id="tcol"></div>
<div class="pr2"><span>Dàn trang</span><div class="seg"><button data-lay="1" title="Sách lật (2 trang)">${ic('<path d="M4 6h6M4 12h6M4 18h6M14 6h6M14 12h6M14 18h6"/>')}</button><button data-lay="0" title="Thanh trượt (cuộn)">${ic('<path d="M4 6h16M4 12h16M4 18h16"/>')}</button></div></div>
<div class="pr2"><span>Âm thanh lật trang</span><input type="checkbox" class="sw" id="sfx"></div>
<div class="pr2"><span>Tự động cuộn</span><input type="checkbox" class="sw" id="aub"></div>
<div class="pr2"><span>Tốc độ</span><input type="range" id="sp2" min="1" max="10"></div>
<button class="rs" data-rs>↺ Đặt lại mặc định</button>`;

/* --- nút quả cầu: chọn ngôn ngữ (i18n-nap.js bắt mọi nút có data-lang, tự tải i18n.js + bảng chọn 16 ngôn ngữ) --- */
const gb=document.createElement('button');gb.id='bl';gb.type='button';gb.dataset.tip='Ngôn ngữ';gb.setAttribute('data-lang','');gb.setAttribute('aria-label','Ngôn ngữ');gb.innerHTML=ic('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>')+'<span class="langcode"></span>';$('#bar .fx').prepend(gb);
/* --- chatbox AI: do chatbox.js dựng (nút nổi .cb-fab + khung #chatbox), cấu hình ở đầu tệp này --- */
const cbMo=()=>{const c=document.getElementById('chatbox');return!!(c&&!c.hidden)};

/* --- khung đánh giá sách (hiện nhỏ góc dưới trái) --- */
const RV_TAGS={hi:['Nội dung hay','Giao diện đẹp','Dễ đọc','Câu hỏi thú vị','Nhạc nền hay'],mid:['Nội dung dài','Chưa đủ hình ảnh','Thao tác chưa tiện','Giao diện bình thường'],lo:['Khó đọc','Giao diện chưa đẹp','Bị lỗi / chậm','Nội dung chưa rõ']};
let rvPage=0,rvExit=0,rvStar=0;const rvTags=new Set();
const rvG=k=>{try{return+sessionStorage.getItem('hcm_rv'+k)||0}catch(e){return 0}},rvS=(k,v)=>{try{sessionStorage.setItem('hcm_rv'+k,v)}catch(e){}};
const rv=document.createElement('div');rv.id='rv';rv.hidden=true;rv.dataset.s='ask';rv.setAttribute('role','dialog');rv.setAttribute('aria-label','Đánh giá cuốn sách');
const STAR='<svg viewBox="0 0 24 24" width="34" height="34"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.2 1.2-6.5L2.5 9.5l6.6-.9z"/></svg>';
rv.innerHTML='<button class="rx" aria-label="Đóng">'+ic('<path d="M6 6l12 12M18 6 6 18"/>')+'</button><div class="ri">'+ic('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20"/>')+'</div><h4 class="rt">Bạn thấy cuốn sách này thế nào?</h4><div class="rs">'+[1,2,3,4,5].map(n=>'<button data-n="'+n+'" aria-label="'+n+' sao">'+STAR+'</button>').join('')+'</div><div class="rb" hidden><p class="rq"></p><div class="rc"></div><textarea rows="2" maxlength="300" placeholder="Bạn có lời khen hay đề xuất gì không?"></textarea><button class="rg">Gửi</button></div><div class="rk"></div>';
document.body.appendChild(rv);
function rvPaint(n){$$('#rv .rs button').forEach((b,i)=>b.classList.toggle('on',i<n))}
function rvPick(n){rvStar=n;rvPaint(n);rvTags.clear();$('#rv .rq').textContent=n>=4?'Tuyệt quá! Bạn ấn tượng về điều gì?':n==3?'Cảm ơn bạn! Điều gì có thể tốt hơn?':'Rất tiếc! Có vấn đề gì không?';$('#rv .rc').innerHTML=RV_TAGS[n>=4?'hi':n==3?'mid':'lo'].map(t=>'<button>'+t+'</button>').join('');$('#rv .rb').hidden=false}
function rvShow(){if(ld('rated',0)||!rv.hidden||cbMo())return false;rvPage++;rvS('n',rvG('n')+1);rvStar=0;rvTags.clear();rvPaint(0);$('#rv .rb').hidden=true;$('#rv textarea').value='';rv.dataset.s='ask';rv.hidden=false;return true}
function rvHide(){rv.hidden=true}
function rvSend(){const d={stars:rvStar,tags:[...rvTags],note:$('#rv textarea').value.trim(),chapter:lab(cur),ts:Date.now()},L=ld('ratings',[]);L.push(d);sv('ratings',L);sv('rated',1);
 if(RATE_URL){try{fetch(RATE_URL,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain'},body:JSON.stringify(d)})}catch(e){}}
 $('#rv .rk').textContent='★ '+rvStar+'/5 · Cảm ơn bạn đã đánh giá!';rv.dataset.s='thanks';setTimeout(rvHide,2600)}
rv.onclick=e=>{const b=e.target.closest('button');if(!b)return;const p=b.parentNode;
 if(b.classList.contains('rx'))rvHide();else if(p.classList.contains('rs'))rvPick(+b.dataset.n);
 else if(p.classList.contains('rc')){b.classList.toggle('on');const t=b.textContent;rvTags.has(t)?rvTags.delete(t):rvTags.add(t)}
 else if(b.classList.contains('rg'))rvSend()};
/* thời điểm hiện: (1) đọc đủ 45 giây (cộng dồn qua các chương) hoặc đã cuộn ≥40% · (2) bấm "Xem kết quả" ở câu hỏi · (3) bấm Trang chủ khi chưa đánh giá · (4) đọc tới cuối chương · (5) thêm ?rate trên đường dẫn để mở ngay (kiểm tra) */
setInterval(()=>{if(document.visibilityState!='visible'||ld('rated',0))return;const t=rvG('t')+1;rvS('t',t);const p=getp();
 if(rvG('n')==0&&(t>=45||(p>=.4&&t>=15)))rvShow();else if(p>=.9&&t>=15&&!rvPage&&rvG('n')<3)rvShow()},1000);
document.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b.classList.contains('chk')&&!b.disabled&&rvG('n')<3)setTimeout(rvShow,1600)});
if(/[?&]rate\b/.test(location.search))setTimeout(()=>{sv('rated',0);rvShow()},800);

/* --- bản đồ hotspot (.mpw): rê chuột hoặc chạm vào điểm số để xem nội dung --- */
(()=>{let tip=null,cur=null,pinned=false;
  function hide(){if(tip)tip.hidden=true;if(cur)cur.classList.remove('on');cur=null;pinned=false}
 function show(p,pin){const w=p.closest('.mpw');if(!tip||tip.parentNode!==w){if(tip)tip.remove();tip=document.createElement('div');tip.className='mpt';tip.setAttribute('role','tooltip');w.appendChild(tip)}
  $$('.mpp.on',w).forEach(b=>b.classList.remove('on'));cur=p;pinned=pin;p.classList.add('on');
  const h=document.createElement('b'),s=document.createElement('small'),d=document.createElement('p');h.textContent=p.textContent+' · '+p.dataset.t;s.textContent=p.dataset.s;d.textContent=p.dataset.d;tip.textContent='';tip.append(h,s,d);
  tip.hidden=false;const WW=w.clientWidth,HH=w.clientHeight,tw=Math.min(280,WW-16);tip.style.width=tw+'px';
  const th=tip.offsetHeight,x=Math.max(8,Math.min(p.offsetLeft-tw/2,WW-tw-8)),y=p.offsetTop+22+th+8<=HH?p.offsetTop+22:p.offsetTop-22-th;tip.style.left=x+'px';tip.style.top=Math.max(8,y)+'px';
  }
 document.addEventListener('pointerover',e=>{const p=e.target.closest&&e.target.closest('.mpp');if(p&&e.pointerType=='mouse'&&!pinned&&p!==cur)show(p,false)});
 document.addEventListener('pointerout',e=>{const p=e.target.closest&&e.target.closest('.mpp');if(p&&e.pointerType=='mouse'&&!pinned&&!(e.relatedTarget&&e.relatedTarget.closest&&e.relatedTarget.closest('.mpp')))hide()});
 document.addEventListener('click',e=>{const p=e.target.closest&&e.target.closest('.mpp');if(p){if(cur===p&&pinned)hide();else show(p,true)}else if(cur)hide()});
 document.addEventListener('keydown',e=>{if(e.key=='Escape')hide()});
 addEventListener('resize',()=>{if(cur)show(cur,pinned)});
})();

/* --- khung 3D (.e3w): chạm để bật xoay, chạm ra ngoài để lại cuộn được trang --- */
document.addEventListener('pointerdown',e=>{const o=e.target.closest&&e.target.closest('.e3o');$$('.e3w.on').forEach(w=>{if(!w.contains(e.target))w.classList.remove('on')});if(o)o.parentNode.classList.add('on')});
document.addEventListener('pointerout',e=>{if(e.pointerType!='mouse')return;const w=e.target.closest&&e.target.closest('.e3w.on');if(w&&!(e.relatedTarget&&w.contains(e.relatedTarget)))w.classList.remove('on')});

/* --- giao diện --- */
function ap(){const r=document.documentElement;r.dataset.theme=C.th;r.style.setProperty('--fs',C.fs+'px');r.style.setProperty('--lh',C.lh);r.style.setProperty('--ff',C.ff);r.style.setProperty('--tc',C.tc||'var(--tx)');C.tc?r.style.setProperty('--tcc',C.tc):r.style.removeProperty('--tcc');r.classList.toggle('cols',!!C.cols);
 $('#ff').value=C.ff;$('#sp2').value=C.sp;$('#tcol').value=C.tc||({light:'#3b2a20',dark:'#e6dccb',sepia:'#4a3426'})[C.th];$('#vf').textContent=C.fs+'px';$('#vl').textContent=C.lh;
 $$('#ps [data-th]').forEach(b=>b.classList.toggle('on',b.dataset.th==C.th));$$('#ps [data-lay]').forEach(b=>b.classList.toggle('on',+b.dataset.lay==C.cols));clearTimeout(fcT);fcT=setTimeout(fillcols,60);sv('c2',C)}
/* --- phân trang / cuộn --- */
const stp=()=>bk.clientWidth+(parseFloat(getComputedStyle(bk).columnGap)||0);
function getp(){if(C.cols){const m=bk.scrollWidth-bk.clientWidth;return m>0?bk.scrollLeft/m:0}const m=document.documentElement.scrollHeight-innerHeight;return m>0?scrollY/m:0}
function setp(p){if(C.cols){scrollTo(0,0);const s=stp(),m=bk.scrollWidth-bk.clientWidth;bk.scrollLeft=Math.round(p*m/s)*s}else{bk.scrollLeft=0;scrollTo(0,p*(document.documentElement.scrollHeight-innerHeight))}}
function go(i,p){if(i<0||i>=L.length)return;if(!AV.includes(i)){toast('Chương này sẽ sớm được cập nhật');return}if(p!=null)sv('jump',{pid:i<2?PIDS[i]:'c'+(i-1),p});navTo(fn(i))}
function flip(d){if(FX)FX.xong();const s=stp(),m=bk.scrollWidth-bk.clientWidth,k0=Math.round(bk.scrollLeft/s),k=k0+d;if(k<0){go(cur-1,1);return}if(k*s>m+4){auto(0);go(cur+1);return}
 SFX.lat();if(!lat3d(k0,k,d))bk.scrollTo({left:k*s,behavior:'smooth'})}
/* --- LẬT TRANG 3D (chế độ sách lật): một tờ giấy quay quanh gáy sách, mặt trước là trang đang đọc, mặt sau là trang kế tiếp.
   Cách làm: chụp lại sách bằng bản sao DOM (cloneNode) cuộn tới đúng trang → đặt vào các "mặt giấy" rồi xoay bằng CSS 3D
   (Web Animations API, chạy trên GPU nên mượt). Sách thật nhảy ngay tới trang mới ở bên dưới; lật xong thì gỡ lớp phủ.
   Màn hẹp (1 trang): trang quay quanh mép trái. Máy bật "giảm chuyển động" → trượt nhẹ như cũ. --- */
const bw=$('#bw'),RM=matchMedia('(prefers-reduced-motion: reduce)');let FX=null;
function banSao(kk,x0,pl,pt,W,H){/* bản sao sách, cuộn tới cặp trang kk, đặt sao cho vùng bắt đầu từ x0 (tính trong #bw) nằm ở mép trái mặt giấy */
 const c=bk.cloneNode(true);c.setAttribute('aria-hidden','true');c.inert=true;
 c.querySelectorAll('iframe').forEach(f=>{const o=document.createElement('div');o.style.cssText='position:absolute;inset:0;background:#111';f.replaceWith(o)});
 c.querySelectorAll('video,audio').forEach(v=>{v.removeAttribute('src');v.removeAttribute('autoplay');v.preload='none';v.querySelectorAll('source').forEach(x=>x.remove())});
 c.querySelectorAll('input[type=radio]').forEach(r=>r.name='flp-'+r.name);/* tránh bỏ chọn đáp án thật cùng nhóm */
 c.style.cssText=`position:absolute;z-index:auto;left:${pl-x0}px;top:${pt}px;width:${W}px;height:${H}px;flex:none;margin:0`;c._kk=kk;return c}
function lat3d(k0,k,d){
 if(RM.matches||!bw||bk.offsetParent!==bw||!Element.prototype.animate)return false;
 const s=stp(),W=bk.clientWidth,H=bk.clientHeight,BW=bw.clientWidth,BH=bw.clientHeight,pl=bk.offsetLeft,pt=bk.offsetTop;if(!W||!H)return false;
 const hai=(+getComputedStyle(bk).columnCount||1)>=2,w=hai?BW/2:BW,dur=hai?780:560;
 const ov=document.createElement('div');ov.className='flp i18n-ui';ov.setAttribute('translate','no');ov.setAttribute('aria-hidden','true');
 const ds=[];/* các bản sao cần đặt scrollLeft sau khi gắn vào trang */
 const mat=(cls,kk,x0)=>{const f=document.createElement('div');f.className=cls;const c=banSao(kk,x0,pl,pt,W,H);f.appendChild(c);ds.push(c);const sh=document.createElement('i');sh.className='fl-sh';f.appendChild(sh);return f};
 const tam=(left,cls,kk,x0)=>{const f=mat('fl-nen '+cls,kk,x0);f.style.left=left+'px';f.style.width=w+'px';return f};
 const la=document.createElement('div');la.className='fl-la';la.style.width=w+'px';
 let truoc,sau,nen=null,bong=document.createElement('i');bong.className='fl-bong';
 if(hai){
  if(d>0){/* lật tới: tờ bên phải quay sang trái */
   nen=tam(0,'fl-tr',k0,0);la.style.left=w+'px';la.style.transformOrigin='left center';
   truoc=mat('fl-f fl-ph',k0,w);sau=mat('fl-b fl-tr',k,0);bong.style.cssText=`left:${w}px;width:${w}px;background:linear-gradient(90deg,#0006,#0000 55%)`;
  }else{/* lật lui: tờ bên trái quay sang phải */
   nen=tam(w,'fl-ph',k0,w);la.style.left='0px';la.style.transformOrigin='right center';
   truoc=mat('fl-f fl-tr',k0,0);sau=mat('fl-b fl-ph',k,w);bong.style.cssText=`left:0;width:${w}px;background:linear-gradient(270deg,#0006,#0000 55%)`;
  }
  la.append(truoc,sau);ov.append(bong,nen,la);
 }else{/* một trang: tới → trang hiện tại quay đi quanh mép trái; lui → trang trước quay về đè lên */
  la.style.left='0px';la.style.transformOrigin='left center';truoc=mat('fl-f fl-mot',d>0?k0:k,0);la.append(truoc);bong.style.cssText='left:0;width:100%;background:linear-gradient(90deg,#0005,#0000 70%)';ov.append(bong,la);
 }
 bw.appendChild(ov);ds.forEach(c=>{c.scrollLeft=c._kk*s});
 const ease='cubic-bezier(.45,.05,.3,1)',A=[];
 if(hai){const g=d>0?-180:180;
  A.push(la.animate([{transform:'rotateY(0deg)'},{transform:`rotateY(${g*.5}deg) translateZ(18px)`,offset:.5},{transform:`rotateY(${g}deg)`}],{duration:dur,easing:ease}));
  A.push(truoc.lastChild.animate([{opacity:0},{opacity:.55,offset:.5},{opacity:.55}],{duration:dur,easing:ease}));
  A.push(sau.lastChild.animate([{opacity:.55},{opacity:.55,offset:.5},{opacity:0}],{duration:dur,easing:ease}));
  A.push(bong.animate([{opacity:0},{opacity:.9,offset:.25},{opacity:0}],{duration:dur,easing:ease}));
  A.push(nen.lastChild.animate([{opacity:0},{opacity:0,offset:.5},{opacity:.35,offset:.85},{opacity:0}],{duration:dur,easing:ease}));
  bk.scrollLeft=k*s;
 }else if(d>0){
  A.push(la.animate([{transform:'rotateY(0deg)',opacity:1},{opacity:1,offset:.8},{transform:'rotateY(-95deg)',opacity:0}],{duration:dur,easing:'cubic-bezier(.5,0,.75,.35)'}));
  A.push(truoc.lastChild.animate([{opacity:0},{opacity:.6}],{duration:dur}));A.push(bong.animate([{opacity:.8},{opacity:0}],{duration:dur}));
  bk.scrollLeft=k*s;
 }else{
  A.push(la.animate([{transform:'rotateY(-95deg)',opacity:0},{opacity:1,offset:.2},{transform:'rotateY(0deg)',opacity:1}],{duration:dur,easing:'cubic-bezier(.25,.65,.5,1)'}));
  A.push(truoc.lastChild.animate([{opacity:.6},{opacity:0}],{duration:dur}));A.push(bong.animate([{opacity:0},{opacity:.8}],{duration:dur}));
 }
 let xong=false;const ket=()=>{if(xong)return;xong=true;A.forEach(a=>{try{a.cancel()}catch(e){}});if(!hai&&d<0)bk.scrollLeft=k*s;ov.remove();FX=null;upd()};
 FX={xong:ket};A[0].onfinish=ket;setTimeout(ket,dur+600);/* phòng khi trình duyệt chạy chậm khung hình */return true}
function jump(el){if(C.cols){const s=stp();bk.scrollTo({left:Math.floor((el.getBoundingClientRect().left-bk.getBoundingClientRect().left+bk.scrollLeft)/s)*s,behavior:'smooth'})}else el.scrollIntoView({block:'center'})}
const jumpS=s=>{const m=$('#txt mark[data-k="'+s+'"],#txt .ntm[data-k="'+s+'"]');m&&jump(m)};
function upd(){const p=getp();$('#pb').style.width=p*100+'%';let lb=Math.round(p*100)+'%';if(C.cols){const s=stp(),m=bk.scrollWidth-bk.clientWidth;lb='Trang '+(Math.round(bk.scrollLeft/s)+1)+'/'+(Math.round(m/s)+1)}$('#pt').textContent=(cur>1?(SP.includes(cur)?'Chương đặc biệt':'Chương '+(cur-1))+' · ':'')+lb;clearTimeout(tm);tm=setTimeout(()=>sv('pos',{pid:PID,i:cur,p}),300)}
/* cột cuối lẻ thì thêm cột trống để lật trang không bỏ sót */
function fillcols(){const o=bk.querySelector('.fill');o&&o.remove();if(!C.cols)return;const cs=getComputedStyle(bk),nc=+cs.columnCount||1;if(nc<2)return;const g=parseFloat(cs.columnGap)||0,w=(bk.clientWidth-g*(nc-1))/nc,n=Math.round((bk.scrollWidth+g)/(w+g));if(n%2){const f=document.createElement('div');f.className='fill';bk.appendChild(f)}}
/* --- tự động lật / cuộn --- */
function auto(on,q){const was=at;at=on?1:0;clearInterval(ft);$('#aub').checked=!!on;if(!q&&was!=at)toast(on?(C.cols?'Đã bật tự động lật trang':'Đã bật tự động cuộn'):'Đã tắt tự động');if(!on)return;if(C.cols)ft=setInterval(()=>flip(1),(22-C.sp*1.9)*1000);else rf()}
function rf(){if(!at||C.cols)return;acc+=C.sp*.4;if(acc>=1){scrollBy(0,Math.floor(acc));acc%=1}if(scrollY+innerHeight>=document.documentElement.scrollHeight-2){auto(0);return}requestAnimationFrame(rf)}
/* --- tô sáng / ghi chú --- */
function wr(root,s,e,tag,cls,k){const w=document.createTreeWalker(root,4),A=[];let n,pos=0;while(n=w.nextNode())A.push(n);for(n of A){const len=n.length,a=Math.max(s-pos,0),b=Math.min(e-pos,len);if(a<b){const r=document.createRange();r.setStart(n,a);r.setEnd(n,b);const m=document.createElement(tag);m.className=cls;if(k!=null)m.dataset.k=k;r.surroundContents(m)}pos+=len}}
function aph(){const t=$('#txt');if(!t)return;$$('#txt mark,#txt .ntm').forEach(m=>m.replaceWith(...m.childNodes));t.normalize();(H[PID]||[]).forEach(h=>wr(t,h.s,h.e,'mark','h'+h.c,h.s));(N[PID]||[]).forEach(n=>wr(t,n.s,n.e,'span','ntm',n.s))}
const tbh=()=>{$('#tb').hidden=true};
function selc(){const s=getSelection(),t=$('#txt');if(document.documentElement.classList.contains('i18n-on')){tbh();return}/* đang xem bản dịch: tô sáng/ghi chú tính theo chữ gốc tiếng Việt nên tạm tắt */if(!t||!s.rangeCount||s.isCollapsed){tbh();return}const r=s.getRangeAt(0);if(!t.contains(r.commonAncestorContainer)||!r.toString().trim()){tbh();return}const a=document.createRange();a.selectNodeContents(t);a.setEnd(r.startContainer,r.startOffset);const st=a.toString().length,tx=r.toString();P={s:st,e:st+tx.length,t:tx};$('#tb .dl').hidden=!(H[PID]||[]).some(h=>h.s<P.e&&h.e>P.s);const b=r.getBoundingClientRect(),w=$('#tb');w.hidden=false;w.style.top=Math.max(8,b.top-52)+'px';w.style.left=Math.min(Math.max(8,b.left+b.width/2-150),innerWidth-310)+'px'}
['mouseup','touchend','keyup'].forEach(e=>document.addEventListener(e,()=>setTimeout(selc,20)));
$('#tb').addEventListener('pointerdown',e=>e.preventDefault());
$('#tb').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!P)return;const cl=b.classList;if(cl.contains('lk'))look(P.t);else if(cl.contains('nn'))opennote({s:P.s,e:P.e,t:P.t.trim().slice(0,160)});else{const a=H[PID]=(H[PID]||[]).filter(h=>!(h.s<P.e&&h.e>P.s));if(b.dataset.c!=null)a.push({s:P.s,e:P.e,c:+b.dataset.c,t:P.t.trim().slice(0,160),ts:Date.now()});sv('hl2',H);aph();if(!$('#ls').hidden)lsr()}getSelection().removeAllRanges();tbh()});
function opennote(o,idx){NE=Object.assign({idx},o);$('#nq').textContent='“'+o.t+'”';$('#nta').value=idx!=null?N[PID][idx].n:'';$('#ndl').hidden=idx==null;$('#nb').hidden=false;$('#nta').focus()}
$('#nsv').onclick=()=>{const v=$('#nta').value.trim();if(!v)return;const a=N[PID]=N[PID]||[];if(NE.idx!=null)a[NE.idx].n=v;else a.push({s:NE.s,e:NE.e,t:NE.t,n:v,ts:Date.now()});sv('nt2',N);$('#nb').hidden=true;aph();toast('Đã lưu ghi chú');if(!$('#ls').hidden)lsr()};
$('#ndl').onclick=()=>{N[PID].splice(NE.idx,1);sv('nt2',N);$('#nb').hidden=true;aph();if(!$('#ls').hidden)lsr()};$('#ncl').onclick=()=>{$('#nb').hidden=true};
/* --- tra nghĩa: từ điển Wiktionary + Wikipedia (khớp đúng tên), không có thì gợi ý --- */
async function look(t){const w=t.replace(/[\s\u00a0]+/g,' ').trim().replace(/^[\s"“”'‘’(\[]+|[\s"“”'‘’.,;:!?)\]…]+$/g,'').slice(0,100),d=$('#dict');if(!w)return;d.hidden=false;
 const X=h=>{d.innerHTML=h+' <button onclick="this.parentNode.hidden=true">Đóng</button>'},lk='<p><a href="https://www.google.com/search?q='+encodeURIComponent('nghĩa của '+w)+'" target="_blank" rel="noopener">Tìm thêm trên Google ↗</a></p>';
 if(w.split(' ').length>8){X('Đoạn chọn hơi dài. Hãy bôi đen một từ hoặc cụm từ ngắn (tối đa 8 từ) để tra nghĩa.');return}
 X('Đang tra “'+esc(w)+'”…');let ok=0;
 const api=(b,q)=>fetch('https://vi.'+b+'.org/w/api.php?format=json&origin=*&'+q).then(r=>r.json()),c1=s=>s.charAt(0).toUpperCase()+s.slice(1),cs=[...new Set([w,w.toLowerCase(),c1(w.toLowerCase())])];
 const wk=async()=>{for(const c of cs){try{const j=await api('wiktionary','action=parse&prop=text&redirects=1&page='+encodeURIComponent(c));ok=1;if(!j.parse)continue;const h=j.parse.text['*']||j.parse.text,doc=new DOMParser().parseFromString(h,'text/html'),a=doc.getElementById('Tiếng_Việt');if(!a)continue;let n=a.closest('h2')||a;if(n.parentElement&&n.parentElement.classList.contains('mw-heading'))n=n.parentElement;const out=[];let pos='';
  for(n=n.nextElementSibling;n&&n.tagName!='H2'&&!/mw-heading2/.test(n.className||'');n=n.nextElementSibling){if(/^H[3-6]$/.test(n.tagName)||/mw-heading[3-6]/.test(n.className||''))pos=n.textContent.replace(/\[[^\]]*\]/g,'').trim();else if(n.tagName=='OL')[...n.children].filter(x=>x.tagName=='LI').slice(0,5).forEach(li=>{const k=li.cloneNode(true);k.querySelectorAll('ul,ol,dl,sup,style').forEach(x=>x.remove());const s=k.textContent.trim();if(s)out.push((pos?'<i>'+esc(pos)+'</i> ':'')+esc(s))})}
  if(out.length)return{out,u:'https://vi.wiktionary.org/wiki/'+encodeURIComponent(c.replace(/ /g,'_'))}}catch(e){}}};
 const wp=async()=>{for(const c of cs){try{const j=await api('wikipedia','action=query&prop=extracts|info&exintro=1&explaintext=1&exsentences=4&inprop=url&redirects=1&titles='+encodeURIComponent(c));ok=1;const p=j.query&&Object.values(j.query.pages)[0];if(p&&!p.missing&&p.extract)return p}catch(e){}}};
 const [a,b]=await Promise.all([wk(),wp()]),A=a?'<h6>Từ điển</h6><ol>'+a.out.map(x=>'<li>'+x+'</li>').join('')+'</ol><a href="'+a.u+'" target="_blank" rel="noopener">Wiktionary ↗</a>':'',B=b?'<h6>'+esc(b.title)+' · Wikipedia</h6><p>'+esc(b.extract)+'</p><a href="'+b.fullurl+'" target="_blank" rel="noopener">Wikipedia ↗</a>':'';
 if(A||B){X('<b>'+esc(w)+'</b>'+(/^\p{Lu}/u.test(w)?B+A:A+B)+lk);return}
 if(!ok){X('Không kết nối được tới từ điển (cần có mạng). '+lk);return}
 try{let s=(await api('wikipedia','action=query&list=search&srlimit=5&srsearch='+encodeURIComponent('"'+w+'"'))).query.search;if(!s.length)s=(await api('wikipedia','action=query&list=search&srlimit=5&srsearch='+encodeURIComponent(w))).query.search;
  X(s.length?'Chưa có mục khớp đúng “'+esc(w)+'”. Có thể bạn muốn xem:<ul>'+s.map(r=>'<li><a href="https://vi.wikipedia.org/wiki/'+encodeURIComponent(r.title.replace(/ /g,'_'))+'" target="_blank" rel="noopener">'+esc(r.title)+'</a></li>').join('')+'</ul>'+lk:'Chưa tìm thấy “'+esc(w)+'”. '+lk)}catch(e){X('Chưa tìm thấy “'+esc(w)+'”. '+lk)}}
/* --- tìm kiếm --- */
function clr(){$$('#txt .sm').forEach(m=>m.replaceWith(...m.childNodes));const t=$('#txt');t&&t.normalize()}
function srch(){const t=$('#txt'),q=$('#sq').value.toLowerCase();clr();Nn=0;M=0;if(!t||!q){$('#sn').textContent='';return}const tx=t.textContent.toLowerCase(),A=[];let i=-1;while((i=tx.indexOf(q,i+1))>-1&&A.length<800)A.push(i);A.forEach((s,k)=>wr(t,s,s+q.length,'span','sm',k));Nn=A.length;fo()}
function fo(){$$('#txt .sm.on').forEach(m=>m.classList.remove('on'));$('#sn').textContent=Nn?(M+1)+'/'+Nn:'Không có';if(!Nn)return;const e=$$('#txt .sm[data-k="'+M+'"]');e.forEach(m=>m.classList.add('on'));const gl=e[0].closest('.gal');if(gl&&gl._show)gl._show([...gl.querySelectorAll('figure')].indexOf(e[0].closest('figure')));jump(e[0])}
/* --- danh sách: mục lục / dấu trang / ghi chú --- */
function vis(){const b=bk.getBoundingClientRect();return $$('#txt p,#txt blockquote').find(e=>[...e.getClientRects()].some(q=>C.cols?q.left>=b.left-4&&q.left<b.right-10&&q.bottom>b.top:q.bottom>80))}
function addbm(){const p=getp(),e=vis();let lb=Math.round(p*100)+'%';if(C.cols){const s=stp(),m=bk.scrollWidth-bk.clientWidth;lb='Trang '+(Math.round(bk.scrollLeft/s)+1)+'/'+(Math.round(m/s)+1)}BM.unshift({pid:PID,p,lab:lb,ts:Date.now(),sn:e?e.textContent.trim().slice(0,90):''});sv('bm2',BM);toast('Đã đánh dấu lúc '+fdt(Date.now()));if(!$('#ls').hidden)lsr()}
function lsr(t){LT=t||LT;$$('#ls .tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t==LT));let h='';
 if(LT=='toc')L.forEach((x,i)=>{h+=(AV.includes(i)?`<a href="${fn(i)}"`:'<a')+` class="${i==cur?'on':''}${AV.includes(i)?'':' dim'}" data-i="${i}"><em>${kicker(i)}</em>${esc(x.t)}</a>`});
 else if(LT=='bm')h='<button class="wide" id="addbm">＋ Đánh dấu vị trí đang đọc</button>'+(BM.length?BM.map((b,k)=>`<div class="it" data-bm="${k}"><small>${fdt(b.ts)} · ${b.lab}</small><b>${esc(lab(ix(b.pid)))}</b><span>${esc(b.sn||'')}</span><u data-del="b:${k}">✕</u></div>`).join(''):'<p class="em">Chưa có dấu trang nào.</p>');
 else{const A=[];Object.keys(H).forEach(p=>H[p].forEach(x=>A.push({p,s:x.s,k:'h',c:x.c,t:x.t})));Object.keys(N).forEach(p=>N[p].forEach(x=>A.push({p,s:x.s,k:'n',t:x.t,n:x.n})));A.sort((a,b)=>ix(a.p)-ix(b.p)||a.s-b.s);
  h=A.length?A.map(a=>`<div class="it" data-p="${a.p}" data-s="${a.s}"><small>${a.k=='h'?`<i class="dot h${a.c}"></i>`:'✎ '}${esc(lab(ix(a.p)))}</small><span>${esc(a.t||'(đoạn đã đánh dấu)')}</span>${a.n?`<q>${esc(a.n)}</q>`:''}<u data-del="${a.k}:${a.p}:${a.s}">✕</u></div>`).join(''):'<p class="em">Chưa có đoạn tô sáng hay ghi chú nào. Hãy bôi đen một đoạn văn để bắt đầu.</p>'}
 $('#lbd').innerHTML=h}
$('#lbd').addEventListener('click',e=>{const t=e.target,it=t.closest('.it');
 if(t.dataset.del){const[k,a,b]=t.dataset.del.split(':');if(k=='b')BM.splice(+a,1),sv('bm2',BM);else if(k=='h'){H[a]=H[a].filter(x=>x.s!=+b);sv('hl2',H)}else{N[a]=N[a].filter(x=>x.s!=+b);sv('nt2',N)}aph();lsr();return}
 if(t.id=='addbm'){addbm();return}
 const a=t.closest('a');if(a&&!a.getAttribute('href')){toast('Chương này sẽ sớm được cập nhật');return}
 if(it&&it.dataset.bm!=null){const b=BM[+it.dataset.bm];$('#ls').hidden=true;if(b.pid==PID)setp(b.p);else{sv('jump',{pid:b.pid,p:b.p});navTo(fn(ix(b.pid)))}}
 else if(it&&it.dataset.p){const s=+it.dataset.s;$('#ls').hidden=true;if(it.dataset.p==PID)jumpS(s);else{sv('jump',{pid:it.dataset.p,s});navTo(fn(ix(it.dataset.p)))}}});
$$('#ls .tabs button').forEach(b=>b.onclick=()=>lsr(b.dataset.t));$('#lx').onclick=()=>{$('#ls').hidden=true};
/* --- nội dung chương: phóng to, câu hỏi, ghi chú --- */
const qdone=z=>z.dataset.t=='r'?true:z.dataset.t=='a'||z.dataset.t=='o'?!!z.querySelector('.sa').value.trim():z.dataset.t=='n'?[...z.querySelectorAll('.ml')].every(b=>b.dataset.v!=null):z.dataset.t=='f'?[...z.querySelectorAll('.st')].every(s=>s.querySelector('input:checked')):!!z.querySelector('input:checked');
function qgrade(z){const a=JSON.parse(z.dataset.a);let ok;
 if(z.dataset.t=='n')return mgrade(z,a);
 if(z.dataset.t=='a')return agrade(z,a);
 if(z.dataset.t=='r')return rgrade(z,a);
 if(z.dataset.t=='f'){const rows=[...z.querySelectorAll('.st')];ok=rows.every((s,i)=>{const v=s.querySelector('input:checked');return v&&+v.value==a[i]});rows.forEach((s,i)=>s.querySelectorAll('label').forEach((l,j)=>{l.classList.toggle('ok',j==a[i]);l.classList.toggle('bad',l.querySelector('input').checked&&j!=a[i])}))}
 else{const v=[...z.querySelectorAll('input:checked')].map(i=>+i.value);ok=v.length==a.length&&v.every(x=>a.includes(x));z.querySelectorAll('label').forEach((l,j)=>{l.classList.toggle('ok',a.includes(j));l.classList.toggle('bad',v.includes(j)&&!a.includes(j))})}
 z.querySelectorAll('input').forEach(i=>i.disabled=true);z.classList.add(ok?'right':'wrong');return ok}
bk.addEventListener('click',e=>{const t=e.target,z=t.closest('.qz'),m=t.closest('.ntm');
 if(t.dataset.z!=null){$('#lb').innerHTML='<img src="'+t.src+'">';$('#lb').hidden=false}
 else if(t.dataset.zv){$('#lb').innerHTML='<video controls autoplay src="'+t.dataset.zv+'"></video>';$('#lb').hidden=false}
 else if(m&&getSelection().isCollapsed){const i=(N[PID]||[]).findIndex(x=>x.s==+m.dataset.k);if(i>=0)opennote(N[PID][i],i)}
 else if(t.classList.contains('chk')){let n=0,tot=0;$$('.qz[data-a]').forEach(z=>{if(z.dataset.t=='o')return oshow(z);tot++;n+=qgrade(z)});t.disabled=true;$('.quiz .res').innerHTML='Bạn trả lời đúng <b>'+n+'/'+tot+'</b> câu'+($('.qz[data-t="o"]')?' (câu tự luận bạn tự đối chiếu với gợi ý)':'')+($('.qz.lock')?' (câu ghép thông điệp sẽ được bổ sung)':'')+'.'}
 else if(t.classList.contains('rst')){$$('.qz[data-a]').forEach(z=>{z.className='qz';z.querySelectorAll('textarea').forEach(i=>{i.value='';i.disabled=false});z.querySelectorAll('input').forEach(i=>{if(i.type=='text'){i.value='';i.classList.remove('ok','bad')}i.checked=false;i.disabled=false});const kq=z.querySelector('.kq');if(kq)kq.hidden=true;z.querySelectorAll('label').forEach(l=>l.className='')});$$('.qz[data-t="n"]').forEach(mreset);$$('.qz[data-t="r"]').forEach(rreset);$$('.card.on').forEach(c=>{c.classList.remove('on');c.setAttribute('aria-pressed',false)});$('.quiz .res').textContent='';$('.quiz .chk').disabled=true}});
/* --- câu trả lời ngắn: bỏ qua hoa thường, dấu câu, khoảng trắng thừa, kiểu đặt dấu (hoà/hòa), qui/quy --- */
const norm=s=>s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim().replace(/oà/g,'òa').replace(/oá/g,'óa').replace(/oả/g,'ỏa').replace(/oã/g,'õa').replace(/oạ/g,'ọa').replace(/uỳ/g,'ùy').replace(/uý/g,'úy').replace(/uỷ/g,'ủy').replace(/\bqui\b/g,'quy');
function agrade(z,a){const i=z.querySelector('.sa'),k=z.querySelector('.kq'),ok=a.map(norm).includes(norm(i.value));i.disabled=true;i.classList.add(ok?'ok':'bad');k.textContent='Đáp án: '+a[0]+'.';k.hidden=false;z.classList.add(ok?'right':'wrong');return ok}
function oshow(z){const k=z.querySelector('.kq');z.querySelector('.sa').disabled=true;k.textContent='Gợi ý đáp án: '+JSON.parse(z.dataset.a);k.hidden=false}
/* --- câu sắp xếp thứ tự (▲ ▼) và thẻ lật --- */
function rends(z){const L=[...z.querySelectorAll('.ord li')],off=/right|wrong/.test(z.className);L.forEach((l,i)=>{l.querySelector('.mu').disabled=off||!i;l.querySelector('.md').disabled=off||i==L.length-1})}
function rgrade(z,a){const L=[...z.querySelectorAll('.ord li')],k=z.querySelector('.kq');let ok=true;L.forEach((l,i)=>{const g=+l.dataset.i==a[i];ok=ok&&g;l.className=g?'ok':'bad'});z.classList.add(ok?'right':'wrong');rends(z);k.innerHTML=ok?'':'Thứ tự đúng:<ol>'+a.map(v=>'<li>'+z.querySelector('.ord li[data-i="'+v+'"] span').innerHTML+'</li>').join('')+'</ol>';k.hidden=ok;return ok}
function rreset(z){const o=z.querySelector('.ord');[...o.children].sort((x,y)=>x.dataset.i-y.dataset.i).forEach(l=>{l.className='';o.appendChild(l)});rends(z)}
$$('.qz[data-t="r"]').forEach(rends);
bk.addEventListener('click',e=>{const c=e.target.closest('.card');if(c){c.setAttribute('aria-pressed',c.classList.toggle('on'));return}
 const b=e.target.closest('.mu,.md');if(!b)return;const l=b.closest('li'),up=b.classList.contains('mu'),o=up?l.previousElementSibling:l.nextElementSibling;if(!o)return;up?o.before(l):o.after(l);rends(b.closest('.qz'));(b.disabled?l.querySelector('button:not(:disabled)'):b).focus({preventScroll:true});$('.quiz .chk').disabled=!$$('.qz[data-a]').every(qdone)});
/* --- câu nối đáp án: bấm ô bên trái rồi ô bên phải, vẽ đường nối --- */
function mdraw(z){const c=z.querySelector('.mc'),g=c.querySelector('.mln'),o=c.getBoundingClientRect(),R=[...c.querySelectorAll('.mr')],a=JSON.parse(z.dataset.a),done=/right|wrong/.test(z.className);g.innerHTML='';
 const line=(l,r,cls)=>{const p=l.getBoundingClientRect(),q=r.getBoundingClientRect(),e=document.createElementNS('http://www.w3.org/2000/svg','line');[['x1',p.right-o.left],['y1',p.top+p.height/2-o.top],['x2',q.left-o.left],['y2',q.top+q.height/2-o.top],['class',cls]].forEach(([k,v])=>e.setAttribute(k,v));g.appendChild(e)};
 c.querySelectorAll('.ml').forEach((l,i)=>{const v=l.dataset.v;if(v==null){delete l.dataset.l;return}l.dataset.l='→ '+'ABCDEF'[v];line(l,R[v],done?(+v==a[i]?'ok':'bad'):'');if(done&&+v!=a[i])line(l,R[a[i]],'fix')})}
function mgrade(z,a){let ok=true;z.querySelectorAll('.ml').forEach((l,i)=>{const good=l.dataset.v!=null&&+l.dataset.v==a[i];ok=ok&&good;l.classList.remove('sel');l.classList.add(good?'ok':'bad')});z.querySelectorAll('.mc button').forEach(b=>b.disabled=true);z.classList.add(ok?'right':'wrong');mdraw(z);return ok}
function mreset(z){z.querySelectorAll('.mc button').forEach(b=>{b.disabled=false;b.classList.remove('sel','ok','bad');delete b.dataset.v});mdraw(z)}
bk.addEventListener('click',e=>{const b=e.target.closest('.ml,.mr');if(!b)return;const z=b.closest('.qz'),sel=z.querySelector('.ml.sel');
 if(b.classList.contains('ml')){z.querySelectorAll('.ml').forEach(x=>x.classList.toggle('sel',x==b&&b!=sel));return}
 if(!sel){toast('Hãy bấm một tình huống bên trái trước');return}
 sel.dataset.v=[...z.querySelectorAll('.mr')].indexOf(b);sel.classList.remove('sel');mdraw(z);z.dispatchEvent(new Event('change',{bubbles:true}))});
if(window.ResizeObserver){const ro=new ResizeObserver(es=>es.forEach(x=>mdraw(x.target.closest('.qz'))));$$('.qz[data-t="n"] .mc,.qz[data-t="n"] .mc button').forEach(e=>ro.observe(e))}
['change','input'].forEach(t=>bk.addEventListener(t,e=>{if(e.target.closest('.quiz'))$('.quiz .chk').disabled=!$$('.qz[data-a]').every(qdone)}));
bk.addEventListener('error',e=>{const m=e.target;if(m.tagName=='VIDEO')m.outerHTML='<div class="ph" data-p="🎞 Chưa có file video: '+esc(m.getAttribute('src'))+'"></div>'},true);
/* thư viện ảnh: <div class="gal"><figure><img data-base="..." data-z><figcaption>…</figcaption></figure>…</div> */
$$('.gal').forEach(g=>{const fs=[...g.children].filter(x=>x.tagName=='FIGURE');if(fs.length<2)return;
 const tr=document.createElement('div');tr.className='gtr';fs.forEach(f=>tr.appendChild(f));g.prepend(tr);
 const nav=document.createElement('div');nav.className='gnav';nav.innerHTML='<button class="gp" aria-label="Ảnh trước">‹</button><div class="gd"></div><button class="gn" aria-label="Ảnh sau">›</button><span class="gc"></span>';g.appendChild(nav);
 const dots=nav.querySelector('.gd'),cnt=nav.querySelector('.gc');let k=0;
 function show(i){k=(i+fs.length)%fs.length;tr.style.transform='translateX('+(-100*k)+'%)';[...dots.children].forEach((d,j)=>d.classList.toggle('on',j==k));cnt.textContent=(k+1)+'/'+fs.length}
 fs.forEach((_,i)=>{const b=document.createElement('button');b.className='gdot';b.setAttribute('aria-label','Ảnh '+(i+1));b.onclick=()=>show(i);dots.appendChild(b)});
 nav.querySelector('.gp').onclick=()=>show(k-1);nav.querySelector('.gn').onclick=()=>show(k+1);g._show=show;show(0);
 let x0=null;g.addEventListener('touchstart',e=>{x0=e.touches[0].clientX;e.stopPropagation()},{passive:true});
 g.addEventListener('touchend',e=>{if(x0==null)return;const d=e.changedTouches[0].clientX-x0;x0=null;e.stopPropagation();if(Math.abs(d)>40)show(k+(d<0?1:-1))});
 g.tabIndex=0;g.addEventListener('keydown',e=>{if(e.key=='ArrowLeft'){e.stopPropagation();e.preventDefault();show(k-1)}if(e.key=='ArrowRight'){e.stopPropagation();e.preventDefault();show(k+1)}})});
/* ảnh: phân loại ngang (.land) / dọc (.port) khi tải xong để CSS áp kích thước chuẩn cho từng loại */
const ori=im=>{if(!im.naturalWidth)return;im.classList.add(im.naturalWidth>=im.naturalHeight?'land':'port');clearTimeout(fcT);fcT=setTimeout(fillcols,120)};
$$('#txt figure img').forEach(im=>{if(im.complete)ori(im);im.addEventListener('load',()=>ori(im))});
/* ảnh đặt tên không đuôi (data-base): tự nhận jpg/png/webp, chưa có thì hiện khung báo tên file */
$$('img[data-base]').forEach(im=>loadImg(im.dataset.base,u=>{im.src=u},()=>{im.outerHTML='<div class="ph" data-p="🖼 Chưa có ảnh: '+esc(im.dataset.base)+'.jpg / .png / .webp"></div>'}));
/* chú thích: rê chuột (hoặc chạm) vào số để xem nội dung ngay phía trên chữ */
const ftp=document.createElement('div');ftp.id='fnt';ftp.hidden=true;document.body.appendChild(ftp);let fcur=null;const canHover=typeof matchMedia!='function'||matchMedia('(hover:hover)').matches;
function fnHide(){ftp.hidden=true;fcur=null}
function fnShow(el){fcur=el;ftp.textContent=el.dataset.note;ftp.hidden=false;const r=el.getBoundingClientRect(),w=ftp.offsetWidth,h=ftp.offsetHeight,x=Math.max(8,Math.min(r.left+r.width/2-w/2,innerWidth-w-8));let y=r.top-h-10,dn=false;if(y<8){y=r.bottom+10;dn=true}ftp.style.left=x+'px';ftp.style.top=y+'px';ftp.classList.toggle('dn',dn);ftp.style.setProperty('--ax',Math.max(14,Math.min(w-14,r.left+r.width/2-x))+'px')}
bk.addEventListener('mouseover',e=>{const f=e.target.closest('.fn');if(f&&canHover)fnShow(f)});bk.addEventListener('mouseout',e=>{if(e.target.closest('.fn')&&canHover)fnHide()});
bk.addEventListener('focusin',e=>{const f=e.target.closest('.fn');if(f)fnShow(f)});bk.addEventListener('focusout',e=>{if(e.target.closest('.fn'))fnHide()});
bk.addEventListener('pointerdown',e=>{const f=e.target.closest('.fn');if(f&&e.pointerType&&e.pointerType!='mouse'){e.preventDefault();fcur===f?fnHide():fnShow(f)}});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.fn'))fnHide()});addEventListener('scroll',fnHide,{passive:true});bk.addEventListener('scroll',fnHide);
$('#lb').onclick=e=>{if(e.target.tagName!='VIDEO'){$('#lb').hidden=true;$('#lb').innerHTML=''}};
/* --- trình phát audio --- */
$$('.ap').forEach(w=>{const a=w.querySelector('audio'),pl=w.querySelector('.pl'),sk=w.querySelector('.sk'),cu=w.querySelector('.cu'),du=w.querySelector('.du'),sd=w.querySelector('.sd'),f=s=>isFinite(s)?Math.floor(s/60)+':'+pad(Math.floor(s%60)):'0:00',sp=[1,1.25,1.5,.75];let k=0;
 pl.onclick=()=>a.paused?a.play():a.pause();a.onplay=()=>w.classList.add('on');a.onpause=a.onended=()=>w.classList.remove('on');a.onloadedmetadata=()=>du.textContent=f(a.duration);
 a.ontimeupdate=()=>{cu.textContent=f(a.currentTime);if(a.duration)sk.value=a.currentTime/a.duration*1000;sk.style.setProperty('--v',sk.value/10+'%')};sk.oninput=()=>{if(a.duration)a.currentTime=sk.value/1000*a.duration};
 sd.onclick=()=>{k=(k+1)%4;a.playbackRate=sp[k];sd.textContent=sp[k]+'×'};
 /* âm lượng: bấm biểu tượng loa để mở thanh trượt */
 const sv2=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/>'+d+'</svg>',SP=sv2('<path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>'),MU=sv2('<path d="m16 9 5 6M21 9l-5 6"/>'),vb=document.createElement('div');
 vb.className='vb';vb.innerHTML='<button class="vm" aria-label="Âm lượng" title="Âm lượng"></button><div class="vp" hidden><input type="range" class="vs" min="0" max="100" aria-label="Âm lượng"><span></span></div>';sd.before(vb);
 const vm=vb.querySelector('.vm'),vp=vb.querySelector('.vp'),vs=vb.querySelector('.vs'),vt=vb.querySelector('span'),setv=v=>{a.volume=v;a.muted=v==0;vs.value=Math.round(v*100);vt.textContent=Math.round(v*100)+'%';vm.innerHTML=v==0?MU:SP};
 setv(C.av==null?1:C.av);vs.oninput=()=>{C.av=vs.value/100;sv('c2',C);setv(C.av)};vm.onclick=()=>{$$('.vp').forEach(x=>{if(x!=vp)x.hidden=true});vp.hidden=!vp.hidden};
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('.vb'))vp.hidden=true});
a.onerror=()=>{w.outerHTML='<div class="ph">♫ Chưa có file audio: '+esc(a.getAttribute('src'))+'</div>'}});
/* --- nhạc nền (tạo bằng WebAudio, không cần file) --- */
let ac,mg,mn=[],mt;
function music(k){mn.forEach(n=>{try{n.stop()}catch(e){}});mn=[];clearInterval(mt);$$('#ms [data-m]').forEach(b=>b.classList.toggle('on',+b.dataset.m==k));$('#bm').classList.toggle('on',k>=0);if(k<0)return;ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume();if(!mg){mg=ac.createGain();mg.connect(ac.destination)}mg.gain.value=C.vol*.025;
 const osc=(f,ty,g,fl)=>{const o=ac.createOscillator(),v=ac.createGain();o.type=ty;o.frequency.value=f;v.gain.value=g;if(fl){const lp=ac.createBiquadFilter();lp.frequency.value=fl;o.connect(lp);lp.connect(v)}else o.connect(v);v.connect(mg);o.start();mn.push(o);return v};
 if(k==0)[110,165,220,277].forEach((f,i)=>{const v=osc(f,'sine',.25),l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=.08+i*.03;lg.gain.value=.12;l.connect(lg);lg.connect(v.gain);l.start();mn.push(l)});
 if(k==1){const sc=[293,330,392,440,523,587];mt=setInterval(()=>{const o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime;o.frequency.value=sc[Math.random()*6|0];o.connect(v);v.connect(mg);v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(.5,t+.03);v.gain.exponentialRampToValueAtTime(.001,t+3);o.start(t);o.stop(t+3.2)},1500)}
 if(k==2)[98,147,196,247,294].forEach(f=>osc(f,'sawtooth',.12,450))}
/* --- bảng điều khiển: tự đóng khi bấm ra ngoài --- */
function tg(id,btn){PN.concat('#sb').forEach(x=>{if(x!=id)$(x).hidden=true});const p=$(id);p.hidden=!p.hidden;if(id=='#ms'&&!p.hidden){const r=btn.getBoundingClientRect(),w=p.offsetWidth,x=Math.min(Math.max(8,r.left+r.width/2-w/2),innerWidth-w-8);p.style.left=x+'px';p.style.top=r.bottom+12+'px';p.style.setProperty('--ax',r.left+r.width/2-x+'px')}}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#ps,#ms,#ls,#bar,#tb,#nb'))PN.forEach(x=>$(x).hidden=true)});
addEventListener('keydown',e=>{if(e.key=='Escape'){PN.forEach(x=>$(x).hidden=true);$('#nb').hidden=true;$('#dict').hidden=true;rvHide()}});
$$('#bar button').forEach(b=>{b.addEventListener('click',()=>b.classList.add('nt'));b.addEventListener('mouseleave',()=>b.classList.remove('nt'));b.addEventListener('blur',()=>b.classList.remove('nt'))});
$('#bh').onclick=()=>{if(!ld('rated',0)&&!rvExit&&rvShow()){rvExit=1;return}navTo('index.html')};$('#bt').onclick=()=>{lsr();tg('#ls')};$('#bg').onclick=()=>tg('#ps');$('#bm').onclick=e=>tg('#ms',e.currentTarget);$('#bs').onclick=()=>{tg('#sb');$('#sq').focus()};$('#bk').onclick=addbm;
$('#bf').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
$('#ms').onclick=e=>{const b=e.target.closest('button');if(b)music(+b.dataset.m)};$('#mvol').oninput=e=>{C.vol=+e.target.value;sv('c2',C);if(mg)mg.gain.value=C.vol*.025};$('#mvol').value=C.vol;
$('#ps').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.rs!=null){const p=getp();auto(0,1);Object.assign(C,DF);ap();setTimeout(()=>{setp(p);upd()},80);toast('Đã đặt lại giao diện mặc định');return}
if(d.k=='fs')C.fs=Math.min(30,Math.max(13,C.fs+ +d.d));if(d.k=='lh')C.lh=+Math.min(2.6,Math.max(1.3,C.lh+d.d*.1)).toFixed(2);if(d.th){C.th=d.th;C.tc=''}
 if(d.lay!=null){const p=getp();auto(0);C.cols=+d.lay;ap();setTimeout(()=>{setp(p);upd()},80);return}ap()};
$('#ff').onchange=e=>{C.ff=e.target.value;ap()};$('#tcol').oninput=e=>{C.tc=e.target.value;ap()};$('#sp2').oninput=e=>{C.sp=+e.target.value;sv('c2',C);if(at&&C.cols)auto(1,1)};
$('#aub').onclick=()=>auto(!at);$('#sfx').checked=SFX.on();$('#sfx').onchange=e=>{sv('sfx',e.target.checked?1:0);if(e.target.checked)SFX.lat()};
$('#sq').oninput=srch;$('#sq').onkeydown=e=>{if(e.key=='Enter'&&Nn){M=(M+(e.shiftKey?Nn-1:1))%Nn;fo()}if(e.key=='Escape')$('#sx').click()};$('#sz').onclick=()=>{if(Nn){M=(M+1)%Nn;fo()}};$('#sa').onclick=()=>{if(Nn){M=(M+Nn-1)%Nn;fo()}};$('#sx').onclick=()=>{$('#sb').hidden=true;$('#sq').value='';srch()};
$('#pv').onclick=$('#pv2').onclick=()=>C.cols?flip(-1):go(cur-1);$('#nx').onclick=$('#nx2').onclick=()=>C.cols?flip(1):go(cur+1);if(!$('#dn')){const d=document.createElement('button');d.id='dn';d.title='Xuống cuối trang';d.textContent='↓';$('#up').after(d)}$('#up').hidden=false;$('#dn').hidden=false;$('#up').title='Lên đầu trang';$('#up').onclick=()=>C.cols?bk.scrollTo({left:0,behavior:'smooth'}):scrollTo({top:0,behavior:'smooth'});$('#dn').onclick=()=>C.cols?bk.scrollTo({left:bk.scrollWidth,behavior:'smooth'}):scrollTo({top:document.documentElement.scrollHeight,behavior:'smooth'});
['wheel','touchstart','keydown'].forEach(e=>addEventListener(e,x=>{if(at&&!(x.target.closest&&x.target.closest('#bar,#ps,#chatbox,.cb-fab,#rv,.lang-pop')))auto(0)},{passive:true}));
addEventListener('scroll',upd);bk.addEventListener('scroll',upd);addEventListener('resize',()=>{clearTimeout(fcT);fcT=setTimeout(()=>{fillcols();if(C.cols){const s=stp();bk.scrollLeft=Math.round(bk.scrollLeft/s)*s;upd()}},120)});addEventListener('load',fillcols);
bk.addEventListener('touchstart',e=>{tx0=e.touches[0].clientX},{passive:true});bk.addEventListener('touchend',e=>{if(!C.cols||tx0==null)return;const d=e.changedTouches[0].clientX-tx0;tx0=null;if(Math.abs(d)>60&&getSelection().isCollapsed)flip(d<0?1:-1)});
addEventListener('keydown',e=>{if(!C.cols||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||(e.target.closest&&e.target.closest('#chatbox,.lang-pop')))return;if(e.key=='ArrowRight'||e.key=='PageDown'){e.preventDefault();flip(1)}if(e.key=='ArrowLeft'||e.key=='PageUp'){e.preventDefault();flip(-1)}});
addEventListener('wheel',e=>{if(!C.cols||wl||e.target.closest('#ps,#ls,#dict,#chatbox,.lang-pop,#rv,#lb,#nb'))return;wl=1;setTimeout(()=>wl=0,600);flip(e.deltaY+e.deltaX>0?1:-1)},{passive:true});
/* --- báo nút đang bấm / bảng đang mở --- */
['#ps:#bg','#ms:#bm','#ls:#bt','#sb:#bs'].forEach(x=>{const[pn,bt]=x.split(':'),f=()=>$(bt).classList.toggle('open',!$(pn).hidden);new MutationObserver(f).observe($(pn),{attributes:true,attributeFilter:['hidden']});f()});
document.addEventListener('pointerdown',e=>{const b=e.target.closest('#bar button,#ps button');if(!b)return;b.classList.add('hit');clearTimeout(b._h);b._h=setTimeout(()=>b.classList.remove('hit'),350)});
document.addEventListener('fullscreenchange',()=>$('#bf').classList.toggle('open',!!document.fullscreenElement));
/* câu Đúng/Sai: thêm hàng tiêu đề cho bảng 3 cột */
$$('.qz[data-t="f"]').forEach(z=>{const s=z.querySelector('.st');if(!s)return;const h=document.createElement('div');h.className='sth';h.innerHTML='<span>Nội dung</span><span>Đúng</span><span>Sai</span>';s.before(h)});
/* --- khởi động --- */
loadImg(['assets/img/trong-dong','assets/img/trong-dong/trong-dong','assets/img/trang-chu/trong-dong','assets/trong-dong'],u=>{const r=document.documentElement;r.style.setProperty('--wm','url("'+u+'")');r.style.setProperty('--wp','center top/cover no-repeat');r.classList.add('wmi')});
ap();lsr();aph();
const J=ld('jump',null);(document.fonts?document.fonts.ready:Promise.resolve()).then(()=>setTimeout(()=>{fillcols();if(J&&J.pid==PID){sv('jump',null);J.s!=null?jumpS(J.s):setp(J.p||0)}upd()},80));
}
/* ================= CHƯƠNG ĐẶC BIỆT: Ô CHỮ ================= */
/* Dữ liệu nằm trong trang (script#cwd): rows[].q = câu hỏi, a = đáp án (có dấu), k = vị trí (tính từ 1, bỏ khoảng trắng) của chữ nằm trên cột dọc */
function cross(){
 const box=$('#cw'),D=JSON.parse($('#cwd').textContent),R=D.rows,n=R.length,
 pl=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[đĐ]/g,'d').toUpperCase().replace(/[^A-Z]/g,''),
 wl=a=>a.trim().split(/\s+/).map(w=>pl(w).length),
 A=R.map(r=>pl(r.a)),K=Math.max(...R.map(r=>r.k)),S=R.map(r=>K-r.k+1),W=Math.max(...R.map((r,i)=>S[i]+A[i].length-1)),
 FIN=[...D.phrase.normalize('NFC').replace(/\s+/g,'')],KL=R.map((r,i)=>A[i][r.k-1]);
 if(pl(D.phrase)!==KL.join(''))console.warn('Ô chữ: chữ trên cột dọc ('+KL.join('')+') không khớp từ khóa '+D.phrase);
 let g='',q='',sl='',si=0;
 R.forEach((r,i)=>{const bd=new Set();let c=0;wl(r.a).forEach(l=>{bd.add(c);c+=l});
  [...A[i]].forEach((_,j)=>{const col=S[i]+j;g+='<div class="cwc'+(col==K?' key':'')+(j&&bd.has(j)?' wb':'')+'" data-r="'+i+'" data-c="'+col+'" style="grid-row:'+(i+1)+';grid-column:'+col+';--i:'+i+'">'+(j?'':'<i class="cn">'+(i+1)+'</i>')+'<input type="text" inputmode="text" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="next" aria-label="Hàng '+(i+1)+', chữ thứ '+(j+1)+'"></div>'});
  q+='<li data-r="'+i+'"><b class="cwn">'+(i+1)+'</b><span>'+esc(r.q)+' <small>('+wl(r.a).join(' + ')+' chữ cái)</small></span></li>'});
 D.phrase.normalize('NFC').trim().split(/\s+/).forEach(w=>{sl+='<span class="cwgp">'+[...w].map(()=>'<span class="cwl" style="--s:'+(si++)+'"></span>').join('')+'</span>'});
 box.innerHTML='<div class="cwb"><div class="cwp"><div class="cwcl" aria-live="polite"><span>Bấm vào một ô để xem câu hỏi của hàng đó.</span></div><div class="cwg" style="--w:'+W+'">'+g+'</div><div class="cwk"><div class="cwkt">Từ khóa — ghép từ cột dọc được tô vàng</div><div class="cwks">'+sl+'</div><p class="cwm" hidden>Chúc mừng bạn! Cột dọc đã ghép thành “'+esc(D.phrase)+'”.</p></div><div class="cwa"><button type="button" class="cwreset">↺ Làm lại</button></div></div><ol class="cwq">'+q+'</ol></div>';
 const I=[...box.querySelectorAll('.cwc input')],cells=R.map((_,i)=>I.filter(x=>+x.parentNode.dataset.r==i)),sls=[...box.querySelectorAll('.cwl')],li=[...box.querySelectorAll('.cwq li')],msg=box.querySelector('.cwm'),cl=box.querySelector('.cwcl');
 const go2=(el,clr)=>{if(!el)return;if(clr)el.value='';el.focus();el.select()},
 rc=t=>[+t.parentNode.dataset.r,cells[+t.parentNode.dataset.r].indexOf(t)],
 mv=(t,d,clr)=>{const[r,j]=rc(t);go2(cells[r][j+d],clr)},
 vv=(t,d)=>{const r=+t.parentNode.dataset.r+d,c=+t.parentNode.dataset.c;if(cells[r])go2(cells[r].reduce((a,b)=>Math.abs(+b.parentNode.dataset.c-c)<Math.abs(+a.parentNode.dataset.c-c)?b:a))},
 isc=t=>t&&t.matches&&t.matches('.cwc input');
 /* chấm điểm: hàng đúng → xanh; đủ 9 hàng đúng → cột dọc in đậm, đổi màu, ghép thành từ khóa */
 function upd(quiet){let all=true;
  cells.forEach((row,i)=>{const ok=row.map(x=>x.value).join('')==A[i];row.forEach(x=>x.parentNode.classList.toggle('ok',ok));li[i].classList.toggle('ok',ok);all=all&&ok});
  const was=box.classList.contains('done');box.classList.toggle('done',all);
  sls.forEach((s,i)=>{const ok=li[i].classList.contains('ok');s.textContent=all?FIN[i]:ok?KL[i]:'';s.classList.toggle('lit',all)});
  msg.hidden=!all;
  if(!quiet){sv('cw',cells.map(r=>r.map(x=>x.value||'_').join('')));if(all&&!was)toast('Chúc mừng! Bạn đã giải xong ô chữ')}}
 /* khôi phục tiến độ đã chơi */
 const old=ld('cw',null);if(Array.isArray(old)&&old.length==n)old.forEach((s,i)=>{if(typeof s=='string')cells[i].forEach((x,j)=>{const c=s[j]||'';x.value=/^[A-Z]$/.test(c)?c:''})});
 /* gõ phím: tự in hoa, bỏ dấu, nhảy sang ô kế tiếp */
 box.addEventListener('keydown',e=>{const t=e.target;if(!isc(t)||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.keyCode==229)return;const k=e.key;
  if(k.length==1){e.preventDefault();const c=pl(k);if(c){t.value=c;upd();mv(t,1)}return}
  if(k=='Backspace'||k=='Delete'){e.preventDefault();if(t.value){t.value='';upd()}else if(k=='Backspace'){mv(t,-1,1);upd()}return}
  if(k=='ArrowLeft'){e.preventDefault();mv(t,-1)}else if(k=='ArrowRight'){e.preventDefault();mv(t,1)}else if(k=='ArrowUp'){e.preventDefault();vv(t,-1)}else if(k=='ArrowDown'||k=='Enter'){e.preventDefault();vv(t,1)}});
 /* bàn phím điện thoại / bộ gõ tiếng Việt / dán */
 box.addEventListener('beforeinput',e=>{const t=e.target;if(isc(t)&&e.inputType=='deleteContentBackward'&&!t.value){e.preventDefault();mv(t,-1,1);upd()}});
 box.addEventListener('input',e=>{const t=e.target;if(!isc(t))return;const v=pl(t.value),[r,j]=rc(t);
  if(e.inputType=='insertFromPaste'&&v.length>1){[...v].forEach((c,m)=>{if(cells[r][j+m])cells[r][j+m].value=c});upd();go2(cells[r][Math.min(j+v.length,cells[r].length-1)]);return}
  t.value=v.slice(-1);upd();if(v)mv(t,1)});
 box.addEventListener('focusin',e=>{const t=e.target;if(!isc(t))return;t.select();const r=+t.parentNode.dataset.r;box.querySelectorAll('.cur').forEach(x=>x.classList.remove('cur'));cells[r].forEach(x=>x.parentNode.classList.add('cur'));li[r].classList.add('cur');cl.innerHTML='<span><b>Câu '+(r+1)+'.</b> '+li[r].querySelector('span').innerHTML+'</span>'});
 box.addEventListener('focusout',e=>{if(!isc(e.relatedTarget))box.querySelectorAll('.cur').forEach(x=>x.classList.remove('cur'))});
 box.addEventListener('click',e=>{if(isc(e.target))e.target.select()});
 box.querySelector('.cwq').addEventListener('click',e=>{const l=e.target.closest('li');if(!l)return;const row=cells[+l.dataset.r];go2(row.find(x=>!x.value)||row[0])});
 box.querySelector('.cwreset').onclick=()=>{I.forEach(x=>x.value='');upd(true);sv('cw',null);toast('Đã làm lại ô chữ');go2(cells[0][0])};
 upd(true)}
if($('#home')&&$('#cv'))home();else if($('#home'))about();if($('#cw'))cross();if($('#rd'))reader();
/* chú thích nút (data-tip) chép sang aria-label: trình đọc màn hình đọc được, và i18n.js dịch được (CSS hiện tooltip theo aria-label) */
$$('[data-tip]').forEach(b=>{if(!b.hasAttribute('aria-label'))b.setAttribute('aria-label',b.dataset.tip)});