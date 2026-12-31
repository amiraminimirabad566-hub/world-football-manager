/* WFM26 Career Expansion — staged matchday, inbox, contracts and continental framework.
   Simulated outcomes are game fiction. Real-world data is only shown with provenance. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ensure=()=>{
 state.career=state.career&&typeof state.career==='object'?state.career:{};
 const c=state.career;
 c.inbox=Array.isArray(c.inbox)?c.inbox:[];
 c.events=Array.isArray(c.events)?c.events:[];
 c.staff=Array.isArray(c.staff)?c.staff:[];
 c.contracts=c.contracts&&typeof c.contracts==='object'?c.contracts:{};
 c.news=Array.isArray(c.news)?c.news:[];
 c.fans=Number.isFinite(c.fans)?c.fans:65;
 c.boardTrust=Number.isFinite(c.boardTrust)?c.boardTrust:65;
 c.match=c.match&&typeof c.match==='object'?c.match:null;
 c.transferOffers=Array.isArray(c.transferOffers)?c.transferOffers:[];
};
const persist=()=>{ensure();if(typeof save==='function')save()};
const addTab=(id,label)=>{
 if(document.querySelector('[data-tab="'+id+'"]'))return;
 const b=document.createElement('button');b.className='tab';b.dataset.tab=id;b.textContent=label;$('tabs').appendChild(b);
 const sec=document.createElement('section');sec.id=id;sec.className='view hidden';
 sec.innerHTML='<div class="grid"><div class="card span12" id="'+id+'Content"></div></div>';
 document.querySelector('main.wrap').insertBefore(sec,document.querySelector('.footer'));
 b.addEventListener('click',()=>show(id));
};
const show=id=>{
 document.querySelectorAll('.view').forEach(v=>v.classList.add('hidden'));
 $(id)?.classList.remove('hidden');
 document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===id));
 $('pageTitle').textContent=id==='careerHub'?'مرکز دوران مربیگری':'مسابقه زنده';
 if(id==='careerHub')renderCareer();
 if(id==='liveMatch')renderLive();
};
const note=(title,body,kind='info')=>{ensure();state.career.inbox.unshift({id:Date.now()+Math.random(),title,body,kind,read:false,day:state.played||0});state.career.inbox=state.career.inbox.slice(0,40)};
const pushNews=(title,body)=>{ensure();state.career.news.unshift({title,body,day:state.played||0});state.career.news=state.career.news.slice(0,20)};
const coach=()=>window.WFMRealData?.getHeadCoach?.(state.club)?.[0]||null;
const realSource=()=>window.WFMRealData?.info?.squadSeason||window.WFMRealData?.info?.season||'فصل نامشخص';
function renderCareer(){
 ensure();const c=state.career,club=state.club,head=coach();
 if(!club){$('careerHubContent').innerHTML='<div class="notice">برای آغاز دوران مربیگری ابتدا باشگاهت را انتخاب کن.</div>';return}
 const inbox=c.inbox.slice(0,8).map((m,i)=>'<div class="notice" style="margin:8px 0"><b>'+esc(m.title)+'</b><small class="muted"> • هفته '+m.day+'</small><p>'+esc(m.body)+'</p><button class="secondary" data-read="'+i+'">'+(m.read?'خوانده شد':'خواندم')+'</button></div>').join('')||'<div class="notice">صندوق پیام خالی است. با پیشرفت فصل، پیام‌های جدید تولید می‌شوند.</div>';
 const players=(state.squad||[]).slice(0,18);
 const contractRows=players.map((p,i)=>'<div class="player"><div class="meta"><b>'+esc(p.name)+'</b><small>'+esc(p.role||p.position||'بازیکن')+' • قرارداد بازی: '+(c.contracts[i]?.weeks??24)+' هفته</small></div><button class="secondary" data-renew="'+i+'">پیشنهاد تمدید</button><button class="secondary" data-end="'+i+'">فسخ</button></div>').join('');
 const staffRows=c.staff.map((p,i)=>'<div class="player"><div class="meta"><b>'+esc(p.name)+'</b><small>'+esc(p.role)+' • حقوق هفتگی '+p.wage+' هزار €</small></div><button class="secondary" data-dismiss="'+i+'">اخراج</button></div>').join('');
 $('careerHubContent').innerHTML=
 '<div class="pro-head"><div><h2>مرکز دوران مربیگری</h2><div class="muted">'+esc(club.name)+' • '+esc(club.league)+' • فصل '+(state.season||2026)+'/'+((state.season||2026)+1)+'</div></div><span class="pill">نسخه آزمایشی سیستم مدیریت</span></div>'+
 '<div class="pro-grid"><div class="pro-metric"><small>رضایت هواداران</small><b>'+c.fans+'/100</b></div><div class="pro-metric"><small>اعتماد هیئت‌مدیره</small><b>'+c.boardTrust+'/100</b></div><div class="pro-metric"><small>بودجه شبیه‌سازی‌شده</small><b>'+Number(state.budget||0)+'M €</b></div><div class="pro-metric"><small>سرمربی ثبت‌شده</small><b>'+(head?esc(head.name):'اطلاعات رسمی موجود نیست')+'</b></div></div>'+
 '<div class="grid"><div class="card span6"><h3>صندوق پیام مدیر</h3>'+inbox+'</div><div class="card span6"><h3>سرمربی و کادر فنی</h3>'+(head?'<div class="player">'+(head.photo?'<img src="'+esc(head.photo)+'" style="width:52px;height:52px;object-fit:cover;border-radius:50%" alt="">':'<div class="avatar">👔</div>')+'<div class="meta"><b>'+esc(head.name)+'</b><small>'+esc(head.role||'سرمربی')+' • منبع: '+esc(head.source||'ثبت‌نشده')+' • فصل '+esc(head.season||realSource())+'</small></div></div>':'<div class="notice">سرمربی این باشگاه هنوز در منبع رسمی متصل‌شده تأیید نشده است؛ نام یا تصویر حدسی نمایش داده نمی‌شود.</div>')+
 '<div class="controls"><button id="hireStaff">استخدام عضو کادر فنی</button><button class="secondary" id="staffOffer">پیشنهاد قرارداد</button></div>'+staffRows+'</div>'+
 '<div class="card span6"><h3>قرارداد بازیکنان</h3>'+contractRows+'<div class="muted">تمدید و فسخ در این نسخه روی ذخیره محلی بازی ثبت می‌شود.</div></div>'+
 '<div class="card span6"><h3>هیئت‌مدیره و هواداران</h3><div class="notice">هدف فصل: قرار گرفتن در نیمه بالایی جدول. این هدف داخل بازی است و داده رسمی باشگاه نیست.</div><div class="controls"><button id="boardReport">گزارش به هیئت‌مدیره</button><button class="secondary" id="pressConf">برگزاری کنفرانس خبری</button></div><h3 style="margin-top:18px">اخبار دنیای فوتبال</h3>'+(c.news.slice(0,4).map(n=>'<div class="notice" style="margin:7px 0"><b>'+esc(n.title)+'</b><p>'+esc(n.body)+'</p></div>').join('')||'<div class="muted">با ادامه فصل، خبرهای شبیه‌سازی‌شده ساخته می‌شوند.</div>')+'</div>'+
 '<div class="card span12"><h3>رقابت‌های قاره‌ای</h3><div class="notice">چارچوب رقابت‌ها برای اروپا، آسیا، آفریقا، آمریکای جنوبی، آمریکای شمالی و اقیانوسیه آماده اتصال به جدول رسمی سهمیه‌هاست. سهمیه دقیق هر کشور تا زمان ورود فایل رسمی همان فصل، «تأییدنشده» می‌ماند و حدس زده نمی‌شود.</div><div class="pro-grid">'+['اروپا • لیگ قهرمانان','آسیا • لیگ نخبگان','آفریقا • لیگ قهرمانان','آمریکای جنوبی • لیبرتادورس','آمریکای شمالی • جام قهرمانان','اقیانوسیه • لیگ قهرمانان'].map(x=>'<div class="pro-metric"><small>'+x+'</small><b>ساختار ثبت‌شده</b><span class="muted">سهمیه‌ها: نیازمند منبع رسمی</span></div>').join('')+'</div></div></div>';
 document.querySelectorAll('[data-read]').forEach(b=>b.onclick=()=>{c.inbox[+b.dataset.read].read=true;persist();renderCareer()});
 document.querySelectorAll('[data-renew]').forEach(b=>b.onclick=()=>{const i=+b.dataset.renew;c.contracts[i]=c.contracts[i]||{weeks:24};c.contracts[i].weeks+=52;note('تمدید قرارداد',players[i].name+' قراردادش را برای ۵۲ هفته دیگر تمدید کرد.');persist();renderCareer()});
 document.querySelectorAll('[data-end]').forEach(b=>b.onclick=()=>{const i=+b.dataset.end;if(!confirm('فسخ قرارداد '+players[i].name+' ثبت شود؟'))return;const p=state.squad.splice(i,1)[0];note('فسخ قرارداد',p.name+' از فهرست تیم خارج شد.');persist();renderCareer()});
 document.querySelectorAll('[data-dismiss]').forEach(b=>b.onclick=()=>{const p=c.staff.splice(+b.dataset.dismiss,1)[0];note('تغییر کادر فنی',p.name+' از کادر فنی جدا شد.');persist();renderCareer()});
 $('hireStaff').onclick=()=>{const roles=['مربی بدنساز','مربی دروازه‌بان','استعدادیاب','آنالیزور'];const role=roles[Math.floor(Math.random()*roles.length)],p={name:'عضو کادر '+(c.staff.length+1),role,wage:8+Math.floor(Math.random()*9)};c.staff.push(p);note('درخواست استخدام',p.name+' به‌عنوان '+role+' به کادر اضافه شد.');persist();renderCareer()};
 $('staffOffer').onclick=()=>{note('پیشنهاد قرارداد کادر فنی','یک عضو کادر درخواست بررسی حقوق و تمدید قرارداد دارد.');persist();renderCareer()};
 $('boardReport').onclick=()=>{c.boardTrust=Math.min(100,c.boardTrust+1);note('گزارش هیئت‌مدیره','گزارش پیشرفت فصل ارسال شد. اعتماد هیئت‌مدیره کمی افزایش یافت.');persist();renderCareer()};
 $('pressConf').onclick=()=>{c.fans=Math.min(100,c.fans+2);note('کنفرانس خبری','پس از کنفرانس خبری، رضایت هواداران کمی افزایش یافت.');pushNews('واکنش رسانه‌ها','مربی درباره اهداف فصل با خبرنگاران صحبت کرد.');persist();renderCareer()};
}
function addLiveSection(){
 addTab('liveMatch','مسابقه زنده');
 const sec=$('liveMatchContent');if(sec)sec.innerHTML='<div id="liveMatchPanel"></div>';
}
function matchState(){ensure();return state.career.match}
function getOpponent(){return typeof window.nextOpponent==='function'?window.nextOpponent():null}
function playerPower(){const p=(state.squad||[]).filter(x=>!x.injuryWeeks);const vals=p.map(x=>x.ovr==null?NaN:Number(x.ovr)).filter(v=>Number.isFinite(v)&&v>0);return vals.length?vals.reduce((a,b)=>a+b,0)/vals.length:Number(state.club?.power||68)}
function startLive(){
 if(!state.club){alert('ابتدا باشگاه انتخاب کن.');return}
 ensure();const opp=getOpponent();if(!opp){alert('حریف در دسترس نیست.');return}
 const my=playerPower(),their=Number(opp.power)||70;
 state.career.match={minute:0,home:Math.random()<.5,goals:[0,0],events:[],status:'playing',speed:1,substitutions:0,opp:opp.name,opponentPower:their,myPower:my,usedSubs:[],halfTimeDone:false};
 const m=matchState();m.events.push({minute:0,text:'سوت آغاز مسابقه به صدا درآمد.'});persist();show('liveMatch');renderLive();
}
function tick(){
 const m=matchState();if(!m||m.status!=='playing')return;
 const next=Math.min(90,m.minute<45?Math.min(45,m.minute+5*m.speed):m.minute+5*m.speed);m.minute=next;
 const diff=(m.myPower-m.opponentPower)/28+(state.mentality==='attacking'?.12:state.mentality==='defensive' ?-.08:0)+(state.press==='high'?.05:0);
 const chance=Math.max(.025,Math.min(.22,.085+diff*.025));
 if(Math.random()<chance){const side=Math.random()<(0.5+diff*.06)?0:1;m.goals[side]++;m.events.push({minute:next,text:(side===0?state.club.name:m.opp)+' گل زد.'})}
 if(Math.random()<.07)m.events.push({minute:next,text:'کارت زرد برای یکی از بازیکنان.'});
 if(Math.random()<.025)m.events.push({minute:next,text:'مصدومیت بازیکن؛ وضعیت پزشکی باید بررسی شود.'});
 if(next===45){m.status='halftime';m.events.push({minute:45,text:'پایان نیمه اول؛ زمان استراحت و تغییر تاکتیک.'})}
 if(next===90){m.status='finished';m.events.push({minute:90,text:'سوت پایان مسابقه.'});finishLive()}
 persist();renderLive();
}
function finishLive(){
 const m=matchState();if(!m||m.finishedApplied)return;m.finishedApplied=true;
 const a=m.goals[0],b=m.goals[1],result=a>b?'برد':a===b?'مساوی':'باخت';
 const own=(state.table||[]).find(t=>t.name===state.club?.name),opp=(state.table||[]).find(t=>t.name===m.opp);
 const apply=(row,gf,ga)=>{if(!row)return;row.p=(row.p||0)+1;row.gf=(row.gf||0)+gf;row.ga=(row.ga||0)+ga;if(gf>ga){row.w=(row.w||0)+1;row.pts=(row.pts||0)+3}else if(gf===ga){row.d=(row.d||0)+1;row.pts=(row.pts||0)+1}else row.l=(row.l||0)+1};
 apply(own,a,b);apply(opp,b,a);state.matchDay=(state.matchDay||0)+1;state.seasonPlayed=state.matchDay;
 state.played=(state.played||0)+1;
 if(result==='برد'){state.wins=(state.wins||0)+1;state.points=(state.points||0)+3;state.rep=Math.min(100,(state.rep||50)+2)}
 else if(result==='مساوی'){state.draws=(state.draws||0)+1;state.points=(state.points||0)+1}
 else{state.losses=(state.losses||0)+1;state.rep=Math.max(1,(state.rep||50)-1)}
 state.history=Array.isArray(state.history)?state.history:[];state.history.push(state.club.name+' '+a+' - '+b+' '+m.opp+' | '+result+' • شبیه‌سازی مرحله‌ای');
 note('گزارش مسابقه', 'نتیجه نهایی '+a+' - '+b+' در برابر '+m.opp+'.');
 pushNews('نتیجه مسابقه',state.club.name+' بازی خود را '+result+' کرد.');
 persist();
}
function sub(i){
 const m=matchState();if(!m||!['playing','halftime'].includes(m.status)||m.substitutions>=5)return alert('امکان تعویض بیشتری وجود ندارد.');
 const p=state.squad[i];if(!p||m.usedSubs.includes(i))return;
 m.usedSubs.push(i);m.substitutions++;m.events.push({minute:m.minute,text:'تعویض تاکتیکی انجام شد: '+p.name+' وارد زمین شد.'});persist();renderLive();
}
function renderLive(){
 const m=matchState(),el=$('liveMatchPanel');if(!el)return;
 if(!m){el.innerHTML='<div class="notice">مسابقه‌ای آغاز نشده است.</div><button id="beginLive">شروع مسابقه</button>';$('beginLive').onclick=startLive;return}
 const subs=(state.squad||[]).map((p,i)=>'<div class="player"><div class="meta"><b>'+esc(p.name)+'</b><small>'+esc(p.role||p.position||'بازیکن')+'</small></div><button class="secondary" data-sub="'+i+'" '+(m.substitutions>=5||m.usedSubs.includes(i)?'disabled':'')+'>تعویض</button></div>').join('');
 el.innerHTML='<div class="pro-head"><div><h2>'+esc(state.club.name)+' مقابل '+esc(m.opp)+'</h2><div class="muted">'+(m.status==='halftime'?'بین دو نیمه':m.status==='finished'?'پایان مسابقه':'در جریان مسابقه')+'</div></div><span class="pill">'+m.minute+' دقیقه</span></div>'+
 '<div class="match">'+m.goals[0]+' - '+m.goals[1]+'</div><div class="controls">'+
 (m.status==='playing'?'<button id="tickLive">ادامه ۵ دقیقه</button><button class="secondary" id="speedLive">سرعت ×'+m.speed+'</button><button class="secondary" id="skipLive">رد کردن تا پایان</button>':'')+
 (m.status==='halftime'?'<button id="secondHalf">شروع نیمه دوم</button>':'')+
 (m.status==='finished'?'<button id="newLive">مسابقه بعدی</button>':'')+'</div>'+
 (m.status==='halftime'?'<div class="notice">بین دو نیمه: می‌توانی بازیکن تعویض کنی یا از تب تاکتیک ذهنیت و پرس را تغییر دهی.</div>':'')+
 '<div class="grid"><div class="card span6"><h3>اتفاقات مسابقه</h3>'+m.events.slice().reverse().map(e=>'<div class="notice" style="margin:6px 0"><b>'+e.minute+'′</b> '+esc(e.text)+'</div>').join('')+'</div><div class="card span6"><h3>تعویض‌ها</h3><div class="muted">حداکثر ۵ تعویض • '+m.substitutions+'/5</div>'+subs+'</div></div>';
 if($('tickLive'))$('tickLive').onclick=tick;
 if($('speedLive'))$('speedLive').onclick=()=>{m.speed=m.speed===1?2:m.speed===2?4:1;persist();renderLive()};
 if($('skipLive'))$('skipLive').onclick=()=>{while(m.status==='playing')tick();if(m.status==='halftime'){m.minute=45;m.status='playing';while(m.status==='playing')tick()}renderLive()};
 if($('secondHalf'))$('secondHalf').onclick=()=>{m.status='playing';m.minute=45;tick();};
 if($('newLive'))$('newLive').onclick=startLive;
 document.querySelectorAll('[data-sub]').forEach(b=>b.onclick=()=>sub(+b.dataset.sub));
}
function interceptMatchButton(){
 const b=$('playMatch');if(!b)return;
 b.textContent='شروع مسابقه مرحله‌ای';
 b.onclick=()=>startLive();
}
function install(){
 ensure();addLiveSection();addTab('careerHub','مدیریت حرفه‌ای');
 interceptMatchButton();
 const tab=document.querySelector('[data-tab="matches"]');if(tab)tab.addEventListener('click',()=>interceptMatchButton());
 const oldSelect=window.selectClub;
 if(typeof oldSelect==='function')window.selectClub=function(c){oldSelect(c);ensure();state.career.match=null;note('شروع دوران مربیگری','به '+c.name+' خوش آمدی. هیئت‌مدیره انتظار دارد اهداف فصل را دنبال کنی.');persist()};
 const oldLoad=window.load;
 if(typeof oldLoad==='function')window.load=function(){const ok=oldLoad();if(ok){ensure();interceptMatchButton()}return ok};
 if(state.club&&!state.career.inbox.length)note('خوش‌آمدگویی','به مرکز مدیریت باشگاه خوش آمدی. برای دیدن وضعیت واقعی بازیکنان و سرمربی، منبع و فصل داده را بررسی کن.');
 persist();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);else install();
window.WFMCareerExpansion={renderCareer,renderLive,startLive};
})();