import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Billboard, Float, Html, PointerLockControls, Sparkles, Stars, Text } from "@react-three/drei";
import * as THREE from "three";
import { AnimatePresence, motion } from "framer-motion";
import { Activity, Crosshair, Radio, Shield, Volume2, VolumeX, RotateCcw, ArrowUpRight, Scan, ChevronRight } from "lucide-react";

type Objective = { title: string; detail: string; x: number; z: number; color: string; };
const objectives: Objective[] = [
  { title: "FIELD BEACON", detail: "Recover the first signal from the forward marker.", x: -5, z: -12, color: "#d5e0c1" },
  { title: "BLACKBOX SITE", detail: "Search the wreckage for the missing transmission log.", x: 5, z: -24, color: "#e0b982" },
  { title: "RELAY TOWER", detail: "Restore the relay and identify the source of the signal.", x: -3, z: -37, color: "#b9d5c4" }
];

function Ruin({ position, rotation = 0, scale = 1 }: { position: [number, number, number]; rotation?: number; scale?: number }) {
  return <group position={position} rotation={[0, rotation, 0]} scale={scale}>
    <mesh position={[0, 1.1, 0]} castShadow><boxGeometry args={[2.4, 2.2, 1.5]} /><meshStandardMaterial color="#252b27" roughness={0.95} /></mesh>
    <mesh position={[0.1, 2.25, 0]} rotation={[0, 0, 0.08]} castShadow><boxGeometry args={[2.7, 0.18, 1.8]} /><meshStandardMaterial color="#41483d" roughness={1} /></mesh>
    <mesh position={[-0.65, 1.15, 0.77]}><boxGeometry args={[0.55, 1.05, 0.04]} /><meshBasicMaterial color="#111914" /></mesh>
    <mesh position={[0.85, 0.45, -0.77]} rotation={[0.4, 0.2, 0.6]}><boxGeometry args={[1.4, 0.18, 0.18]} /><meshStandardMaterial color="#55594b" /></mesh>
  </group>;
}

function ObjectiveMarker({ item, active, done, onReach }: { item: Objective; active: boolean; done: boolean; onReach: () => void }) {
  const ring = useRef<THREE.Mesh>(null);
  useFrame((state, delta) => { if (ring.current) ring.current.rotation.y += delta * 0.6; });
  return <group position={[item.x, 0, item.z]}>
    <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.3, 1.48, 64]} /><meshBasicMaterial color={done ? "#788b70" : item.color} transparent opacity={done ? 0.18 : 0.65} /></mesh>
    {!done && <Float speed={1.4} floatIntensity={0.25}><group position={[0, 1.35, 0]}>
      <mesh ref={ring}><torusGeometry args={[0.62, 0.035, 12, 48]} /><meshBasicMaterial color={item.color} /></mesh>
      <mesh><octahedronGeometry args={[0.24, 0]} /><meshStandardMaterial color={item.color} emissive={item.color} emissiveIntensity={2.2} /></mesh>
      <pointLight color={item.color} intensity={2.5} distance={7} />
      <Billboard position={[0, 1.15, 0]}><Text fontSize={0.22} color="#e6e9dc" outlineWidth={0.025} outlineColor="#101510">{item.title}</Text></Billboard>
    </group></Float>}
    {active && !done && <Html position={[0, 2.8, 0]} center distanceFactor={12}><div className="world-prompt">OBJECTIVE NEARBY</div></Html>}
    {done && <mesh position={[0, 0.15, 0]}><cylinderGeometry args={[0.45, 0.6, 0.25, 8]} /><meshStandardMaterial color="#788b70" /></mesh>}
  </group>;
}

function Battlefield({ stage, completed, onNear }: { stage: number; completed: number[]; onNear: (near: boolean) => void }) {
  const { camera } = useThree();
  const keys = useRef<Record<string, boolean>>({});
  const [nearIndex, setNearIndex] = useState(-1);
  useEffect(() => {
    camera.position.set(0, 1.7, 4);
    const down = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = true; };
    const up = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = false; };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, [camera]);
  useFrame((_, delta) => {
    const direction = new THREE.Vector3();
    camera.getWorldDirection(direction);
    direction.y = 0; direction.normalize();
    const right = new THREE.Vector3().crossVectors(direction, camera.up).normalize();
    const speed = (keys.current.shift ? 8 : 4.5) * Math.min(delta, 0.04);
    if (keys.current.w || keys.current.arrowup) camera.position.addScaledVector(direction, speed);
    if (keys.current.s || keys.current.arrowdown) camera.position.addScaledVector(direction, -speed);
    if (keys.current.a || keys.current.arrowleft) camera.position.addScaledVector(right, -speed);
    if (keys.current.d || keys.current.arrowright) camera.position.addScaledVector(right, speed);
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -13, 13);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -43, 7);
    camera.position.y = 1.7;
    let found = -1;
    const target = objectives[stage];
    const targetDistance = Math.hypot(camera.position.x - target.x, camera.position.z - target.z);
    if (targetDistance < 3.2 && !completed.includes(stage)) found = stage;
    setNearIndex(found); onNear(found >= 0);
  });
  return <>
    <color attach="background" args={["#111713"]} /><fog attach="fog" args={["#111713", 18, 65]} />
    <ambientLight intensity={0.75} />
    <hemisphereLight args={["#b5c0ae", "#30352d", 1.15]} />
    <directionalLight position={[-8, 15, 5]} intensity={2.1} color="#d8d8c5" castShadow shadow-mapSize={[1024, 1024]} />
    <pointLight position={[0, 6, -27]} color="#c5d4b7" intensity={18} distance={32} />
    <Stars radius={100} depth={60} count={1800} factor={2.8} saturation={0} fade speed={0.2} />
    <Sparkles count={90} scale={[30, 9, 55]} size={1.5} speed={0.12} color="#b4bca5" opacity={0.35} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.18, -19]} receiveShadow><planeGeometry args={[200, 100]} /><meshStandardMaterial color="#33372e" roughness={1} /></mesh>
    <gridHelper args={[100, 50, "#555b4b", "#41473c"]} position={[0, -0.16, -18]} />
    {Array.from({ length: 42 }).map((_, i) => <mesh key={i} position={[(Math.sin(i * 17.2) * 14), -0.05, -i * 1.2 - 1]} rotation={[0, i * 0.7, 0]}><dodecahedronGeometry args={[0.18 + (i % 4) * 0.12, 0]} /><meshStandardMaterial color={i % 2 ? "#45483b" : "#242a25"} roughness={1} /></mesh>)}
    <Ruin position={[-9, 0, -8]} rotation={0.4} scale={1.3} /><Ruin position={[9, 0, -16]} rotation={-0.7} scale={1.7} />
    <Ruin position={[-10, 0, -29]} rotation={0.2} scale={1.5} /><Ruin position={[10, 0, -34]} rotation={1.2} scale={1.2} />
    {objectives.map((o, i) => <ObjectiveMarker key={o.title} item={o} active={nearIndex === i} done={completed.includes(i)} onReach={() => {}} />)}
    <PointerLockControls />
  </>;
}

export default function App() {
  const [started, setStarted] = useState(false);
  const [active, setActive] = useState(0);
  const [completed, setCompleted] = useState<number[]>([]);
  const [near, setNear] = useState(false);
  const [modal, setModal] = useState(false);
  const [final, setFinal] = useState(false);
  const [muted, setMuted] = useState(true);
  const [log, setLog] = useState("Awaiting field deployment.");
  const [showBrief, setShowBrief] = useState(true);
  const finishObjective = useCallback(() => {
    if (!started || !near || modal) return;
    setModal(true);
  }, [started, near, modal]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key.toLowerCase() === "e") finishObjective(); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [finishObjective]);
  const complete = () => {
    setCompleted(old => old.includes(active) ? old : [...old, active]);
    setLog(objectives[active].title + " secured. Signal data recovered.");
    setModal(false);
    if (active === objectives.length - 1) setFinal(true);
    else setActive(active + 1);
  };
  const reset = () => { setStarted(false); setActive(0); setCompleted([]); setNear(false); setModal(false); setFinal(false); setLog("Awaiting field deployment."); setShowBrief(true); };
  return <main className="war-shell">
    <header className="top-hud">
      <div className="brand-mark"><span className="brand-icon">I</span><div><b>INFINITY</b><small>LAST STAND / FIELD OPERATIONS</small></div></div>
      <div className="operation-status"><i/> OPERATION NIGHTFALL <span>·</span> SECTOR 07</div>
      <div className="top-actions"><button onClick={() => setMuted(v => !v)} aria-label="Toggle audio">{muted ? <VolumeX size={16}/> : <Volume2 size={16}/>}</button><button onClick={reset} aria-label="Restart mission"><RotateCcw size={16}/></button></div>
    </header>
    <section className="battlefield">
      <Canvas shadows camera={{ position: [0, 1.7, 4], fov: 72 }} dpr={[1, 1.5]}>
        <Suspense fallback={null}><Battlefield stage={active} completed={completed} onNear={setNear}/></Suspense>
      </Canvas>
      {!started && <div className="deployment-screen"><motion.div initial={{opacity:0,y:24}} animate={{opacity:1,y:0}} transition={{duration:.8}}>
        <div className="eyebrow"><i/> CLASSIFIED FIELD BRIEFING <span>/// 07-A</span></div>
        <div className="hero-title">THE LAST<br/><em>STAND.</em></div>
        <p className="hero-copy">The frontier has gone dark. Three signals remain.<br/>Enter the exclusion zone. Recover the truth.</p>
        <button className="deploy-btn" onClick={() => {setStarted(true);setShowBrief(false);}}>DEPLOY TO THE ZONE <ArrowUpRight size={17}/></button>
        <div className="hero-meta"><span>TACTICAL EXPLORATION</span><span>·</span><span>SOLO OPERATION</span><span>·</span><span>NO ACCOUNT REQUIRED</span></div>
      </motion.div></div>}
      {started && <div className="mission-title"><span>ACTIVE OBJECTIVE / 0{active+1}</span><h2>{objectives[active].title}</h2><p>{objectives[active].detail}</p></div>}
      {started && <div className="side-panel"><div className="panel-label">FIELD STATUS</div><div className="stat"><Shield size={14}/><span>ARMOR INTEGRITY</span><b>100%</b></div><div className="stat"><Activity size={14}/><span>VITALS</span><b>STABLE</b></div><div className="panel-label progress-label">RECOVERY PROGRESS</div><div className="progress-track"><i style={{width:(completed.length/3*100)+"%"}}/></div><div className="progress-count">{String(completed.length).padStart(2,"0")} <small>/ 03 SIGNALS</small></div><div className="panel-label log-label">MISSION LOG</div><p className="mission-log">{log}</p></div>}
      {started && <div className="controls"><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> MOVE</span><span><kbd>SHIFT</kbd> SPRINT</span><span><kbd>MOUSE</kbd> LOOK</span><span><kbd>E</kbd> INTERACT</span></div>}
      {started && near && !modal && <div className="interact-hint"><Scan size={15}/> SIGNAL SOURCE IN RANGE — PRESS E</div>}
      <div className="radar"><div className="radar-ring"/><div className="radar-sweep"/><i className="radar-dot dot-a"/><i className="radar-dot dot-b"/><i className="radar-dot dot-c"/><span>SECTOR RADAR</span></div>
    </section>
    <footer className="footer"><span>INFINITY SYSTEMS <b>© 2026</b></span><span>FICTIONAL SCI-FI EXPERIENCE / BUILD 01.07</span><span>SECURE CHANNEL <i/></span></footer>
    <AnimatePresence>
      {modal && <motion.div className="modal-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}><motion.div className="mission-modal" initial={{y:20,opacity:0}} animate={{y:0,opacity:1}} exit={{y:10,opacity:0}}>
        <div className="modal-tag">FIELD INTERACTION / SIGNAL RECOVERY</div><h2>{objectives[active].title}</h2><p>{objectives[active].detail} A fragment of the transmission is stored here. Recover it to advance the operation.</p><div className="intel-card"><Radio size={18}/><div><b>DATA FRAGMENT DETECTED</b><small>ENCRYPTED SIGNAL · SOURCE UNKNOWN</small></div><span>READY</span></div><button className="deploy-btn full" onClick={complete}>RECOVER INTELLIGENCE <ChevronRight size={17}/></button><button className="cancel-btn" onClick={() => setModal(false)}>CANCEL</button>
      </motion.div></motion.div>}
      {final && <motion.div className="modal-backdrop" initial={{opacity:0}} animate={{opacity:1}}><div className="mission-modal final-modal"><div className="modal-tag">OPERATION COMPLETE / CLASSIFIED</div><h2>THE SIGNAL<br/><em>WAS YOU.</em></h2><p>All three transmissions recovered. The battlefield falls silent. The truth is now yours to carry.</p><div className="intel-card"><Shield size={18}/><div><b>MISSION RATING</b><small>FIELD OPERATIVE · SIGNAL SEEKER</small></div><span>100%</span></div><button className="deploy-btn full" onClick={reset}>REDEPLOY <RotateCcw size={16}/></button></div></motion.div>}
    </AnimatePresence>
  </main>;
}
