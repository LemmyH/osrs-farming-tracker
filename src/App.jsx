import React, { useEffect, useMemo, useState } from 'react';

const CATEGORIES = ['Allotment','Flower','Herb','Hops','Bush','Tree','Fruit tree','Hardwood tree','Spirit tree','Cactus','Belladonna','Seaweed','Mushroom','Calquat','Celastrus','Crystal tree','Redwood','Anima','Hespori','Other'];
const CYCLES = [5,10,20,40,80,160,320,640];

const CROP_OPTIONS = {
  'Allotment': {cycle:10,stages:4,items:['Potato','Onion','Cabbage','Tomato','Sweetcorn','Strawberry','Watermelon','Snape grass'],cropTimings:{'Sweetcorn':{stages:6},'Strawberry':{stages:6},'Watermelon':{stages:8},'Snape grass':{stages:7}}},
  'Flower': {cycle:5,stages:4,items:['Marigold','Rosemary','Nasturtium','Woad','Limpwurt','White lily']},
  'Herb': {cycle:20,stages:4,items:['Guam','Marrentill','Tarromin','Harralander','Goutweed','Ranarr','Toadflax','Irit','Avantoe','Kwuarm','Snapdragon','Huasca','Cadantine','Lantadyme','Dwarf weed','Torstol']},
  'Hops': {cycle:10,stages:4,items:['Barley','Hammerstone hops','Asgarnian hops','Jute','Yanillian hops','Krandorian hops','Wildblood hops'],cropTimings:{'Asgarnian hops':{stages:5},'Jute':{stages:5},'Yanillian hops':{stages:6},'Krandorian hops':{stages:7},'Wildblood hops':{stages:8}}},
  'Bush': {cycle:20,stages:5,items:['Redberries','Cadavaberries','Dwellberries','Jangerberries','White berries','Poison ivy'],cropTimings:{'Cadavaberries':{stages:6},'Dwellberries':{stages:7},'Jangerberries':{stages:8},'White berries':{stages:8},'Poison ivy':{stages:8}}},
  'Tree': {cycle:40,stages:4,items:['Oak','Willow','Maple','Yew','Magic'],cropTimings:{'Willow':{stages:6},'Maple':{stages:8},'Yew':{stages:9,firstStageMinutes:5},'Magic':{stages:12}}},
  'Fruit tree': {cycle:160,stages:6,items:['Apple','Banana','Orange','Curry','Pineapple','Papaya','Palm','Dragonfruit']},
  'Spirit tree': {cycle:320,stages:12,items:['Spirit tree']},
  'Hardwood tree': {cycle:640,stages:7,items:['Teak','Mahogany','Camphor','Ironwood','Rosewood'],cropTimings:{'Mahogany':{stages:8},'Camphor':{stages:8},'Ironwood':{stages:8},'Rosewood':{stages:10}}},
  'Cactus': {cycle:80,stages:7,items:['Cactus']},
  'Potato cactus': {cycle:10,stages:7,items:['Potato cactus']},
  'Seaweed': {cycle:10,stages:4,items:['Giant seaweed']},
  'Mushroom': {cycle:40,stages:6,items:['Bittercap mushroom']},
  'Belladonna': {cycle:80,stages:4,items:['Belladonna']},
  'Calquat': {cycle:160,stages:8,items:['Calquat']},
  'Grape': {cycle:5,stages:7,items:['Grapes']},
  'Hespori': {cycle:640,stages:3,items:['Hespori']},
  'Anima': {cycle:640,stages:8,items:['Attas','Iasor','Kronos']},
  'Celastrus': {cycle:160,stages:5,items:['Celastrus']},
  'Redwood': {cycle:640,stages:10,items:['Redwood']},
  'Coral nursery': {cycle:40,stages:4,items:['Elkhorn coral','Pillar coral','Umbral coral']},
  'Quest patches': {cycle:20,stages:4,items:['Quest crop']},
  'Activity patches': {cycle:10,stages:4,items:['Activity crop']}
};
function patchLock(category,place,req,profile) {
  const levelMatch=(req||'').match(/(\\d+) Farming/);
  if(levelMatch && Number(profile.farmingLevel||1)<Number(levelMatch[1])) return 'Requires '+levelMatch[1]+' Farming';
  if(place==='Harmony Island' && category==='Herb' && !profile.eliteMorytaniaDiary) return 'Requires Elite Morytania Diary';
  if(place==='Harmony Island' && category==='Allotment' && !profile.greatBrainRobbery) return 'Requires The Great Brain Robbery';
  if(place==='West of Port Phasmatys' && !profile.priestInPeril) return 'Requires Priest in Peril';
  if(place==='South-west Hosidius' && !profile.visitedKourend) return 'Requires access to Great Kourend';
  if(place==='Troll Stronghold roof' && !profile.myArmsBigAdventure) return "Requires My Arm's Big Adventure";
  if(place==='Weiss' && !profile.makingFriendsWithMyArm) return 'Requires Making Friends with My Arm';
  if(place==='Lletya' && !profile.mourningEndPartOne) return "Requires starting Mourning's End Part I";
  if(place==='Prifddinas' && !profile.songOfTheElves) return 'Requires Song of the Elves';
  if((place==='Ortus Farm'||place==='Kastori') && !profile.childrenOfTheSun) return 'Requires Children of the Sun';
  return '';
}
function cropTiming(category,crop) {
  const group=CROP_OPTIONS[category] || {cycle:20,stages:4};
  return {...group,...(group.cropTimings?.[crop] || {})};
}
function estimatedReadyAt(plantedAt,category,crop) {
  const timing=cropTiming(category,crop);
  const minutes=timing.firstStageMinutes
    ? timing.firstStageMinutes+(timing.stages-1)*timing.cycle
    : timing.stages*timing.cycle;
  return plantedAt+minutes*60000;
}

const PATCH_DIRECTORY = [
  {category:'Allotment',locations:[['South of Falador','2 allotment patches'],['West of Port Phasmatys','2 allotment patches'],['North of Catherby','2 allotment patches'],['North of Ardougne','2 allotment patches'],['South-west Hosidius','2 allotment patches'],['Prifddinas','2 allotment patches · Song of the Elves'],['Ortus Farm','2 allotment patches · Varlamore'],['Harmony Island','1 allotment patch · The Great Brain Robbery']]},
  {category:'Flower',locations:[['South of Falador',''],['West of Port Phasmatys',''],['North of Catherby',''],['North of Ardougne',''],['South-west Hosidius',''],['Prifddinas','Song of the Elves'],['Ortus Farm','Varlamore'],['Kastori','Varlamore'] ]},
  {category:'Herb',locations:[['South of Falador',''],['West of Port Phasmatys',''],['North of Catherby',''],['North of Ardougne',''],['South-west Hosidius',''],['Troll Stronghold roof',"My Arm’s Big Adventure"],['Weiss','Making Friends with My Arm + Fire of Nourishment'],['Harmony Island','Elite Morytania Diary'],['Farming Guild','65 Farming'],['Ortus Farm','Varlamore · Champion rank makes herb patch disease-free']]},
  {category:'Hops',locations:[['North of Lumbridge',''],['North of McGrubor’s Wood',''],['Yanille',''],['Entrana',''],['Keldagrim','Kelda quest patch is separate']]},
  {category:'Bush',locations:[['West of Champions’ Guild',''],['Rimmington',''],['South of Ardougne',''],['South-west Etceteria',''],['Farming Guild','45 Farming']]},
  {category:'Tree',locations:[['West of Lumbridge Castle',''],['Varrock Castle courtyard',''],['Falador Park',''],['Taverley',''],['Tree Gnome Stronghold',''],['Farming Guild','65 Farming']]},
  {category:'Fruit tree',locations:[['Tree Gnome Stronghold',''],['East of Catherby',''],['West of Tree Gnome maze',''],['North of Brimhaven',''],['Lletya','Song of the Elves'],['Farming Guild','85 Farming'],['Kastori','Varlamore']]},
  {category:'Spirit tree',locations:[['South-east Etceteria','Planting limits apply by Farming level'],['East of Port Sarim','Planting limits apply by Farming level'],['North of Brimhaven','Planting limits apply by Farming level'],['South-west Hosidius','Planting limits apply by Farming level'],['Farming Guild','85 Farming to access north section']]},
  {category:'Hardwood tree',locations:[['Fossil Island Mushroom Forest · 1','Fossil Island'],['Fossil Island Mushroom Forest · 2','Fossil Island'],['Fossil Island Mushroom Forest · 3','Fossil Island'],['Locus Oasis','The Ribbiting Tale of a Lily Pad Labour Dispute']]},
  {category:'Cactus',locations:[['Al Kharid',''],['Farming Guild','65 Farming']]},
  {category:'Seaweed',locations:[['Fossil Island underwater · 1','23 Farming · Fossil Island access'],['Fossil Island underwater · 2','23 Farming · Fossil Island access']]},
  {category:'Mushroom',locations:[['West of Canifis','53 Farming']]},
  {category:'Belladonna',locations:[['Draynor Manor','63 Farming']]},
  {category:'Calquat',locations:[['North of Tai Bwo Wannai','72 Farming']]},
  {category:'Grape',locations:Array.from({length:12},(_,i)=>['Hosidius Vinery · '+(i+1),'36 Farming'])},
  {category:'Hespori',locations:[['Farming Guild · Hespori patch','65 Farming']]},
  {category:'Anima',locations:[['Farming Guild · Anima patch','76 Farming']]},
  {category:'Celastrus',locations:[['Farming Guild','85 Farming']]},
  {category:'Redwood',locations:[['Farming Guild','90 Farming']]},
  {category:'Coral nursery',locations:[['Elkhorn nursery','28 Farming · Troubled Tortugans'],['Pillar nursery','52 Farming · Troubled Tortugans'],['Umbral nursery','77 Farming · Troubled Tortugans']]},
  {category:'Quest patches',locations:[['Unferth’s patch · Burthorpe','A Tail of Two Cats'],['Magic beans · Taverley','Grim Tales'],['Kelda hops · Keldagrim','Forgettable Tale…'],['Elder cadantine · Lletya','Song of the Elves'],['Enriched snapdragon · White Knights’ Castle','While Guthix Sleeps']]},
  {category:'Activity patches',locations:[['Tithe Farm','Minigame patches'],['Chambers of Xeric herb patch','Raid-only patch'],['Managing Miscellania herb patch','Can only be raked'],['Managing Miscellania flax patch','Can only be raked']]}
];

const HERB_ROUTE = [
  {place:'South of Falador',teleport:"Explorer's ring, Falador teleport or Draynor Manor teleport"},
  {place:'North of Ardougne',teleport:'Ardougne cloak, Fishing Guild teleport or fairy ring BLR'},
  {place:'North of Catherby',teleport:'Catherby teleport or Camelot teleport'},
  {place:'South-west Hosidius',teleport:"Xeric's talisman – Xeric's Glade"},
  {place:'West of Port Phasmatys',teleport:'Ectophial or fairy ring ALQ'},
  {place:'Troll Stronghold roof',teleport:'Stony basalt or Trollheim teleport'},
  {place:'Weiss',teleport:'Icy basalt or fairy ring DKS (then travel by boat)'},
  {place:'Farming Guild',teleport:'Farming cape or skills necklace'},
  {place:'Ortus Farm',teleport:'Quetzal whistle or Hunter guild teleport'},
  {place:'Harmony Island',teleport:'Harmony Island teleport (Elite Morytania Diary)'}
];
const TREE_ROUTE = [
  {place:'West of Lumbridge Castle',teleport:'Lumbridge teleport or Draynor Manor teleport'},
  {place:'Varrock Castle courtyard',teleport:'Varrock teleport, ring of wealth or spirit tree to Grand Exchange'},
  {place:'Falador Park',teleport:'Falador teleport or ring of wealth to Falador Park'},
  {place:'Taverley',teleport:'Taverley teleport, house portal or games necklace to Burthorpe'},
  {place:'Tree Gnome Stronghold',teleport:'Spirit tree, grand seed pod or Slayer ring'},
  {place:'Farming Guild',teleport:'Skills necklace or Farming cape (65 Farming to enter)'}
];
const BIRDHOUSE_ROUTE = [
  {place:'Verdant Valley · North',detail:'First of the two valley traps. Check and reset this one first.'},
  {place:'Verdant Valley · South',detail:'The second trap in Verdant Valley.'},
  {place:'Mushroom Meadow',detail:'North of the magic mushtree in the Mushroom Forest.'},
  {place:'Tar Swamp entrance',detail:'At the swamp entrance, south of Mushroom Meadow.'}
];
const FRUIT_TREE_ROUTE = [
  {place:'Tree Gnome Stronghold',teleport:'Spirit tree, grand seed pod or Slayer ring'},
  {place:'West of Tree Gnome maze',teleport:'Spirit tree to Tree Gnome Village; follow Elkoy through the maze, or fairy ring CIQ'},
  {place:'East of Catherby',teleport:'Catherby teleport or Camelot teleport'},
  {place:'North of Brimhaven',teleport:'Brimhaven house portal, Ardougne then boat, or charter ship'},
  {place:'Lletya',teleport:'Teleport crystal (Song of the Elves)'},
  {place:'Farming Guild',teleport:'Skills necklace or Farming cape (85 Farming to enter)'},
  {place:'Kastori',teleport:'Pendant of Ates or Quetzal transport to Kastori'}
];
const KEY = 'gielinor-farming-ledger-v1';
const freshForm = () => ({ name:'', category:'Herb', crop:'', cycle:20, stages:4, plantedAt:new Date().toISOString().slice(0,16), note:'' });

function readSaved() {
  try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && Array.isArray(v.patches)) return v; } catch {}
  return { patches: [], offset: 0 };
}
function nextTickAfter(time, cycleMinutes, offsetMinutes) {
  const cycle = cycleMinutes * 60000, offset = offsetMinutes * 60000;
  return (Math.floor((time - offset) / cycle) + 1) * cycle + offset;
}
function readyAt(p, offset) {
  let t = p.plantedAt;
  for (let i = 0; i < p.stages; i++) t = nextTickAfter(t, p.cycle, offset);
  return t;
}
function xpForLevel(level) {
  let points=0;
  for(let current=1;current<level;current++) points+=Math.floor(current+300*Math.pow(2,current/7));
  return Math.floor(points/4);
}
function duration(ms) {
  if (ms <= 0) return 'Ready to check';
  const s = Math.floor(ms/1000), d = Math.floor(s/86400), h = Math.floor(s%86400/3600), m = Math.floor(s%3600/60), sec = s%60;
  return d ? `${d}d ${h}h ${m}m` : h ? `${h}h ${m}m` : `${m}m ${sec}s`;
}

export default function App() {
  const saved = useMemo(readSaved, []);
  const [patches,setPatches] = useState(saved.patches);
  const [offset,setOffset] = useState(Number(saved.offset || 0));
  const [birdhouseStartedAt,setBirdhouseStartedAt] = useState(saved.birdhouseStartedAt || null);
  const [birdhouseRouteDone,setBirdhouseRouteDone] = useState(()=>{try{return JSON.parse(localStorage.getItem('gielinor-birdhouse-route-done')||'{}')}catch{return {}}});
  const [birdhouseRouteActive,setBirdhouseRouteActive] = useState(false);
  const [now,setNow] = useState(Date.now());
  const [filter,setFilter] = useState('All');
  const [activeTab,setActiveTab] = useState('dashboard');
  const [runStats,setRunStats] = useState(()=>{try{return JSON.parse(localStorage.getItem('gielinor-run-stats')||'{"started":{},"completed":{}}')}catch{return {started:{},completed:{}}}});
  const [directoryOpen,setDirectoryOpen] = useState(false);
  const [directorySearch,setDirectorySearch] = useState('');
  const [directoryCategory,setDirectoryCategory] = useState('Herb');
  const [plantedLocations,setPlantedLocations] = useState(()=>{try{return JSON.parse(localStorage.getItem('gielinor-planted-locations')||'{}')}catch{return {}}});
  const [herbRouteEnabled,setHerbRouteEnabled] = useState(()=>{try{return JSON.parse(localStorage.getItem('gielinor-herb-route-enabled')||'{}')}catch{return {}}});
  const [herbRouteDone,setHerbRouteDone] = useState({});
  const [herbRouteActive,setHerbRouteActive] = useState(false);
  const [treeRouteEnabled,setTreeRouteEnabled] = useState(()=>{try{return JSON.parse(localStorage.getItem('gielinor-tree-route-enabled')||'{}')}catch{return {}}});
  const [fruitRouteEnabled,setFruitRouteEnabled] = useState(()=>{try{return JSON.parse(localStorage.getItem('gielinor-fruit-route-enabled')||'{}')}catch{return {}}});
  const [treeRouteDone,setTreeRouteDone] = useState({});
  const [fruitRouteDone,setFruitRouteDone] = useState({});
  const [treeRouteActive,setTreeRouteActive] = useState(false);
  const [fruitRouteActive,setFruitRouteActive] = useState(false);
  const [selectedCrops,setSelectedCrops] = useState(()=>{try{return JSON.parse(localStorage.getItem('gielinor-selected-crops')||'{}')}catch{return {}}});
  const [modal,setModal] = useState(false);
  const [notificationPermission,setNotificationPermission] = useState(typeof Notification==='undefined' ? 'unsupported' : Notification.permission);
  const [alertsEnabled,setAlertsEnabled] = useState(localStorage.getItem('gielinor-alerts-enabled')==='true');
  const [form,setForm] = useState(freshForm);
  const [accountProfile,setAccountProfile] = useState(()=>{try{return JSON.parse(localStorage.getItem('gielinor-account-profile')||'{"farmingLevel":1,"songOfTheElves":false,"myArmsBigAdventure":false,"makingFriendsWithMyArm":false,"eliteMorytaniaDiary":false,"varlamoreAccess":false,"showLevelLocked":false,"priestInPeril":false,"visitedKourend":false,"greatBrainRobbery":false,"mourningEndPartOne":false,"childrenOfTheSun":false}')}catch{return {farmingLevel:1}}});
  const [hiscoreUsername,setHiscoreUsername] = useState(()=>localStorage.getItem('gielinor-hiscore-username')||'Letstrygamin');
  const [hiscoreData,setHiscoreData] = useState(()=>{try{return JSON.parse(localStorage.getItem('gielinor-hiscore-data')||'null')}catch{return null}});
  const [hiscoreLoading,setHiscoreLoading] = useState(false);
  const [hiscoreError,setHiscoreError] = useState('');
  const [xpHistory,setXpHistory] = useState(()=>{try{return JSON.parse(localStorage.getItem('gielinor-farming-xp-history')||'[]')}catch{return []}});
  const [farmingGoal,setFarmingGoal] = useState(()=>Number(localStorage.getItem('gielinor-farming-goal')||99));

  const [prepType,setPrepType] = useState('Herb');
  const [prepChecked,setPrepChecked] = useState({});


  useEffect(() => { const id=setInterval(()=>setNow(Date.now()),1000); return ()=>clearInterval(id); },[]);
  useEffect(() => { localStorage.setItem(KEY,JSON.stringify({patches,offset,birdhouseStartedAt})); },[patches,offset,birdhouseStartedAt]);
  useEffect(() => { localStorage.setItem('gielinor-run-stats',JSON.stringify(runStats)); },[runStats]);
  useEffect(() => { localStorage.setItem('gielinor-selected-crops',JSON.stringify(selectedCrops)); },[selectedCrops]);
  useEffect(() => { localStorage.setItem('gielinor-account-profile',JSON.stringify(accountProfile)); },[accountProfile]);
  useEffect(() => { localStorage.setItem('gielinor-farming-xp-history',JSON.stringify(xpHistory)); },[xpHistory]);
  useEffect(() => { localStorage.setItem('gielinor-farming-goal',String(farmingGoal)); },[farmingGoal]);
  useEffect(() => { localStorage.setItem('gielinor-birdhouse-route-done',JSON.stringify(birdhouseRouteDone)); },[birdhouseRouteDone]);
  useEffect(() => { localStorage.setItem('gielinor-herb-route-done',JSON.stringify(herbRouteDone)); },[herbRouteDone]);
  useEffect(() => { localStorage.setItem('gielinor-tree-route-done',JSON.stringify(treeRouteDone)); },[treeRouteDone]);
  useEffect(() => { localStorage.setItem('gielinor-fruit-route-done',JSON.stringify(fruitRouteDone)); },[fruitRouteDone]);
  useEffect(() => { localStorage.setItem('gielinor-planted-locations',JSON.stringify(plantedLocations)); },[plantedLocations]);
  useEffect(() => { localStorage.setItem('gielinor-herb-route-enabled',JSON.stringify(herbRouteEnabled)); },[herbRouteEnabled]);
  useEffect(() => { localStorage.setItem('gielinor-tree-route-enabled',JSON.stringify(treeRouteEnabled)); },[treeRouteEnabled]);
  useEffect(() => { localStorage.setItem('gielinor-fruit-route-enabled',JSON.stringify(fruitRouteEnabled)); },[fruitRouteEnabled]);
  useEffect(() => { localStorage.setItem('gielinor-prep-type',prepType); },[prepType]);
  useEffect(() => { localStorage.setItem('gielinor-prep-checked',JSON.stringify(prepChecked)); },[prepChecked]);
  useEffect(() => { localStorage.setItem('gielinor-alerts-enabled',String(alertsEnabled)); },[alertsEnabled]);
  useEffect(() => {
    if (!alertsEnabled || notificationPermission !== 'granted' || typeof Notification === 'undefined') return;
    let sent = {};
    try { sent = JSON.parse(localStorage.getItem('gielinor-alerts-sent') || '{}'); } catch {}
    const markSent = (key,title,body) => {
      if (sent[key]) return;
      new Notification(title,{body,icon:'/osrs-farming-tracker/icon.svg',tag:key});
      sent[key] = true;
    };
    Object.entries(plantedLocations).forEach(([id,entry]) => {
      const category=id.split('::')[0];
      const readyAt=entry && typeof entry === 'object' ? estimatedReadyAt(entry.plantedAt,category,entry.crop) : 0;
      if (readyAt && readyAt <= now && !entry.harvestNotified) {
        markSent('location-'+id+'-'+entry.plantedAt,'Farming patch ready',entry.crop+' at '+entry.location+' is ready to check.');
      }
    });
    if (birdhouseStartedAt && now >= birdhouseStartedAt + 50*60000) markSent('birdhouse-'+birdhouseStartedAt,'Birdhouses ready','Your birdhouse run is ready to check.');
    localStorage.setItem('gielinor-alerts-sent',JSON.stringify(sent));
  },[now,patches,plantedLocations,offset,birdhouseStartedAt,alertsEnabled,notificationPermission]);

  async function enableAlerts() {
    if (typeof Notification === 'undefined') { alert('This browser does not support notifications.'); return; }
    const permission = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
    setNotificationPermission(permission);
    setAlertsEnabled(permission === 'granted');
  }

  async function refreshHiscores() {
    const username=hiscoreUsername.trim();
    if(!username || hiscoreLoading)return;
    setHiscoreLoading(true);setHiscoreError('');
    try {
      const proxyUrl='https://gielinor-hiscores.alan-lemmy-hopkins.workers.dev';
      if(proxyUrl.includes('YOUR-WORKER-NAME'))throw new Error('Hiscores connection is being upgraded. The secure proxy needs to be deployed before syncing can resume.');
      const response=await fetch(proxyUrl+'/hiscores?player='+encodeURIComponent(username),{cache:'no-store'});
      if(response.status===404)throw new Error('Player not found on the normal Hiscores. Check the display name and account type.');
      if(!response.ok)throw new Error('Hiscores service returned HTTP '+response.status+'. Please try again later.');
      const payload=await response.json();
      const farming=payload.skills?.find(skill=>String(skill.name).toLowerCase()==='farming');
      if(!farming || Number(farming.xp)<0 || Number(farming.level)<1)throw new Error('Farming data was not available for this account on the normal Hiscores.');
      const previous=hiscoreData?.username?.toLowerCase()===username.toLowerCase()?Number(hiscoreData.farmingXp):null;
      const current={username:payload.name||username,accountType:'normal',farmingLevel:Number(farming.level),farmingXp:Number(farming.xp),previousXp:previous,xpGained:previous===null?null:Math.max(0,Number(farming.xp)-previous),lastUpdated:Date.now()};
      setHiscoreData(current);localStorage.setItem('gielinor-hiscore-data',JSON.stringify(current));
      setXpHistory(old=>{
        const day=new Date().toISOString().slice(0,10);
        const history=Array.isArray(old)?[...old]:[];
        const today=history.findIndex(item=>item.date===day);
        const dailyStart=today>=0?history[today].startXp:previous===null?Number(farming.xp):previous;
        const point={date:day,xp:Number(farming.xp),startXp:dailyStart,gained:Math.max(0,Number(farming.xp)-dailyStart)};
        if(today>=0)history[today]=point;else history.push(point);
        return history.slice(-90);
      });
      localStorage.setItem('gielinor-hiscore-username',username);
      setAccountProfile(old=>({...old,farmingLevel:Number(farming.level)}));
    } catch(error) {
      setHiscoreError(error.message||'Could not retrieve Hiscores. Please try again later.');
    } finally {setHiscoreLoading(false);}
  }
  function startTrackedRun(type) {
    setRunStats(old=>({...old,started:{...old.started,[type]:(old.started?.[type]||0)+1}}));
  }
  function toggleTrackedStop(type,place,route,current,setter,enabledPlaces=null) {
    const next={...current,[place]:!current[place]};
    setter(next);
    const required=route.filter(stop=>!enabledPlaces || enabledPlaces[stop.place]!==false);
    if(required.length && required.every(stop=>next[stop.place])) {
      setRunStats(old=>({...old,completed:{...old.completed,[type]:Math.min(old.started?.[type]||0,(old.completed?.[type]||0)+1)}}));
    }
  }
  useEffect(()=>{localStorage.setItem('gielinor-hiscore-username',hiscoreUsername);},[hiscoreUsername]);
  useEffect(()=>{const timer=setTimeout(()=>{if(hiscoreUsername.trim())refreshHiscores();},1200);return()=>clearTimeout(timer);},[]);
  useEffect(()=>{const timer=setInterval(()=>{if(document.visibilityState==='visible')refreshHiscores();},15*60*1000);return()=>clearInterval(timer);},[hiscoreUsername,hiscoreData]);
  const plantedEntries=Object.entries(plantedLocations).filter(([,entry])=>entry && typeof entry==='object');
  const readyPatchCount=plantedEntries.filter(([id,entry])=>estimatedReadyAt(entry.plantedAt,id.split('::')[0],entry.crop)<=now).length;
  const startedRunCount=Object.values(runStats.started||{}).reduce((a,b)=>a+b,0);
  const completedRunCount=Object.values(runStats.completed||{}).reduce((a,b)=>a+b,0);
  const runLabels={herb:'Herb',tree:'Tree',fruitTree:'Fruit tree',birdhouse:'Birdhouse'};
  const currentFarmingXp=Number(hiscoreData?.farmingXp||0);
  const currentFarmingLevel=Number(hiscoreData?.farmingLevel||accountProfile.farmingLevel||1);
  const goalXp=xpForLevel(farmingGoal);
  const goalStartXp=xpForLevel(Math.max(1,farmingGoal-1));
  const goalProgress=goalXp>goalStartXp?Math.max(0,Math.min(100,(currentFarmingXp-goalStartXp)/(goalXp-goalStartXp)*100)):100;
  const xpToGoal=Math.max(0,goalXp-currentFarmingXp);
  const nextLevelXp=xpForLevel(Math.min(99,currentFarmingLevel+1));
  const currentLevelStartXp=xpForLevel(currentFarmingLevel);
  const xpToNextLevel=currentFarmingLevel>=99?0:Math.max(0,nextLevelXp-currentFarmingXp);
  const nextLevelProgress=currentFarmingLevel>=99?100:Math.max(0,Math.min(100,(currentFarmingXp-currentLevelStartXp)/(nextLevelXp-currentLevelStartXp)*100));
  const recentXpHistory=xpHistory.slice(-7);
  const maxDailyXp=Math.max(1,...recentXpHistory.map(item=>Number(item.gained)||0));
  const shown = patches.filter(p => filter==='All' || p.category===filter);
  const ready = patches.filter(p => readyAt(p,offset)<=now).length;
  const change = (k,v) => setForm(f => ({...f,[k]:v}));

  function add(e) {
    e.preventDefault();
    const t = new Date(form.plantedAt).getTime();
    if (!form.name.trim() || !form.crop.trim() || !Number.isFinite(t) || Number(form.stages)<1) return;
    setPatches(old => [{...form,id:crypto.randomUUID(),plantedAt:t,cycle:Number(form.cycle),stages:Number(form.stages)},...old]);
    setForm(freshForm()); setModal(false);
  }
  function backup() {
    const data={
      app:'Gielinor Farming Tracker',
      backupVersion:2,
      exportedAt:new Date().toISOString(),
      patches,offset,birdhouseStartedAt,
      plantedLocations,selectedCrops,accountProfile,runStats,
      hiscoreUsername,hiscoreData,xpHistory,farmingGoal,
      herbRouteEnabled,treeRouteEnabled,fruitRouteEnabled,
      herbRouteDone,treeRouteDone,fruitRouteDone,birdhouseRouteDone,
      herbRouteActive,treeRouteActive,fruitRouteActive,birdhouseRouteActive,
      prepType,prepChecked,alertsEnabled,
      alertsSent:(()=>{try{return JSON.parse(localStorage.getItem('gielinor-alerts-sent')||'{}')}catch{return {}}})()
    };
    const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download='gielinor-farming-backup-'+new Date().toISOString().slice(0,10)+'.json';
    a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function restore(e) {
    const file=e.target.files?.[0];if(!file)return;
    const reader=new FileReader();
    reader.onload=()=>{
      try {
        const v=JSON.parse(reader.result);
        const record=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
        if(!v||!Array.isArray(v.patches)||!Number.isFinite(Number(v.offset||0))) {
          alert('This does not look like a valid Gielinor Farming Tracker backup.');return;
        }
        if(!window.confirm('Restore this backup? Your current tracker data on this device will be replaced.'))return;
        setPatches(v.patches);setOffset(Number(v.offset||0));setBirdhouseStartedAt(v.birdhouseStartedAt||null);
        if(record(v.plantedLocations))setPlantedLocations(v.plantedLocations);
        if(record(v.selectedCrops))setSelectedCrops(v.selectedCrops);
        if(record(v.accountProfile))setAccountProfile(v.accountProfile);
        if(record(v.runStats))setRunStats({started:record(v.runStats.started)?v.runStats.started:{},completed:record(v.runStats.completed)?v.runStats.completed:{}});
        if(record(v.herbRouteEnabled))setHerbRouteEnabled(v.herbRouteEnabled);
        if(record(v.treeRouteEnabled))setTreeRouteEnabled(v.treeRouteEnabled);
        if(record(v.fruitRouteEnabled))setFruitRouteEnabled(v.fruitRouteEnabled);
        if(record(v.herbRouteDone))setHerbRouteDone(v.herbRouteDone);
        if(record(v.treeRouteDone))setTreeRouteDone(v.treeRouteDone);
        if(record(v.fruitRouteDone))setFruitRouteDone(v.fruitRouteDone);
        if(record(v.birdhouseRouteDone))setBirdhouseRouteDone(v.birdhouseRouteDone);
        if(typeof v.herbRouteActive==='boolean')setHerbRouteActive(v.herbRouteActive);
        if(typeof v.treeRouteActive==='boolean')setTreeRouteActive(v.treeRouteActive);
        if(typeof v.fruitRouteActive==='boolean')setFruitRouteActive(v.fruitRouteActive);
        if(typeof v.birdhouseRouteActive==='boolean')setBirdhouseRouteActive(v.birdhouseRouteActive);
        if(typeof v.prepType==='string')setPrepType(v.prepType);
        if(record(v.prepChecked))setPrepChecked(v.prepChecked);
        if(typeof v.alertsEnabled==='boolean')setAlertsEnabled(v.alertsEnabled);
        if(record(v.alertsSent))localStorage.setItem('gielinor-alerts-sent',JSON.stringify(v.alertsSent));
        if(typeof v.hiscoreUsername==='string'){setHiscoreUsername(v.hiscoreUsername);localStorage.setItem('gielinor-hiscore-username',v.hiscoreUsername);}
        if(record(v.hiscoreData)){setHiscoreData(v.hiscoreData);localStorage.setItem('gielinor-hiscore-data',JSON.stringify(v.hiscoreData));}
        if(Array.isArray(v.xpHistory))setXpHistory(v.xpHistory);
        if(Number.isFinite(Number(v.farmingGoal)))setFarmingGoal(Math.max(2,Math.min(99,Number(v.farmingGoal))));
        alert('Backup restored successfully!');
      } catch {alert('Could not read this backup file.');}
      finally {e.target.value='';}
    };
    reader.readAsText(file);
  }

  return <main className="shell">
    <header className="topbar"><div className="sigil">✦</div><div><div className="eyebrow">THE GIELINOR FIELD JOURNAL</div><h1>Farming Ledger</h1></div><div className="grow"/><button className="outline" onClick={backup}>↧ Backup</button></header>
    <div className="alert-control"><span>{alertsEnabled && notificationPermission==='granted' ? '🔔 Alerts enabled' : '🔕 Notifications off'}</span><button className="outline" onClick={enableAlerts}>{alertsEnabled ? 'Refresh notification permission' : 'Enable notifications'}</button></div>
    <nav className="main-tabs" aria-label="Tracker sections">
      <button className={activeTab==='dashboard'?'main-tab active':'main-tab'} onClick={()=>setActiveTab('dashboard')}>✦ Overview</button>
      <button className={activeTab==='farming'?'main-tab active':'main-tab'} onClick={()=>setActiveTab('farming')}>♧ Farming runs</button>
      <button className={activeTab==='birdhouse'?'main-tab active':'main-tab'} onClick={()=>setActiveTab('birdhouse')}>⌂ Birdhouse runs</button>
    </nav>
    {activeTab==='dashboard' && <section className="directory dashboard-panel">
      <div className="eyebrow gold">YOUR FARMING JOURNEY</div><h2>Farming overview</h2>
      <p className="directory-help">A live summary from activity already recorded in your tracker. No harvest forms or manual logging.</p>
      <div className="hiscore-panel">
        <div className="hiscore-heading"><div><div className="eyebrow gold">JAGEX OFFICIAL HISCORES</div><h3>OSRS account · Normal</h3></div><span className="hiscore-status">{hiscoreData?'Connected':'Not synced'}</span></div>
        <div className="hiscore-controls"><label htmlFor="hiscore-username">RuneScape display name</label><input id="hiscore-username" value={hiscoreUsername} onChange={e=>setHiscoreUsername(e.target.value)} onBlur={()=>{localStorage.setItem('gielinor-hiscore-username',hiscoreUsername.trim());}} placeholder="Enter your OSRS name"/><button className="primary" disabled={hiscoreLoading||!hiscoreUsername.trim()} onClick={refreshHiscores}>{hiscoreLoading?'Checking…':'↻ Refresh Hiscores'}</button></div>
        {hiscoreData&&<div className="hiscore-metrics"><div><span>Farming level</span><strong>{hiscoreData.farmingLevel}<small> / 99</small></strong></div><div><span>Farming XP</span><strong>{Number(hiscoreData.farmingXp).toLocaleString()}</strong></div><div><span>XP since last sync</span><strong>{hiscoreData.xpGained===null?'Awaiting next sync':'+'+Number(hiscoreData.xpGained).toLocaleString()}</strong></div></div>}
        {hiscoreError&&<p className="hiscore-error">{hiscoreError}</p>}
        <p className="directory-source">{hiscoreData?'Last checked '+new Date(hiscoreData.lastUpdated).toLocaleString()+' · Refreshes every 15 minutes while this app is open. Hiscores update after logout or world hop.':'Enter your display name and refresh to retrieve your Farming level and XP.'} This is a public Hiscores lookup; no Jagex password or account login is used.</p>
      </div>
      <section className="farming-progress-panel">
        <div className="progress-heading"><div><div className="eyebrow gold">YOUR NEXT MILESTONE</div><h3>Farming level {farmingGoal}</h3></div><label>Goal level<select value={farmingGoal} onChange={e=>setFarmingGoal(Number(e.target.value))}>{Array.from({length:98},(_,i)=>i+2).map(level=><option key={level} value={level}>{level}</option>)}</select></label></div>
        {hiscoreData ? <>
          <div className="next-level-card"><div><span className="eyebrow gold">NEXT LEVEL</span><strong>{currentFarmingLevel>=99?'Level 99 achieved':'Level '+(currentFarmingLevel+1)}</strong><small>{currentFarmingLevel>=99?'Maximum Farming level reached':xpToNextLevel.toLocaleString()+' XP remaining'}</small></div><div className="next-level-track"><div style={{width:nextLevelProgress+'%'}}/></div><span className="next-level-percent">{nextLevelProgress.toFixed(1)}% complete</span></div>
          <div className="goal-numbers"><strong>{currentFarmingLevel}<small> / {farmingGoal}</small></strong><span>{xpToGoal.toLocaleString()} XP to go</span></div>
          <div className="goal-track"><div style={{width:goalProgress+'%'}}/></div>
          <div className="goal-foot"><span>{currentFarmingXp.toLocaleString()} XP</span><span>{goalXp.toLocaleString()} XP goal</span></div>
          <div className="milestone-row">{[80,85,90,95,99].map(level=><div key={level} className={currentFarmingXp>=xpForLevel(level)?'milestone reached':'milestone'}><b>{level}</b><small>{currentFarmingXp>=xpForLevel(level)?'Reached':Math.max(0,xpForLevel(level)-currentFarmingXp).toLocaleString()+' XP'}</small></div>)}</div>
        </> : <p className="directory-help">Sync your Hiscores to see your Farming level goals and XP remaining.</p>}
      </section>
      <section className="farming-history-panel">
        <div className="eyebrow gold">FARMING XP HISTORY</div><h3>Your XP timeline</h3>
        <p className="directory-help">Daily XP progress is recorded whenever the Hiscores sync. Jagex updates its Hiscores after you log out or change worlds.</p>
        {recentXpHistory.length>0 ? <>
          <div className="xp-chart">{recentXpHistory.map(item=><div className="xp-day" key={item.date}><div className="xp-bar-wrap"><div className="xp-bar" style={{height:Math.max(4,(Number(item.gained)||0)/maxDailyXp*100)+'%'}}/></div><b>{Number(item.gained||0).toLocaleString()}</b><small>{new Date(item.date+'T12:00:00').toLocaleDateString([],{day:'numeric',month:'short'})}</small></div>)}</div>
          <div className="history-summary"><span>Latest recorded XP</span><b>{Number(recentXpHistory[recentXpHistory.length-1].xp).toLocaleString()}</b></div>
          <div className="history-summary"><span>XP gained on latest recorded day</span><b>+{Number(recentXpHistory[recentXpHistory.length-1].gained||0).toLocaleString()}</b></div>
        </> : <div className="history-empty">Your timeline will start building as your Hiscores sync each day. Your first sync establishes the starting point.</div>}
      </section>
      <div className="dashboard-stats">
        <div className="dashboard-stat"><span>Farming level</span><strong>{hiscoreData?.farmingLevel||accountProfile.farmingLevel||1}<small> / 99</small></strong></div>
        <div className="dashboard-stat"><span>Growing patches</span><strong>{plantedEntries.length}</strong></div>
        <div className="dashboard-stat"><span>Ready to check</span><strong>{readyPatchCount}</strong></div>
        <div className="dashboard-stat"><span>Runs started</span><strong>{startedRunCount}</strong></div>
        <div className="dashboard-stat"><span>Runs completed</span><strong>{completedRunCount}</strong></div>
        <div className="dashboard-stat"><span>Birdhouse timer</span><strong className="dashboard-timer">{birdhouseStartedAt?duration(Math.max(0,50*60000-(now-birdhouseStartedAt))):'—'}</strong></div>
      </div>
      <h3 className="dashboard-subtitle">Run breakdown</h3>
      <div className="dashboard-breakdown">{Object.entries(runLabels).map(([key,label])=><div key={key}><span>{label}</span><b>{runStats.completed?.[key]||0} completed <small>· {runStats.started?.[key]||0} started</small></b></div>)}</div>
      <h3 className="dashboard-subtitle">Patches needing attention</h3>
      {plantedEntries.length===0?<p className="directory-help">No active patch timers yet. Plant a crop in Farming Runs and it will appear here.</p>:<div className="dashboard-breakdown">{plantedEntries.sort((a,b)=>estimatedReadyAt(a[1].plantedAt,a[0].split('::')[0],a[1].crop)-estimatedReadyAt(b[1].plantedAt,b[0].split('::')[0],b[1].crop)).map(([id,entry])=>{const readyAt=estimatedReadyAt(entry.plantedAt,id.split('::')[0],entry.crop);return <div key={id}><span>{entry.location} · {entry.crop}</span><b>{readyAt<=now?'Ready to check':duration(readyAt-now)}</b></div>})}</div>}
      <p className="directory-source">Run totals start counting from this update onwards. A run is counted as completed when every enabled stop in its checklist is marked done. Farming XP and harvest quantities are not estimated yet because actual yields and crop outcomes vary.</p>
    </section>}
    {activeTab==='farming' && <>
    <section className="directory-launch"><div><div className="eyebrow">PATCH LIBRARY</div><h2>Choose a patch type</h2><p>Select a category, then tap each location as you plant there.</p></div></section>
    <details className="directory profile-panel">
      <summary className="profile-summary"><span><span className="eyebrow gold">YOUR ADVENTURER PROFILE</span><strong>Account progression</strong><small>Farming level and quest unlocks · saved on this device</small></span><span className="profile-chevron">⌄</span></summary>
      <div className="profile-content">
      <p className="directory-help">Set your Farming level and major unlocks. Your profile is saved on this device and helps identify which patches and routes you can access.</p>
      <div className="profile-level"><label htmlFor="farming-level">Farming level</label><input id="farming-level" type="number" min="1" max="99" value={accountProfile.farmingLevel??1} onChange={e=>setAccountProfile(old=>({...old,farmingLevel:e.target.value}))} onBlur={()=>setAccountProfile(old=>({...old,farmingLevel:Math.max(1,Math.min(99,Number(old.farmingLevel)||1))}))}/><span>/ 99</span></div>
      <div className="profile-unlocks">
        <label><input type="checkbox" checked={!!accountProfile.songOfTheElves} onChange={e=>setAccountProfile(o=>({...o,songOfTheElves:e.target.checked}))}/> Song of the Elves</label>
        <label><input type="checkbox" checked={!!accountProfile.myArmsBigAdventure} onChange={e=>setAccountProfile(o=>({...o,myArmsBigAdventure:e.target.checked}))}/> My Arm’s Big Adventure</label>
        <label><input type="checkbox" checked={!!accountProfile.makingFriendsWithMyArm} onChange={e=>setAccountProfile(o=>({...o,makingFriendsWithMyArm:e.target.checked}))}/> Making Friends with My Arm</label>
        <label><input type="checkbox" checked={!!accountProfile.eliteMorytaniaDiary} onChange={e=>setAccountProfile(o=>({...o,eliteMorytaniaDiary:e.target.checked}))}/> Elite Morytania Diary</label>
        <label><input type="checkbox" checked={!!accountProfile.varlamoreAccess} onChange={e=>setAccountProfile(o=>({...o,varlamoreAccess:e.target.checked}))}/> Varlamore access</label>
        <label><input type="checkbox" checked={!!accountProfile.priestInPeril} onChange={e=>setAccountProfile(o=>({...o,priestInPeril:e.target.checked}))}/> Priest in Peril</label>
        <label><input type="checkbox" checked={!!accountProfile.visitedKourend} onChange={e=>setAccountProfile(o=>({...o,visitedKourend:e.target.checked}))}/> Visited Great Kourend</label>
        <label><input type="checkbox" checked={!!accountProfile.greatBrainRobbery} onChange={e=>setAccountProfile(o=>({...o,greatBrainRobbery:e.target.checked}))}/> The Great Brain Robbery</label>
        <label><input type="checkbox" checked={!!accountProfile.mourningEndPartOne} onChange={e=>setAccountProfile(o=>({...o,mourningEndPartOne:e.target.checked}))}/> Started Mourning's End Part I</label>
        <label><input type="checkbox" checked={!!accountProfile.childrenOfTheSun} onChange={e=>setAccountProfile(o=>({...o,childrenOfTheSun:e.target.checked}))}/> Children of the Sun</label>
      </div>
      <label className="profile-filter"><input type="checkbox" checked={!!accountProfile.showLevelLocked} onChange={e=>setAccountProfile(o=>({...o,showLevelLocked:e.target.checked}))}/> Show only patches within my Farming level</label>
      </div>
    </details>
    <details className="directory prep-panel">
      <summary className="profile-summary"><span><span className="eyebrow gold">RUN PREPARATION</span><strong>What should I bring?</strong><small>Supply checklists for each run type</small></span><span className="profile-chevron">⌄</span></summary>
      <div className="profile-content">
      <p className="directory-help">Choose a run and tick off your supplies before you set out. Items stored with a Tool Leprechaun may not need to be carried.</p>
      <div className="prep-tabs">{['Herb','Tree','Fruit tree','Birdhouse'].map(t=><button className={prepType===t?'directory-category active':'directory-category'} key={t} onClick={()=>{setPrepType(t);setPrepChecked({});}}>{t}</button>)}</div>
      <div className="prep-checklist">{(prepType==='Herb'?['Herb seeds','Rake','Spade','Seed dibber','Compost or ultracompost','Magic secateurs','Teleport items for unlocked patches','Herb sack (optional)']:prepType==='Tree'||prepType==='Fruit tree'?['Tree or fruit tree saplings','Rake','Spade','Payment for gardeners or compost','Teleport items','Axe (for harvesting, if needed)']:['Four logs or finished birdhouses','Four clockworks','Chisel and hammer (if crafting birdhouses)','Seeds to fill birdhouses','Digsite pendant or Fossil Island teleport access']).map(item=><label key={item}><input type="checkbox" checked={!!prepChecked[prepType+'::'+item]} onChange={e=>setPrepChecked(o=>({...o,[prepType+'::'+item]:e.target.checked}))}/>{item}</label>)}</div>
      </div>
    </details>
    {directoryCategory==='Herb' && <details className="directory herb-route-panel">
      <summary className="profile-summary"><span><span className="eyebrow gold">HERB RUN COMPANION</span><strong>10-patch herb route</strong><small>Route checklist and teleport guidance</small></span><span className="profile-chevron">⌄</span></summary><div className="profile-content">
      <p className="directory-help">Start a run, switch off any patches you have not unlocked, then mark each patch as harvested as you visit it. Suggested teleports are shown for every stop.</p>
      <div className="herb-route-actions"><button className="primary" onClick={()=>{setHerbRouteDone({});setHerbRouteActive(true);startTrackedRun('herb');}}>▶ Start herb run</button><button className="outline" onClick={()=>{setHerbRouteDone({});setHerbRouteActive(false);}}>Reset checklist</button></div>
      <div className="herb-route-list">{HERB_ROUTE.map((stop,index)=>{const id='Herb::'+stop.place;const enabled=herbRouteEnabled[stop.place]!==false;const done=!!herbRouteDone[stop.place];return <div key={stop.place} className={done?'herb-route-stop done':'herb-route-stop'}>
        <label className="herb-route-enable"><input type="checkbox" checked={enabled} onChange={e=>setHerbRouteEnabled(old=>({...old,[stop.place]:e.target.checked}))}/></label>
        <span className="herb-route-number">{index+1}</span><div className="herb-route-copy"><b>{stop.place}</b><small>Teleport: {stop.teleport}</small></div>
        {herbRouteActive && enabled && <button className={done?'harvest':'plant-button'} onClick={()=>toggleTrackedStop('herb',stop.place,HERB_ROUTE,herbRouteDone,setHerbRouteDone,herbRouteEnabled)}>{done?'✓ Harvested':'Mark done'}</button>}
      </div>})}</div>
      {herbRouteActive && <p className="directory-help"><b>{HERB_ROUTE.filter(x=>herbRouteEnabled[x.place]!==false && !herbRouteDone[x.place]).length===0?'Herb run complete!': 'Next patch: '+(HERB_ROUTE.find(x=>herbRouteEnabled[x.place]!==false && !herbRouteDone[x.place])?.place || '—')}</b> · {HERB_ROUTE.filter(x=>herbRouteEnabled[x.place]!==false && herbRouteDone[x.place]).length} of {HERB_ROUTE.filter(x=>herbRouteEnabled[x.place]!==false).length} patches harvested</p>}
      </div>
    </details>}

    {directoryCategory==='Tree' && <details className="directory herb-route-panel">
      <summary className="profile-summary"><span><span className="eyebrow gold">TREE RUN COMPANION</span><strong>6-patch tree route</strong><small>Route checklist and teleport guidance</small></span><span className="profile-chevron">⌄</span></summary><div className="profile-content">
      <p className="directory-help">Start a run, switch off patches you have not unlocked, and mark each stop complete as you check your trees.</p>
      <div className="herb-route-actions"><button className="primary" onClick={()=>{setTreeRouteDone({});setTreeRouteActive(true);startTrackedRun('tree');}}>▶ Start tree run</button><button className="outline" onClick={()=>{setTreeRouteDone({});setTreeRouteActive(false);}}>Reset checklist</button></div>
      <div className="herb-route-list">{TREE_ROUTE.map((stop,index)=>{const enabled=treeRouteEnabled[stop.place]!==false;const done=!!treeRouteDone[stop.place];return <div key={stop.place} className={done?'herb-route-stop done':'herb-route-stop'}><label className="herb-route-enable"><input type="checkbox" checked={enabled} onChange={e=>setTreeRouteEnabled(old=>({...old,[stop.place]:e.target.checked}))}/></label><span className="herb-route-number">{index+1}</span><div className="herb-route-copy"><b>{stop.place}</b><small>Teleport: {stop.teleport}</small></div>{treeRouteActive&&enabled&&<button className={done?'harvest':'plant-button'} onClick={()=>toggleTrackedStop('tree',stop.place,TREE_ROUTE,treeRouteDone,setTreeRouteDone,treeRouteEnabled)}>{done?'✓ Checked':'Mark done'}</button>}</div>})}</div>
      {treeRouteActive&&<p className="directory-help"><b>{TREE_ROUTE.filter(x=>treeRouteEnabled[x.place]!==false&&!treeRouteDone[x.place]).length===0?'Tree run complete!':'Next stop: '+(TREE_ROUTE.find(x=>treeRouteEnabled[x.place]!==false&&!treeRouteDone[x.place])?.place||'—')}</b> · {TREE_ROUTE.filter(x=>treeRouteEnabled[x.place]!==false&&treeRouteDone[x.place]).length} of {TREE_ROUTE.filter(x=>treeRouteEnabled[x.place]!==false).length} patches checked</p>}
      </div>
    </details>}
    {directoryCategory==='Fruit tree' && <details className="directory herb-route-panel">
      <summary className="profile-summary"><span><span className="eyebrow gold">FRUIT TREE RUN COMPANION</span><strong>7-patch fruit tree route</strong><small>Route checklist and teleport guidance</small></span><span className="profile-chevron">⌄</span></summary><div className="profile-content">
      <p className="directory-help">Start a run, disable any patches you cannot access, and mark each stop complete as you check your fruit trees.</p>
      <div className="herb-route-actions"><button className="primary" onClick={()=>{setFruitRouteDone({});setFruitRouteActive(true);startTrackedRun('fruitTree');}}>▶ Start fruit tree run</button><button className="outline" onClick={()=>{setFruitRouteDone({});setFruitRouteActive(false);}}>Reset checklist</button></div>
      <div className="herb-route-list">{FRUIT_TREE_ROUTE.map((stop,index)=>{const enabled=fruitRouteEnabled[stop.place]!==false;const done=!!fruitRouteDone[stop.place];return <div key={stop.place} className={done?'herb-route-stop done':'herb-route-stop'}><label className="herb-route-enable"><input type="checkbox" checked={enabled} onChange={e=>setFruitRouteEnabled(old=>({...old,[stop.place]:e.target.checked}))}/></label><span className="herb-route-number">{index+1}</span><div className="herb-route-copy"><b>{stop.place}</b><small>Teleport: {stop.teleport}</small></div>{fruitRouteActive&&enabled&&<button className={done?'harvest':'plant-button'} onClick={()=>toggleTrackedStop('fruitTree',stop.place,FRUIT_TREE_ROUTE,fruitRouteDone,setFruitRouteDone,fruitRouteEnabled)}>{done?'✓ Checked':'Mark done'}</button>}</div>})}</div>
      {fruitRouteActive&&<p className="directory-help"><b>{FRUIT_TREE_ROUTE.filter(x=>fruitRouteEnabled[x.place]!==false&&!fruitRouteDone[x.place]).length===0?'Fruit tree run complete!':'Next stop: '+(FRUIT_TREE_ROUTE.find(x=>fruitRouteEnabled[x.place]!==false&&!fruitRouteDone[x.place])?.place||'—')}</b> · {FRUIT_TREE_ROUTE.filter(x=>fruitRouteEnabled[x.place]!==false&&fruitRouteDone[x.place]).length} of {FRUIT_TREE_ROUTE.filter(x=>fruitRouteEnabled[x.place]!==false).length} patches checked</p>}
      </div>
    </details>}
    <section className="directory"><div className="directory-category-list" aria-label="Choose a patch type">{PATCH_DIRECTORY.map(group=><button key={group.category} className={directoryCategory===group.category?'directory-category active':'directory-category'} onClick={()=>{setDirectoryCategory(group.category);setDirectorySearch('');}}>{group.category}</button>)}</div><input className="directory-search" value={directorySearch} onChange={e=>setDirectorySearch(e.target.value)} placeholder="Find a patch location…"/><p className="directory-help">Choose what you planted, then tap Plant to start its estimated growth timer. Timers save on this device.</p><div className="directory-grid">{PATCH_DIRECTORY.filter(group=>group.category===directoryCategory).flatMap(group=>group.locations.filter(([place,req])=>(!accountProfile.showLevelLocked || !/([0-9]+) Farming/.test(req) || Number(req.match(/([0-9]+) Farming/)[1])<=Number(accountProfile.farmingLevel||1)) && (place+' '+req).toLowerCase().includes(directorySearch.toLowerCase())).map(([place,req])=>{const id=group.category+'::'+place;const planted=plantedLocations[id];const lockReason=patchLock(group.category,place,req,accountProfile);const readyAt=planted && typeof planted==='object' ? estimatedReadyAt(planted.plantedAt,group.category,planted.crop) : 0;return <div key={id} className={lockReason?'directory-location locked':planted?'directory-location planted':'directory-location'}><span className="directory-check">{planted?'✓':'○'}</span><div className="directory-location-copy"><b>{place}</b>{req&&<small>{req}</small>}{lockReason ? <span className="patch-lock">🔒 {lockReason}</span> : planted && typeof planted==='object' ? <><span className={readyAt<=now?'patch-countdown ready':'patch-countdown'}>{readyAt<=now?'✓ Ready to harvest':duration(readyAt-now)}</span><small>{planted.crop} · planted {new Date(planted.plantedAt).toLocaleString([], {dateStyle:'short',timeStyle:'short'})}</small></> : <div className="plant-controls"><select aria-label={'Crop for '+place} value={selectedCrops[id] || selectedCrops[group.category] || CROP_OPTIONS[group.category]?.items[0] || 'Crop'} onChange={e=>setSelectedCrops(old=>({...old,[id]:e.target.value,[group.category]:e.target.value}))}>{(CROP_OPTIONS[group.category]?.items || ['Crop']).map(item=><option key={item}>{item}</option>)}</select><button className="plant-button" onClick={()=>{const crop=selectedCrops[id] || selectedCrops[group.category] || CROP_OPTIONS[group.category]?.items?.[0] || 'Crop';const plantedAt=Date.now();const timing=cropTiming(group.category,crop);const readyAt=estimatedReadyAt(plantedAt,group.category,crop);setPlantedLocations(old=>({...old,[id]:{location:place,crop,plantedAt,readyAt,cycle:timing.cycle,stages:timing.stages}}));}}>Plant</button></div>}</div>{planted && !lockReason && <button className="clear-plant" onClick={()=>setPlantedLocations(old=>{const next={...old};delete next[id];return next;})}>Clear</button>}</div>}))}</div><p className="directory-source">Timers follow OSRS growth ticks and are estimates. Disease, compost, Kronos effects and your personal tick offset can change when a crop is ready.</p></section>
    </>}
    {activeTab==='birdhouse' && <>
    <section className="birdhouse-panel">
      <div className="birdhouse-icon">♧</div>
      <div className="birdhouse-copy">
        <div className="eyebrow gold">HUNTER · FOSSIL ISLAND</div>
        <h2>Birdhouse run</h2>
        <p>Four traps · approximately 50 minutes to fill</p>
        <div className={birdhouseStartedAt && now-birdhouseStartedAt>=50*60000?'birdhouse-time ready': 'birdhouse-time'}>{birdhouseStartedAt ? duration(50*60000-(now-birdhouseStartedAt)) : '50:00'}</div>
        <small>{!birdhouseStartedAt?'Start the timer when you’ve baited your birdhouses.':now-birdhouseStartedAt>=50*60000?'Your birdhouses should be ready to check.':'Started '+new Date(birdhouseStartedAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</small>
      </div>
      <div className="birdhouse-actions">
        {!birdhouseStartedAt ? <button className="primary" onClick={()=>{setBirdhouseStartedAt(Date.now());setBirdhouseRouteDone({});setBirdhouseRouteActive(true);}}>▶ Start run</button> :
          <><button className="primary" onClick={()=>{setBirdhouseStartedAt(Date.now());setBirdhouseRouteDone({});setBirdhouseRouteActive(true);}}>↻ Start next run</button><button className="harvest" onClick={()=>setBirdhouseStartedAt(null)}>Clear timer</button></>}
      </div>
    </section>
    <section className="directory herb-route-panel birdhouse-route-panel">
      <div className="eyebrow gold">FOSSIL ISLAND ROUTE COMPANION</div><h2>4-stop birdhouse route</h2>
      <p className="directory-help">The recommended loop is Verdant Valley north, Verdant Valley south, Mushroom Meadow, then Tar Swamp. Tick off each trap as you empty it and place the next birdhouse.</p>
      <div className="herb-route-actions"><button className="primary" onClick={()=>{setBirdhouseRouteDone({});setBirdhouseRouteActive(true);startTrackedRun('birdhouse');}}>▶ Start checklist</button><button className="outline" onClick={()=>{setBirdhouseRouteDone({});setBirdhouseRouteActive(false);}}>Reset checklist</button></div>
      <div className="birdhouse-route-prep"><b>Getting there:</b> Use a Digsite pendant to reach Fossil Island, then the House on the Hill mushtree to Verdant Valley. Use the mushtree again to reach Mushroom Meadow for stop 3.</div>
      <div className="herb-route-list">{BIRDHOUSE_ROUTE.map((stop,index)=>{const done=!!birdhouseRouteDone[stop.place];return <div key={stop.place} className={done?'herb-route-stop done':'herb-route-stop'}><span className="herb-route-number">{index+1}</span><div className="herb-route-copy"><b>{stop.place}</b><small>{stop.detail}</small></div>{birdhouseRouteActive&&<button className={done?'harvest':'plant-button'} onClick={()=>toggleTrackedStop('birdhouse',stop.place,BIRDHOUSE_ROUTE,birdhouseRouteDone,setBirdhouseRouteDone)}>{done?'✓ Checked':'Mark done'}</button>}</div>})}</div>
      {birdhouseRouteActive&&<p className="directory-help"><b>{BIRDHOUSE_ROUTE.filter(x=>!birdhouseRouteDone[x.place]).length===0?'Birdhouse run complete!':'Next stop: '+(BIRDHOUSE_ROUTE.find(x=>!birdhouseRouteDone[x.place])?.place||'—')}</b> · {BIRDHOUSE_ROUTE.filter(x=>birdhouseRouteDone[x.place]).length} of 4 traps checked</p>}
      <p className="directory-source">Tip: Bring four logs or pre-made birdhouses, seeds, a hammer and chisel if crafting on the route. An extra clockwork lets you build the next birdhouse while running between traps. Bone Voyage and unlocked mushtree destinations are needed for this established loop.</p>
    </section>
    </>}
    <footer><span>✦ GIELINOR FARMING LEDGER</span><span>Saved automatically on this device · Export backups regularly</span></footer>
    {modal&&<div className="backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setModal(false)}}><form className="modal" onSubmit={add}><div className="modal-head"><div><div className="eyebrow gold">NEW ENTRY</div><h2>Plant a patch</h2></div><button type="button" className="x close" onClick={()=>setModal(false)}>×</button></div>
      <label>Patch location or nickname<input required value={form.name} onChange={e=>change('name',e.target.value)} placeholder="e.g. Catherby herb patch"/></label>
      <div className="form-row"><label>Patch type<select value={form.category} onChange={e=>change('category',e.target.value)}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></label><label>Crop planted<input required value={form.crop} onChange={e=>change('crop',e.target.value)} placeholder="e.g. Ranarr"/></label></div>
      <div className="form-row"><label>Growth cycle<select value={form.cycle} onChange={e=>change('cycle',e.target.value)}>{CYCLES.map(c=><option value={c} key={c}>{c} minutes</option>)}</select></label><label>Growth stages<input type="number" min="1" max="100" required value={form.stages} onChange={e=>change('stages',e.target.value)}/></label></div>
      <label>Planted at<input type="datetime-local" required value={form.plantedAt} onChange={e=>change('plantedAt',e.target.value)}/></label><label>Notes (optional)<input value={form.note} onChange={e=>change('note',e.target.value)} placeholder="Compost, protection, reminders…"/></label>
      <p className="hint">This is an estimate based on the cycle, stages and configured offset. Disease, curing, Kronos effects and other mechanics can change the actual result. Check in-game before relying on it.</p>
      <div className="modal-actions"><button type="button" className="outline" onClick={()=>setModal(false)}>Cancel</button><button className="primary" type="submit">Add to ledger</button></div>
    </form></div>}
  </main>;
}