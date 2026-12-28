/* WFM 2026 PRO LAYER: dual-phase tactics, club events and simulated analytics */
(()=> {
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const formations=['4-3-3','4-2-3-1','3-2-4-1','4-4-2','3-4-3','5-3-2','4-1-4-1'];
const roles=['مدافع کناری','مدافع میانی','هافبک دفاعی','هافبک مرکزی','هافبک هجومی','وینگر','مهاجم نوک'];
const eventPool=[
 {title:'نارضایتی بازیکن باتجربه',body:'یکی از بازیکنان باتجربه از کمبود زمان بازی ناراضی است.',a:'گفت‌وگوی مستقیم',b:'قول فرصت در بازی بعد',kind:'morale'},
 {title:'پیشنهاد همکاری تجاری',body:'یک شرکت محلی برای همکاری کوتاه‌مدت با باشگاه اعلام آمادگی کرده است.',a:'پذیرش پیشنهاد',b:'رد پیشنهاد',kind:'money'},
 {title:'فشار رسانه‌ای',body:'خبرنگاران درباره عملکرد اخیر تیم سؤال می‌کنند.',a:'پاسخ قاطع',b:'پاسخ محتاطانه',kind:'rep'},
 {title:'استعداد آکادمی',body:'کادر پایه از پیشرفت یک بازیکن جوان خبر داده است.',a:'سرمایه‌گذاری',b:'ادامه ارزیابی',kind:'youth'}
];
let activeEvent=null;
function init(){state.pro=state.pro||{};const p=state.pro;
 p.formationIn=p.formationIn||state.formation||'4-3-3';p.formationOut=p.formationOut||'4-1-4-1';
 p.buildUp=p.buildUp||'پاس کوتاه';p.defLine=p.defLine||'متوسط';p.width=p.width||'متعادل';
 p.pressTrigger=p.pressTrigger||'پس از لو دادن توپ';p.tempo=p.tempo||'متوسط';
 p.roleMap=p.roleMap||{};p.analytics=p.analytics||[];p.events=p.events||[];
 p.managers=p.managers||['مارتین اشمیت','لوئیس مارتین','آندره کاستا','یوهان برگ','مارکو روسی','دنیل پتروویچ'].map((n,i)=>({name:n,club:['آزاد','باشگاه رقیب','باشگاه اروپایی'][i%3],rep:70+i*2}));
 p.challenge=p.challenge||{detail:'در ۱۰ مسابقه نخست حداقل ۱۵ امتیاز کسب کن.',target:15,reward:12};p.claimed=!!p.claimed;
}
function persist(){try{save()}catch(e){try{localStorage.setItem('wfm26-save',JSON.stringify(state))}catch(_){}}}
function addTab(id,label){if(document.querySelector('[data-tab="'+id+'"]'))return;
 const b=document.createElement('button');b.className='tab';b.dataset.tab=id;b.textContent=label;$('tabs').appendChild(b);
 const sec=document.createElement('section');sec.id=id;sec.className='view hidden';sec.innerHTML='<div class="grid"><div class="card span12" id="'+id+'Content"></div></div>';
 document.querySelector('main.wrap').insertBefore(sec,document.querySelector('.footer'));b.onclick=()=>show(id);}
function show(id){document.querySelectorAll('.view').forEach(v=>v.classList.add('hidden'));$(id).classList.remove('hidden');
 document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===id));
 $('pageTitle').textContent=({proTactics:'اتاق تاکتیک حرفه‌ای',datahub:'مرکز تحلیل و داده',boardroom:'اتاق هیئت‌مدیره',worldManagers:'بازار مربیان'})[id];render(id);}
function style(){const s=document.createElement('style');s.textContent=
'body{background:radial-gradient(ellipse at 12% 0%,#153b50 0,transparent 30%),linear-gradient(145deg,#06111e,#081a2b 55%,#071321)}header{box-shadow:0 12px 35px #0003}.card{box-shadow:0 12px 35px #0002}.tab,button{transition:.18s ease}.tab:hover,button:hover{filter:brightness(1.08);transform:translateY(-1px)}'+
'.pro-head{display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:16px}.pro-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:14px 0}.pro-metric{border:1px solid var(--line);border-radius:13px;padding:13px;background:#ffffff08}.pro-metric small{display:block;color:var(--muted)}.pro-metric b{display:block;font-size:21px;margin-top:6px;color:#eaf7ff}.pro-control{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:12px}.pro-control label{display:block;color:var(--muted);font-size:13px;margin-bottom:6px}.pro-control select{width:100%;min-height:44px}.pro-pitch{border:1px solid #3c9870;border-radius:16px;padding:14px;background:repeating-linear-gradient(0deg,#0d6246,#0d6246 48px,#0b593f 49px,#0b593f 96px);min-height:220px;display:grid;grid-template-columns:repeat(3,1fr);gap:10px;align-items:center}.pro-zone{border:1px solid #ffffff3b;background:#ffffff13;border-radius:12px;padding:12px;text-align:center}.pro-zone b,.pro-zone small{display:block}.pro-zone small{color:#d1f4e3}.pro-note{background:#102b40;border:1px solid #24445e;border-radius:12px;padding:12px;color:#bfd2e3;line-height:1.8}.pro-event{border:1px solid #42627d;background:linear-gradient(120deg,#16344d,#102238);border-radius:14px;padding:16px;margin:10px 0}.pro-event p{color:#b6c8d8;line-height:1.9}.pro-bars{display:grid;gap:9px}.pro-bar{display:grid;grid-template-columns:90px 1fr 35px;gap:9px;align-items:center;font-size:12px}.pro-bar i{height:9px;border-radius:20px;background:#233e56;overflow:hidden}.pro-bar em{display:block;height:100%;background:linear-gradient(90deg,#27b87b,#8ce5b5)}@media(max-width:650px){.pro-pitch{padding:8px;gap:6px}.pro-zone{padding:8px 3px}}';
 document.head.appendChild(s);}
function noClub(id){if(!state.club){$(id+'Content').innerHTML='<div class="pro-note">ابتدا باشگاهت را انتخاب کن تا این بخش فعال شود.</div>';return true}return false;}
function tactics(){if(noClub('proTactics'))return;const p=state.pro;const opts=a=>a.map(x=>'<option '+(x===p[x]?'selected':'')+'>'+x+'</option>').join('');
 $('proTacticsContent').innerHTML='<div class="pro-head"><div><h2>تاکتیک در دو فاز بازی</h2><div class="muted">ساختار تیم هنگام مالکیت و هنگام دفاع را جداگانه طراحی کن.</div></div><span class="pill">سیستم تاکتیکی پیشرفته</span></div>'+
 '<div class="grid"><div class="card span6"><h3>با مالکیت توپ</h3><div class="pro-control"><div><label>آرایش هجومی</label><select id="pIn">'+formations.map(x=>'<option '+(p.formationIn===x?'selected':'')+'>'+x+'</option>').join('')+'</select></div>'+
 '<div><label>سبک بازی‌سازی</label><select id="pBuild">'+['پاس کوتاه','بازی مستقیم','ترکیبی','ضدحمله سریع'].map(x=>'<option '+(p.buildUp===x?'selected':'')+'>'+x+'</option>').join('')+'</select></div>'+
 '<div><label>عرض حمله</label><select id="pWidth">'+['باریک','متعادل','باز'].map(x=>'<option '+(p.width===x?'selected':'')+'>'+x+'</option>').join('')+'</select></div>'+
 '<div><label>سرعت گردش توپ</label><select id="pTempo">'+['آرام','متوسط','سریع'].map(x=>'<option '+(p.tempo===x?'selected':'')+'>'+x+'</option>').join('')+'</select></div></div></div>'+
 '<div class="card span6"><h3>بدون مالکیت توپ</h3><div class="pro-control"><div><label>آرایش دفاعی</label><select id="pOut">'+formations.map(x=>'<option '+(p.formationOut===x?'selected':'')+'>'+x+'</option>').join('')+'</select></div>'+
 '<div><label>ارتفاع خط دفاع</label><select id="pLine">'+['پایین','متوسط','بالا'].map(x=>'<option '+(p.defLine===x?'selected':'')+'>'+x+'</option>').join('')+'</select></div>'+
 '<div><label>محرک پرس</label><select id="pTrigger">'+['پس از لو دادن توپ','پاس رو به عقب حریف','دریافت توپ کنار خط','پرس در میانه زمین'].map(x=>'<option '+(p.pressTrigger===x?'selected':'')+'>'+x+'</option>').join('')+'</select></div></div></div>'+
 '<div class="card span6"><h3>نمای ساختار تیم</h3><div class="pro-pitch"><div class="pro-zone"><b>حمله</b><small>'+p.formationIn+'</small></div><div class="pro-zone"><b>میانه میدان</b><small>'+p.buildUp+'</small></div><div class="pro-zone"><b>دفاع</b><small>'+p.formationOut+'</small></div></div><div class="pro-note" style="margin-top:10px">کادر فنی: تفاوت زیاد دو آرایش ممکن است هماهنگی انتقال را کم کند.</div></div>'+
 '<div class="card span6"><h3>نقش بازیکنان</h3><div class="pro-control">'+roles.map(r=>'<div><label>'+r+'</label><select data-pro-role="'+r+'">'+['متعادل','پشتیبان','تهاجمی','حفظ موقعیت','حرکت آزاد'].map(x=>'<option '+((p.roleMap[r]||'متعادل')===x?'selected':'')+'>'+x+'</option>').join('')+'</select></div>').join('')+'</div></div></div>'+
 '<div class="controls"><button id="pSave">ثبت برنامه تاکتیکی</button><button class="secondary" id="pReset">بازنشانی</button></div><div id="pFeedback" class="pro-note" style="margin-top:10px">تغییرات پس از ثبت ذخیره می‌شوند.</div>';
 $('pSave').onclick=()=>{p.formationIn=$('pIn').value;p.formationOut=$('pOut').value;p.buildUp=$('pBuild').value;p.width=$('pWidth').value;p.tempo=$('pTempo').value;p.defLine=$('pLine').value;p.pressTrigger=$('pTrigger').value;
 document.querySelectorAll('[data-pro-role]').forEach(x=>p.roleMap[x.dataset.proRole]=x.value);state.formation=p.formationIn;state.press=(p.pressTrigger==='پس از لو دادن توپ')?'high':(p.pressTrigger==='پرس در میانه زمین'?'normal':'low');state.mentality=(p.buildUp==='ضدحمله سریع'||p.buildUp==='بازی مستقیم')?'attacking':'balanced';persist();$('pFeedback').textContent='ذخیره شد: آرایش مالکیت '+p.formationIn+'، آرایش دفاع '+p.formationOut+'، محرک پرس '+p.pressTrigger+'.';};
 $('pReset').onclick=()=>{p.formationIn='4-3-3';p.formationOut='4-1-4-1';p.buildUp='پاس کوتاه';p.width='متعادل';p.tempo='متوسط';p.defLine='متوسط';p.pressTrigger='پس از لو دادن توپ';p.roleMap={};persist();tactics();};
}
function datahub(){if(noClub('datahub'))return;const a=state.pro.analytics.slice(-8).reverse();const avg=k=>a.length?Math.round(a.reduce((s,x)=>s+x[k],0)/a.length):0;const poss=avg('poss'),shots=avg('shots'),xg=a.length?(a.reduce((s,x)=>s+x.xg,0)/a.length).toFixed(1):'—';
 $('datahubContent').innerHTML='<div class="pro-head"><div><h2>مرکز تحلیل عملکرد</h2><div class="muted">داشبورد تحلیلی مسابقات و وضعیت تیم</div></div><span class="pill">آمار شبیه‌سازی‌شده</span></div>'+
 '<div class="pro-grid"><div class="pro-metric"><small>میانگین مالکیت</small><b>'+(a.length?poss+'٪':'—')+'</b></div><div class="pro-metric"><small>میانگین شوت</small><b>'+(a.length?shots:'—')+'</b></div><div class="pro-metric"><small>میانگین امید گل (xG)</small><b>'+xg+'</b></div><div class="pro-metric"><small>مسابقات تحلیل‌شده</small><b>'+a.length+'</b></div></div>'+
 '<div class="grid"><div class="card span6"><h3>شاخص‌های تیم</h3>'+[['حفظ توپ',poss],['خلق موقعیت',Math.min(100,shots*7)],['شدت پرس',state.press==='high'?82:state.press==='low'?42:62],['آمادگی ترکیب',state.squad.length?Math.round(state.squad.reduce((s,p)=>s+(p.fitness||75),0)/state.squad.length):0]].map(x=>'<div class="pro-bar"><span>'+x[0]+'</span><i><em style="width:'+Math.min(100,x[1])+'%"></em></i><b>'+x[1]+'</b></div>').join('')+'</div>'+
 '<div class="card span6"><h3>گزارش تحلیل‌گر</h3><div class="pro-note">'+(a.length?'در '+a.length+' بازی اخیر میانگین مالکیت '+poss+'٪ و '+shots+' شوت ثبت شده است. این اعداد برای تحلیل روند بازی تولید شده‌اند و آمار واقعی نیستند.':'پس از انجام مسابقه، گزارش تحلیلی اینجا ثبت می‌شود.')+'</div></div>'+
 '<div class="card span12"><h3>مسابقات اخیر</h3>'+(a.length?'<table class="table"><tr><th>مسابقه</th><th>مالکیت</th><th>شوت</th><th>xG</th><th>نتیجه</th></tr>'+a.map(x=>'<tr><td>'+esc(x.match)+'</td><td>'+x.poss+'٪</td><td>'+x.shots+'</td><td>'+x.xg.toFixed(1)+'</td><td>'+x.result+'</td></tr>').join('')+'</table>':'<div class="pro-note">هنوز مسابقه‌ای ثبت نشده است.</div>')+'</div></div>';
}
function boardroom(){if(noClub('boardroom'))return;const c=state.pro.challenge;const pct=Math.min(100,Math.round(state.points/c.target*100));
 $('boardroomContent').innerHTML='<div class="pro-head"><div><h2>اتاق هیئت‌مدیره</h2><div class="muted">اهداف باشگاه و رویدادهای مدیریتی</div></div><span class="pill">جلسه مدیریت</span></div>'+
 '<div class="grid"><div class="card span6"><h3>هدف اصلی فصل</h3><div class="pro-note">'+esc(c.detail)+'</div><div class="pro-grid"><div class="pro-metric"><small>امتیاز فعلی</small><b>'+state.points+'</b></div><div class="pro-metric"><small>هدف</small><b>'+c.target+'</b></div><div class="pro-metric"><small>پاداش</small><b>'+c.reward+'M €</b></div></div><div class="pro-bar"><span>پیشرفت</span><i><em style="width:'+pct+'%"></em></i><b>'+pct+'٪</b></div>'+(pct>=100&&!state.pro.claimed?'<button id="pClaim">دریافت پاداش</button>':'')+'</div>'+
 '<div class="card span6"><h3>رویدادهای اخیر</h3>'+(state.pro.events.slice(-4).reverse().map(e=>'<div class="pro-note" style="margin:7px 0"><b>'+esc(e.title)+'</b><br>'+esc(e.body)+'</div>').join('')||'<div class="pro-note">رویداد ویژه‌ای ثبت نشده است.</div>')+'<button class="secondary" id="pNewEvent">بررسی رویداد مدیریتی</button></div></div>';
 if($('pClaim'))$('pClaim').onclick=()=>{if(state.points<c.target||state.pro.claimed)return;state.budget+=c.reward;state.pro.claimed=true;persist();boardroom();};
 $('pNewEvent').onclick=makeEvent;
}
function makeEvent(){activeEvent=eventPool[Math.floor(Math.random()*eventPool.length)];const box=document.createElement('div');box.className='pro-event';box.innerHTML='<h3>'+activeEvent.title+'</h3><p>'+activeEvent.body+'</p><div class="controls"><button id="eA">'+activeEvent.a+'</button><button class="secondary" id="eB">'+activeEvent.b+'</button></div>';$('boardroomContent').appendChild(box);
 const choose=yes=>{const e=activeEvent;let body='تصمیم مدیریتی ثبت شد.';
 if(e.kind==='morale')state.squad.forEach(p=>p.morale=Math.min(100,(p.morale||70)+(yes?4:2)));
 if(e.kind==='money'&&yes){state.budget+=4;body='۴ میلیون یورو درآمد تجاری ثبت شد.'}
 if(e.kind==='rep')state.rep=Math.min(100,state.rep+(yes?2:1));
 if(e.kind==='youth'&&yes)state.squad.filter(p=>p.age<21).forEach(p=>p.ovr=Math.min(95,p.ovr+1));
 state.pro.events.push({title:e.title,body});persist();boardroom();};
 $('eA').onclick=()=>choose(true);$('eB').onclick=()=>choose(false);
}
function managers(){if(noClub('worldManagers'))return;$('worldManagersContent').innerHTML='<div class="pro-head"><div><h2>بازار مربیان</h2><div class="muted">تحرک فرضی نیمکت‌ها در جهان بازی</div></div><span class="pill">مدیران ساختگی</span></div><div class="pro-note">این فهرست شخصیت‌های ساختگی بازی است و نقل‌وانتقال واقعی مربیان را نشان نمی‌دهد.</div>'+
 state.pro.managers.map((m,i)=>'<div class="player"><div class="avatar">👔</div><div class="meta"><b>'+esc(m.name)+'</b><small>'+esc(m.club)+' • اعتبار '+m.rep+'</small></div><span class="pill">'+(m.club==='آزاد'?'آزاد':'شاغل')+'</span><button class="secondary" data-manager="'+i+'">مشاهده</button></div>').join('');
 document.querySelectorAll('[data-manager]').forEach(b=>b.onclick=()=>{const m=state.pro.managers[+b.dataset.manager];alert(m.name+' • '+m.club+' • اعتبار '+m.rep);});}
function render(id){init();if(id==='proTactics')tactics();if(id==='datahub')datahub();if(id==='boardroom')boardroom();if(id==='worldManagers')managers();}
const basePlay=window.play;
window.play=function(){const before=state.played;basePlay();if(state.played===before||!state.club)return;init();
 const avg=state.squad.reduce((s,p)=>s+(p.ovr||65),0)/Math.max(1,state.squad.length);
 const poss=Math.max(28,Math.min(72,Math.round(43+(avg-state.club.power)*.65+(state.pro.buildUp==='پاس کوتاه'?7:0)+(state.pro.width==='باز'?2:0)+(Math.random()*12-6))));
 const shots=Math.max(2,Math.round(7+(avg-state.club.power)*.12+(state.pro.tempo==='سریع'?2:0)+Math.random()*7));
 const xg=Math.max(.1,Math.min(4,Number((shots*(.075+Math.random()*.045)).toFixed(1))));
 const line=state.history[state.history.length-1]||'مسابقه';const result=line.includes('برد')?'برد':line.includes('مساوی')?'مساوی':'باخت';
 state.pro.analytics.push({match:line,poss,shots,xg,result});if(state.pro.analytics.length>30)state.pro.analytics.shift();persist();};
 addTab('proTactics','تاکتیک حرفه‌ای');addTab('datahub','مرکز داده');addTab('boardroom','هیئت‌مدیره');addTab('worldManagers','بازار مربیان');
 style();init();const pb=$('playMatch');if(pb)pb.onclick=()=>window.play();
})();
