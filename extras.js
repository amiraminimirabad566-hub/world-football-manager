/* World Football Manager 2026 - career expansion */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const money=n=>Math.max(0,Number(n)||0).toLocaleString('fa-IR')+' میلیون €';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const baseTabs=document.getElementById('tabs');
const extras=[
 ['training','تمرینات'],['academy','آکادمی'],['staff','کادر فنی'],
 ['finance','مالی و اسپانسر'],['calendar','تقویم فصل'],['inbox','صندوق پیام'],['career','کارنامه']
];
extras.forEach(([id,label])=>{
 const b=document.createElement('button');b.className='tab';b.dataset.tab=id;b.textContent=label;baseTabs.appendChild(b);
 const sec=document.createElement('section');sec.id=id;sec.className='view hidden';sec.innerHTML='<div class="grid"><div class="card span12" id="'+id+'Content"></div></div>';document.querySelector('main.wrap').insertBefore(sec,document.querySelector('.footer'));
 b.addEventListener('click',()=>showExtra(id));
});
const style=document.createElement('style');style.textContent=`
.view .card{line-height:1.8}.metric-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:12px 0}
.metric{padding:13px;border:1px solid var(--line);border-radius:12px;background:#ffffff08}.metric b{display:block;font-size:20px;color:var(--green)}
.action-row{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}.action-row button{min-height:42px}
.data-table{width:100%;border-collapse:collapse;font-size:13px}.data-table td,.data-table th{padding:10px 8px;border-bottom:1px solid var(--line);text-align:right}.data-table th{color:var(--muted)}
.progress{height:8px;background:#263e54;border-radius:20px;overflow:hidden}.progress i{display:block;height:100%;background:var(--green)}
.tag-good{color:#49dda0}.tag-warn{color:#ffd36c}.tag-bad{color:#ff8790}
@media(max-width:700px){.data-table{font-size:11px}.data-table td,.data-table th{padding:8px 4px}}
`;document.head.appendChild(style);
const originalSave=window.save, originalPlay=window.play, originalTrain=window.train, originalBuy=window.buy;
const defaults={week:1,season:2026,trainingFocus:'balanced',academy:[],staff:[{role:'دستیار مربی',name:'مربی باتجربه',level:2,salary:1},{role:'مربی بدنساز',name:'متخصص آمادگی',level:2,salary:1},{role:'استعدادیاب',name:'استعدادیاب منطقه‌ای',level:1,salary:1}],wage:5,sponsor:0,seasonPlayed:0,revenue:0,expenses:0,objectives:[],messages:[],historyStats:[],lastTraining:0,lineup:null,transferPool:[]};
function ensure(){
 if(typeof state==='undefined')return;
 Object.entries(defaults).forEach(([k,v])=>{if(state[k]===undefined)state[k]=JSON.parse(JSON.stringify(v))});
 state.squad=(state.squad||[]).map((p,i)=>({...p,fitness:p.fitness??(78+i%18),morale:p.morale??(68+i%25),form:p.form??0,contract:p.contract??(2+i%4),position:p.position??p.role,injury:p.injury??0}));if(!Array.isArray(state.lineup)||state.lineup.length!==11)state.lineup=Array.from({length:11},(_,i)=>i);
 if(!state.objectives.length&&state.club)state.objectives=[
 {text:'در ۵ مسابقه نخست حداقل ۷ امتیاز بگیر',type:'points',target:7,reward:8,done:false},
 {text:'میانگین قدرت ترکیب را به ۷۵ برسان',type:'average',target:75,reward:10,done:false},
 {text:'حداقل ۲ بازیکن جوان جذب کن',type:'youth',target:2,reward:5,done:false}
 ];
}
function showExtra(id){
 document.querySelectorAll('.view').forEach(v=>v.classList.add('hidden'));
 document.getElementById(id).classList.remove('hidden');
 document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===id));
 const titles={training:'مرکز تمرینات',academy:'آکادمی جوانان',staff:'کادر فنی',finance:'مدیریت مالی',inbox:'صندوق پیام',career:'کارنامه مربی'};
 document.getElementById('pageTitle').textContent=titles[id];renderExtra(id);
}
function saveExtra(){try{originalSave()}catch(e){localStorage.setItem('wfm26-save',JSON.stringify(state))}}
function panel(id,html){$(id+'Content').innerHTML=html}
function noClub(id){if(!state.club){panel(id,'<h2>برای استفاده از این بخش ابتدا یک باشگاه انتخاب کن.</h2>');return true}return false}
function average(){return state.squad.length?Math.round(state.squad.reduce((a,p)=>a+p.ovr,0)/state.squad.length):0}
function renderExtra(id){
 ensure();if(id!=='career'&&noClub(id))return;
 if(id==='training')panel(id,`
 <h2>برنامه تمرینی هفتگی</h2><p class="muted">تمرین مناسب می‌تواند توانایی بازیکنان را افزایش دهد؛ فشار بیش از حد آمادگی بدنی را کاهش می‌دهد.</p>
 <div class="metric-grid"><div class="metric">هفته جاری<b>${state.week}</b></div><div class="metric">میانگین آمادگی<b>${Math.round(state.squad.reduce((a,p)=>a+p.fitness,0)/Math.max(1,state.squad.length))}%</b></div><div class="metric">میانگین روحیه<b>${Math.round(state.squad.reduce((a,p)=>a+p.morale,0)/Math.max(1,state.squad.length))}%</b></div></div>
 <label>تمرکز تمرین</label><select id="focus"><option value="balanced">متعادل</option><option value="attack">مهاجمی</option><option value="defense">دفاعی</option><option value="fitness">آمادگی جسمانی</option><option value="morale">تیمی و روحیه</option></select>
 <div class="action-row"><button id="runTraining">اجرای جلسه تمرینی (۱ میلیون €)</button><button class="secondary" id="restTeam">استراحت کامل</button></div><div id="trainingFeedback" class="notice">تمرین هفته قبل: ${state.lastTraining||'هنوز ثبت نشده'}</div>
 <h3 style="margin-top:20px">وضعیت بازیکنان</h3><table class="data-table"><tr><th>بازیکن</th><th>قدرت</th><th>آمادگی</th><th>روحیه</th></tr>${state.squad.map(p=>'<tr><td>'+esc(p.name)+'</td><td>'+p.ovr+'</td><td>'+p.fitness+'%</td><td>'+p.morale+'%</td></tr>').join('')}</table>`);
 if(id==='academy')panel(id,`
 <h2>آکادمی و استعدادیابی</h2><p class="muted">استعدادهای تولیدشده در بازی، بازیکنان نمونه هستند و به بازیکنان واقعی اشاره ندارند.</p>
 <div class="metric-grid"><div class="metric">استعدادهای موجود<b>${state.academy.length}</b></div><div class="metric">هزینه استعدادیابی<b>۲ میلیون €</b></div><div class="metric">جوانان جذب‌شده<b>${state.squad.filter(p=>p.age<21).length}</b></div></div>
 <div class="action-row"><button id="scoutYouth">اعزام استعدادیاب</button><button class="secondary" id="promoteYouth">جذب بهترین استعداد</button></div>
 <div id="youthList">${state.academy.length?state.academy.map((p,i)=>youthCard(p,i)).join(''):'<div class="notice">هنوز استعدادیابی انجام نشده است.</div>'}</div>`);
 if(id==='staff')panel(id,`
 <h2>کادر فنی و پشتیبانی</h2><p class="muted">استخدام اعضای بهتر هزینه هفتگی دارد، اما اثر تمرین را افزایش می‌دهد.</p>
 <div class="metric-grid"><div class="metric">اعضای کادر<b>${state.staff.length}</b></div><div class="metric">حقوق هفتگی<b>${money(state.staff.reduce((a,p)=>a+p.salary,0))}</b></div><div class="metric">سطح تخصص<b>${state.staff.reduce((a,p)=>a+p.level,0)}</b></div></div>
 <table class="data-table"><tr><th>سمت</th><th>نام</th><th>سطح</th><th>حقوق هفتگی</th><th>اقدام</th></tr>${state.staff.map((p,i)=>'<tr><td>'+esc(p.role)+'</td><td>'+esc(p.name)+'</td><td>'+p.level+'/5</td><td>'+money(p.salary)+'</td><td><button class="secondary" data-fire="'+i+'">اخراج</button></td></tr>').join('')}</table>
 <div class="action-row"><button id="hireCoach">استخدام مربی تخصصی (۱۲ میلیون €)</button><button class="secondary" id="hireScout">استخدام استعدادیاب (۸ میلیون €)</button></div>`);
 if(id==='finance')panel(id,`
 <h2>مدیریت مالی باشگاه</h2><div class="metric-grid"><div class="metric">بودجه فعلی<b>${money(state.budget)}</b></div><div class="metric">درآمد مسابقات<b>${money(state.revenue)}</b></div><div class="metric">هزینه‌های ثبت‌شده<b>${money(state.expenses)}</b></div><div class="metric">حقوق هفتگی<b>${money(state.wage)}</b></div></div>
 <h3>قراردادهای تجاری</h3><p class="muted">اسپانسرها برای هر فصل مبلغی به باشگاه می‌پردازند.</p><div class="action-row"><button id="sponsorSmall">اسپانسر محلی (+۱۵ میلیون €)</button><button class="secondary" id="sponsorBig">اسپانسر بین‌المللی (+۳۰ میلیون €)</button></div>
 <div class="notice">تراز تقریبی: درآمد مسابقات ${money(state.revenue)} • هزینه‌ها ${money(state.expenses)} • ارزش مالی در بازی صرفاً شبیه‌سازی است.</div>`);
 if(id==='calendar')panel(id,'<h2>تقویم فصل و برنامه مسابقات</h2><div class="metric-grid"><div class="metric">فصل جاری<b>'+state.season+'/'+(state.season+1)+'</b></div><div class="metric">هفته فصل<b>'+(state.seasonPlayed||0)+'</b></div><div class="metric">بازی تا پایان لیگ<b>'+Math.max(0,Math.max(10,(state.table.length-1)*2)-(state.seasonPlayed||0))+'</b></div></div><div class="notice">هر مسابقه یک هفته از فصل را جلو می‌برد. در پایان فصل، قهرمان مشخص می‌شود و فصل جدید آغاز خواهد شد.</div><h3 style="margin-top:16px">نتایج اخیر</h3>'+(state.history.slice(-10).reverse().map(v=>'<div class="notice" style="margin:6px 0">'+esc(v)+'</div>').join('')||'<div class="notice">هنوز مسابقه‌ای ثبت نشده است.</div>'));
 if(id==='inbox')panel(id,`<h2>صندوق پیام باشگاه</h2><p class="muted">اخبار مسابقات، قراردادها و رویدادهای مدیریتی در اینجا نمایش داده می‌شوند.</p>${state.messages.length?state.messages.slice().reverse().map(m=>'<div class="notice" style="margin:9px 0"><b>'+esc(m.title)+'</b><br>'+esc(m.body)+'<small class="muted"> • هفته '+m.week+'</small></div>').join(''):'<div class="notice">پیامی وجود ندارد.</div>'}`);
 if(id==='career')panel(id,`
 <h2>کارنامه سرمربی</h2><div class="metric-grid"><div class="metric">باشگاه<b>${state.club?esc(state.club.name):'انتخاب نشده'}</b></div><div class="metric">فصل<b>${state.season}/${state.season+1}</b></div><div class="metric">بازی‌ها<b>${state.played}</b></div><div class="metric">بردها<b>${state.wins}</b></div><div class="metric">جام‌ها<b>${state.trophies}</b></div><div class="metric">اعتبار<b>${state.rep}/100</b></div></div>
 <h3>اهداف هیئت‌مدیره</h3>${(state.objectives||[]).map((o,i)=>'<div class="notice" style="margin:8px 0">'+(o.done?'✅ ':'🎯 ')+esc(o.text)+' • پاداش '+o.reward+' میلیون €</div>').join('')}
 <h3>آمار فصل</h3><div class="notice">برد: ${state.wins} • مساوی: ${state.draws} • باخت: ${state.losses} • امتیاز: ${state.points} • میانگین قدرت: ${average()}</div>`);
 bind(id);
}
function youthCard(p,i){return '<div class="player"><div class="avatar">🌟</div><div class="meta"><b>'+esc(p.name)+'</b><small>'+p.position+' • '+p.age+' سال • پتانسیل '+p.potential+'</small></div><span class="rating">'+p.ovr+'</span><span class="pill">'+p.value+'M €</span></div>'}
function bind(id){
 if(id==='training'){
 $('focus').value=state.trainingFocus;
 $('runTraining').onclick=()=>{if(state.budget<1)return alert('بودجه کافی نیست.');const f=$('focus').value;state.trainingFocus=f;state.budget-=1;state.expenses+=1;let up=0;state.squad.forEach(p=>{p.fitness=Math.max(45,p.fitness-(f==='fitness'?2:6));p.morale=Math.min(100,p.morale+(f==='morale'?7:2));if((f==='attack'&&['مهاجم','هافبک'].includes(p.role))||(f==='defense'&&p.role==='مدافع')||(f==='balanced'&&Math.random()>.5)){p.ovr=Math.min(95,p.ovr+1);up++}});state.lastTraining='تمرین '+f+' انجام شد؛ '+up+' بازیکن پیشرفت کردند.';msg('تمرین انجام شد',state.lastTraining);saveExtra();renderExtra(id)};
 $('restTeam').onclick=()=>{state.squad.forEach(p=>{p.fitness=Math.min(100,p.fitness+12);p.morale=Math.min(100,p.morale+2)});state.lastTraining='تیم یک هفته استراحت کرد.';saveExtra();renderExtra(id)};
 }
 if(id==='academy'){
 $('scoutYouth').onclick=()=>{if(state.budget<2)return alert('بودجه کافی نیست.');state.budget-=2;state.expenses+=2;const first=['آرین','سام','پارسا','رادین','کیان','آراد','ماهان','آبتین','بردیا','نیما'];const last=['نوری','کریمی','رضایی','محمدی','حسینی','جعفری','مرادی','صالحی'];const p={name:first[Math.floor(Math.random()*first.length)]+' '+last[Math.floor(Math.random()*last.length)],age:16+Math.floor(Math.random()*3),position:['مهاجم','هافبک','مدافع','دروازه‌بان'][Math.floor(Math.random()*4)],ovr:55+Math.floor(Math.random()*12),potential:78+Math.floor(Math.random()*18),value:2+Math.floor(Math.random()*5)};state.academy.push(p);msg('استعداد جدید شناسایی شد',p.name+' با پتانسیل '+p.potential+' به آکادمی اضافه شد.');saveExtra();renderExtra(id)};
 $('promoteYouth').onclick=()=>{if(!state.academy.length)return alert('استعدادی در آکادمی نیست.');const p=state.academy.sort((a,b)=>b.potential-a.potential).shift();state.squad.push({...p,role:p.position,fitness:85,morale:75,form:0,contract:3,injury:0});saveExtra();renderExtra(id);alert(p.name+' به تیم اصلی اضافه شد.')};
 }
 if(id==='staff'){
 document.querySelectorAll('[data-fire]').forEach(b=>b.onclick=()=>{const i=+b.dataset.fire;if(state.staff.length<=1)return alert('حداقل یک عضو کادر باید باقی بماند.');state.staff.splice(i,1);saveExtra();renderExtra(id)});
 $('hireCoach').onclick=()=>hire('مربی فنی','مربی تاکتیکی',12,3);
 $('hireScout').onclick=()=>hire('استعدادیاب','استعدادیاب بین‌المللی',8,2);
 }
 if(id==='finance'){
 $('sponsorSmall').onclick=()=>sponsor(15,'اسپانسر محلی');$('sponsorBig').onclick=()=>sponsor(30,'اسپانسر بین‌المللی');
 }
}
function hire(role,name,cost,salary){if(state.budget<cost)return alert('بودجه کافی نیست.');state.budget-=cost;state.expenses+=cost;state.staff.push({role,name,level:3,salary});msg('عضو جدید کادر',name+' به کادر فنی اضافه شد.');saveExtra();renderExtra('staff')}
function sponsor(amount,name){state.budget+=amount;state.sponsor+=amount;state.revenue+=amount;msg('قرارداد اسپانسر',name+' قرارداد '+amount+' میلیون یورویی امضا کرد.');saveExtra();renderExtra('finance')}
function msg(title,body){state.messages.push({title,body,week:state.week});if(state.messages.length>40)state.messages.shift()}
window.play=function(){if(!state.club)return originalPlay();const old=state.played;const fullSquad=state.squad;const starters=(state.lineup||[]).map(i=>fullSquad[i]).filter(Boolean);if(starters.length>=11)state.squad=starters;originalPlay();state.squad=fullSquad;if(state.played===old)return;const staffBoost=state.staff.reduce((a,s)=>a+s.level,0)*.12;state.squad.forEach(p=>{p.fitness=Math.max(35,p.fitness-(7+Math.floor(Math.random()*8)));p.morale=Math.max(35,Math.min(100,p.morale+(state.history.at(-1)?.includes('برد')?4:-2)));if(p.injury>0)p.injury--;});state.week++;state.seasonPlayed=(state.seasonPlayed||0)+1;
state.squad.forEach(p=>{if(p.injury===0&&Math.random()<.025){p.injury=1+Math.floor(Math.random()*3);p.fitness=Math.max(35,p.fitness-10);msg('گزارش پزشکی',p.name+' به دلیل مصدومیت برای '+p.injury+' هفته در دسترس نیست.')}if(p.contract>0)p.contract--;if(p.contract===0&&Math.random()<.2){p.morale=Math.max(30,p.morale-8);msg('هشدار قرارداد',p.name+' وارد ماه‌های پایانی قرارداد شده است.')}});
const seasonLength=Math.max(10,(state.table.length-1)*2);
if(state.seasonPlayed>=seasonLength){const rank=[...state.table].sort((a,b)=>b.pts-a.pts||(b.gf-b.ga)-(a.gf-a.ga));if(rank[0]?.name===state.club.name){state.trophies++;state.budget+=20;msg('قهرمانی لیگ','تبریک! '+state.club.name+' قهرمان لیگ شد و ۲۰ میلیون یورو پاداش گرفت.')}else msg('پایان فصل','فصل به پایان رسید. رتبه تیم: '+(rank.findIndex(t=>t.name===state.club.name)+1));state.season++;state.seasonPlayed=0;state.points=0;state.table=clubs.filter(c=>c.league===state.club.league).map(c=>({name:c.name,p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0,power:c.power}));state.objectives.forEach(o=>o.done=false);msg('شروع فصل جدید','فصل '+state.season+'/'+(state.season+1)+' آغاز شد.')}
state.wage=state.staff.reduce((a,p)=>a+p.salary,0)+Math.ceil(state.squad.length*.12);state.budget-=state.wage;state.expenses+=state.wage;state.revenue+=3;state.budget+=3;if(state.week%5===0){state.budget+=state.sponsor;msg('پرداخت اسپانسر','درآمد قراردادهای تجاری به حساب باشگاه واریز شد.')}if(state.week%4===0)state.squad.forEach(p=>{if(Math.random()<.08&&p.age>29)p.ovr=Math.max(50,p.ovr-1)});checkObjectives();saveExtra();};
window.train=function(i){originalTrain(i);if(state.squad[i]){state.squad[i].fitness=Math.max(50,state.squad[i].fitness-4);state.expenses+=1}saveExtra()};
window.buy=function(i){originalBuy(i);state.expenses+=8+i*4;const p=state.squad.at(-1);if(p){p.fitness=85;p.morale=70;p.contract=4;p.form=0;p.injury=0}saveExtra()};
function checkObjectives(){(state.objectives||[]).forEach(o=>{if(o.done)return;let ok=o.type==='points'?state.points>=o.target:o.type==='average'?average()>=o.target:o.type==='youth'?state.squad.filter(p=>p.age<21).length>=o.target:false;if(ok){o.done=true;state.budget+=o.reward;msg('هدف محقق شد',o.text+'؛ پاداش '+o.reward+' میلیون یورو دریافت شد.')}})}
const oldRender=window.render;window.render=function(){ensure();oldRender();};
const oldSquadRender=window.renderSquad;window.renderSquad=function(){oldSquadRender();if(!state.club)return;const box=$('squadList');box.insertAdjacentHTML('beforeend','<h3 style="margin-top:18px">وضعیت حرفه‌ای و قرارداد</h3><table class="data-table"><tr><th>بازیکن</th><th>آمادگی</th><th>روحیه</th><th>مصدومیت</th><th>قرارداد</th><th>اقدام</th></tr>'+state.squad.map((p,i)=>'<tr><td>'+esc(p.name)+'</td><td>'+p.fitness+'%</td><td>'+p.morale+'%</td><td>'+(p.injury?p.injury+' هفته':'سالم')+'</td><td>'+p.contract+' فصل</td><td><button class="secondary" data-renew="'+i+'">تمدید (۲M)</button></td></tr>').join('')+'</table>');box.querySelectorAll('[data-renew]').forEach(b=>b.onclick=()=>{const p=state.squad[+b.dataset.renew];if(state.budget<2)return alert('بودجه کافی نیست.');state.budget-=2;state.expenses+=2;p.contract=4;p.morale=Math.min(100,p.morale+8);msg('تمدید قرارداد',p.name+' قراردادش را برای ۴ فصل تمدید کرد.');saveExtra();window.renderSquad()})};

const oldPitchRender=window.renderPitch;window.renderPitch=function(){oldPitchRender();if(!state.club)return;const roles=state.formation==='4-4-2'?['مهاجم','مهاجم','هافبک','هافبک','هافبک','هافبک','مدافع','مدافع','مدافع','مدافع','دروازه‌بان']:state.formation==='3-5-2'?['مهاجم','مهاجم','هافبک','هافبک','هافبک','هافبک','هافبک','مدافع','مدافع','مدافع','دروازه‌بان']:['مهاجم','وینگر','وینگر','هافبک','هافبک','هافبک','مدافع','مدافع','مدافع','مدافع','دروازه‌بان'];const options=state.squad.map((p,i)=>'<option value="'+i+'">'+esc(p.name)+' ('+p.ovr+')</option>').join('');$('pitch').innerHTML=roles.map((role,i)=>'<div class="slot"><b>'+role+'</b><select aria-label="بازیکن '+role+'" data-lineup="'+i+'" style="width:100%;padding:6px;font-size:11px">'+options+'</select></div>').join('');$('pitch').querySelectorAll('[data-lineup]').forEach(sel=>{const i=+sel.dataset.lineup;sel.value=String(state.lineup[i]??i);sel.onchange=()=>{const n=+sel.value;if(state.lineup.some((v,j)=>v===n&&j!==i)){alert('هر بازیکن فقط می‌تواند در یک پست اصلی باشد.');sel.value=String(state.lineup[i]);return}state.lineup[i]=n;saveExtra()}});};
const priorSquadSales=window.renderSquad;window.renderSquad=function(){priorSquadSales();if(!state.club)return;const box=$('squadList');box.insertAdjacentHTML('beforeend','<h3 style="margin-top:20px">مدیریت خروج بازیکن</h3><div class="action-row"><select id="sellPlayer" aria-label="انتخاب بازیکن برای فروش">'+state.squad.map((p,i)=>'<option value="'+i+'">'+esc(p.name)+' • ارزش '+(p.value||4)+'M €</option>').join('')+'</select><button class="secondary" id="sellSelected">دریافت پیشنهاد فروش</button></div><div class="muted">حداقل ۱۱ بازیکن باید در فهرست باقی بمانند.</div>');$('sellSelected').onclick=()=>{if(state.squad.length<=11)return alert('برای ادامه فصل حداقل ۱۱ بازیکن لازم است.');const i=+$('sellPlayer').value,p=state.squad[i],fee=Math.max(1,Math.round((p.value||4)*.8));if(!confirm('پیشنهاد '+fee+' میلیون یورویی برای '+p.name+' پذیرفته شود؟'))return;state.squad.splice(i,1);state.budget+=fee;state.revenue+=fee;state.lineup=Array.from({length:11},(_,n)=>n);msg('انتقال خروجی',p.name+' با مبلغ '+fee+' میلیون یورو فروخته شد.');saveExtra();window.render();window.renderSquad()}};

const originalMarketRender=window.renderMarket;window.renderMarket=function(){originalMarketRender();if(!state.club)return;if(!state.transferPool.length){const first=['لوکاس','ماتیاس','دنیل','آندره','مارکو','یوسف','کریم','آلکس','رافائل','توماس','نیکولا','ساموئل','عمر','آرمان','لئون'];const last=['سیلوا','مارتینز','رودریگز','کاسترو','پوپوف','حسینی','کیم','سوزا','دیاز','پتروف','کواچیچ','موسوی'];const pos=['مهاجم','هافبک','مدافع','دروازه‌بان','وینگر'];for(let i=0;i<18;i++){const ovr=62+Math.floor(Math.random()*25),age=18+Math.floor(Math.random()*13);state.transferPool.push({name:first[Math.floor(Math.random()*first.length)]+' '+last[Math.floor(Math.random()*last.length)],role:pos[Math.floor(Math.random()*pos.length)],age,ovr,value:Math.max(2,Math.round((ovr-50)*(age<22?1.15:.8))),potential:Math.min(96,ovr+Math.floor(Math.random()*15))})}}const box=$('marketList');box.insertAdjacentHTML('beforeend','<h3 style="margin-top:22px">استعدادیاب نقل‌وانتقالات</h3><p class="muted">بازیکنان این فهرست نمونه‌های تولیدشده در بازی هستند.</p>'+state.transferPool.map((p,i)=>'<div class="player"><div class="avatar">⚽</div><div class="meta"><b>'+esc(p.name)+'</b><small>'+p.role+' • '+p.age+' سال • پتانسیل '+p.potential+'</small></div><span class="rating">'+p.ovr+'</span><span class="pill">'+p.value+'M €</span><button data-market-buy="'+i+'">مذاکره و خرید</button></div>').join(''));box.querySelectorAll('[data-market-buy]').forEach(b=>b.onclick=()=>{const i=+b.dataset.marketBuy,p=state.transferPool[i];if(!p)return;if(state.budget<p.value)return alert('بودجه کافی نیست.');if(state.squad.length>=30)return alert('فهرست تیم به سقف ۳۰ بازیکن رسیده است.');state.budget-=p.value;state.expenses+=p.value;state.squad.push({...p,position:p.role,fitness:85,morale:72,form:0,contract:4,injury:0});state.transferPool.splice(i,1);msg('خرید بازیکن',p.name+' با مبلغ '+p.value+' میلیون یورو به تیم پیوست.');saveExtra();window.render();window.renderMarket()})};

const oldLoad=window.load;window.load=function(){const ok=oldLoad();if(ok){ensure();saveExtra()}return ok};
const oldSelect=window.selectClub;window.selectClub=function(c){oldSelect(c);ensure();state.week=1;msg('آغاز همکاری','به '+c.name+' خوش آمدی. هیئت‌مدیره از تو انتظار موفقیت دارد.');saveExtra()};
document.querySelectorAll('.tab').forEach(b=>{if(!extras.some(x=>x[0]===b.dataset.tab)){b.addEventListener('click',()=>{if(state?.club)ensure()})}});
ensure();saveExtra();
const additions=[
{name:"ریورپلاته",country:"آرژانتین",league:"لیگ آرژانتین",icon:"⚪",power:82,budget:38,abbr:"RIV"},
{name:"بوکاجونیورز",country:"آرژانتین",league:"لیگ آرژانتین",icon:"🔵",power:81,budget:32,abbr:"BOC"},
{name:"فلامینگو",country:"برزیل",league:"سری آ برزیل",icon:"🔴",power:84,budget:55,abbr:"FLA"},
{name:"پالمیراس",country:"برزیل",league:"سری آ برزیل",icon:"🟢",power:85,budget:58,abbr:"PAL"},
{name:"اینتر میامی",country:"آمریکا",league:"MLS",icon:"🩷",power:80,budget:50,abbr:"MIA"},
{name:"لس‌آنجلس اف‌سی",country:"آمریکا",league:"MLS",icon:"⚫",power:78,budget:36,abbr:"LAF"},
{name:"مونتری",country:"مکزیک",league:"لیگ مکزیک",icon:"🔵",power:80,budget:42,abbr:"MTY"},
{name:"کلوب آمریکا",country:"مکزیک",league:"لیگ مکزیک",icon:"🟡",power:81,budget:45,abbr:"AME"},
{name:"کاشیما آنتلرز",country:"ژاپن",league:"جی‌لیگ",icon:"🔴",power:76,budget:24,abbr:"KAS"},
{name:"یوکوهاما مارینوس",country:"ژاپن",league:"جی‌لیگ",icon:"🔵",power:77,budget:25,abbr:"YOK"},
{name:"العین",country:"امارات",league:"لیگ امارات",icon:"🟣",power:80,budget:45,abbr:"AIN"},
{name:"الاهلی",country:"مصر",league:"لیگ مصر",icon:"🔴",power:82,budget:35,abbr:"AHL"},
{name:"الزمالک",country:"مصر",league:"لیگ مصر",icon:"⚪",power:78,budget:25,abbr:"ZAM"},
{name:"رنجرز",country:"اسکاتلند",league:"لیگ اسکاتلند",icon:"🔵",power:79,budget:35,abbr:"RAN"},
{name:"سلتیک",country:"اسکاتلند",league:"لیگ اسکاتلند",icon:"🟢",power:80,budget:38,abbr:"CEL"},
{name:"کلوب بروژ",country:"بلژیک",league:"لیگ بلژیک",icon:"⚫",power:80,budget:38,abbr:"BRU"},
{name:"اندرلخت",country:"بلژیک",league:"لیگ بلژیک",icon:"🟣",power:77,budget:28,abbr:"AND"},
{name:"ردبول سالزبورگ",country:"اتریش",league:"بوندس‌لیگا اتریش",icon:"🔴",power:79,budget:34,abbr:"RBS"},
{name:"شاختار دونتسک",country:"اوکراین",league:"لیگ اوکراین",icon:"🟠",power:77,budget:24,abbr:"SHK"}
];
additions.push(
{name:"سویا",country:"اسپانیا",league:"لالیگا",icon:"⚪",power:81,budget:55,abbr:"SEV"},
{name:"اتلتیک بیلبائو",country:"اسپانیا",league:"لالیگا",icon:"🔴",power:83,budget:48,abbr:"ATH"},
{name:"ویارئال",country:"اسپانیا",league:"لالیگا",icon:"🟡",power:82,budget:50,abbr:"VIL"},
{name:"نیوکاسل",country:"انگلیس",league:"لیگ برتر",icon:"⚫",power:84,budget:90,abbr:"NEW"},
{name:"استون ویلا",country:"انگلیس",league:"لیگ برتر",icon:"🍷",power:83,budget:75,abbr:"AVL"},
{name:"وستهم",country:"انگلیس",league:"لیگ برتر",icon:"🍷",power:80,budget:60,abbr:"WHU"},
{name:"لایپزیگ",country:"آلمان",league:"بوندس‌لیگا",icon:"🔴",power:84,budget:70,abbr:"RBL"},
{name:"اشتوتگارت",country:"آلمان",league:"بوندس‌لیگا",icon:"⚪",power:82,budget:48,abbr:"STU"},
{name:"رم",country:"ایتالیا",league:"سری آ",icon:"🟡",power:83,budget:65,abbr:"ROM"},
{name:"لاتزیو",country:"ایتالیا",league:"سری آ",icon:"🩵",power:82,budget:55,abbr:"LAZ"},
{name:"آتالانتا",country:"ایتالیا",league:"سری آ",icon:"🔵",power:84,budget:60,abbr:"ATA"},
{name:"موناکو",country:"فرانسه",league:"لوشامپیونه",icon:"🔴",power:83,budget:65,abbr:"MON"},
{name:"لیل",country:"فرانسه",league:"لوشامپیونه",icon:"🔴",power:81,budget:48,abbr:"LIL"},
{name:"لیون",country:"فرانسه",league:"لوشامپیونه",icon:"🔵",power:80,budget:50,abbr:"LYO"},
{name:"الاهلی عربستان",country:"عربستان",league:"لیگ عربستان",icon:"🟢",power:84,budget:90,abbr:"AH2"},
{name:"القادسیه",country:"عربستان",league:"لیگ عربستان",icon:"🔴",power:79,budget:65,abbr:"QAD"},
{name:"فولاد",country:"ایران",league:"لیگ برتر ایران",icon:"🔴",power:70,budget:12,abbr:"FOO"},
{name:"ذوب‌آهن",country:"ایران",league:"لیگ برتر ایران",icon:"🟢",power:68,budget:10,abbr:"ZOB"},
{name:"ملوان",country:"ایران",league:"لیگ برتر ایران",icon:"⚪",power:69,budget:10,abbr:"MAL"},
{name:"کاوازاکی فرونتال",country:"ژاپن",league:"جی‌لیگ",icon:"🩵",power:77,budget:26,abbr:"KAW"},
{name:"گامبا اوساکا",country:"ژاپن",league:"جی‌لیگ",icon:"🔵",power:75,budget:22,abbr:"GAM"},
{name:"ال‌ای گلکسی",country:"آمریکا",league:"MLS",icon:"⚪",power:77,budget:34,abbr:"GAL2"},
{name:"نیویورک سیتی",country:"آمریکا",league:"MLS",icon:"🩵",power:75,budget:30,abbr:"NYC"},
{name:"سائوپائولو",country:"برزیل",league:"سری آ برزیل",icon:"⚪",power:82,budget:42,abbr:"SAO"},
{name:"بوتافوگو",country:"برزیل",league:"سری آ برزیل",icon:"⚫",power:83,budget:45,abbr:"BOT"},
{name:"اتلتیکو مینیرو",country:"برزیل",league:"سری آ برزیل",icon:"⚫",power:81,budget:40,abbr:"CAM"},
{name:"پی‌اس‌وی آیندهوون",country:"هلند",league:"اردیویسه",icon:"🔴",power:84,budget:55,abbr:"PSV"},
{name:"فاینورد",country:"هلند",league:"اردیویسه",icon:"🔴",power:83,budget:50,abbr:"FEY"},
{name:"براگا",country:"پرتغال",league:"لیگ پرتغال",icon:"🔴",power:79,budget:35,abbr:"BRA"},
{name:"بشیکتاش",country:"ترکیه",league:"سوپرلیگ",icon:"⚫",power:80,budget:38,abbr:"BES"},
{name:"ترابزون‌اسپور",country:"ترکیه",league:"سوپرلیگ",icon:"🔴",power:78,budget:32,abbr:"TRA2"}
);
additions.forEach(c=>{if(!clubs.some(x=>x.abbr===c.abbr))clubs.push(c)});
$('playMatch').onclick=window.play;
render();
})();