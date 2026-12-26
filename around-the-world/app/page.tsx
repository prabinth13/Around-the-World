'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getSupabase } from '@/lib/supabase';
import { Globe2, Volume2, VolumeX, Users, Trophy, Map, Compass, Sparkles, Settings, Send, ArrowLeft, Play, Crown, Coins, Gamepad2, Mountain, Waves, Flag, X, Check, Copy, MessageCircle, MapPin } from 'lucide-react';

type Destination = 'hub' | 'nepal' | 'thailand' | 'switzerland';
type Player = { id: string; name: string; x: number; y: number; avatar: string; color: string; coins: number; online?: boolean };
type GameKind = 'treasure' | 'surf' | 'kart';
const avatars = ['🧑🏻‍🚀','🧑🏽‍🎤','🧑🏿‍🎨','👩🏼‍🚀','🧑🏻‍🌾','👩🏽‍🎤','🧑🏾‍🍳','👨🏻‍🎨'];
const colors = ['#ffb86b','#8dd6c6','#a9a0ff','#ff91a4','#8db8ff','#f1d36d'];
const destinations = [
  { id:'nepal' as const, flag:'🇳🇵', name:'Himalayan Adventures', country:'Nepal', desc:'Follow prayer flags into the foothills and uncover village treasures.', game:'Mountain Treasure Hunt', kind:'treasure' as const, icon:Mountain, palette:'nepal' },
  { id:'thailand' as const, flag:'🇹🇭', name:'Tropical Paradise', country:'Thailand', desc:'Catch a wave, dodge the buoys and race the tropical tide.', game:'Surf & Race', kind:'surf' as const, icon:Waves, palette:'thai' },
  { id:'switzerland' as const, flag:'🇨🇭', name:'Alpine Racing', country:'Switzerland', desc:'Wind through alpine passes, collect boosts and chase the finish.', game:'Alpine Kart Sprint', kind:'kart' as const, icon:Flag, palette:'swiss' },
];
const randomCode = () => Math.random().toString(36).slice(2,8).toUpperCase();

export default function Home() {
  const [screen,setScreen] = useState<'welcome'|'avatar'|'world'|'game'>('welcome');
  const [name,setName] = useState('');
  const [avatar,setAvatar] = useState(avatars[0]);
  const [color,setColor] = useState(colors[0]);
  const [room,setRoom] = useState('');
  const [roomInput,setRoomInput] = useState('');
  const [players,setPlayers] = useState<Player[]>([]);
  const [pos,setPos] = useState({x:49,y:55});
  const [destination,setDestination] = useState<Destination>('hub');
  const [gameKind,setGameKind] = useState<GameKind>('treasure');
  const [coins,setCoins] = useState(0);
  const [score,setScore] = useState(0);
  const [sound,setSound] = useState(false);
  const [chat,setChat] = useState<string[]>(['Welcome, traveller! Find your friends and explore together.']);
  const [chatText,setChatText] = useState('');
  const [notice,setNotice] = useState('');
  const [ready,setReady] = useState(false);
  const [found,setFound] = useState<number[]>([]);
  const [gameTick,setGameTick] = useState(0);
  const [gameOver,setGameOver] = useState(false);
  const [muted,setMuted] = useState(false);
  const channelRef = useRef<any>(null);
  const playerId = useMemo(() => typeof window !== 'undefined' ? (sessionStorage.getItem('atw-player-id') || (()=>{const id=crypto.randomUUID();sessionStorage.setItem('atw-player-id',id);return id;})()) : 'local',[]);
  const supabase = useMemo(()=>getSupabase(),[]);
  const myPlayer: Player = {id:playerId,name:name||'Traveller',x:pos.x,y:pos.y,avatar,color,coins,online:true};
  const activeDestination = destinations.find(d=>d.id===destination);
  const multiplayer = !!supabase;

  const updateNotice = (message:string) => { setNotice(message); window.setTimeout(()=>setNotice(''),3200); };
  const enterWorld = async (roomCode:string) => {
    const code = roomCode || randomCode(); setRoom(code); setScreen('world'); setDestination('hub');
    if (!supabase) { setPlayers([myPlayer]); updateNotice('You are in your room. Add Supabase credentials to enable friends joining live.'); return; }
    const channel = supabase.channel(`world-${code}`,{config:{presence:{key:playerId},broadcast:{self:false}}});
    channelRef.current = channel;
    channel.on('presence',{event:'sync'},()=>{
      const state = channel.presenceState<Player>();
      const list = Object.values(state).flat().map((p:any)=>({...p,online:true}));
      setPlayers(list);
    });
    channel.on('broadcast',{event:'player-move'},({payload}:any)=>setPlayers(prev=>[...prev.filter(p=>p.id!==payload.id),payload]));
    channel.on('broadcast',{event:'chat'},({payload}:any)=>setChat(prev=>[...prev,payload].slice(-30)));
    channel.on('broadcast',{event:'travel'},({payload}:any)=>updateNotice(`${payload.name} travelled to ${payload.destination}.`));
    await channel.subscribe(async(status:string)=>{ if(status==='SUBSCRIBED'){await channel.track(myPlayer);setPlayers([myPlayer]);} });
  };
  useEffect(()=>{ return ()=>{ if(channelRef.current && supabase) supabase.removeChannel(channelRef.current); }; },[supabase]);
  useEffect(()=>{ if(!channelRef.current || !supabase || screen!=='world') return; const payload={...myPlayer}; channelRef.current.track(payload); channelRef.current.send({type:'broadcast',event:'player-move',payload}); },[pos,name,avatar,color,coins,screen]);
  const move = useCallback((dx:number,dy:number)=>setPos(p=>({x:Math.max(5,Math.min(95,p.x+dx)),y:Math.max(10,Math.min(88,p.y+dy))})),[]);
  useEffect(()=>{ if(screen!=='world') return; const handler=(e:KeyboardEvent)=>{const k=e.key.toLowerCase(); if(['arrowup','w'].includes(k)){e.preventDefault();move(0,-3);} if(['arrowdown','s'].includes(k)){e.preventDefault();move(0,3);} if(['arrowleft','a'].includes(k)){e.preventDefault();move(-3,0);} if(['arrowright','d'].includes(k)){e.preventDefault();move(3,0);}}; window.addEventListener('keydown',handler); return()=>window.removeEventListener('keydown',handler); },[screen,move]);
  const travel = (id:Destination) => {setDestination(id);setScreen('world');setReady(false); if(channelRef.current) channelRef.current.send({type:'broadcast',event:'travel',payload:{name,destination:id==='hub'?'the plaza':destinations.find(d=>d.id===id)?.country}});};
  const startGame = (kind:GameKind) => {setGameKind(kind);setScore(0);setFound([]);setGameTick(0);setGameOver(false);setScreen('game');};
  useEffect(()=>{ if(screen!=='game'||gameOver||gameKind==='treasure') return; const id=window.setInterval(()=>setGameTick(t=>{if(t>=24){setGameOver(true);return t;}return t+1;}),1000); return()=>window.clearInterval(id); },[screen,gameOver,gameKind]);
  const finishGame = (points:number) => {setScore(points);setGameOver(true);setCoins(c=>c+Math.max(5,Math.floor(points/2)));};
  const sendChat = () => {if(!chatText.trim())return;const line=`${name}: ${chatText.trim()}`;setChat(p=>[...p,line].slice(-30));channelRef.current?.send({type:'broadcast',event:'chat',payload:line});setChatText('');};
  const copyInvite = async()=>{try{await navigator.clipboard.writeText(`${window.location.origin}?room=${room}`);updateNotice('Invite link copied!');}catch{updateNotice(`Room code: ${room}`);}};
  useEffect(()=>{const params=new URLSearchParams(window.location.search);const code=params.get('room');if(code){setRoomInput(code.toUpperCase());setScreen('avatar');}},[]);

  return <main className="app-shell">
    <div className="grain" />
    {notice && <div className="toast"><Sparkles size={16}/>{notice}</div>}
    {screen==='welcome' && <section className="welcome-screen">
      <div className="sun-glow"/><div className="welcome-top"><span className="brand"><Globe2 size={20}/> AROUND THE WORLD</span><span className="tiny-pill">A little world for everyone</span></div>
      <div className="welcome-copy"><div className="eyebrow"><span/> YOUR NEXT ADVENTURE STARTS HERE</div><h1>Same world.<br/><em>Different corners.</em></h1><p>Meet your favourite people somewhere in between. Wander, discover and play your way around the world.</p>
        <div className="welcome-actions"><button className="primary-btn" onClick={()=>setScreen('avatar')}>Start exploring <span>↗</span></button><button className="ghost-btn" onClick={()=>setScreen('avatar')}>Join a friend's room</button></div>
        <div className="welcome-foot"><span><Users size={15}/> Made for friends, near and far</span><span>✦ 3 destinations to discover</span></div>
      </div>
      <div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="floating-label label-one">🇳🇵 Nepal</div><div className="floating-label label-two">🇹🇭 Thailand</div><div className="floating-label label-three">🇨🇭 Switzerland</div><div className="planet"><div className="planet-land land-a"/><div className="planet-land land-b"/><div className="planet-land land-c"/><div className="planet-cloud cloud-a"/><div className="planet-cloud cloud-b"/><div className="planet-star">✦</div></div><div className="tiny-plane">✈</div><div className="hero-avatar">🧑🏽‍🚀</div><div className="hero-avatar second">👩🏻‍🎨</div><div className="hero-avatar third">🧑🏼‍🌾</div></div>
      <div className="welcome-bottom"><span>EXPLORE TOGETHER · PLAY ANYWHERE</span><span>SCROLL LESS, ADVENTURE MORE ↗</span></div>
    </section>}

    {screen==='avatar' && <section className="setup-screen"><div className="setup-card"><button className="back-btn" onClick={()=>setScreen('welcome')}><ArrowLeft size={17}/> Back</button><div className="eyebrow"><span/> BEFORE WE SET OFF</div><h2>Who’s travelling<br/><em>today?</em></h2><p className="muted">Pick a look and choose the name your friends will see.</p><div className="avatar-stage"><div className="avatar-orbit"/><div className="avatar-preview" style={{background:color}}>{avatar}</div><span className="sparkle s1">✦</span><span className="sparkle s2">✧</span></div><label className="field-label">YOUR NICKNAME</label><input className="text-field" maxLength={18} value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Prabin"/><label className="field-label">CHOOSE YOUR TRAVELLER</label><div className="avatar-options">{avatars.map(a=><button key={a} className={`avatar-option ${avatar===a?'selected':''}`} onClick={()=>setAvatar(a)}>{a}</button>)}</div><label className="field-label">PICK A COLOUR</label><div className="color-options">{colors.map(c=><button key={c} aria-label="Choose avatar colour" className={`color-dot ${color===c?'selected':''}`} style={{background:c}} onClick={()=>setColor(c)}/>)}</div><div className="join-divider"><span/> OR JOIN A ROOM <span/></div><input className="text-field room-field" maxLength={6} value={roomInput} onChange={e=>setRoomInput(e.target.value.toUpperCase())} placeholder="ENTER 6-CHARACTER CODE"/><button className="primary-btn full" disabled={!name.trim()} onClick={()=>enterWorld(roomInput.trim()||'')}>{roomInput.trim()?'Join your friends':'Create my world'} <span>↗</span></button><p className="micro-note">No account needed. Your adventure starts as a guest.</p></div></section>}

    {screen==='world' && <section className="world-screen">
      <header className="game-header"><div className="brand"><Globe2 size={19}/> AROUND THE WORLD</div><div className="room-chip"><span className="live-dot"/> ROOM <b>{room}</b><button onClick={copyInvite} title="Copy invite"><Copy size={14}/></button></div><div className="header-right"><div className="coin-chip"><Coins size={16}/> {coins}</div><button className="icon-btn" onClick={()=>setSound(!sound)} title="Toggle sound">{sound?<Volume2 size={18}/>:<VolumeX size={18}/>}</button><div className="profile-mini"><span>{avatar}</span><b>{name}</b></div></div></header>
      <div className="world-layout"><aside className="left-rail"><div className="rail-title">YOUR JOURNEY</div><button className={`rail-link ${destination==='hub'?'active':''}`} onClick={()=>travel('hub')}><Map size={17}/> World plaza</button><div className="rail-title destinations-label">DESTINATIONS</div>{destinations.map(d=><button key={d.id} className={`rail-link ${destination===d.id?'active':''}`} onClick={()=>travel(d.id)}><span className="rail-flag">{d.flag}</span>{d.country}</button>)}<div className="rail-bottom"><div className="mini-achievement"><Trophy size={17}/><div><b>New explorer</b><small>Every journey counts</small></div></div><button className="rail-link" onClick={()=>updateNotice('Settings are coming in the next update.')}><Settings size={17}/> Settings</button></div></aside>
      <div className={`world-scene ${destination==='hub'?'hub-scene':destination==='nepal'?'nepal-scene':destination==='thailand'?'thai-scene':'swiss-scene'}`}>
        <div className="scene-sky"/><div className="scene-sun"/>
        {destination==='hub'? <><div className="distant-hills hill-one"/><div className="distant-hills hill-two"/><div className="plaza-path path-horizontal"/><div className="plaza-path path-vertical"/><div className="hub-tree tree-one">🌳</div><div className="hub-tree tree-two">🌲</div><div className="hub-tree tree-three">🌳</div><div className="hub-building map-building"><div>🌍</div><small>WORLD MAP</small></div><div className="hub-building notice-building" onClick={()=>updateNotice('Community board: Three new adventures await!')}><div>📌</div><small>NOTICE BOARD</small></div><div className="hub-building shop-building" onClick={()=>updateNotice('Rewards shop: New outfits arriving soon!')}><div>🎁</div><small>GIFT SHOP</small></div><div className="plaza-sign">THE MEETING PLACE</div></> : <><div className="destination-scenery">{destination==='nepal'?'🏔️　🏔️　🏔️':destination==='thailand'?'🌴　☀️　🌴':'🏔️　⛷️　🏔️'}</div><div className="destination-decor">{destination==='nepal'?'🏯　🏘️　🚩　🛕':destination==='thailand'?'⛵　🏖️　🐚　🌺':'🏡　🚞　🌲　🏔️'}</div><div className="destination-title"><span>{activeDestination?.flag} {activeDestination?.country}</span><h2>{activeDestination?.name}</h2><p>{activeDestination?.desc}</p></div><button className="game-gate" onClick={()=>startGame(activeDestination!.kind)}><span className="gate-icon">{destination==='nepal'?'🧭':destination==='thailand'?'🏄':'🏎️'}</span><span><b>{activeDestination?.game}</b><small>PLAY MINI-GAME ↗</small></span><span className="gate-arrow">→</span></button><button className="return-hub" onClick={()=>travel('hub')}>← Back to the plaza</button></>}
        {players.map((p,i)=><div key={p.id} className={`world-player ${p.id===playerId?'self-player':''}`} style={{left:`${p.id===playerId?pos.x:p.x}%`,top:`${p.id===playerId?pos.y:p.y}%`}}><div className="player-name">{p.name}{p.id===playerId?' (you)':''}</div><div className="player-avatar" style={{background:p.color||'#ffc98e'}}>{p.avatar||'🙂'}</div><div className="player-shadow"/></div>)}
        <div className="scene-controls"><span>MOVE</span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><span>or arrows</span></div>
      </div>
      <aside className="right-panel"><div className="panel-heading"><div><span className="eyebrow-small">YOUR CREW</span><h3>Travellers <span>{players.length}</span></h3></div><span className="online-indicator">● LIVE</span></div><div className="crew-list">{players.map(p=><div className="crew-person" key={p.id}><div className="crew-avatar" style={{background:p.color}}>{p.avatar}</div><div className="crew-info"><b>{p.name}</b><small>{p.id===playerId?'Exploring now':'In your world'}</small></div><span className="online-dot"/></div>)}{!multiplayer&&<div className="connect-hint">Add Supabase keys to invite friends into a live shared room.</div>}</div><div className="panel-separator"/><div className="panel-heading chat-heading"><div><span className="eyebrow-small">SAY HELLO</span><h3>Campfire chat</h3></div><MessageCircle size={17}/></div><div className="chat-messages">{chat.map((line,i)=><div className="chat-line" key={i}>{line}</div>)}</div><form className="chat-form" onSubmit={e=>{e.preventDefault();sendChat();}}><input value={chatText} onChange={e=>setChatText(e.target.value)} placeholder="Send a message..."/><button aria-label="Send message"><Send size={15}/></button></form><div className="panel-separator"/><div className="quick-stats"><div><Trophy size={16}/><b>0</b><small>Wins</small></div><div><Coins size={16}/><b>{coins}</b><small>Coins</small></div><div><MapPin size={16}/><b>{found.length}</b><small>Finds</small></div></div></aside></div>
      <nav className="mobile-nav"><button onClick={()=>travel('hub')}><Map size={18}/> Plaza</button>{destinations.map(d=><button key={d.id} onClick={()=>travel(d.id)}>{d.flag} {d.country}</button>)}</nav>
    </section>}

    {screen==='game' && <section className="mini-game-screen"><header className="game-header"><button className="back-btn light" onClick={()=>setScreen('world')}><ArrowLeft size={17}/> Leave game</button><div className="brand"><Globe2 size={19}/> AROUND THE WORLD</div><div className="coin-chip"><Coins size={16}/> {coins}</div></header><div className="mini-game-wrap"><div className="mini-game-top"><div><div className="eyebrow"><span/> {activeDestination?.flag} {activeDestination?.country.toUpperCase()}</div><h1>{activeDestination?.game}</h1><p>{gameKind==='treasure'?'Explore the village and tap every hidden treasure you can spot.':gameKind==='surf'?'Dodge the sea obstacles and collect as many shells as you can before time runs out.':'Steer through the alpine course, collect stars and beat the clock.'}</p></div><div className="game-score"><small>{gameKind==='treasure'?'TREASURES FOUND':'SCORE'}</small><b>{score}</b></div></div>
      {gameKind==='treasure' ? <div className="playfield treasure-field"><div className="treasure-mountain">🏔️</div><div className="treasure-village">🏘️　🛕　🏡</div><div className="prayer-flags">🚩　🚩　🚩</div>{['🪙','💎','🧿','🗝️','🏵️','📿'].map((item,i)=><button key={i} className={`hidden-treasure treasure-${i} ${found.includes(i)?'collected':''}`} onClick={()=>{if(!found.includes(i)){setFound(p=>[...p,i]);setScore(s=>s+10);setCoins(c=>c+2);}}}>{found.includes(i)?'✨':item}</button>)}<div className="treasure-instruction">✦ Look closely. Tap the hidden treasures!</div>{found.length===6&&<div className="game-complete"><Trophy size={30}/><h2>Village explorer!</h2><p>You found every hidden treasure.</p><button className="primary-btn" onClick={()=>finishGame(score)}>Collect rewards</button></div>}</div> : <div className={`playfield race-field ${gameKind==='surf'?'surf-field':'kart-field'}`}><div className="race-track"><div className="track-lines"/><div className="race-decor decor-left">{gameKind==='surf'?'🌴　🐚　🌴':'🌲　🏔️　🌲'}</div><div className="race-decor decor-right">{gameKind==='surf'?'🐠　🌊　🐠':'🏡　🌲　🏡'}</div><div className="finish-line">FINISH</div><div className="race-player" style={{left:`${Math.min(82,8+gameTick*3+score/10)}%`}}>{gameKind==='surf'?'🏄':'🏎️'}</div><div className="race-obstacle" style={{left:`${Math.max(15,80-gameTick*2)}%`}}>{gameKind==='surf'?'🪨':'🪵'}</div></div><div className="race-hud"><div><small>TIME</small><b>{Math.max(0,25-gameTick)}s</b></div><div><small>STARS</small><b>{score}</b></div><div><small>PROGRESS</small><b>{Math.min(100,gameTick*4)}%</b></div></div><div className="race-actions"><button onClick={()=>setScore(s=>s+5)}>⬆ Boost +5</button><button onClick={()=>setScore(s=>s+2)}>✦ Collect +2</button><button onClick={()=>finishGame(score)}>Finish race</button></div></div>}
      <div className="game-bottom"><span>✦ Play together. Cheer each other on.</span><button className="ghost-btn dark" onClick={()=>{setScreen('world');travel('hub');}}>Return to world</button></div>
    </div></section>}
  </main>;
}
