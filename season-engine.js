/* WFM26 Season Engine: complete round-robin league rounds and match reports.
   Results are game simulations, not real-world fixtures or predictions. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const originalSelect=window.selectClub;
const originalLoad=window.load;
function makeSchedule(){
 const teams=(state.table||[]).map(t=>t.name);
 if(teams.length<2)return [];
 const list=teams.slice();if(list.length%2)list.push(null);
 const n=list.length,first=[];
 for(let r=0;r<n-1;r++){
  const matches=[];
  for(let i=0;i<n/2;i++){
   let home=list[i],away=list[n-1-i];
   if(home&&away){if(r%2)[home,away]=[away,home];matches.push({home,away,played:false});}
  }
  first.push(matches);
  const fixed=list[0],tail=list.slice(1);tail.unshift(tail.pop());list.splice(0,list.length,fixed,...tail);
 }
 return first.concat(first.map(round=>round.map(m=>({home:m.away,away:m.home,played:false}))));
}
function ensure(){
 const hasSchedule=Array.isArray(state.fixtures)&&state.fixtures.length>0;
 if(!hasSchedule){state.matchDay=0;state.played=0;state.seasonPlayed=0;state.fixtures=makeSchedule();}
 else state.matchDay=Number.isInteger(state.matchDay)?state.matchDay:0;
 state.seasonPlayed=state.matchDay;
 state.lastMatchReport=state.lastMatchReport||null;
}
function currentRound(){ensure();return state.fixtures[state.matchDay]||null;}
function nextOpponent(){
 if(!state.club)return null;
 const round=currentRound();if(!round)return null;
 const f=round.find(m=>m.home===state.club.name||m.away===state.club.name);
 const name=f?(f.home===state.club.name?f.away:f.home):'استراحت';
 return (window.WFMClubDirectory||[]).find(c=>c.name===name)||{name,icon:'⚽',power:70,league:state.club.league};
}
function rollGoals(strength,opposition,home){
 const tactical=(state.mentality==='attacking'?0.28:state.mentality==='defensive'?-0.12:0)+(state.press==='high'?0.08:state.press==='low'?-0.04:0);
 const lambda=Math.max(.25,Math.min(3.2,1.05+(strength-opposition)/24+(home?.18:0)+tactical));
 let g=0;for(let i=0;i<5;i++)if(Math.random()<lambda/5)g++;
 return Math.min(5,g);
}
function getStrength(name){
 const c=(window.WFMClubDirectory||[]).find(x=>x.name===name);
 let base=Number(c?.power)||70;
 if(name===state.club?.name){
  const players=(state.squad||[]).filter(p=>!p.injuryWeeks&&p.ovr!=null&&Number.isFinite(Number(p.ovr))&&Number(p.ovr)>0);
  if(players.length)base=base*.7+players.reduce((a,p)=>a+Number(p.ovr),0)/players.length*.3;
 }
 return base;
}
function updateStanding(home,away,hg,ag){
 const h=state.table.find(t=>t.name===home),a=state.table.find(t=>t.name===away);
 if(!h||!a)return;
 h.p++;a.p++;h.gf+=hg;h.ga+=ag;a.gf+=ag;a.ga+=hg;
 if(hg>ag){h.w++;a.l++;h.pts+=3}else if(hg<ag){a.w++;h.l++;a.pts+=3}else{h.d++;a.d++;h.pts++;a.pts++}
}
function eventsFor(h,a,hg,ag){
 const events=[];const used=new Set();
 const add=(team)=>{let minute=1+Math.floor(Math.random()*89);while(used.has(minute))minute=1+Math.floor(Math.random()*89);used.add(minute);events.push({minute,text:team+' به گل رسید.'});};
 for(let i=0;i<hg;i++)add(h);
 for(let i=0;i<ag;i++)add(a);
 if(Math.random()<.24)events.push({minute:1+Math.floor(Math.random()*88),text:'داور یک کارت زرد نشان داد.'});
 if(Math.random()<.1)events.push({minute:55+Math.floor(Math.random()*30),text:'تعویض در جریان مسابقه انجام شد.'});
 events.push({minute:90,text:'داور پایان مسابقه را اعلام کرد.'});
 events.sort((x,y)=>x.minute-y.minute);
 return events;
}
function simulateRound(){
 if(!state.club)return alert('ابتدا باشگاه انتخاب کن.');
 ensure();const round=currentRound();
 if(!round){finishSeason();return;}
 let userMatch=null,homeScore=0,awayScore=0;
 for(const f of round){
  const hs=getStrength(f.home),as=getStrength(f.away);
  const hg=rollGoals(hs,as,true),ag=rollGoals(as,hs,false);
  f.played=true;f.homeGoals=hg;f.awayGoals=ag;
  updateStanding(f.home,f.away,hg,ag);
  if(f.home===state.club.name||f.away===state.club.name){userMatch=f;homeScore=hg;awayScore=ag;}
 }
 if(userMatch){
  const userHome=userMatch.home===state.club.name;
  const myGoals=userHome?homeScore:awayScore,oppGoals=userHome?awayScore:homeScore;
  const opponent=userHome?userMatch.away:userMatch.home;
  const result=myGoals>oppGoals?'برد':myGoals===oppGoals?'مساوی':'باخت';
  if(result==='برد'){state.wins=(state.wins||0)+1;state.rep=Math.min(100,(state.rep||50)+2);state.budget=(state.budget||0)+1.2;}
  else if(result==='مساوی'){state.draws=(state.draws||0)+1;state.budget=(state.budget||0)+.7;}
  else{state.losses=(state.losses||0)+1;state.rep=Math.max(1,(state.rep||50)-1);state.budget=(state.budget||0)+.4;}
  const me=state.table.find(t=>t.name===state.club.name);state.points=me?.pts||0;
  const label=state.club.name+' '+myGoals+' - '+oppGoals+' '+opponent+' | '+result;
  state.history=Array.isArray(state.history)?state.history:[];state.history.push(label);
  state.lastMatchReport={label,opponent,home:userHome,score:myGoals+' - '+oppGoals,events:eventsFor(state.club.name,opponent,myGoals,oppGoals),week:state.matchDay+1};
  // Match fatigue is applied only to the manager's registered squad.
  (state.squad||[]).forEach(p=>{if(p.injuryWeeks>0)p.injuryWeeks=Math.max(0,p.injuryWeeks-1);p.fitness=Math.max(35,(Number(p.fitness)||85)-7);if(!p.injuryWeeks&&Math.random()<.018)p.injuryWeeks=1+Math.floor(Math.random()*3)});
 }
 state.matchDay++;state.played=state.matchDay;state.seasonPlayed=state.matchDay;
 if(typeof save==='function')save();
 render();renderMatches();
 if(state.matchDay>=state.fixtures.length)finishSeason();
}
function finishSeason(){
 const sorted=[...(state.table||[])].sort((a,b)=>b.pts-a.pts||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf);
 const champ=sorted[0];
 if(champ&&champ.name===state.club?.name){state.trophies=(state.trophies||0)+1;state.rep=Math.min(100,(state.rep||50)+8);state.seasonNotice='قهرمان لیگ شدی!';}
 else state.seasonNotice='فصل به پایان رسید. قهرمان: '+(champ?.name||'نامشخص');
 state.season=(state.season||2026)+1;
 state.matchDay=0;state.played=0;state.seasonPlayed=0;
 state.table=(window.WFMClubDirectory||[]).filter(c=>c.league===state.club?.league).map(c=>({name:c.name,p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0,power:Number(c.power)||70}));
 state.fixtures=makeSchedule();state.points=0;
 if(typeof save==='function')save();
 render();renderMatches();
}
function renderMatches(){
 if(!state.club){$('nextMatch').textContent='ابتدا یک باشگاه انتخاب کن.';return}
 ensure();const o=nextOpponent(),round=currentRound();
 if(!round){$('nextMatch').innerHTML='<div class="notice">فصل به پایان رسیده است.</div>';return}
 $('nextMatch').innerHTML='<div class="match">'+esc(state.club.name)+' <span class="muted">در برابر</span> '+esc(o?.name||'استراحت')+'</div><p class="muted" style="text-align:center">هفته '+(state.matchDay+1)+' از '+state.fixtures.length+' • '+esc(state.club.league)+'</p>'+
 (state.seasonNotice?'<div class="notice">'+esc(state.seasonNotice)+'</div>':'')+
 '<div class="notice">در هر هفته، تمام مسابقات لیگ شبیه‌سازی می‌شوند و جدول به‌روزرسانی می‌شود.</div>';
 $('playMatch').disabled=false;
 const report=state.lastMatchReport;
 $('lastReport').innerHTML=report?'<b>'+esc(report.label)+'</b><p>گزارش رویدادهای مسابقه:</p>'+report.events.map(e=>'<div style="padding:5px;border-bottom:1px solid var(--line)"><b>'+e.minute+'′</b> '+esc(e.text)+'</div>').join(''):'هنوز مسابقه‌ای انجام نشده است.';
}
function install(){
 ensure();
 window.nextOpponent=nextOpponent;window.play=simulateRound;window.renderMatches=renderMatches;
 $('playMatch').onclick=simulateRound;
 const tab=document.querySelector('[data-tab="matches"]');
 if(tab)tab.addEventListener('click',()=>renderMatches());
 if(state.club&&!state.fixtures.length)state.fixtures=makeSchedule();
 if(state.club&&state.matchDay===0&&state.played>0&&!state.fixtures.some(r=>r.some(f=>f.played)))state.matchDay=0;
 if(typeof save==='function')save();
 renderMatches();
}
if(typeof originalSelect==='function')window.selectClub=function(c){
 originalSelect(c);
 state.matchDay=0;state.played=0;state.seasonPlayed=0;
 state.fixtures=makeSchedule();state.lastMatchReport=null;
 save();
};
if(typeof originalLoad==='function')window.load=function(){const ok=originalLoad();if(ok){if(!Array.isArray(state.fixtures)||!state.fixtures.length){state.matchDay=0;state.played=0;state.seasonPlayed=0;state.fixtures=makeSchedule();}ensure();save();renderMatches();}return ok;};
window.addEventListener('wfm-realdata-ready',install);
install();
})();
