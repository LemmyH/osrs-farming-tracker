import React, { useEffect, useMemo, useState } from 'react';

const CATEGORIES = ['Allotment','Flower','Herb','Hops','Bush','Tree','Fruit tree','Hardwood tree','Spirit tree','Cactus','Belladonna','Seaweed','Mushroom','Calquat','Celastrus','Crystal tree','Redwood','Anima','Hespori','Other'];
const CYCLES = [5,10,20,40,80,160,320,640];
const PATCH_DIRECTORY = [
  {type:'Allotment / Flower / Herb',places:['South of Falador','West of Port Phasmatys','North of Catherby','North of Ardougne','South-west Hosidius','Ortus Farm (Varlamore)'],req:'No special unlock for the standard patches'},
  {type:'Allotment / Flower',places:['Farming Guild','Prifddinas'],req:'Farming Guild: 45 Farming; Prifddinas: Song of the Elves'},
  {type:'Herb',places:['Troll Stronghold roof','Weiss','Farming Guild','Harmony Island'],req:'Troll Stronghold: My Arm’s Big Adventure; Weiss: Making Friends with My Arm and Fire of Nourishment; Farming Guild: 65 Farming; Harmony Island: Elite Morytania Diary'},
  {type:'Hops',places:['North of Lumbridge','North of McGrubor’s Wood','Yanille','Entrana','Aldarin'],req:'Some nearby teleports require diaries or quests; patch access varies by location'},
  {type:'Bush',places:['West of Champions’ Guild','Rimmington','South of Ardougne','South-west Etceteria','Farming Guild'],req:'Farming Guild: 45 Farming'},
  {type:'Tree',places:['West of Lumbridge Castle','Varrock Castle courtyard','Falador Park','Taverley','Gnome Stronghold','Farming Guild'],req:'Farming Guild: 65 Farming'},
  {type:'Fruit tree',places:['Tree Gnome Stronghold','East of Catherby','Tree Gnome Village maze','North of Brimhaven','Lletya','Farming Guild'],req:'Farming Guild: 85 Farming; Lletya: Song of the Elves'},
  {type:'Spirit tree',places:['South-east Etceteria','East of Port Sarim','North of Brimhaven','South-west Hosidius','Farming Guild'],req:'Planting limits: 83 Farming for one, 91 for two, 99 for unlimited; Farming Guild location: 85 Farming'},
  {type:'Seaweed',places:['Underwater, Fossil Island (2 patches)'],req:'23 Farming; Fossil Island access; underwater route requires 74 Agility shortcut or alternative boat route'},
  {type:'Grape',places:['Hosidius Vinery (12 patches)'],req:'36 Farming; Tithe Farm teleport requires entering the minigame area once'},
  {type:'Mushroom',places:['West of Canifis'],req:'53 Farming'},
  {type:'Belladonna',places:['Draynor Manor'],req:'63 Farming'},
  {type:'Hespori',places:['Farming Guild'],req:'65 Farming'},
  {type:'Anima',places:['Farming Guild'],req:'76 Farming'},
  {type:'Hardwood tree',places:['Fossil Island Mushroom Forest (3 patches)','Locus Oasis'],req:'35 Farming for teak / 55 for mahogany; Locus Oasis requires The Ribbiting Tale of a Lily Pad Labour Dispute'},
  {type:'Calquat',places:['North of Tai Bwo Wannai'],req:'72 Farming'},
  {type:'Crystal tree',places:['Prifddinas'],req:'74 Farming; Song of the Elves'},
  {type:'Celastrus',places:['Farming Guild'],req:'85 Farming'},
  {type:'Redwood',places:['Farming Guild'],req:'90 Farming'},
  {type:'Cactus',places:['Al Kharid','Farming Guild'],req:'55 Farming for cactus; 64 for potato cactus; Farming Guild location: 65 Farming'},
  {type:'Coral nursery',places:['Coral Nurseries (Elkhorn, Pillar and Umbral)'],req:'28 / 52 / 77 Farming by nursery; Troubled Tortugans required'},
  {type:'Activity',places:['Tithe Farm patches','Chambers of Xeric herb patch','Managing Miscellania herb / flax patches'],req:'Activity-specific access; some are not normal player-managed farming patches'},
  {type:'Quest patch',places:['Unferth’s patch — Burthorpe','Magic beans — Taverley','Kelda hops — Keldagrim','Elder cadantine — Lletya','Enriched snapdragon — White Knights’ Castle'],req:'Quest-specific: A Tail of Two Cats; Grim Tales; Forgettable Tale…; Song of the Elves; While Guthix Sleeps'}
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
  const [now,setNow] = useState(Date.now());
  const [filter,setFilter] = useState('All');
  const [activeTab,setActiveTab] = useState('farming');
  const [directoryOpen,setDirectoryOpen] = useState(false);
  const [directorySearch,setDirectorySearch] = useState('');
  const [modal,setModal] = useState(false);
  const [notificationPermission,setNotificationPermission] = useState(typeof Notification==='undefined' ? 'unsupported' : Notification.permission);
  const [alertsEnabled,setAlertsEnabled] = useState(localStorage.getItem('gielinor-alerts-enabled')==='true');
  const [form,setForm] = useState(freshForm);

  useEffect(() => { const id=setInterval(()=>setNow(Date.now()),1000); return ()=>clearInterval(id); },[]);
  useEffect(() => { localStorage.setItem(KEY,JSON.stringify({patches,offset,birdhouseStartedAt})); },[patches,offset,birdhouseStartedAt]);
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
    patches.forEach(p => {
      const at = readyAt(p,offset);
      if (at <= now) markSent('patch-'+p.id+'-'+at,'Farming patch ready',p.name+' ('+p.crop+') is ready to check.');
    });
    if (birdhouseStartedAt && now >= birdhouseStartedAt + 50*60000) markSent('birdhouse-'+birdhouseStartedAt,'Birdhouses ready','Your birdhouse run is ready to check.');
    localStorage.setItem('gielinor-alerts-sent',JSON.stringify(sent));
  },[now,patches,offset,birdhouseStartedAt,alertsEnabled,notificationPermission]);

  async function enableAlerts() {
    if (typeof Notification === 'undefined') { alert('This browser does not support notifications.'); return; }
    const permission = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
    setNotificationPermission(permission);
    setAlertsEnabled(permission === 'granted');
  }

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
    const blob=new Blob([JSON.stringify({patches,offset,birdhouseStartedAt},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob),a=document.createElement('a'); a.href=url; a.download='gielinor-farming-backup.json'; a.click(); URL.revokeObjectURL(url);
  }
  function restore(e) {
    const file=e.target.files?.[0]; if(!file)return;
    const reader=new FileReader();
    reader.onload=()=>{try{const v=JSON.parse(reader.result);if(Array.isArray(v.patches)){setPatches(v.patches);setOffset(Number(v.offset||0));setBirdhouseStartedAt(v.birdhouseStartedAt||null);}else alert('Invalid backup file.');}catch{alert('Could not read backup file.');}};
    reader.readAsText(file); e.target.value='';
  }

  return <main className="shell">
    <header className="topbar"><div className="sigil">✦</div><div><div className="eyebrow">THE GIELINOR FIELD JOURNAL</div><h1>Farming Ledger</h1></div><div className="grow"/><button className="outline" onClick={backup}>↧ Backup</button></header>
    <div className="alert-control"><span>{alertsEnabled && notificationPermission==='granted' ? '🔔 Alerts enabled' : '🔕 Notifications off'}</span><button className="outline" onClick={enableAlerts}>{alertsEnabled ? 'Refresh notification permission' : 'Enable notifications'}</button></div>
    <nav className="main-tabs" aria-label="Tracker sections">
      <button className={activeTab==='farming'?'main-tab active':'main-tab'} onClick={()=>setActiveTab('farming')}>♧ Farming runs</button>
      <button className={activeTab==='birdhouse'?'main-tab active':'main-tab'} onClick={()=>setActiveTab('birdhouse')}>⌂ Birdhouse runs</button>
    </nav>
    {activeTab==='farming' && <>
    <section className="hero"><div className="hero-copy"><div className="eyebrow gold">YOUR PATCHES, AT A GLANCE</div><h2>Keep your crops<br/><em>growing.</em></h2><p>Track each patch, keep an eye on its growth, and plan your next farming run.</p><button className="primary" onClick={()=>setModal(true)}>＋ Add a patch</button></div><div className="hero-art" aria-hidden="true"><div className="sun"/><span className="plant">♣</span><span className="plant second">♣</span><div className="soil"/></div></section>
    <section className="stats"><div className="stat"><span>▦</span><div><b>{patches.length}</b><small>Tracked patches</small></div></div><div className="stat"><span>✦</span><div><b>{ready}</b><small>Ready to check</small></div></div><div className="stat"><span>◷</span><div><b>{patches.length-ready}</b><small>Still growing</small></div></div></section>
    <section className="directory-launch"><div><div className="eyebrow">PATCH LIBRARY</div><h2>All known farming locations</h2><p>Browse the patch directory, including locked and quest-gated locations.</p></div><button className="primary small" onClick={()=>setDirectoryOpen(v=>!v)}>{directoryOpen?'Hide directory':'Browse patch directory'}</button></section>
    {directoryOpen && <section className="directory"><input className="directory-search" value={directorySearch} onChange={e=>setDirectorySearch(e.target.value)} placeholder="Search patch type or location…"/><div className="directory-grid">{PATCH_DIRECTORY.filter(group=>(group.type+' '+group.places.join(' ')+' '+group.req).toLowerCase().includes(directorySearch.toLowerCase())).map(group=><article className="directory-card" key={group.type}><div className="patch-top"><span className="tag">{group.type}</span><span className="requirement-tag">{/no special unlock/i.test(group.req)?'Standard':'Requirements'}</span></div><ul>{group.places.map(place=><li key={place}>{place}</li>)}</ul><p>{group.req}</p></article>)}</div><p className="directory-source">Directory based on the OSRS Wiki patch-location list. Requirements can differ by patch, crop and access route.</p></section>}
    <section className="section-head"><div><div className="eyebrow">PATCH REGISTER</div><h2>Your farming runs</h2></div><div className="actions"><label className="outline import">↑ Import<input type="file" accept="application/json" onChange={restore}/></label><button className="primary small" onClick={()=>setModal(true)}>＋ Add patch</button></div></section>
    <nav className="filters">{['All',...CATEGORIES].map(c=><button key={c} className={filter===c?'filter active':'filter'} onClick={()=>setFilter(c)}>{c}</button>)}</nav>
    {!shown.length ? <section className="empty"><div>♧</div><h3>{patches.length?'No patches in this category':'Your ledger is waiting'}</h3><p>{patches.length?'Try another category or add a patch.':'Add the first patch you plant. It will be saved on this device.'}</p><button className="primary" onClick={()=>setModal(true)}>＋ Add your first patch</button></section> :
    <section className="grid">{shown.map(p=>{const at=readyAt(p,offset),left=at-now,progress=Math.max(0,Math.min(100,100-left/(p.cycle*60000*p.stages)*100));return <article className="patch" key={p.id}><div className="patch-top"><span className="tag">{p.category}</span><button className="x" onClick={()=>setPatches(old=>old.filter(x=>x.id!==p.id))} aria-label="Remove patch">×</button></div><h3>{p.name}</h3><div className="crop">{p.crop}</div><div className="timer-label">{left<=0?'EXPECTED MATURE':'ESTIMATED TIME LEFT'}</div><div className={left<=0?'timer ready':'timer'}>{duration(left)}</div><div className="track"><div style={{width:progress+'%'}}/></div><div className="meta"><span>{p.cycle} min cycle · {p.stages} stages</span><span>{new Date(at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</span></div>{p.note&&<p className="note">{p.note}</p>}<button className="harvest" onClick={()=>setPatches(old=>old.filter(x=>x.id!==p.id))}>{left<=0?'✓ Mark harvested':'Clear patch'}</button></article>})}</section>}
    <section className="settings"><div><div className="eyebrow">GROWTH SETTINGS</div><h3>Growth tick offset</h3><p>Set the clock offset for your account to refine tick estimates. Crops advance on real-world growth ticks, not a simple countdown from planting.</p></div><label className="offset"><b>{offset} min</b><input type="range" min="-30" max="0" value={offset} onChange={e=>setOffset(Number(e.target.value))}/><small>0 min <span>30 min early</span></small></label></section>
    </>}
    {activeTab==='birdhouse' &&     <section className="birdhouse-panel">
      <div className="birdhouse-icon">♧</div>
      <div className="birdhouse-copy">
        <div className="eyebrow gold">HUNTER · FOSSIL ISLAND</div>
        <h2>Birdhouse run</h2>
        <p>Four traps · approximately 50 minutes to fill</p>
        <div className={birdhouseStartedAt && now-birdhouseStartedAt>=50*60000?'birdhouse-time ready': 'birdhouse-time'}>{birdhouseStartedAt ? duration(50*60000-(now-birdhouseStartedAt)) : '50:00'}</div>
        <small>{!birdhouseStartedAt?'Start the timer when you’ve baited your birdhouses.':now-birdhouseStartedAt>=50*60000?'Your birdhouses should be ready to check.':'Started '+new Date(birdhouseStartedAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</small>
      </div>
      <div className="birdhouse-actions">
        {!birdhouseStartedAt ? <button className="primary" onClick={()=>setBirdhouseStartedAt(Date.now())}>▶ Start run</button> :
          <><button className="primary" onClick={()=>setBirdhouseStartedAt(Date.now())}>↻ Start next run</button><button className="harvest" onClick={()=>setBirdhouseStartedAt(null)}>Clear timer</button></>}
      </div>
    </section>}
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