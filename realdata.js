/* Real-world football data bridge. Only source-attested records are shown as real. */
(()=> {
'use strict';
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]/g,'');
const pick=(o,keys)=>{for(const k of keys){if(o&&o[k]!==undefined&&o[k]!==null&&String(o[k]).trim()!=='')return o[k]}return ''};
const stateInfo={loaded:false,available:false,season:'2026-27',clubs:[],squads:[],coaches:[],reason:'در حال دریافت داده‌های آزاد...',groups:new Map()};
if(Array.isArray(window.WFMClubDirectory))window.WFMClubDirectory.splice(0);
const alborzAmolClub={name:"البرز آمل",country:"ایران",league:"لیگ مازندران (اطلاعات تاریخی)",icon:"🟢",power:60,budget:0,abbr:"ALB-AMOL",source:"کانال عمومی باشگاه البرز آمل",sourceKey:"alborz-amol",clubId:"alborz-amol",manager:"عبدالله مصلحی (در اطلاعیه‌های قدیمی)",coaches:["علی مرادی مقدم — مدیریت آموزشی و مربی","مازیار شعبانی — مربی آکادمی دروازه‌بانی"],ageGroups:["مدرسه فوتبال: ۶ تا ۸ سال","مدرسه فوتبال: ۸ تا ۱۰ سال","رده ۱۱ تا ۱۲ سال","نونهالان: ۱۳ تا ۱۶ سال","نوجوانان، جوانان و بزرگسالان"],history:["صعود تیم زیر ۱۰ سال به نیمه‌نهایی لیگ شهرستان آمل و دریافت مجوز حضور در لیگ استان (اطلاعیه آبان ۱۴۰۳)","ثبت نتیجه تاریخی ۱–۱ برابر شاهین جویبار در لیگ برتر بزرگسالان مازندران"],dataNote:"اطلاعات تاریخی و ناقص؛ ترکیب فعلی، پست‌ها و آمار فردی از منبع عمومی تأیید نشده است.",sourceUrl:"https://t.me/s/fottballalborzamol"};
function addAlborzAmol(){if(Array.isArray(window.WFMClubDirectory)&&!window.WFMClubDirectory.some(c=>c.sourceKey==="alborz-amol"))window.WFMClubDirectory.push(alborzAmolClub);}
function lookup(rows,idKeys,id){return rows.find(r=>idKeys.some(k=>String(r[k]??'')===String(id??'')))||{};}
function clubName(r){return String(pick(r,['name_en','name','club','club_name','name_fr']));}
function normalizeClubRow(row,squadRows,sourceKey,raw){
 const name=clubName(row)||String(pick(squadRows[0],['club','club_name','club_en','team','team_name']));
 const clubId=pick(row,['id','club_id','qid','wikidata_qid']);
 const cs=raw.club_seasons.filter(x=>String(pick(x,['club_id','club']))===String(clubId));
 const current=cs.sort((a,b)=>String(pick(b,['season_id','season'])).localeCompare(String(pick(a,['season_id','season']))))[0]||{};
 const comp=lookup(raw.competitions,['id','competition_id'],pick(current,['competition_id','competition']));
 const countryRow=lookup(raw.countries,['id','country_id'],pick(row,['country_id'])||pick(comp,['country_id']));
 const country=String(pick(countryRow,['name_en','name','name_fr'])||pick(row,['country_name','country','country_en','nation'])||'کشور ثبت‌نشده');
 const league=String(pick(comp,['name_en','name','name_fr'])||pick(row,['competition_name','league','competition','league_name'])||'لیگ ثبت‌نشده');
 const positions=new Set(squadRows.map(p=>String(pick(p,['position','position_label_raw','role'])).toLowerCase()));
 const depth=Math.min(18,squadRows.length/2);
 const coverage=(['gk','goalkeeper','دروازه بان','دروازه‌بان'].some(x=>[...positions].some(p=>p.includes(x)))?3:0)+(['defender','مدافع','df'].some(x=>[...positions].some(p=>p.includes(x)))?2:0)+(['forward','مهاجم','fw'].some(x=>[...positions].some(p=>p.includes(x)))?2:0);
 return {name,country,league,icon:'⚽',power:60+depth+coverage,budget:0,abbr:String(clubId||sourceKey).replace(/[^a-z0-9]/gi,'').slice(0,20)||sourceKey,source:'OpenFootballBase',sourceKey,clubId,stadium:pick(row,['stadium','stadium_name'])};
}
function normalizePlayer(row){
 return {name:String(pick(row,['player','player_name','name','name_en'])),role:String(pick(row,['position','position_label_raw','role'])||'نامشخص'),age:Number(pick(row,['age','player_age']))||null,shirtNumber:pick(row,['shirt_number','number','shirt_no'])||'',nationality:String(pick(row,['nationality','country','nationality_name'])||''),confidence:String(pick(row,['confidence','source'])||'ثبت منبع'),ovr:null,value:null,realData:true};
}
async function load(){
 try{
  const res=await fetch('./data/football-data.json',{cache:'no-store'});
  if(!res.ok)throw new Error('فایل دادهٔ فوتبال در انتشار فعلی پیدا نشد.');
  const raw=await res.json();
  stateInfo.loaded=true;stateInfo.available=!!raw.available;stateInfo.season=raw.season||'نامشخص';stateInfo.reason=raw.reason||'';
  stateInfo.squads=Array.isArray(raw.squads)?raw.squads:[];
  stateInfo.coaches=Array.isArray(raw.coaches)?raw.coaches:[];
  if(stateInfo.available){
   for(const p of stateInfo.squads){const cn=String(pick(p,['club','club_name','club_en','team','team_name']));if(!cn)continue;const key=norm(cn);if(!stateInfo.groups.has(key))stateInfo.groups.set(key,[]);stateInfo.groups.get(key).push(p);}
   const rawClubs=Array.isArray(raw.clubs)?raw.clubs:[];
   const rawData={club_seasons:raw.club_seasons||[],competitions:raw.competitions||[],countries:raw.countries||[]};
   stateInfo.clubs=[...stateInfo.groups.entries()].map(([key,rows])=>{
    const row=rawClubs.find(c=>[c.name_en,c.name,c.club,c.club_name,c.name_fr].some(v=>v&&norm(v)===key))||{};
    return normalizeClubRow(row,rows,key,rawData);
   }).filter(c=>c.name);
   if(Array.isArray(window.WFMClubDirectory)){
    window.WFMClubDirectory.splice(0,window.WFMClubDirectory.length,...stateInfo.clubs);
    if(typeof window.render==='function')window.render();
   }
  } else if(Array.isArray(window.WFMClubDirectory)&&typeof window.render==='function'){
   window.WFMClubDirectory.splice(0);addAlborzAmol();window.render();
   const el=document.getElementById('clubList');if(el)el.innerHTML='<div class="notice">فایل دادهٔ واقعی هنوز از منبع عمومی دریافت نشده؛ باشگاه و بازیکن ساختگی نمایش داده نمی‌شود. <a href="https://florentfougeres.github.io/OpenFootballBase/" target="_blank" rel="noopener">مشاهدهٔ پایگاه دادهٔ آزاد فوتبال</a></div>';
  }
  addAlborzAmol();
  if(typeof window.render==='function')window.render();
  window.dispatchEvent(new CustomEvent('wfm-realdata-ready',{detail:stateInfo}));
 }catch(e){
  stateInfo.loaded=true;stateInfo.available=false;stateInfo.reason=e.message;
  if(Array.isArray(window.WFMClubDirectory)){window.WFMClubDirectory.splice(0);addAlborzAmol();if(typeof window.render==='function')window.render();}
  const el=document.getElementById('clubList');if(el)el.innerHTML='<div class="notice">دادهٔ واقعی هنوز بارگذاری نشده است. '+e.message+' <a href="https://florentfougeres.github.io/OpenFootballBase/" target="_blank" rel="noopener">پایگاه دادهٔ آزاد فوتبال</a></div>';
  window.dispatchEvent(new CustomEvent('wfm-realdata-ready',{detail:stateInfo}));
 }
}
function getSquad(club){return (stateInfo.groups.get(club.sourceKey)||[]).map(normalizePlayer).filter(p=>p.name);}
function getHeadCoach(club){
 const rows=stateInfo.coaches.filter(r=>String(pick(r,['club_id','club','club_name']))===String(club.clubId)||norm(pick(r,['club_name','club']))===norm(club.name));
 return rows.map(r=>({name:String(pick(r,['coach','manager','person','name','coach_name'])),role:String(pick(r,['role','position'])||'سرمربی'),source:'OpenFootballBase'})).filter(x=>x.name);
}
window.WFMRealData={info:stateInfo,load,getSquad,getHeadCoach};
load();
})();