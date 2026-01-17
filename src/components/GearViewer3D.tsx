import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Gear3DParameters, GearPairParameters } from '../types';
import { getParams, onParamsChange } from '../api/gear';

interface GearViewer3DProps {
  params?: GearPairParameters;
  showPowerPath?: boolean;
  sectionView?: boolean;
  onHoverInfo?: (info: { role: 'driver' | 'driven'; params: Gear3DParameters } | null) => void;
}

function deg2rad(deg: number) {
  return (deg * Math.PI) / 180;
}

function createInvoluteToothShape(m: number, z: number, pressureAngleDeg: number) {
  const alpha = deg2rad(pressureAngleDeg);
  const rp = (m * z) / 2; // pitch radius
  const rb = rp * Math.cos(alpha); // base circle radius
  const ra = rp + m; // addendum radius
  const rf = rp - 1.25 * m; // dedendum radius (approx)

  const involutePoint = (t: number) => {
    const x = rb * (Math.cos(t) + t * Math.sin(t));
    const y = rb * (Math.sin(t) - t * Math.cos(t));
    return new THREE.Vector2(x, y);
  };

  // find t where radius ~ ra
  const findTForRadius = (target: number) => {
    let t = 0.0;
    for (let i = 0; i < 50; i++) {
      const p = involutePoint(t);
      const r = Math.sqrt(p.x * p.x + p.y * p.y);
      if (Math.abs(r - target) < 1e-3) break;
      t += (target - r) / target * 0.5;
    }
    return Math.max(0, t);
  };

  const ta = findTForRadius(ra);
  const steps = 20;
  const flankLeft: THREE.Vector2[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (ta * i) / steps;
    const p = involutePoint(t);
    flankLeft.push(new THREE.Vector2(p.x, p.y));
  }
  const mirror = (v: THREE.Vector2) => new THREE.Vector2(v.x, -v.y);
  const flankRight = flankLeft.map(mirror).reverse();

  // root circle arc
  const rootArcSteps = 12;
  const rootArc: THREE.Vector2[] = [];
  for (let i = 0; i <= rootArcSteps; i++) {
    const theta = -Math.PI / z + (i / rootArcSteps) * (2 * Math.PI) / z;
    rootArc.push(new THREE.Vector2(rf * Math.cos(theta), rf * Math.sin(theta)));
  }

  const outline = [...flankLeft, ...flankRight, ...rootArc];
  const shape = new THREE.Shape(outline);
  return { shape, rp };
}

function createGearMesh(params: Gear3DParameters, role: 'driver' | 'driven') {
  const { module, teeth, pressureAngleDeg, thickness, color } = params;
  const { shape, rp } = createInvoluteToothShape(module, teeth, pressureAngleDeg);
  const toothGeom = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  toothGeom.rotateX(Math.PI / 2);

  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color,
    metalness: 0.6,
    roughness: 0.4,
  });

  const delta = (2 * Math.PI) / teeth;
  for (let i = 0; i < teeth; i++) {
    const mesh = new THREE.Mesh(toothGeom, mat);
    mesh.rotateZ(i * delta);
    mesh.userData = { role, params };
    group.add(mesh);
  }

  // hub cylinder
  const hubR = Math.max(module * teeth * 0.08, module * 2);
  const hubGeom = new THREE.CylinderGeometry(hubR, hubR, thickness, 64);
  const hub = new THREE.Mesh(hubGeom, mat);
  hub.rotateX(Math.PI / 2);
  hub.userData = { role, params };
  group.add(hub);

  // store pitch radius
  (group as any).pitchRadius = rp;
  return group;
}

const GearViewer3D: React.FC<GearViewer3DProps> = ({
  params = {
    driver: { module: 2, teeth: 40, pressureAngleDeg: 20, thickness: 8, color: '#ff6b35' },
    driven: { module: 2, teeth: 20, pressureAngleDeg: 20, thickness: 8, color: '#4ecdc4' },
  },
  showPowerPath = true,
  sectionView = false,
  onHoverInfo,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer>();
  const sceneRef = useRef<THREE.Scene>();
  const cameraRef = useRef<THREE.PerspectiveCamera>();
  const controlsRef = useRef<OrbitControls>();
  const driverRef = useRef<THREE.Group>();
  const drivenRef = useRef<THREE.Group>();
  const arrowRef = useRef<THREE.ArrowHelper>();
  const animationRef = useRef<number>();
  const raycaster = useRef(new THREE.Raycaster());
  const mouse = useRef(new THREE.Vector2());
  const [isRecording, setIsRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [hoverInfo, setHoverInfo] = useState<{ role: 'driver' | 'driven'; params: Gear3DParameters } | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b1324');
    sceneRef.current = scene;

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    rendererRef.current = renderer;
    containerRef.current.appendChild(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 2000);
    camera.position.set(0, 80, 120);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controlsRef.current = controls;

    const light1 = new THREE.DirectionalLight('#ffffff', 1.0);
    light1.position.set(100, 100, 100);
    scene.add(light1);
    const light2 = new THREE.AmbientLight('#ffffff', 0.4);
    scene.add(light2);

    const grid = new THREE.GridHelper(400, 20, '#334155', '#1f2937');
    scene.add(grid);

    // create gears
    const initial = params ?? getParams();
    const driver = createGearMesh(initial.driver, 'driver');
    const driven = createGearMesh(initial.driven, 'driven');
    driver.position.set(0, 0, 0);
    const distance = (driver as any).pitchRadius + (driven as any).pitchRadius;
    driven.position.set(distance, 0, 0);
    scene.add(driver);
    scene.add(driven);
    driverRef.current = driver;
    drivenRef.current = driven;

    // power path arrow
    if (showPowerPath) {
      const dir = new THREE.Vector3(1, 0, 0);
      const origin = new THREE.Vector3(0, 0, 0);
      const length = distance;
      const color = '#f59e0b';
      const arrow = new THREE.ArrowHelper(dir, origin, length, color);
      scene.add(arrow);
      arrowRef.current = arrow;
    }

    const resize = () => {
      if (!containerRef.current || !rendererRef.current || !cameraRef.current) return;
      const { clientWidth, clientHeight } = containerRef.current;
      rendererRef.current.setSize(clientWidth, clientHeight);
      cameraRef.current.aspect = clientWidth / clientHeight;
      cameraRef.current.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(containerRef.current);

    const animate = () => {
      const current = getParams();
      const r = (current.driver.module * current.driver.teeth) / (current.driven.module * current.driven.teeth);
      const t = performance.now() * 0.001;
      const omega = 0.6; // rad/s base
      if (driverRef.current && drivenRef.current) {
        driverRef.current.rotation.z = t * omega;
        drivenRef.current.rotation.z = -t * omega * r;
      }
      controls.update();
      renderer.render(scene, camera);
      animationRef.current = requestAnimationFrame(animate);
    };
    animationRef.current = requestAnimationFrame(animate);

    const onMouseMove = (e: MouseEvent) => {
      if (!rendererRef.current || !cameraRef.current || !sceneRef.current) return;
      const rect = rendererRef.current.domElement.getBoundingClientRect();
      mouse.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.current.setFromCamera(mouse.current, cameraRef.current);
      const intersects = raycaster.current.intersectObjects(sceneRef.current.children, true);
      const first = intersects.find(i => (i.object as any).userData?.params);
      if (first) {
        const info = (first.object as any).userData as { role: 'driver' | 'driven'; params: Gear3DParameters };
        onHoverInfo?.(info);
        setHoverInfo(info);
      } else {
        onHoverInfo?.(null);
        setHoverInfo(null);
      }
    };
    renderer.domElement.addEventListener('mousemove', onMouseMove);

    const unsubscribe = onParamsChange((next) => {
      if (!sceneRef.current) return;
      if (driverRef.current) sceneRef.current.remove(driverRef.current);
      if (drivenRef.current) sceneRef.current.remove(drivenRef.current);
      const newDriver = createGearMesh(next.driver, 'driver');
      const newDriven = createGearMesh(next.driven, 'driven');
      const distance = (newDriver as any).pitchRadius + (newDriven as any).pitchRadius;
      newDriver.position.set(0, 0, 0);
      newDriven.position.set(distance, 0, 0);
      sceneRef.current.add(newDriver);
      sceneRef.current.add(newDriven);
      driverRef.current = newDriver;
      drivenRef.current = newDriven;
      if (arrowRef.current) {
        arrowRef.current.setLength(distance);
      }
    });

    return () => {
      renderer.domElement.removeEventListener('mousemove', onMouseMove);
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      controls.dispose();
      renderer.dispose();
      unsubscribe();
      ro.disconnect();
      containerRef.current?.removeChild(renderer.domElement);
    };
  }, []);

  useEffect(() => {
    // section view toggles wireframe
    const toggleWireframe = (obj?: THREE.Object3D) => {
      if (!obj) return;
      obj.traverse(child => {
        const mesh = child as THREE.Mesh;
        if (mesh.isMesh) {
          const mat = mesh.material as THREE.MeshStandardMaterial;
          mat.wireframe = sectionView;
        }
      });
    };
    toggleWireframe(driverRef.current);
    toggleWireframe(drivenRef.current);
  }, [sectionView]);

  const exportImage = () => {
    if (!rendererRef.current) return;
    const url = rendererRef.current.domElement.toDataURL('image/png');
    const a = document.createElement('a');
    a.download = `gear-view-${Date.now()}.png`;
    a.href = url;
    a.click();
  };

  const startRecording = () => {
    if (!rendererRef.current) return;
    const stream = (rendererRef.current.domElement as HTMLCanvasElement).captureStream(60);
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `gear-view-${Date.now()}.webm`;
      a.click();
      URL.revokeObjectURL(url);
      chunksRef.current = [];
    };
    recorderRef.current = recorder;
    recorder.start();
    setIsRecording(true);
  };

  const stopRecording = () => {
    recorderRef.current?.stop();
    setIsRecording(false);
  };

  return (
    <div className="relative w-full h-full min-h-[400px]" ref={containerRef}>
      {hoverInfo && (
        <div className="absolute top-2 left-2 z-10 bg-black/60 text-white text-xs px-3 py-2 rounded-md">
          <div>角色: {hoverInfo.role === 'driver' ? '主动轮' : '从动轮'}</div>
          <div>齿数: {hoverInfo.params.teeth}</div>
          <div>模数: {hoverInfo.params.module}</div>
          <div>压力角: {hoverInfo.params.pressureAngleDeg}°</div>
          <div>厚度: {hoverInfo.params.thickness}</div>
        </div>
      )}
      <div className="absolute top-2 right-2 z-10 flex items-center gap-2">
        <button
          onClick={exportImage}
          className="px-3 py-1 rounded-md bg-zinc-800 text-white hover:bg-zinc-700"
        >
          导出图片
        </button>
        {!isRecording ? (
          <button
            onClick={startRecording}
            className="px-3 py-1 rounded-md bg-emerald-600 text-white hover:bg-emerald-700"
          >
            录制视频
          </button>
        ) : (
          <button
            onClick={stopRecording}
            className="px-3 py-1 rounded-md bg-amber-600 text-white hover:bg-amber-700"
          >
            停止录制
          </button>
        )}
      </div>
    </div>
  );
};

export default GearViewer3D;
