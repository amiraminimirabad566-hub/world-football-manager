/* API-Football data bridge. */
(()=>{'use strict';
const pick=(o,ks)=>{for(const k of ks)if(o&&o[k]!=null&&String(o[k]).trim()!=='')return o[k];return ''};
const info={loaded:false,available:false,season:'نامشخص',squadSeason:'نامشخص',clubs:[],squads:[],coaches:[],leagues:[],reason:'در حال بارگذاری اطلاعات فوتبال...',groups:new Map()};
function load(){fetch('./data/football-data.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('دیتابیس واقعی هنوز منتشر نشده است.');return r.json()}).then(raw=>{
 info.loaded=true;info.available=!!raw.available;info.season=raw.season||'نامشخص';info.squadSeason=(raw.supplemental_sources||[]).some(x=>x.season==='2026/2027')?'2026/2027':info.season;info.reason=raw.reason||'';info.squads=Array.isArray(raw.squads)?raw.squads:(raw.squads&&typeof raw.squads==='object'?Object.values(raw.squads):[]);info.coaches=Array.isArray(raw.coaches)?raw.coaches:[];info.leagues=Array.isArray(raw.leagues)?raw.leagues:[];
 if(info.available){const leagueMap=new Map((raw.leagues||[]).map(l=>[String(l.id),l]));info.clubs=(raw.clubs||[]).map(c=>{const l=leagueMap.get(String(c.league_id))||{};return {id:c.id,name:c.name,country:c.country,league:c.league,leagueLogo:l.logo||((c.league_id)?`https://media.api-sports.io/football/leagues/${c.league_id}.png`:''),leagueFlag:l.flag||'',icon:'⚽',power:70,budget:0,abbr:String(c.id),sourceKey:String(c.id),clubId:String(c.id),stadium:c.venue||'',city:c.city||'',capacity:c.capacity||null,logo:c.logo||'',source:c.squad_source||c.source||'API-Football'}});
  for(const p of info.squads){const k=String(p.team_id||'');if(k){if(!info.groups.has(k))info.groups.set(k,[]);info.groups.get(k).push(p)}}
  if(Array.isArray(window.WFMClubDirectory))window.WFMClubDirectory.splice(0,window.WFMClubDirectory.length,...info.clubs);
 }
 refreshSelectedClub();if(typeof window.render==='function')window.render();window.dispatchEvent(new CustomEvent('wfm-realdata-ready',{detail:info}));
 }).catch(e=>{info.loaded=true;info.available=false;info.reason=e.message;if(typeof window.render==='function')window.render();window.dispatchEvent(new CustomEvent('wfm-realdata-ready',{detail:info}))})}
function getSquad(c){
 const id=String(c.clubId||c.sourceKey||c.id||'');
 const rows=info.groups.get(id)||[];
 return rows.map(p=>({playerId:p.player_id||null,teamId:p.team_id||null,name:String(pick(p,['name'])),role:String(pick(p,['position'])||'نامشخص'),position:String(pick(p,['position'])||''),age:Number(p.age)||null,shirtNumber:pick(p,['number'])||'',nationality:String(pick(p,['nationality'])||''),photo:pick(p,['photo']),season:p.season||info.season,ovr:null,value:null,realData:true,source:p.source||'منبع ثبت‌شده'})).filter(p=>p.name);
}
function refreshSelectedClub(){
 try{
  if(typeof state==='undefined'||!state||!state.club)return;
  const key=String(state.club.clubId||state.club.sourceKey||state.club.abbr||state.club.id||'');
  const updated=info.clubs.find(c=>String(c.clubId)===key);
  if(updated){
   state.club=updated;
   state.squad=getSquad(updated);
   if(typeof save==='function')save();
  }
 }catch(e){console.warn('Could not refresh selected club roster:',e)}
}
function getHeadCoach(c){return info.coaches.filter(x=>String(x.team_id)===String(c.clubId)).map(x=>({name:x.name,role:x.role||'سرمربی',photo:x.photo||'',source:x.source||'API-Football'}))}
window.WFMRealData={info,load,getSquad,getHeadCoach};load();
})();