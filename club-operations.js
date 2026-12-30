/* WFM26 Club Operations Layer — real-data-aware club profile and transfer market.
   Transfer fees and starting budgets are explicitly marked as in-game estimates. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>Number(n||0).toLocaleString('fa-IR')+' میلیون €';
const pos=p=>({Goalkeeper:'دروازه‌بان',Defender:'مدافع',Midfielder:'هافبک',Attacker:'مهاجم'}[p]||p||'نامشخص');
const real=()=>window.WFMRealData?.info;
const playerRows=()=>Array.isArray(real()?.squads)?real().squads:[];
const clubRows=()=>Array.isArray(real()?.clubs)?real().clubs:[];
const originalSelect=window.selectClub;
const originalRenderMarket=window.renderMarket;
function installTab(id,label){
 if(document.querySelector('[data-tab="'+id+'"]'))return;
 const b=document.createElement('button');b.className='tab';b.dataset.tab=id;b.textContent=label;$('tabs').appendChild(b);
 const sec=document.createElement('section');sec.id=id;sec.className='view hidden';
 sec.innerHTML='<div class="grid"><div class="card span12" id="'+id+'Content"></div></div>';
 document.querySelector('main.wrap').insertBefore(sec,document.querySelector('.footer'));
 b.addEventListener('click',()=>show(id));
}
function show(id){
 document.querySelectorAll('.view').forEach(v=>v.classList.add('hidden'));
 $(id)?.classList.remove('hidden');
 document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===id));
 $('pageTitle').textContent=id==='clubroom'?'پرونده و مدیریت باشگاه':'بازار نقل‌وانتقالات';
 if(id==='clubroom')renderClubroom();else renderTransfers();
}
function ensure(){
 state.transfers=Array.isArray(state.transfers)?state.transfers:[];
 state.wageBill=Number(state.wageBill||0);
 state.contracts=state.contracts&&typeof state.contracts==='object'?state.contracts:{};
}
function clubLogo(c){
 return c?.logo?'<img src="'+esc(c.logo)+'" alt="" style="width:76px;height:76px;object-fit:contain;filter:drop-shadow(0 5px 12px #0008)">':'<div class="crest" style="width:76px;height:76px;font-size:30px">⚽</div>';
}
function renderClubroom(){
 ensure();const c=state.club,el=$('clubroomContent');
 if(!c){el.innerHTML='<div class="notice">ابتدا یک باشگاه انتخاب کن.</div>';return}
 const players=state.squad||[],staff=window.WFMRealData?.getHeadCoach(c)||[];
 const teamRows=playerRows().filter(p=>String(p.team_id)===String(c.clubId||c.sourceKey));
 const club=clubRows().find(x=>String(x.id)===String(c.clubId||c.sourceKey))||{};
 const stadium=c.stadium||club.venue||'در منبع ثبت نشده';
 const cap=club.capacity?Number(club.capacity).toLocaleString('fa-IR'):'ثبت نشده';
 el.innerHTML='<div class="row" style="align-items:center;gap:18px;flex-wrap:wrap">'+
 '<div style="display:flex;align-items:center;gap:16px">'+clubLogo(c)+'<div><div class="pill">پرونده باشگاه</div><h2 style="font-size:24px;margin:9px 0">'+esc(c.name)+'</h2><div class="muted">'+esc(c.country)+' • '+esc(c.league)+'</div></div></div>'+
 '<button id="clubBack" class="secondary">بازگشت به خانه</button></div>'+
 '<div class="metric-grid" style="margin-top:20px">'+
 '<div class="metric">بازیکنان ثبت‌شده<b>'+players.length+'</b></div>'+
 '<div class="metric">بودجه بازی<b>'+money(state.budget)+'</b><small>مقدار شبیه‌سازی‌شده، نه بودجه رسمی</small></div>'+
 '<div class="metric">ورزشگاه<b>'+esc(stadium)+'</b></div>'+
 '<div class="metric">ظرفیت ورزشگاه<b>'+cap+'</b></div>'+
 '<div class="metric">سرمربی ثبت‌شده<b>'+staff.length+'</b></div>'+
 '<div class="metric">ارزش‌گذاری ترکیب<b>اطلاعات در دسترس نیست</b></div></div>'+
 '<div class="grid" style="margin-top:16px"><div class="card span6"><h3>سرمربی و کادر ثبت‌شده</h3>'+
 (staff.length?staff.map(x=>'<div class="notice" style="margin:8px 0"><b>'+esc(x.name)+'</b> • '+esc(x.role)+'</div>').join(''):'<div class="notice">اطلاعات سرمربی این باشگاه در داده فعلی موجود نیست.</div>')+
 '<p class="muted">فهرست کامل دستیاران، مربیان تخصصی و کادر پزشکی از API فعلی دریافت نشده است.</p></div>'+
 '<div class="card span6"><h3>وضعیت تیم</h3><div class="notice">تعداد بازیکنان موجود در دیتابیس: '+teamRows.length+'. اطلاعات فصل مرجع: '+esc(real()?.season||'نامشخص')+'.</div>'+
 '<div class="notice" style="margin-top:8px">رتبه قدرت، ارزش بازیکنان و بودجه مالی رسمی در این نسخه از منبع معتبر دریافت نمی‌شوند؛ از نمایش عدد جعلی خودداری شده است.</div></div></div>'+
 '<div class="card" style="margin-top:14px"><h3>قرارداد و دستمزد بازیکنان</h3><div class="notice">مدت قرارداد و حقوق در این بخش مقادیر شبیه‌سازی‌شده برای گیم‌پلی هستند و اطلاعات رسمی قرارداد بازیکنان نیستند.</div><table class="data-table"><tr><th>بازیکن</th><th>مدت قرارداد</th><th>حقوق هفتگی تخمینی</th><th>اقدام</th></tr>'+players.map((p,i)=>{const k=String(p.playerId||p.name),v=state.contracts[k]||(state.contracts[k]={years:3,wage:Math.max(.02,Math.round((Number(p.value)||2)*.012*100)/100)});return '<tr><td>'+esc(p.name)+'</td><td>'+v.years+' سال</td><td>'+Number(v.wage).toFixed(2)+' میلیون €</td><td><button class="secondary" data-renew="'+esc(k)+'">تمدید یک‌ساله</button></td></tr>'}).join('')+'</table><div class="notice" style="margin-top:8px">مجموع حقوق هفتگی تخمینی: '+money(players.reduce((a,p)=>a+Number(state.contracts[String(p.playerId||p.name)]?.wage||0),0))+'</div></div>'+
 '<div class="card" style="margin-top:14px"><h3>آخرین نقل‌وانتقالات این دوران</h3>'+
 (state.transfers.length?'<table class="data-table"><tr><th>بازیکن</th><th>نوع</th><th>مبلغ بازی</th><th>فصل</th></tr>'+state.transfers.slice(-8).reverse().map(t=>'<tr><td>'+esc(t.player)+'</td><td>'+esc(t.type)+'</td><td>'+money(t.fee)+'</td><td>'+esc(t.season||'—')+'</td></tr>').join('')+'</table>':'<div class="notice">هنوز نقل‌وانتقالی ثبت نشده است.</div>')+'</div>';
 $('clubBack').onclick=()=>showTab('home');
 el.querySelectorAll('[data-renew]').forEach(btn=>btn.onclick=()=>{const v=state.contracts[btn.dataset.renew];if(!v)return;if(v.years>=5)return alert('مدت قرارداد در بازی حداکثر ۵ سال است.');v.years++;v.wage=Math.round(v.wage*1.05*100)/100;state.wageBill=players.reduce((a,p)=>a+Number(state.contracts[String(p.playerId||p.name)]?.wage||0),0);save();renderClubroom();});
}
function estimate(p){
 const age=Number(p.age)||24, base=age<21?10:age<25?8:age<29?6:age<32?3:1.5;
 const posBonus=({Goalkeeper:0.8,Defender:1.1,Midfielder:1.5,Attacker:2}[p.position]||1);
 return Math.max(0.5,Math.round(base*posBonus*10)/10);
}
function transferCandidates(){
 const owned=new Set((state.squad||[]).map(p=>String(p.playerId||p.name)));
 return playerRows().filter(p=>String(p.team_id)!==String(state.club?.clubId||state.club?.sourceKey)&&!owned.has(String(p.player_id||p.name)));
}
function renderTransfers(){
 ensure();const el=$('marketList'),finance=$('finance');
 if(!state.club){el.textContent='ابتدا باشگاه انتخاب کن.';return}
 const candidates=transferCandidates();
 finance.innerHTML='بودجه مجازی بازی: <b>'+money(state.budget)+'</b><p class="muted">این بودجه شبیه‌سازی‌شده است و بودجه واقعی باشگاه نیست.</p>';
 if(!candidates.length){el.innerHTML='<div class="notice">بازیکن قابل عرضه در دیتابیس فعلی پیدا نشد. دیتابیس فقط ترکیب برخی باشگاه‌های منتخب را دارد.</div>';return}
 el.innerHTML='<div class="notice">بازار از بازیکنان ثبت‌شده در API-Football ساخته شده است. مبلغ‌ها تخمین داخل بازی هستند، نه ارزش رسمی بازار. دیتابیس فعلی همه بازیکنان جهان را پوشش نمی‌دهد.</div>'+
 '<div class="controls"><input id="transferSearch" placeholder="نام بازیکن، باشگاه یا پست..." style="flex:1;min-width:190px"><select id="transferPosition"><option value="">همه پست‌ها</option><option>Goalkeeper</option><option>Defender</option><option>Midfielder</option><option>Attacker</option></select></div>'+
 '<div id="transferRows" class="grid" style="margin-top:12px"></div>';
 const draw=()=>{
  const q=$('transferSearch').value.trim().toLocaleLowerCase(),f=$('transferPosition').value;
  const rows=candidates.filter(p=>(!f||p.position===f)&&(!q||[p.name,p.club,p.position].join(' ').toLocaleLowerCase().includes(q))).slice(0,100);
  $('transferRows').innerHTML=rows.length?rows.map((p,i)=>{
   const fee=estimate(p),team=p.club||clubRows().find(c=>String(c.id)===String(p.team_id))?.name||'باشگاه ثبت‌شده';
   return '<div class="card span6" style="display:flex;gap:12px;align-items:center">'+
    (p.photo?'<img src="'+esc(p.photo)+'" alt="" loading="lazy" style="width:54px;height:54px;border-radius:50%;object-fit:cover">':'<div class="avatar">⚽</div>')+
    '<div style="flex:1;min-width:0"><b>'+esc(p.name)+'</b><div class="muted">'+esc(pos(p.position))+' • '+esc(p.age||'سن نامشخص')+' سال</div><small class="muted">'+esc(team)+'</small><div class="muted">قیمت تخمینی: '+money(fee)+'</div></div>'+
    '<button data-buy-player="'+esc(p.player_id)+'" '+(state.budget<fee?'disabled':'')+'>خرید</button></div>';
  }).join(''):'<div class="notice">نتیجه‌ای پیدا نشد.</div>';
  $('transferRows').querySelectorAll('[data-buy-player]').forEach(btn=>btn.onclick=()=>buyRealPlayer(btn.dataset.buyPlayer));
 };
 $('transferSearch').addEventListener('input',draw);$('transferPosition').addEventListener('change',draw);draw();
}
function buyRealPlayer(id){
 const p=playerRows().find(x=>String(x.player_id)===String(id));if(!p)return alert('اطلاعات بازیکن پیدا نشد.');
 const fee=estimate(p);if(state.budget<fee)return alert('بودجه مجازی بازی کافی نیست.');
 if((state.squad||[]).some(x=>String(x.playerId)===String(id)))return alert('این بازیکن در ترکیب تو حضور دارد.');
 const player={playerId:p.player_id,name:p.name,role:pos(p.position),position:p.position,age:Number(p.age)||null,shirtNumber:p.number||'',photo:p.photo||'',nationality:'',ovr:null,value:fee,realData:true,source:'API-Football',contractYears:3,wageEstimate:Math.max(.05,Math.round(fee*.012*100)/100)};
 state.budget-=fee;state.squad.push(player);state.contracts[String(id)]={years:3,wage:player.wageEstimate};state.transfers.push({player:p.name,type:'خرید',fee,season:real()?.season||'—'});
 if(typeof save==='function')save();render();renderSquad?.();renderTransfers();alert('بازیکن به ترکیب اضافه شد. مبلغ و قرارداد درون‌بازی و تخمینی هستند.');
}
function addStyles(){
 const s=document.createElement('style');s.textContent='.metric-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px}.metric{padding:14px;border:1px solid var(--line);border-radius:13px;background:#ffffff08;min-width:0}.metric b{display:block;color:var(--green);font-size:17px;margin-top:7px;overflow-wrap:anywhere}.metric small{display:block;color:var(--muted);font-size:10px;margin-top:5px}.data-table{width:100%;border-collapse:collapse}.data-table td,.data-table th{padding:9px;border-bottom:1px solid var(--line);text-align:right}';
 document.head.appendChild(s);
}
window.renderMarket=renderTransfers;
window.WFMClubOperations={renderClubroom,renderTransfers};
installTab('clubroom','باشگاه من');
addStyles();
if(typeof originalSelect==='function')window.selectClub=function(c){originalSelect(c);if(!Number(state.budget))state.budget=25;ensure();save();};
window.addEventListener('wfm-realdata-ready',()=>{if(state.club&&state.club.clubId){const fresh=window.WFMRealData.getSquad(state.club);if(fresh.length)state.squad=fresh;save();render();renderClubroom();}});
if(state.club&&state.club.clubId&&!Number(state.budget)){state.budget=25;save();}
})();
