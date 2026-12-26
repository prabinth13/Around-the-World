'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { getSupabase } from '@/lib/supabase';
import { Globe2, Users, Copy, Volume2, VolumeX, Trophy, MapPin, MessageCircle, Send, Flag, Compass, Sparkles, ChevronRight, Gamepad2 } from 'lucide-react';

const DrivingWorld = dynamic(() => import('./DrivingWorld'), { ssr: false, loading: () => <div className="loading-world">Building your world…</div> });

type Player = { id: string; name: string; x: number; z: number; rotation: number; color: string; avatar: string; destination: string };
const colors = ['#ff9b54', '#63d5c6', '#a99bff', '#ff7897', '#75b9ff', '#f3cf62'];
const avatars = ['🧑🏻‍🚀','🧑🏽‍🎤','🧑🏿‍🎨','👩🏼‍🚀','🧑🏻‍🌾','👩🏽‍🎤','🧑🏾‍🍳','👨🏻‍🎨'];
const randomCode = () => Math.random().toString(36).slice(2, 8).toUpperCase();

export default function Home() {
  const [started, setStarted] = useState(false);
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState(avatars[0]);
  const [color, setColor] = useState(colors[0]);
  const [roomInput, setRoomInput] = useState('');
  const [room, setRoom] = useState('');
  const [players, setPlayers] = useState<Player[]>([]);
  const [position, setPosition] = useState({ x: 0, z: 0, rotation: 0 });
  const [destination, setDestination] = useState('WORLD PLAZA');
  const [notice, setNotice] = useState('');
  const [chat, setChat] = useState<string[]>(['Welcome to the plaza! Find your friends and cruise around.']);
  const [chatText, setChatText] = useState('');
  const [sound, setSound] = useState(false);
  const channelRef = useRef<any>(null);
  const playerId = useMemo(() => typeof window !== 'undefined' ? (sessionStorage.getItem('atw-3d-player') || (() => { const id = crypto.randomUUID(); sessionStorage.setItem('atw-3d-player', id); return id; })()) : 'local', []);
  const supabase = useMemo(() => getSupabase(), []);
  const myPlayer: Player = { id: playerId, name: name || 'Traveller', ...position, color, avatar, destination };

  const toast = (message: string) => { setNotice(message); window.setTimeout(() => setNotice(''), 3000); };

  const joinWorld = async (code?: string) => {
    const roomCode = (code || roomInput.trim() || randomCode()).toUpperCase();
    setRoom(roomCode); setStarted(true);
    if (!supabase) { setPlayers([{ ...myPlayer, name: name || 'You' }]); toast('You are cruising solo. Add Supabase keys to enable live friends.'); return; }
    const channel = supabase.channel(`atw-3d-${roomCode}`, { config: { presence: { key: playerId }, broadcast: { self: false } } });
    channelRef.current = channel;
    channel.on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState<Player>();
      setPlayers(Object.values(state).flat().map((p: any) => ({ ...p })));
    });
    channel.on('broadcast', { event: 'drive' }, ({ payload }: any) => setPlayers(prev => [...prev.filter(p => p.id !== payload.id), payload]));
    channel.on('broadcast', { event: 'chat' }, ({ payload }: any) => setChat(prev => [...prev, payload].slice(-35)));
    channel.on('broadcast', { event: 'destination' }, ({ payload }: any) => toast(`${payload.name} headed to ${payload.destination}.`));
    await channel.subscribe(async (status: string) => { if (status === 'SUBSCRIBED') await channel.track({ ...myPlayer, name: name || 'Traveller' }); });
  };

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('room');
    if (code) setRoomInput(code.toUpperCase());
    return () => { if (channelRef.current && supabase) supabase.removeChannel(channelRef.current); };
  }, [supabase]);

  const onMove = (next: { x: number; z: number; rotation: number }) => setPosition(next);
  useEffect(() => {
    if (!channelRef.current || !supabase || !started) return;
    const payload = { ...myPlayer, name: name || 'Traveller' };
    channelRef.current.track(payload);
    channelRef.current.send({ type: 'broadcast', event: 'drive', payload });
  }, [position, started, name, color, avatar, destination, supabase]);

  const travel = (place: string) => {
    setDestination(place);
    channelRef.current?.send({ type: 'broadcast', event: 'destination', payload: { name, destination: place } });
    toast(`Welcome to ${place.toLowerCase()}!`);
  };
  const sendChat = () => {
    if (!chatText.trim()) return;
    const line = `${name || 'Traveller'}: ${chatText.trim()}`;
    setChat(prev => [...prev, line].slice(-35));
    channelRef.current?.send({ type: 'broadcast', event: 'chat', payload: line });
    setChatText('');
  };
  const invite = async () => {
    try { await navigator.clipboard.writeText(`${window.location.origin}?room=${room}`); toast('Invite link copied!'); }
    catch { toast(`Share room code: ${room}`); }
  };

  if (!started) return <main className="start-screen">
    <div className="start-backdrop"><div className="backdrop-orb orb-a"/><div className="backdrop-orb orb-b"/><div className="backdrop-grid"/></div>
    <div className="start-top"><div className="brand"><Globe2 size={21}/> AROUND THE WORLD</div><span className="top-note"><span className="pulse-dot"/> YOUR FRIENDS ARE YOUR DESTINATION</span></div>
    <div className="start-content"><div className="hero-copy"><div className="eyebrow"><Sparkles size={14}/> THE WORLD IS YOUR PLAYGROUND</div><h1>Meet up.<br/><em>Ride out.</em></h1><p>A little 3D world for your favourite people. Cruise around, discover new places and race your friends.</p>
      <div className="feature-pills"><span>🏎️ Free-roam driving</span><span>🌍 Explore together</span><span>🎉 Friendly races</span></div>
      <div className="start-card"><label>YOUR PLAYER NAME</label><input value={name} maxLength={18} onChange={e => setName(e.target.value)} placeholder="Choose a nickname"/><label>CHOOSE YOUR DRIVER</label><div className="avatar-row">{avatars.map(a => <button key={a} className={avatar === a ? 'avatar-choice chosen' : 'avatar-choice'} onClick={() => setAvatar(a)}>{a}</button>)}</div><div className="swatches">{colors.map(c => <button key={c} aria-label="Choose kart colour" className={color === c ? 'swatch active' : 'swatch'} style={{ background: c }} onClick={() => setColor(c)}/>)}</div><label>JOIN A FRIEND'S ROOM <small>OPTIONAL</small></label><input value={roomInput} maxLength={6} onChange={e => setRoomInput(e.target.value.toUpperCase())} placeholder="6-character room code"/><button className="start-button" disabled={!name.trim()} onClick={() => joinWorld()}>{roomInput.trim() ? 'JOIN THE WORLD' : 'ENTER THE WORLD'} <ChevronRight size={18}/></button><div className="no-account">No account needed · Just pick a name and play</div></div>
    </div><div className="hero-preview"><div className="preview-glow"/><div className="preview-ring ring-one"/><div className="preview-ring ring-two"/><div className="preview-kart">🏎️</div><div className="preview-flag flag-nepal">🇳🇵 <b>NEPAL</b></div><div className="preview-flag flag-thai">🇹🇭 <b>THAILAND</b></div><div className="preview-flag flag-swiss">🇨🇭 <b>SWITZERLAND</b></div><div className="preview-friend friend-one">👩🏽‍🚀</div><div className="preview-friend friend-two">🧑🏻‍🎨</div><div className="preview-friend friend-three">🧑🏿‍🚀</div><div className="preview-caption"><span className="pulse-dot"/> A WORLD FULL OF FRIENDS</div></div></div>
    <footer className="start-footer"><span>AROUND THE WORLD © 2026</span><span>MADE FOR THE JOY OF PLAYING TOGETHER</span></footer>
  </main>;

  return <main className="game-shell">
    <div className="game-canvas"><DrivingWorld name={name || 'Traveller'} color={color} avatar={avatar} destination={destination} remotePlayers={players.filter(p => p.id !== playerId)} onMove={onMove} onNotice={toast}/></div>
    <header className="hud-top"><div className="hud-brand"><Globe2 size={18}/> <b>AROUND THE WORLD</b></div><div className="hud-room"><span className="pulse-dot"/> ROOM <b>{room}</b><button onClick={invite}><Copy size={14}/> INVITE</button></div><div className="hud-right"><span className="online-count"><Users size={15}/> {players.length || 1} HERE</span><button className="hud-icon" onClick={() => setSound(!sound)}>{sound ? <Volume2 size={17}/> : <VolumeX size={17}/>}</button><div className="hud-avatar">{avatar}</div></div></header>
    <div className="location-tag"><MapPin size={14}/> {destination}</div>
    <div className="left-hud"><div className="hud-label">EXPLORE THE WORLD</div><button onClick={() => travel('WORLD PLAZA')} className={destination === 'WORLD PLAZA' ? 'place-button active' : 'place-button'}>🌎 <span>World plaza</span></button><button onClick={() => travel('HIMALAYAN HIDEOUT')} className={destination === 'HIMALAYAN HIDEOUT' ? 'place-button active' : 'place-button'}>🇳🇵 <span>Himalayan hideout</span></button><button onClick={() => travel('TROPICAL BEACH')} className={destination === 'TROPICAL BEACH' ? 'place-button active' : 'place-button'}>🇹🇭 <span>Tropical beach</span></button><button onClick={() => travel('ALPINE VILLAGE')} className={destination === 'ALPINE VILLAGE' ? 'place-button active' : 'place-button'}>🇨🇭 <span>Alpine village</span></button><div className="friends-card"><div className="friends-title"><Users size={14}/> YOUR CREW <b>{players.length || 1}</b></div>{(players.length ? players : [{ ...myPlayer, name: name || 'You' }]).slice(0,5).map(p => <div className="friend-line" key={p.id}><span className="friend-avatar" style={{ background: p.color }}>{p.avatar}</span><span>{p.name}</span><i/></div>)}{!supabase && <small className="backend-note">Connect Supabase to invite friends into a live room.</small>}</div></div>
    <div className="right-hud"><div className="social-card"><div className="social-title"><MessageCircle size={14}/> PIT LANE CHAT</div><div className="chat-lines">{chat.slice(-5).map((line, i) => <div key={i}>{line}</div>)}</div><form onSubmit={e => { e.preventDefault(); sendChat(); }}><input value={chatText} onChange={e => setChatText(e.target.value)} placeholder="Say something…"/><button aria-label="Send"><Send size={14}/></button></form></div><div className="tip-card"><Gamepad2 size={16}/><span><b>DRIVE AROUND</b><small>WASD / arrow keys · Space to drift</small></span></div></div>
    <div className="bottom-hud"><div className="speedometer"><div className="speed-number">{Math.round(Math.min(99, Math.abs(position.x) * 2 + Math.abs(position.z) * 2 + 22))}</div><div><b>KM/H</b><small>CRUISE SPEED</small></div></div><div className="bottom-center"><span>✦ FIND YOUR FRIENDS</span><span>✦ EXPLORE</span><span>✦ HAVE FUN</span></div><button className="leave-button" onClick={() => { channelRef.current && supabase?.removeChannel(channelRef.current); channelRef.current = null; setStarted(false); }}>LEAVE WORLD</button></div>
    <div className="mobile-controls"><button onPointerDown={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }))} onPointerUp={() => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowUp' }))} onPointerLeave={() => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowUp' }))}>▲</button><div><button onPointerDown={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }))} onPointerUp={() => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowLeft' }))} onPointerLeave={() => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowLeft' }))}>◀</button><button onPointerDown={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }))} onPointerUp={() => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowDown' }))} onPointerLeave={() => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowDown' }))}>▼</button><button onPointerDown={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))} onPointerUp={() => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowRight' }))} onPointerLeave={() => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowRight' }))}>▶</button></div></div>
    {notice && <div className="game-toast"><Sparkles size={15}/> {notice}</div>}
  </main>;
}
