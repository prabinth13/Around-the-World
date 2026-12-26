'use client';

import { useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';

type Remote = { id: string; name: string; x: number; z: number; rotation: number; color: string; avatar: string };
type Props = { name: string; color: string; avatar: string; destination: string; remotePlayers: Remote[]; onMove: (p: { x: number; z: number; rotation: number }) => void; onNotice: (s: string) => void };

function Tree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return <group position={position} scale={scale}><mesh position={[0, .65, 0]} castShadow><cylinderGeometry args={[.13, .2, 1.3, 7]}/><meshStandardMaterial color="#80553b"/></mesh><mesh position={[0, 1.65, 0]} castShadow><coneGeometry args={[.85, 1.8, 8]}/><meshStandardMaterial color="#258b62" roughness={.9}/></mesh><mesh position={[0, 2.2, 0]} castShadow><coneGeometry args={[.58, 1.35, 8]}/><meshStandardMaterial color="#36a879" roughness={.9}/></mesh></group>;
}

function Kart({ position, rotation, color, remote = false, label }: { position: [number, number, number]; rotation: number; color: string; remote?: boolean; label?: string }) {
  const wheels = useRef<THREE.Group>(null);
  useFrame((_, delta) => { if (wheels.current) wheels.current.rotation.x -= delta * (remote ? 2 : 5); });
  return <group position={position} rotation={[0, rotation, 0]}>
    {label && <Text position={[0, 2.05, 0]} fontSize={.32} color="#ffffff" outlineWidth={.035} outlineColor="#173047" anchorX="center" anchorY="middle">{label}</Text>}
    <mesh position={[0, .43, 0]} castShadow><boxGeometry args={[1.25, .34, 2.05]}/><meshStandardMaterial color={color} metalness={.18} roughness={.32}/></mesh>
    <mesh position={[0, .72, -.18]} castShadow><boxGeometry args={[.85, .62, .88]}/><meshStandardMaterial color="#24334c" metalness={.2} roughness={.3}/></mesh>
    <mesh position={[0, 1.04, -.18]} castShadow><sphereGeometry args={[.3, 16, 12]}/><meshStandardMaterial color="#ffd4ad"/></mesh>
    <mesh position={[0, 1.34, -.18]} castShadow><sphereGeometry args={[.36, 16, 12]}/><meshStandardMaterial color="#f8d35d"/></mesh>
    <mesh position={[0, .67, .78]} castShadow><boxGeometry args={[.88, .16, .16]}/><meshStandardMaterial color="#e8edf5"/></mesh>
    <group ref={wheels}>{[-.68,.68].map(x => [-.65,.68].map(z => <mesh key={`${x}-${z}`} position={[x,.27,z]} rotation={[0,0,Math.PI/2]} castShadow><cylinderGeometry args={[.27,.27,.19,16]}/><meshStandardMaterial color="#20232b" roughness={.9}/></mesh>))}</group>
    <mesh position={[-.42,.55,1.04]}><boxGeometry args={[.16,.12,.08]}/><meshStandardMaterial color="#fff1b8" emissive="#ffcb67" emissiveIntensity={1.5}/></mesh><mesh position={[.42,.55,1.04]}><boxGeometry args={[.16,.12,.08]}/><meshStandardMaterial color="#fff1b8" emissive="#ffcb67" emissiveIntensity={1.5}/></mesh>
  </group>;
}

function Portal({ position, color, label, icon }: { position: [number, number, number]; color: string; label: string; icon: string }) {
  const ring = useRef<THREE.Mesh>(null);
  useFrame((state) => { if (ring.current) { ring.current.rotation.y = Math.sin(state.clock.elapsedTime * .7) * .16; ring.current.position.y = 2.1 + Math.sin(state.clock.elapsedTime * 2) * .12; } });
  return <group position={position}><Text position={[0,4.05,.1]} fontSize={.36} color="#ffffff" outlineWidth={.045} outlineColor="#173047" anchorX="center" anchorY="middle">{label}</Text><mesh position={[0,1.1,0]}><cylinderGeometry args={[1.05,1.05,.22,32]}/><meshStandardMaterial color={color} metalness={.5} roughness={.25}/></mesh><mesh ref={ring} position={[0,2.1,0]}><torusGeometry args={[1.05,.12,12,40]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.5} metalness={.35}/></mesh><mesh position={[0,2.05,.05]}><circleGeometry args={[.83,32]}/><meshBasicMaterial color={color} transparent opacity={.22} side={THREE.DoubleSide}/></mesh><mesh position={[0,3.55,0]}><boxGeometry args={[2.1,.52,.18]}/><meshStandardMaterial color="#172b43"/></mesh><mesh position={[0,3.56,.11]}><planeGeometry args={[1.9,.36]}/><meshBasicMaterial color="#ffffff"/></mesh><group position={[0,2.0,.25]}><mesh><sphereGeometry args={[.34,16,16]}/><meshBasicMaterial color="#ffffff"/></mesh></group><mesh position={[0,4.05,0]}><sphereGeometry args={[.18,12,12]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={2}/></mesh><mesh position={[0,3.56,.13]}><boxGeometry args={[.01,.01,.01]}/><meshBasicMaterial color="#fff"/></mesh></group>;
}

function WorldScene({ name, color, destination, remotePlayers, onMove }: Props) {
  const car = useRef<THREE.Group>(null);
  const velocity = useRef(0);
  const steering = useRef(0);
  const keys = useRef<Record<string, boolean>>({});
  const position = useRef(new THREE.Vector3(0, 0, 5));
  const rotation = useRef(0);
  const broadcastTimer = useRef(0);
  const cameraTarget = useRef(new THREE.Vector3());

  useEffect(() => {
    const spawns: Record<string, [number, number, number]> = { 'WORLD PLAZA': [0, 0, 5], 'HIMALAYAN HIDEOUT': [-23, 0, 9], 'TROPICAL BEACH': [23, 0, 9], 'ALPINE VILLAGE': [0, 0, -26] };
    const spawn = spawns[destination] || [0, 0, 5];
    position.current.set(spawn[0], spawn[1], spawn[2]);
    rotation.current = 0;
    velocity.current = 0;
  }, [destination]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); if (['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d',' '].includes(k)) e.preventDefault(); keys.current[k] = true; };
    const up = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, .04);
    const forward = keys.current.w || keys.current.arrowup;
    const reverse = keys.current.s || keys.current.arrowdown;
    const left = keys.current.a || keys.current.arrowleft;
    const right = keys.current.d || keys.current.arrowright;
    const drift = keys.current[' '];
    if (forward) velocity.current = Math.min(19, velocity.current + 12 * dt);
    else if (reverse) velocity.current = Math.max(-7, velocity.current - 15 * dt);
    else velocity.current *= Math.pow(.91, dt * 60);
    const steerTarget = (left ? 1 : 0) - (right ? 1 : 0);
    steering.current = THREE.MathUtils.damp(steering.current, steerTarget, 8, dt);
    const speedFactor = Math.min(1, Math.abs(velocity.current) / 4);
    rotation.current += steering.current * (drift ? 2.5 : 1.65) * speedFactor * dt * (velocity.current >= 0 ? 1 : -1);
    position.current.x += Math.sin(rotation.current) * velocity.current * dt;
    position.current.z += Math.cos(rotation.current) * velocity.current * dt;
    position.current.x = THREE.MathUtils.clamp(position.current.x, -48, 48);
    position.current.z = THREE.MathUtils.clamp(position.current.z, -48, 48);
    if (car.current) { car.current.position.copy(position.current); car.current.rotation.y = rotation.current; car.current.rotation.z = -steering.current * speedFactor * .12; }
    if (wheels.current) wheels.current.rotation.x -= velocity.current * dt * 1.8;
    const behind = new THREE.Vector3(-Math.sin(rotation.current) * 9, 5.5, -Math.cos(rotation.current) * 9);
    const desired = position.current.clone().add(behind);
    state.camera.position.lerp(desired, 1 - Math.pow(.001, dt));
    cameraTarget.current.set(position.current.x, 1, position.current.z);
    state.camera.lookAt(cameraTarget.current);
    broadcastTimer.current += dt;
    if (broadcastTimer.current > .12) { broadcastTimer.current = 0; onMove({ x: Number(position.current.x.toFixed(2)), z: Number(position.current.z.toFixed(2)), rotation: Number(rotation.current.toFixed(2)) }); }
  });

  const trees: [number,number,number][] = [[-20,-20,0],[-25,-8,0],[-22,12,0],[-18,25,0],[22,-22,0],[28,-8,0],[23,16,0],[18,28,0],[-38,0,0],[38,4,0],[-8,-32,0],[10,-34,0]];
  return <>
    <color attach="background" args={['#9bd9ed']}/><fog attach="fog" args={['#9bd9ed', 38, 105]}/>
    <ambientLight intensity={1.05}/><hemisphereLight args={['#d9f4ff','#5b805d',1.25]}/><directionalLight position={[-15,25,12]} intensity={2.1} castShadow shadow-mapSize={[2048,2048]} shadow-camera-left={-55} shadow-camera-right={55} shadow-camera-top={55} shadow-camera-bottom={-55}/>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.18,0]} receiveShadow><planeGeometry args={[180,180]}/><meshStandardMaterial color="#58b879" roughness={1}/></mesh>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.1,0]}><ringGeometry args={[9.2,14.5,96]}/><meshStandardMaterial color="#52616d" roughness={.95}/></mesh>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.08,0]}><ringGeometry args={[9.0,9.3,96]}/><meshStandardMaterial color="#f5e7b5"/></mesh>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.07,0]}><ringGeometry args={[14.4,14.8,96]}/><meshStandardMaterial color="#f5e7b5"/></mesh>
    <mesh position={[0,.05,0]}><cylinderGeometry args={[8.8,8.8,.2,64]}/><meshStandardMaterial color="#e7c98b"/></mesh>
    <mesh position={[0,.16,0]}><cylinderGeometry args={[3.1,3.1,.18,48]}/><meshStandardMaterial color="#b7dce7" metalness={.25} roughness={.2}/></mesh>
    <mesh position={[0,1.1,0]}><cylinderGeometry args={[.75,.95,2,12]}/><meshStandardMaterial color="#f5d37a"/></mesh><mesh position={[0,2.35,0]}><sphereGeometry args={[.85,20,16]}/><meshStandardMaterial color="#ffdf91"/></mesh>
    <mesh position={[0,3.4,0]}><torusGeometry args={[1.2,.12,10,32]}/><meshStandardMaterial color="#fff0bf" emissive="#fff0bf" emissiveIntensity={.4}/></mesh>
    {trees.map((p,i)=><Tree key={i} position={[p[0],0,p[1]]} scale={.85+(i%3)*.2}/>)}
    {[-42,-30,-17,0,18,31,43].map((x,i)=><group key={`peak-${i}`} position={[x,-1,-48-(i%2)*8]}><mesh position={[0,9,0]} castShadow><coneGeometry args={[8+(i%3)*2,19+(i%2)*5,7]}/><meshStandardMaterial color={i%2?'#7c9ca4':'#829fa5'} roughness={1}/></mesh><mesh position={[0,16,0]}><coneGeometry args={[3.2,7,7]}/><meshStandardMaterial color="#edf6f2" roughness={1}/></mesh></group>)}
    <group position={[-18,0,-4]}><mesh position={[0,1.5,0]} castShadow><boxGeometry args={[5,3.2,4]}/><meshStandardMaterial color="#f3d4a0"/></mesh><mesh position={[0,3.5,0]} rotation={[0,Math.PI/4,0]} castShadow><coneGeometry args={[3.8,2,4]}/><meshStandardMaterial color="#d96f52"/></mesh><mesh position={[0,1.2,2.05]}><boxGeometry args={[1.1,2.2,.12]}/><meshStandardMaterial color="#754a3b"/></mesh></group>
    <group position={[19,0,-15]}><mesh position={[0,2.1,0]} castShadow><boxGeometry args={[6,4.2,5]}/><meshStandardMaterial color="#fff0d4"/></mesh><mesh position={[0,4.5,0]} rotation={[0,Math.PI/4,0]} castShadow><coneGeometry args={[4.6,2.1,4]}/><meshStandardMaterial color="#bb5b48"/></mesh><mesh position={[0,1.2,2.56]}><boxGeometry args={[1.2,2.4,.12]}/><meshStandardMaterial color="#754a3b"/></mesh></group>
    <Portal position={[-23,0,15]} color="#f4a64c" label="NEPAL" icon="🇳🇵"/><Portal position={[23,0,15]} color="#3fc9bd" label="THAILAND" icon="🇹🇭"/><Portal position={[0,0,-31]} color="#8a9cff" label="SWITZERLAND" icon="🇨🇭"/>
    {remotePlayers.map(p=><Kart key={p.id} position={[p.x,.02,p.z]} rotation={p.rotation} color={p.color} remote label={p.name}/>)}
    <group ref={car}><Kart position={[0,0,0]} rotation={0} color={color} label={name}/></group>
  </>;
}

export default function DrivingWorld(props: Props) {
  return <Canvas shadows dpr={[1,1.7]} camera={{ position: [0, 7, 14], fov: 58 }} gl={{ antialias: true, powerPreference: 'high-performance' }}>
    <WorldScene {...props}/>
  </Canvas>;
}
