/* Football data bridge with robust legacy-save and roster matching. */
(()=>{'use strict';
const pick=(o,ks)=>{for(const k of ks)if(o&&o[k]!=null&&String(o[k]).trim()!=='')return o[k];return ''};
const norm=s=>String(s||'').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const legacyIds={RMA:'541',BAR:'529',ATM:'530'};
const info={loaded:false,available:false,season:'نامشخص',squadSeason:'نامشخص',clubs:[],squads:[],coaches:[],leagues:[],reason:'در حال بارگذاری اطلاعات فوتبال...',groups:new Map(),nameGroups:new Map()};
function clubForSavedState(saved){
 if(!saved)return null;
 const key=String(saved.clubId||saved.sourceKey||saved.abbr||saved.id||'');
 let found=info.clubs.find(c=>[c.clubId,c.sourceKey,c.id].some(v=>String(v)===key));
 if(found)return found;
 if(legacyIds[key])found=info.clubs.find(c=>String(c.clubId)===legacyIds[key]);
 if(found)return found;
 const name=norm(saved.name||'');
 const aliases={'رئالمادرید':'realmadrid','بارسلونا':'barcelona','اتلتیکومادرید':'atleticomadrid'};
 const wanted=aliases[name]||name;
 return info.clubs.find(c=>norm(c.name)===wanted)||null;
}
function clubSeason(c){return String(c?.squad_season||c?.squadSeason||c?.season||'فصل نامشخص')}
function getSquad(c){
 if(!c)return [];
 const id=String(c.clubId||c.sourceKey||c.id||'');
 let rows=info.groups.get(id)||[];
 if(!rows.length&&c.name)rows=info.nameGroups.get(norm(c.name))||[];
 const fallbackSeason=clubSeason(c);
 return rows.map(p=>({playerId:p.player_id||null,teamId:p.team_id||null,name:String(pick(p,['name'])),role:String(pick(p,['position'])||'نامشخص'),position:String(pick(p,['position'])||''),age:Number(p.age)||null,shirtNumber:pick(p,['number'])||'',nationality:String(pick(p,['nationality'])||''),photo:pick(p,['photo']),season:p.season||fallbackSeason,ovr:null,value:null,realData:true,source:p.source||'منبع ثبت‌شده'})).filter(p=>p.name);
}
function refreshSelectedClub(){
 try{
  if(typeof state==='undefined'||!state||!state.club)return;
  const updated=clubForSavedState(state.club);
  if(updated){state.club=updated;state.squad=getSquad(updated);if(typeof save==='function')save();}
 }catch(e){console.warn('Could not refresh selected club roster:',e)}
}
function load(){
 fetch('./data/football-data.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('دیتابیس فوتبال هنوز منتشر نشده است.');return r.json()}).then(raw=>{
  info.loaded=true;info.available=!!raw.available;info.season=raw.season||'نامشخص';info.squadSeason=(raw.supplemental_sources||[]).some(x=>x.season==='2026/2027')?'2026/2027':info.season;info.reason=raw.reason||'';
  info.squads=Array.isArray(raw.squads)?raw.squads:(raw.squads&&typeof raw.squads==='object'?Object.values(raw.squads):[]);
  info.coaches=Array.isArray(raw.coaches)?raw.coaches:[];info.leagues=Array.isArray(raw.leagues)?raw.leagues:[];
  if(info.available){
   const leagueMap=new Map(info.leagues.map(l=>[String(l.id),l]));
   info.clubs=(raw.clubs||[]).map(c=>{const l=leagueMap.get(String(c.league_id))||{};return {id:c.id,name:c.name,country:c.country,league:c.league,leagueLogo:l.logo||((c.league_id)?`https://media.api-sports.io/football/leagues/${c.league_id}.png`:''),leagueFlag:l.flag||'',icon:'⚽',power:70,budget:0,abbr:String(c.id),sourceKey:String(c.id),clubId:String(c.id),stadium:c.venue||'',city:c.city||'',capacity:c.capacity||null,logo:c.logo||'',source:c.squad_source||c.source||'اطلاعات ثبت‌شده'}});
   // Merge every La Liga club into the actual club picker used by index.html.
   const faClubNames={'Real Madrid':'رئال مادرید','Barcelona':'بارسلونا','Atletico Madrid':'اتلتیکو مادرید','Athletic Club':'اتلتیک بیلبائو','Valencia':'والنسیا','Villarreal':'ویارئال','Las Palmas':'لاس پالماس','Sevilla':'سویا','Leganes':'لگانس','Celta Vigo':'سلتاویگو','Espanyol':'اسپانیول','Alaves':'آلاوس','Real Betis':'رئال بتیس','Getafe':'ختافه','Girona':'خیرونا','Real Sociedad':'رئال سوسیداد','Valladolid':'وایادولید','Osasuna':'اوساسونا','Rayo Vallecano':'رایو وایکانو','Mallorca':'مایورکا'};
   if(typeof clubs!=='undefined'&&Array.isArray(clubs)){
    const spanish=info.clubs.filter(c=>String(c.league)==='La Liga'&&String(c.country)==='Spain').map(c=>({...c,name:faClubNames[c.name]||c.name,country:'اسپانیا',league:'لالیگا',icon:'⚽',power:({529:88,530:85,531:80,532:78,533:82,534:74,536:80,537:70,538:76,540:72,541:91,542:72,543:79,546:72,547:78,548:80,720:70,727:75,728:73,798:74}[c.id]||75),budget:({529:120,530:75,531:45,532:45,533:55,534:25,536:55,537:18,538:30,540:22,541:180,542:20,543:45,546:22,547:35,548:40,720:18,727:22,728:20,798:22}[c.id]||25)}));
    for(let n=clubs.length-1;n>=0;n--)if(clubs[n].country==='اسپانیا'&&clubs[n].league==='لالیگا')clubs.splice(n,1);
    clubs.push(...spanish);
   }
   info.groups.clear();info.nameGroups.clear();
   const idByName=new Map(info.clubs.map(c=>[norm(c.name),String(c.clubId)]));
   for(const p of info.squads){
    let key=String(p.team_id||'');
    if(!key&&p.club)key=idByName.get(norm(p.club))||'';
    if(key){if(!info.groups.has(key))info.groups.set(key,[]);info.groups.get(key).push(p);}
    const clubName=norm(p.club||'');
    if(clubName){if(!info.nameGroups.has(clubName))info.nameGroups.set(clubName,[]);info.nameGroups.get(clubName).push(p);}
   }
   if(Array.isArray(window.WFMClubDirectory))window.WFMClubDirectory.splice(0,window.WFMClubDirectory.length,...info.clubs);
  }
  refreshSelectedClub();
  if(typeof window.render==='function')window.render();
  window.dispatchEvent(new CustomEvent('wfm-realdata-ready',{detail:info}));
 }).catch(e=>{info.loaded=true;info.available=false;info.reason=e.message;if(typeof window.render==='function')window.render();window.dispatchEvent(new CustomEvent('wfm-realdata-ready',{detail:info}))});
}
function getHeadCoach(c){return info.coaches.filter(x=>String(x.team_id)===String(c?.clubId||c?.sourceKey||c?.id)).map(x=>({name:x.name,role:x.role||'سرمربی',photo:x.photo||'',source:x.source||'داده ثبت‌شده',season:x.season||clubSeason(c)}))}
window.WFMRealData={info,load,getSquad,getHeadCoach,refreshSelectedClub};load();
})();