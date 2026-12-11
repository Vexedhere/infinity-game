import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Billboard, Float, Html, PointerLockControls, Sparkles, Stars, Text } from "@react-three/drei";
import * as THREE from "three";
import { AnimatePresence, motion } from "framer-motion";
import { Activity, Crosshair, Radio, Shield, Volume2, VolumeX, RotateCcw, ArrowUpRight, Scan, ChevronRight, Zap, Heart, Package, Target, Cpu } from "lucide-react";

type Objective = { title: string; detail: string; x: number; z: number; };
const objectives: Objective[] = [
  { title: "RESTORE THE BEACON", detail: "Reach the field beacon and bring its power online.", x: -6, z: -13 },
  { title: "RECOVER THE BLACKBOX", detail: "Find the crash recorder inside the wreckage.", x: 6, z: -27 },
  { title: "ACTIVATE THE RELAY", detail: "Reach the relay tower and transmit the recovered signal.", x: -3, z: -42 }
];

type EnemyData = { id: number; position: [number, number, number]; hp: number; };
const initialEnemies: EnemyData[] = [
  { id: 0, position: [-3, 1.2, -8], hp: 3 }, { id: 1, position: [4, 1.2, -17], hp: 3 },
  { id: 2, position: [8, 1.2, -28], hp: 3 }, { id: 3, position: [-8, 1.2, -35], hp: 3 },
  { id: 4, position: [1, 1.2, -47], hp: 3 }
];

function Ruin({ position, rotation = 0, scale = 1 }: { position: [number, number, number]; rotation?: number; scale?: number }) {
  return <group position={position} rotation={[0, rotation, 0]} scale={scale}>
    <mesh position={[0, 1.1, 0]} castShadow><boxGeometry args={[2.4, 2.2, 1.5]} /><meshStandardMaterial color="#252b27" roughness={0.95} /></mesh>
    <mesh position={[0.1, 2.25, 0]} rotation={[0, 0, 0.08]} castShadow><boxGeometry args={[2.7, 0.18, 1.8]} /><meshStandardMaterial color="#41483d" roughness={1} /></mesh>
    <mesh position={[-0.65, 1.15, 0.77]}><boxGeometry args={[0.55, 1.05, 0.04]} /><meshBasicMaterial color="#111914" /></mesh>
    <mesh position={[0.85, 0.45, -0.77]} rotation={[0.4, 0.2, 0.6]}><boxGeometry args={[1.4, 0.18, 0.18]} /><meshStandardMaterial color="#55594b" /></mesh>
  </group>;
}

function SupplyCrate({ position, opened }: { position: [number, number, number]; opened: boolean }) {
  return <group position={position}>
    <mesh position={[0, .55, 0]} castShadow><boxGeometry args={[1.1, 1.1, 1.1]} /><meshStandardMaterial color={opened ? "#343a31" : "#59634e"} metalness={.45} roughness={.7} /></mesh>
    <mesh position={[0, 1.13, 0]}><boxGeometry args={[1.16, .08, 1.16]} /><meshStandardMaterial color="#899176" metalness={.5} /></mesh>
    <mesh position={[0, .55, .57]}><boxGeometry args={[.24, .2, .025]} /><meshBasicMaterial color="#d1d8b9" /></mesh>
    {!opened && <pointLight position={[0, 1.5, 0]} color="#c6d7a8" intensity={1.5} distance={4} />}
  </group>;
}

function Console({ item, active, done }: { item: Objective; active: boolean; done: boolean }) {
  return <group position={[item.x, 0, item.z]}>
    <mesh position={[0, .8, 0]} castShadow><boxGeometry args={[1.1, 1.6, .8]} /><meshStandardMaterial color="#343d34" metalness={.65} roughness={.5} /></mesh>
    <mesh position={[0, 1.35, .42]}><boxGeometry args={[.72, .48, .035]} /><meshStandardMaterial color={done ? "#a4c28a" : "#8caa72"} emissive={done ? "#a4c28a" : "#8caa72"} emissiveIntensity={active ? 2.2 : .45} /></mesh>
    <mesh position={[0, 1.68, 0]}><cylinderGeometry args={[.08, .08, .12, 12]} /><meshStandardMaterial color="#c1c9aa" metalness={.8} /></mesh>
    <pointLight position={[0, 1.7, 0]} color={done ? "#9cb98b" : "#d0d9a9"} intensity={active ? 3 : .6} distance={5} />
    {active && !done && <Html position={[0, 2.3, 0]} center distanceFactor={11}><div className="world-prompt">CONSOLE IN RANGE</div></Html>}
  </group>;
}

function Drone({ data, onDamage }: { data: EnemyData; onDamage: (id: number) => void }) {
  const group = useRef<THREE.Group>(null);
  const hitFlash = useRef(0);
  useFrame((state, delta) => {
    if (!group.current) return;
    group.current.position.y = data.position[1] + Math.sin(state.clock.elapsedTime * 2.2 + data.id) * .18;
    group.current.rotation.y += delta * .45;
    hitFlash.current = Math.max(0, hitFlash.current - delta);
    const mat = (group.current.children[1] as THREE.Mesh)?.material as THREE.MeshStandardMaterial;
    if (mat) mat.emissiveIntensity = hitFlash.current > 0 ? 2.5 : .65;
  });
  return <group ref={group} position={data.position}>
    <mesh castShadow><icosahedronGeometry args={[.62, 1]} /><meshStandardMaterial color="#444c42" metalness={.7} roughness={.35} /></mesh>
    <mesh><sphereGeometry args={[.2, 16, 12]} /><meshStandardMaterial color="#d2a16f" emissive="#e48d55" emissiveIntensity={.65} /></mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[.85, .035, 8, 24]} /><meshBasicMaterial color="#a8b79a" /></mesh>
    <mesh position={[0, -.42, 0]}><cylinderGeometry args={[.08, .18, .35, 8]} /><meshStandardMaterial color="#272d27" metalness={.8} /></mesh>
    <pointLight color="#d28a5c" intensity={.8} distance={3} />
  </group>;
}

function Battlefield({ stage, completed, enemies, setEnemies, onNear, onStats, onShoot, ammo, onHit, openedCrate, setOpenedCrate, interactPulse }: {
  stage: number; completed: number[]; enemies: EnemyData[]; setEnemies: (e: EnemyData[]) => void;
  onNear: (near: boolean) => void; onStats: (health: number) => void; onShoot: () => boolean;
  ammo: number; onHit: () => void; openedCrate: boolean; setOpenedCrate: () => void; interactPulse: number;
}) {
  const { camera } = useThree();
  const keys = useRef<Record<string, boolean>>({});
  const enemyRefs = useRef<(THREE.Group | null)[]>([]);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const lastShot = useRef(0);
  const lastDamage = useRef(0);
  const health = useRef(100);
  const jumpVelocity = useRef(0);
  const grounded = useRef(true);
  const [nearIndex, setNearIndex] = useState(-1);
  const [crateNear, setCrateNear] = useState(false);
  const cratePosition = new THREE.Vector3(0, 0, -21);
  const hitTargets = useRef(new Set<number>());

  useEffect(() => {
    camera.position.set(0, 1.7, 4);
    const down = (e: KeyboardEvent) => {
      keys.current[e.key.toLowerCase()] = true;
      if (e.code === "Space" && grounded.current) { jumpVelocity.current = 6.5; grounded.current = false; }
    };
    const up = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = false; };
    const shoot = () => {
      if (!document.pointerLockElement || performance.now() - lastShot.current < 260 || ammo <= 0) return;
      lastShot.current = performance.now();
      if (!onShoot()) return;
      raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
      const targets = enemyRefs.current.filter((x): x is THREE.Group => !!x);
      const hits = raycaster.intersectObjects(targets, true);
      if (hits.length) {
        let parent: THREE.Object3D | null = hits[0].object;
        while (parent && !parent.userData.enemyId && parent.parent) parent = parent.parent;
        const id = parent?.userData.enemyId as number | undefined;
        if (id !== undefined) {
          setEnemies(enemies.filter(e => {
            if (e.id !== id) return true;
            if (e.hp <= 1) { hitTargets.current.add(id); return false; }
            return true;
          }).map(e => e.id === id ? { ...e, hp: e.hp - 1 } : e));
          onHit();
        }
      }
    };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("click", shoot);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("click", shoot); };
  }, [camera, ammo, onShoot, onHit, enemies, setEnemies, raycaster]);

  useEffect(() => {
    if (!interactPulse) return;
    if (crateNear && !openedCrate) setOpenedCrate();
  }, [interactPulse, crateNear, openedCrate, setOpenedCrate]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, .04);
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward); forward.y = 0; forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
    const speed = (keys.current.shift ? 9 : 5.2) * dt;
    if (keys.current.w || keys.current.arrowup) camera.position.addScaledVector(forward, speed);
    if (keys.current.s || keys.current.arrowdown) camera.position.addScaledVector(forward, -speed);
    if (keys.current.a || keys.current.arrowleft) camera.position.addScaledVector(right, -speed);
    if (keys.current.d || keys.current.arrowright) camera.position.addScaledVector(right, speed);
    jumpVelocity.current -= 15 * dt;
    camera.position.y += jumpVelocity.current * dt;
    if (camera.position.y <= 1.7) { camera.position.y = 1.7; jumpVelocity.current = 0; grounded.current = true; }
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -14, 14);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -52, 7);
    const target = objectives[stage];
    const dist = Math.hypot(camera.position.x - target.x, camera.position.z - target.z);
    const found = dist < 3.3 ? stage : -1;
    setNearIndex(found); onNear(found >= 0);
    const cDist = Math.hypot(camera.position.x - cratePosition.x, camera.position.z - cratePosition.z);
    setCrateNear(cDist < 2.5);
    enemies.forEach((enemy, i) => {
      const ref = enemyRefs.current[i];
      if (!ref) return;
      const dx = camera.position.x - ref.position.x, dz = camera.position.z - ref.position.z;
      const d = Math.hypot(dx, dz);
      if (d > 2.4 && d < 23) {
        ref.position.x += (dx / d) * dt * .85;
        ref.position.z += (dz / d) * dt * .85;
      } else if (d <= 2.4 && performance.now() - lastDamage.current > 850) {
        health.current = Math.max(0, health.current - 8);
        lastDamage.current = performance.now(); onStats(health.current);
      }
    });
    if (health.current > 0) onStats(health.current);
  });

  return <>
    <color attach="background" args={["#111713"]} /><fog attach="fog" args={["#111713", 22, 72]} />
    <ambientLight intensity={.65} /><hemisphereLight args={["#b5c0ae", "#30352d", 1.1]} />
    <directionalLight position={[-8, 15, 5]} intensity={2.1} color="#d8d8c5" castShadow shadow-mapSize={[1024, 1024]} />
    <pointLight position={[0, 6, -27]} color="#c5d4b7" intensity={16} distance={34} />
    <Stars radius={100} depth={60} count={1600} factor={2.5} saturation={0} fade speed={.2} />
    <Sparkles count={100} scale={[30, 9, 65]} size={1.4} speed={.12} color="#b4bca5" opacity={.3} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.18, -24]} receiveShadow><planeGeometry args={[200, 120]} /><meshStandardMaterial color="#33372e" roughness={1} /></mesh>
    <gridHelper args={[100, 50, "#555b4b", "#41473c"]} position={[0, -.16, -24]} />
    {Array.from({ length: 65 }).map((_, i) => <mesh key={i} position={[(Math.sin(i * 17.2) * 15), -.05, -i * .9 - 1]} rotation={[0, i * .7, 0]}><dodecahedronGeometry args={[.18 + (i % 4) * .12, 0]} /><meshStandardMaterial color={i % 2 ? "#45483b" : "#242a25"} roughness={1} /></mesh>)}
    <Ruin position={[-10, 0, -8]} rotation={.4} scale={1.3} /><Ruin position={[10, 0, -16]} rotation={-.7} scale={1.7} />
    <Ruin position={[-11, 0, -29]} rotation={.2} scale={1.5} /><Ruin position={[10, 0, -36]} rotation={1.2} scale={1.2} />
    <Ruin position={[8, 0, -48]} rotation={.4} scale={1.5} /><Ruin position={[-9, 0, -51]} rotation={-.8} scale={1.2} />
    <SupplyCrate position={[0, 0, -21]} opened={openedCrate} />
    {objectives.map((o, i) => <Console key={o.title} item={o} active={nearIndex === i} done={completed.includes(i)} />)}
    {enemies.map((e, i) => <group key={e.id} ref={el => { enemyRefs.current[i] = el; }} userData={{ enemyId: e.id }}><Drone data={e} onDamage={() => {}} /></group>)}
    {nearIndex >= 0 && <Html position={[objectives[nearIndex].x, 2.5, objectives[nearIndex].z]} center distanceFactor={12}><div className="world-prompt">PRESS E TO INTERACT</div></Html>}
    {crateNear && !openedCrate && <Html position={[0, 2, -21]} center distanceFactor={12}><div className="world-prompt">SUPPLY CACHE — PRESS E</div></Html>}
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
  const [dead, setDead] = useState(false);
  const [muted, setMuted] = useState(true);
  const [log, setLog] = useState("Awaiting field deployment.");
  const [health, setHealth] = useState(100);
  const [ammo, setAmmo] = useState(36);
  const [kills, setKills] = useState(0);
  const [enemies, setEnemies] = useState<EnemyData[]>(initialEnemies);
  const [openedCrate, setOpenedCrate] = useState(false);
  const [interactPulse, setInteractPulse] = useState(0);
  const [toast, setToast] = useState("");
  const lastToast = useRef(0);
  const shoot = useCallback(() => {
    if (ammo <= 0) { setToast("OUT OF ENERGY CELLS"); return false; }
    setAmmo(a => a - 1); return true;
  }, [ammo]);
  const hit = useCallback(() => {
    setKills(k => k); 
  }, []);
  useEffect(() => {
    if (health <= 0) setDead(true);
  }, [health]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "e" && started && !modal && !dead && !final) {
        if (near) setModal(true);
        else setInteractPulse(v => v + 1);
      }
      if (e.key.toLowerCase() === "r" && started && !modal) {
        setAmmo(a => Math.min(36, a + 12)); setToast("ENERGY CELLS RELOADED");
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [started, near, modal, dead, final]);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(""), 1800);
    return () => window.clearTimeout(t);
  }, [toast]);
  const complete = () => {
    setCompleted(old => old.includes(active) ? old : [...old, active]);
    setLog(objectives[active].title + " secured. Data recovered.");
    setModal(false);
    if (active === objectives.length - 1) setFinal(true);
    else setActive(active + 1);
  };
  const reset = () => {
    setStarted(false); setActive(0); setCompleted([]); setNear(false); setModal(false); setFinal(false); setDead(false);
    setHealth(100); setAmmo(36); setKills(0); setEnemies(initialEnemies); setOpenedCrate(false); setLog("Awaiting field deployment.");
  };
  const recoverCache = () => {
    setOpenedCrate(true); setHealth(h => Math.min(100, h + 35)); setAmmo(a => Math.min(36, a + 18)); setToast("SUPPLIES RECOVERED · +35 HP · +18 CELLS");
  };
  return <main className="war-shell">
    <header className="top-hud">
      <div className="brand-mark"><span className="brand-icon">I</span><div><b>INFINITY</b><small>LAST STAND / FIELD OPERATIONS</small></div></div>
      <div className="operation-status"><i/> OPERATION NIGHTFALL <span>·</span> SECTOR 07</div>
      <div className="top-actions"><button onClick={() => setMuted(v => !v)} aria-label="Toggle audio">{muted ? <VolumeX size={16}/> : <Volume2 size={16}/>}</button><button onClick={reset} aria-label="Restart mission"><RotateCcw size={16}/></button></div>
    </header>
    <section className="battlefield">
      <Canvas shadows camera={{ position: [0, 1.7, 4], fov: 74 }} dpr={[1, 1.5]}>
        <Suspense fallback={null}><Battlefield stage={active} completed={completed} enemies={enemies} setEnemies={setEnemies} onNear={setNear} onStats={setHealth} onShoot={shoot} ammo={ammo} onHit={hit} openedCrate={openedCrate} setOpenedCrate={recoverCache} interactPulse={interactPulse}/></Suspense>
      </Canvas>
      {!started && <div className="deployment-screen"><motion.div initial={{opacity:0,y:24}} animate={{opacity:1,y:0}} transition={{duration:.8}}>
        <div className="eyebrow"><i/> CLASSIFIED FIELD BRIEFING <span>/// 07-A</span></div>
        <div className="hero-title">THE LAST<br/><em>STAND.</em></div>
        <p className="hero-copy">A hostile signal has awakened the machines.<br/>Fight through the ruins. Restore the network.</p>
        <button className="deploy-btn" onClick={() => setStarted(true)}>DEPLOY TO THE ZONE <ArrowUpRight size={17}/></button>
        <div className="hero-meta"><span>FIRST-PERSON ACTION</span><span>·</span><span>DRONE COMBAT</span><span>·</span><span>3 OBJECTIVES</span></div>
      </motion.div></div>}
      {started && <><div className="mission-title"><span>ACTIVE OBJECTIVE / 0{active+1}</span><h2>{objectives[active].title}</h2><p>{objectives[active].detail}</p></div>
      <div className="side-panel"><div className="panel-label">OPERATIVE STATUS</div><div className="stat"><Shield size={14}/><span>SUIT INTEGRITY</span><b>{health}%</b></div><div className="health-track"><i style={{width:health+"%"}}/></div><div className="stat"><Zap size={14}/><span>ENERGY CELLS</span><b>{ammo} / 36</b></div><div className="stat"><Target size={14}/><span>DRONES DISABLED</span><b>{kills + (initialEnemies.length-enemies.length)}</b></div><div className="panel-label progress-label">NETWORK PROGRESS</div><div className="progress-track"><i style={{width:(completed.length/3*100)+"%"}}/></div><div className="progress-count">{String(completed.length).padStart(2,"0")} <small>/ 03 SYSTEMS</small></div><div className="panel-label log-label">MISSION LOG</div><p className="mission-log">{log}</p></div>
      <div className="controls"><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> MOVE</span><span><kbd>SHIFT</kbd> SPRINT</span><span><kbd>SPACE</kbd> JUMP</span><span><kbd>MOUSE</kbd> AIM</span><span><kbd>CLICK</kbd> FIRE</span><span><kbd>E</kbd> USE</span><span><kbd>R</kbd> RELOAD</span></div>
      <div className="crosshair"><i/><b/><i/></div>
      {near && !modal && <div className="interact-hint"><Scan size={15}/> SYSTEM IN RANGE — PRESS E</div>}
      {toast && <div className="game-toast">{toast}</div>}
      </>}
      <div className="radar"><div className="radar-ring"/><div className="radar-sweep"/><i className="radar-dot dot-a"/><i className="radar-dot dot-b"/><i className="radar-dot dot-c"/><span>SECTOR RADAR</span></div>
    </section>
    <footer className="footer"><span>INFINITY SYSTEMS <b>© 2026</b></span><span>FICTIONAL SCI-FI ACTION / BUILD 02.00</span><span>SECURE CHANNEL <i/></span></footer>
    <AnimatePresence>
      {modal && <motion.div className="modal-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}><motion.div className="mission-modal" initial={{y:20,opacity:0}} animate={{y:0,opacity:1}} exit={{y:10,opacity:0}}>
        <div className="modal-tag">FIELD INTERACTION / SYSTEM ACCESS</div><h2>{objectives[active].title}</h2><p>{objectives[active].detail} The terminal is ready. Initiate the sequence to bring this system online.</p><div className="intel-card"><Cpu size={18}/><div><b>NETWORK NODE DETECTED</b><small>ENCRYPTED SIGNAL · AUTHENTICATION READY</small></div><span>READY</span></div><button className="deploy-btn full" onClick={complete}>ACTIVATE SYSTEM <ChevronRight size={17}/></button><button className="cancel-btn" onClick={() => setModal(false)}>CANCEL</button>
      </motion.div></motion.div>}
      {final && <motion.div className="modal-backdrop" initial={{opacity:0}} animate={{opacity:1}}><div className="mission-modal final-modal"><div className="modal-tag">OPERATION COMPLETE / CLASSIFIED</div><h2>THE NETWORK<br/><em>IS ONLINE.</em></h2><p>All three systems restored. The drone network has gone quiet. Sector 07 is yours again.</p><div className="intel-card"><Shield size={18}/><div><b>MISSION RATING</b><small>FIELD OPERATIVE · NETWORK RESTORED</small></div><span>100%</span></div><button className="deploy-btn full" onClick={reset}>PLAY AGAIN <RotateCcw size={16}/></button></div></motion.div>}
      {dead && <motion.div className="modal-backdrop" initial={{opacity:0}} animate={{opacity:1}}><div className="mission-modal final-modal"><div className="modal-tag">SUIT FAILURE / SIGNAL LOST</div><h2>MISSION<br/><em>FAILED.</em></h2><p>Your suit integrity reached zero. Recover supplies, keep moving, and disable the drones before they close in.</p><button className="deploy-btn full" onClick={reset}>RETRY MISSION <RotateCcw size={16}/></button></div></motion.div>}
    </AnimatePresence>
  </main>;
}
