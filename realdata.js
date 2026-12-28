/* Real-world football data bridge. Only verified source rows are presented as real. */
(()=> {
'use strict';
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]/g,'');
const pick=(o,keys)=>{for(const k of keys){if(o&&o[k]!==undefined&&o[k]!==null&&String(o[k]).trim()!=='')return o[k]}return ''};
const stateInfo={loaded:false,available:false,season:'2026-27',clubs:[],squads:[],coaches:[],reason:'در حال دریافت داده‌های آزاد...'};
function normalizeClubRow(row,squadRows){
 const name=String(pick(row,['name_en','name','club','club_name','name_fr'])||pick(squadRows[0],['club','club_name']));
 const country=String(pick(row,['country_name','country','country_en','nation'])||'کشور ثبت‌نشده');
 const league=String(pick(row,['competition_name','league','competition','league_name'])||'لیگ ثبت‌نشده');
 const qid=String(pick(row,['qid','wikidata_qid','id'])||'');
 const abbr=(qid||name).replace(/[^a-z0-9]/gi,'').slice(0,18)||Math.random().toString(36).slice(2,10);
 const positions=new Set(squadRows.map(p=>String(pick(p,['position','position_label_raw','role'])).toLowerCase()));
 const depth=Math.min(18,squadRows.length/2);
 const coverage=(['gk','goalkeeper','دروازه بان','دروازه‌بان'].some(x=>[...positions].some(p=>p.includes(x)))?3:0)+(['defender','مدافع','df'].some(x=>[...positions].some(p=>p.includes(x)))?2:0)+(['forward','مهاجم','fw'].some(x=>[...positions].some(p=>p.includes(x)))?2:0);
 return {name,country,league,icon:'⚽',power:60+depth+coverage,budget:0,abbr,source:'OpenFootballBase',qid,stadium:pick(row,['stadium','stadium_name'])};
}
function rowsForClub(club,all){
 const keys=['club','club_name','club_en','team','team_name'];
 const target=norm(club.name);
 return all.filter(r=>keys.some(k=>r[k]&&norm(r[k])===target));
}
function normalizePlayer(row){
 return {name:String(pick(row,['player','player_name','name','name_en'])),role:String(pick(row,['position','position_label_raw','role'])||'نامشخص'),age:Number(pick(row,['age','player_age']))||null,shirtNumber:pick(row,['shirt_number','number','shirt_no'])||'',nationality:String(pick(row,['nationality','country','nationality_name'])||''),confidence:String(pick(row,['confidence','source'])||'نامشخص'),ovr:null,value:null,realData:true};
}
async function load(){
 try{
  const res=await fetch('./data/football-data.json',{cache:'no-store'});
  if(!res.ok)throw new Error('فایل داده هنوز در انتشار سایت وجود ندارد.');
  const raw=await res.json();
  stateInfo.loaded=true;stateInfo.available=!!raw.available;stateInfo.season=raw.season||'نامشخص';stateInfo.reason=raw.reason||'';
  stateInfo.squads=Array.isArray(raw.squads)?raw.squads:[];
  stateInfo.coaches=Array.isArray(raw.coaches)?raw.coaches:[];
  if(stateInfo.available){
   const grouped=new Map();
   for(const p of stateInfo.squads){const cn=String(pick(p,['club','club_name','club_en','team','team_name']));if(!cn)continue;const key=norm(cn);if(!grouped.has(key))grouped.set(key,[]);grouped.get(key).push(p);}
   const rawClubs=Array.isArray(raw.clubs)?raw.clubs:[];
   stateInfo.clubs=[...grouped.entries()].map(([key,rows])=>{
    const row=rawClubs.find(c=>[c.name_en,c.name,c.club,c.club_name,c.name_fr].some(v=>v&&norm(v)===key))||{};
    return normalizeClubRow(row,rows);
   }).filter(c=>c.name);
   if(stateInfo.clubs.length&&Array.isArray(window.clubs)){
    window.clubs.splice(0,window.clubs.length,...stateInfo.clubs);
    if(typeof window.render==='function')window.render();
   }
  }
  window.dispatchEvent(new CustomEvent('wfm-realdata-ready',{detail:stateInfo}));
 }catch(e){stateInfo.loaded=true;stateInfo.available=false;stateInfo.reason=e.message;window.dispatchEvent(new CustomEvent('wfm-realdata-ready',{detail:stateInfo}));}
}
function getSquad(club){
 const rows=rowsForClub(club,stateInfo.squads);
 return rows.map(normalizePlayer).filter(p=>p.name);
}
function getHeadCoach(club){
 const rows=rowsForClub(club,stateInfo.coaches);
 return rows.map(r=>({name:String(pick(r,['coach','manager','person','name','coach_name'])),role:String(pick(r,['role','position'])||'سرمربی'),source:'OpenFootballBase'})).filter(x=>x.name);
}
window.WFMRealData={info:stateInfo,load,getSquad,getHeadCoach};
load();
})();