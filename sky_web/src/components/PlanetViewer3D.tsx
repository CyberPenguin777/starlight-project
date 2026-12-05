"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import {
  Box,
  Check,
  Hand,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
} from "lucide-react";
import type { NasaModelSpec } from "@/lib/types";
import {
  EARTH_STOPS,
  earthStageProgress,
  fourStopStage,
} from "@/lib/earthChoreography";
import {
  createEarthTourSkyRig,
  HOME_SKIES_DATA,
  type EarthTourSkyRig,
} from "@/lib/earthTourSky";

export type ScrollyPreset = "earth-tour" | "moon-phases" | "saturn-showcase";

interface CityMarkerVisual {
  group: THREE.Group;
  dotMat: THREE.MeshBasicMaterial;
  ringMat: THREE.MeshBasicMaterial;
}

const TARGET_MARKER_ELEV_DEG = 46;

const EARTH_TOUR_LABEL_META = HOME_SKIES_DATA.stops.flatMap((stop, stopIndex) => [
  ...stop.featuredConstellations
    .filter((fc) => fc.showLabel !== false)
    .map((fc) => ({
      key: `${stop.id}-${fc.id}`,
      stopIndex,
      text: fc.nameEs,
      isStar: false,
    })),
  ...stop.featuredStars.map((fs, idx) => ({
    key: `${stop.id}-star-${idx}`,
    stopIndex,
    text: fs.name,
    isStar: true,
  })),
]);

/** Convierte (lat, lon) en grados al vector unitario local de `earth.glb`. */
function latLonToEarthLocal(latDeg: number, lonDeg: number): THREE.Vector3 {
  const lat = THREE.MathUtils.degToRad(latDeg);
  const lon = THREE.MathUtils.degToRad(lonDeg);
  return new THREE.Vector3(
    Math.cos(lon) * Math.cos(lat),
    Math.sin(lat),
    -Math.sin(lon) * Math.cos(lat)
  ).normalize();
}

/** Calcula la orientación del globo para situar (lat, lon) en el limbo superior frontal. */
function earthQuaternionForStop(
  latDeg: number,
  lonDeg: number,
  targetElevDeg: number = TARGET_MARKER_ELEV_DEG
): THREE.Quaternion {
  const rotY = -THREE.MathUtils.degToRad(lonDeg + 90);
  const rotX = THREE.MathUtils.degToRad(latDeg - targetElevDeg);
  return new THREE.Quaternion().setFromEuler(new THREE.Euler(rotX, rotY, 0, "XYZ"));
}

interface PlanetViewer3DProps {
  model: NasaModelSpec;
  mode?: "scrolly" | "interactive";
  scrollProgressRef?: React.RefObject<number>;
  scrollyPreset?: ScrollyPreset;
  phaseAngleDeg?: number;
  frameless?: boolean;
  compact?: boolean;
  heightClass?: string;
  onRegisterCapture?: (fn: (() => string | null) | null) => void;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export default function PlanetViewer3D({
  model,
  mode = "interactive",
  scrollProgressRef,
  scrollyPreset = "earth-tour",
  phaseAngleDeg,
  frameless = false,
  compact = false,
  heightClass = "h-[420px] sm:h-[480px]",
  onRegisterCapture,
}: PlanetViewer3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const modelRootRef = useRef<THREE.Group | null>(null);
  const spinGroupRef = useRef<THREE.Group | null>(null);
  const labelDomRefs = useRef<Record<string, HTMLSpanElement | null>>({});

  const autoRotateRef = useRef(true);
  const interactiveRef = useRef(false);
  const isDraggingRef = useRef(false);
  const modeRef = useRef(mode);
  const presetRef = useRef(scrollyPreset);
  const baseScaleRef = useRef(1);
  const registerCaptureRef = useRef(onRegisterCapture);

  modeRef.current = mode;
  presetRef.current = scrollyPreset;
  registerCaptureRef.current = onRegisterCapture;

  const [autoRotate, setAutoRotate] = useState(true);
  const [interactiveActive, setInteractiveActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadNotice, setLoadNotice] = useState<string | null>(null);
  const [activated, setActivated] = useState(false);

  autoRotateRef.current = autoRotate;
  interactiveRef.current = interactiveActive;

  // Diferir WebGL y la descarga del .glb hasta acercarse al viewport (todas las vistas)
  useEffect(() => {
    const container = containerRef.current;
    if (!container || activated) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setActivated(true);
          io.disconnect();
        }
      },
      { rootMargin: modeRef.current === "scrolly" ? "100% 0px" : "260px 0px" }
    );
    io.observe(container);
    return () => io.disconnect();
  }, [activated]);

  // Sincronizar modo táctil sin bloquear el desplazamiento vertical cuando interactiveActive es false
  useEffect(() => {
    const controls = controlsRef.current;
    const dom = controls?.domElement;
    if (!controls || !dom) return;

    controls.enabled = interactiveActive;
    dom.style.pointerEvents = interactiveActive ? "auto" : "none";
    dom.style.touchAction = interactiveActive ? "none" : "pan-y";
  }, [interactiveActive]);

  // Actualizar dirección de luz principal cuando cambia phaseAngleDeg explícito
  useEffect(() => {
    const keyLight = keyLightRef.current;
    if (!keyLight || mode === "scrolly") return;

    if (typeof phaseAngleDeg === "number" && model.id === "moon") {
      const rad = ((phaseAngleDeg - 180) * Math.PI) / 180;
      keyLight.position.set(Math.sin(rad) * 6, 1.2, Math.cos(rad) * 6);
    } else {
      keyLight.position.set(4.5, 3.6, 4.5);
    }
  }, [phaseAngleDeg, model.id, mode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !activated) return;

    let disposed = false;
    let isVisible = true;
    let rafId = 0;

    setInteractiveActive(false);

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 480;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 100);
    camera.position.set(0, 0.25, 5.1);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.pointerEvents = "none";
    renderer.domElement.style.touchAction = "pan-y";

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Iluminación de tres puntos suave sobre el planeta o nave
    const keyLight = new THREE.DirectionalLight(0xfff8eb, 2.8);
    keyLight.position.set(4.5, 3.6, 4.5);
    scene.add(keyLight);
    keyLightRef.current = keyLight;

    const fillLight = new THREE.HemisphereLight(0xd9e3ff, 0x070913, 0.36);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xe8c167, 0.65);
    rimLight.position.set(-4.5, -2.0, -3.5);
    scene.add(rimLight);

    let controls: OrbitControls | null = null;
    const handleControlsStart = () => {
      isDraggingRef.current = true;
    };
    const handleControlsEnd = () => {
      isDraggingRef.current = false;
    };
    if (modeRef.current === "interactive") {
      controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.enablePan = false;
      controls.enableZoom = false; // Nunca capturar la rueda vertical del usuario
      controls.enabled = false;
      controls.minDistance = 2.8;
      controls.maxDistance = 7.4;
      controls.addEventListener("start", handleControlsStart);
      controls.addEventListener("end", handleControlsEnd);
      controlsRef.current = controls;
      registerCaptureRef.current?.(() => {
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL("image/png");
      });
    } else {
      controlsRef.current = null;
      registerCaptureRef.current?.(null);
    }

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);
    modelRootRef.current = rootGroup;

    let attachTarget: THREE.Group = rootGroup;
    if (modeRef.current === "interactive") {
      const tiltGroup = new THREE.Group();
      tiltGroup.rotation.z = THREE.MathUtils.degToRad(model.obliquityDeg || 0);
      if (model.id === "saturn") {
        tiltGroup.rotation.x = THREE.MathUtils.degToRad(12);
      }
      const spinGroup = new THREE.Group();
      tiltGroup.add(spinGroup);
      rootGroup.add(tiltGroup);
      spinGroupRef.current = spinGroup;
      attachTarget = spinGroup;
    } else {
      spinGroupRef.current = null;
    }

    const isEarthTour = modeRef.current === "scrolly" && presetRef.current === "earth-tour";
    const stopQuats = isEarthTour
      ? EARTH_STOPS.map((stop) => earthQuaternionForStop(stop.lat, stop.lon))
      : [];
    const targetQuat = new THREE.Quaternion();
    const targetSkyQuat = new THREE.Quaternion();
    const cityMarkers: CityMarkerVisual[] = [];
    const disposableGeometries: THREE.BufferGeometry[] = [];
    const disposableMaterials: THREE.Material[] = [];

    let skyRig: EarthTourSkyRig | null = null;
    let skyCamera: THREE.PerspectiveCamera | null = null;
    let earthBaseRadius = 1.305;
    const projVec = new THREE.Vector3();
    const earthCenterProj = new THREE.Vector3();
    const earthEdgeProj = new THREE.Vector3();
    const targetMoonLightPos = new THREE.Vector3();

    if (isEarthTour) {
      renderer.autoClear = false;
      skyRig = createEarthTourSkyRig(pixelRatio);
      const initialWide = width >= 820;
      skyCamera = new THREE.PerspectiveCamera(initialWide ? 82 : 110, width / height, 0.1, 200);
      skyCamera.position.set(0, 0, 0);
      skyCamera.rotation.x = initialWide ? 0 : THREE.MathUtils.degToRad(5.5);
      skyCamera.updateProjectionMatrix();

      const initSkyQuat = initialWide
        ? skyRig.stopQuatsDesktop[0]
        : skyRig.stopQuatsMobile[0];
      if (initSkyQuat) {
        skyRig.skyGroup.quaternion.copy(initSkyQuat);
      }

      keyLight.position.set(3.2, 3.8, 4.8);
      keyLight.intensity = 2.85;
      fillLight.intensity = 0.42;
      rimLight.color.setHex(0x7ee8fa);
      rimLight.intensity = 0.65;
      rimLight.position.set(-4.0, 2.6, -3.2);

      rootGroup.position.set(initialWide ? 0.98 : 0, initialWide ? -0.48 : -0.78, 0);
      rootGroup.scale.setScalar(initialWide ? 0.55 : 0.35);
      if (stopQuats[0]) {
        rootGroup.quaternion.copy(stopQuats[0]);
      }
    } else if (modeRef.current === "scrolly" && presetRef.current === "saturn-showcase") {
      // Iluminación cálida para hacer brillar los anillos sobre el fondo oscuro
      keyLight.position.set(4.0, 5.2, 4.4);
      keyLight.intensity = 3.1;
      fillLight.color.setHex(0xfff4df);
      fillLight.groundColor.setHex(0x8c7858);
      fillLight.intensity = 0.85;
      rimLight.color.setHex(0xe8c167);
      rimLight.intensity = 0.85;
      const initWide = window.innerWidth >= 820;
      rootGroup.position.set(0, initWide ? 0.04 : 0.16, 0);
      rootGroup.rotation.set(0.10, -0.6, 0.44);
      rootGroup.scale.setScalar(initWide ? 1.04 : 0.86);
    }

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      autoRotateRef.current = false;
      setAutoRotate(false);
    }

    setLoading(true);
    setLoadNotice(null);

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);

    const attachNormalized = (object: THREE.Object3D) => {
      const box = new THREE.Box3().setFromObject(object);
      const sizeVec = new THREE.Vector3();
      const centerVec = new THREE.Vector3();
      box.getSize(sizeVec);
      box.getCenter(centerVec);

      const maxDim = Math.max(sizeVec.x, sizeVec.y, sizeVec.z) || 1;
      const scaleFactor = (2.25 * model.defaultScale) / maxDim;
      object.scale.setScalar(scaleFactor);
      object.position.sub(centerVec.multiplyScalar(scaleFactor));
      baseScaleRef.current = 1;
      attachTarget.add(object);

      if (model.id === "saturn") {
        object.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            const mat = child.material;
            if (mat instanceof THREE.MeshStandardMaterial) {
              const isRing =
                child.name.toLowerCase().includes("ring") ||
                mat.side === THREE.DoubleSide ||
                mat.transparent;
              if (isRing) {
                mat.emissive.setHex(0x6b583a);
                mat.emissiveIntensity = 0.68;
                mat.roughness = 0.6;
                mat.needsUpdate = true;
              }
            }
          }
        });
      }

      if (isEarthTour) {
        const earthRadius = (maxDim * scaleFactor) / 2;
        earthBaseRadius = earthRadius;

        // Marcadores dorados calibrados sobre Mérida, Atacama y Tromsø
        const zAxis = new THREE.Vector3(0, 0, 1);
        for (let i = 0; i < EARTH_STOPS.length; i++) {
          const stop = EARTH_STOPS[i];
          const normal = latLonToEarthLocal(stop.lat, stop.lon);
          const markerGroup = new THREE.Group();
          markerGroup.position.copy(normal).multiplyScalar(earthRadius * 1.003);

          const dotGeom = new THREE.SphereGeometry(0.022, 16, 16);
          const dotMat = new THREE.MeshBasicMaterial({
            color: 0xe8c167,
            transparent: true,
            opacity: i === 0 ? 0.96 : 0.16,
            depthWrite: false,
          });
          const dotMesh = new THREE.Mesh(dotGeom, dotMat);

          const ringGeom = new THREE.RingGeometry(0.042, 0.056, 32);
          const ringMat = new THREE.MeshBasicMaterial({
            color: 0xe8c167,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: i === 0 ? 0.85 : 0.1,
            depthWrite: false,
          });
          const ringMesh = new THREE.Mesh(ringGeom, ringMat);
          ringMesh.quaternion.setFromUnitVectors(zAxis, normal);

          disposableGeometries.push(dotGeom, ringGeom);
          disposableMaterials.push(dotMat, ringMat);

          markerGroup.add(dotMesh);
          markerGroup.add(ringMesh);
          rootGroup.add(markerGroup);
          cityMarkers.push({ group: markerGroup, dotMat, ringMat });
        }
      }
    };

    loader.load(
      model.optimizedGlb,
      (gltf) => {
        if (disposed) return;
        attachNormalized(gltf.scene);
        setLoading(false);
      },
      undefined,
      () => {
        if (disposed) return;
        attachNormalized(buildFallbackMesh(model.proceduralFallback));
        setLoadNotice("Vista simplificada activa.");
        setLoading(false);
      }
    );

    const intersection = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 }
    );
    intersection.observe(container);

    const handleVisibility = () => {
      isVisible = document.visibilityState === "visible";
    };
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pagehide", handleVisibility);

    const resizeObserver = new ResizeObserver(() => {
      if (!container || disposed) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 480;
      const nextPr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(nextPr);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (skyCamera) {
        const nextWide = w >= 820;
        skyCamera.aspect = w / h;
        skyCamera.fov = nextWide ? 82 : 110;
        skyCamera.rotation.x = nextWide ? 0 : THREE.MathUtils.degToRad(5.5);
        skyCamera.updateProjectionMatrix();
      }
      if (skyRig) {
        skyRig.starMat.uniforms.uPixelRatio.value = nextPr;
        for (const mat of skyRig.stopStarMats) {
          mat.uniforms.uPixelRatio.value = nextPr;
        }
      }
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      if (!isVisible) {
        clock.getDelta();
        return;
      }

      const delta = Math.min(clock.getDelta(), 0.05);
      const root = modelRootRef.current;

      if (modeRef.current === "scrolly" && root) {
        const p = Math.max(0, Math.min(1, scrollProgressRef?.current ?? 0));
        const smooth = prefersReduced ? 1 : Math.min(1, delta * 7.5);
        const isWide = window.innerWidth >= 820;

        if (presetRef.current === "earth-tour") {
          const stage = earthStageProgress(p);
          const cw = container.clientWidth || 640;
          const ch = container.clientHeight || 480;

          // Opción B en escritorio (esfera completa inferior derecha debajo del cielo); Opción A en móvil (centrada abajo)
          const targetX = isWide
            ? stage <= 1
              ? lerp(0.98, 0.92, stage)
              : lerp(0.92, 0.98, stage - 1)
            : 0;
          const targetY = isWide ? -0.48 : -0.78;
          const targetScale = isWide ? 0.55 : 0.35;

          if (stopQuats.length === 3) {
            if (stage <= 1) {
              targetQuat.copy(stopQuats[0]).slerp(stopQuats[1], stage);
            } else {
              targetQuat.copy(stopQuats[1]).slerp(stopQuats[2], stage - 1);
            }
            root.quaternion.slerp(targetQuat, smooth);
          }

          const elapsed = clock.elapsedTime;
          for (let i = 0; i < cityMarkers.length; i++) {
            const m = cityMarkers[i];
            const focus = Math.max(0, 1 - Math.abs(stage - i));
            m.dotMat.opacity = lerp(0.16, 0.96, focus);
            m.ringMat.opacity = lerp(0.08, 0.85, focus);
            const pulse = prefersReduced ? 1 : 1 + 0.1 * Math.sin(elapsed * 2.4) * focus;
            m.group.scale.setScalar(lerp(0.75, 1.05 * pulse, focus));
          }

          root.position.x = lerp(root.position.x, targetX, smooth);
          root.position.y = lerp(root.position.y, targetY, smooth);
          const nextS = lerp(root.scale.x, targetScale, smooth);
          root.scale.setScalar(nextS);

          if (skyRig && skyCamera) {
            const stopQuatsSky = isWide ? skyRig.stopQuatsDesktop : skyRig.stopQuatsMobile;
            if (stopQuatsSky.length === 3) {
              if (stage <= 1) {
                targetSkyQuat.copy(stopQuatsSky[0]).slerp(stopQuatsSky[1], stage);
              } else {
                targetSkyQuat.copy(stopQuatsSky[1]).slerp(stopQuatsSky[2], stage - 1);
              }
              skyRig.skyGroup.quaternion.slerp(targetSkyQuat, smooth);
            }

            const sb = skyRig.stopBrightness;
            const b =
              stage <= 1
                ? lerp(sb[0] ?? 0.65, sb[1] ?? 0.96, stage)
                : lerp(sb[1] ?? 0.96, sb[2] ?? 0.56, stage - 1);
            skyRig.galacticBandMat.uniforms.uIntensity.value = b;

            for (let i = 0; i < skyRig.stopLineMats.length; i++) {
              const focus = Math.max(0, 1 - Math.abs(stage - i));
              skyRig.stopLineMats[i].opacity = 0.74 * focus;
              if (skyRig.stopStarMats[i]) {
                skyRig.stopStarMats[i].uniforms.uOpacity.value = 0.92 * focus;
              }
            }

            // Pasada 1: bóveda celeste de 360°; Pasada 2: esfera terrestre al frente
            renderer.clear(true, true, false);
            renderer.render(skyRig.skyScene, skyCamera);
            renderer.clearDepth();
            renderer.render(scene, camera);

            // Actualizar etiquetas HTML proyectadas sin re-renderizados de React
            earthCenterProj.copy(root.position).project(camera);
            earthEdgeProj
              .set(root.position.x, root.position.y + earthBaseRadius * root.scale.y, root.position.z)
              .project(camera);
            const earthCxPx = (earthCenterProj.x * 0.5 + 0.5) * cw;
            const earthCyPx = (0.5 - earthCenterProj.y * 0.5) * ch;
            const earthTopPx = (0.5 - earthEdgeProj.y * 0.5) * ch;
            const earthRadiusPx = Math.abs(earthTopPx - earthCyPx);

            for (const label of skyRig.labels) {
              const el = labelDomRefs.current[label.key];
              if (!el) continue;

              const focus = Math.max(0, 1 - Math.abs(stage - label.stopIndex));
              if (focus <= 0.03) {
                el.style.opacity = "0";
                continue;
              }

              projVec.copy(label.dir).multiplyScalar(45).applyQuaternion(skyRig.skyGroup.quaternion);
              projVec.project(skyCamera);

              if (projVec.z > 1 || Math.abs(projVec.x) > 0.96 || Math.abs(projVec.y) > 0.94) {
                el.style.opacity = "0";
                continue;
              }

              const lx = (projVec.x * 0.5 + 0.5) * cw;
              const ly = (0.5 - projVec.y * 0.5) * ch;

              const insideEarth = Math.hypot(lx - earthCxPx, ly - earthCyPx) < earthRadiusPx + 22;
              const behindNav = ly < 64;
              const behindCopyDesktop = isWide && lx < cw * 0.37 && ly > ch * 0.25 && ly < ch * 0.78;
              const behindCopyMobile = !isWide && ly < 268;

              if (insideEarth || behindNav || behindCopyDesktop || behindCopyMobile) {
                el.style.opacity = "0";
                continue;
              }

              el.style.opacity = String(0.92 * focus);
              el.style.transform = label.isStar
                ? `translate3d(${lx.toFixed(1)}px, ${ly.toFixed(1)}px, 0) translate(10px, -50%)`
                : `translate3d(${lx.toFixed(1)}px, ${ly.toFixed(1)}px, 0) translate(-50%, -130%)`;
            }
            return;
          }
        } else if (presetRef.current === "moon-phases") {
          const moonStage = fourStopStage(p);
          const moonNorm = moonStage / 3;
          const targetY = isWide ? 0.20 : 0.26;
          const targetScale = isWide
            ? lerp(0.74, 0.80, moonNorm)
            : lerp(0.46, 0.50, moonNorm);

          root.position.x = lerp(root.position.x, 0, smooth);
          root.position.y = lerp(root.position.y, targetY, smooth);
          root.rotation.y = lerp(root.rotation.y, 0.20 + moonNorm * 0.65, smooth);
          const nextS = lerp(root.scale.x, targetScale, smooth);
          root.scale.setScalar(nextS);

          // Luz solar recorriendo Luna nueva (16°), Cuarto creciente (92°), Luna llena (178°) y Cuarto menguante (268°)
          const phaseDeg =
            moonStage <= 1
              ? lerp(16, 92, moonStage)
              : moonStage <= 2
                ? lerp(92, 178, moonStage - 1)
                : lerp(178, 268, moonStage - 2);
          const rad = ((phaseDeg - 180) * Math.PI) / 180;
          targetMoonLightPos.set(-Math.sin(rad) * 6, 1.05, Math.cos(rad) * 6);
          keyLight.position.lerp(targetMoonLightPos, smooth);
        } else if (presetRef.current === "saturn-showcase") {
          const targetScale = isWide ? lerp(1.04, 1.18, p) : lerp(0.86, 1.02, p);
          root.position.set(0, isWide ? 0.04 : 0.16, 0);
          root.rotation.y = lerp(root.rotation.y, -0.6 + p * 1.4, smooth);
          root.rotation.x = lerp(root.rotation.x, 0.10 + p * 0.50, smooth);
          root.rotation.z = lerp(root.rotation.z, 0.44 - p * 0.58, smooth);
          const nextS = lerp(root.scale.x, targetScale, smooth);
          root.scale.setScalar(nextS);
        }
      } else if (root) {
        if (autoRotateRef.current && !isDraggingRef.current) {
          const target = spinGroupRef.current ?? root;
          target.rotation.y += delta * 0.22;
        }
      }

      controls?.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      registerCaptureRef.current?.(null);
      controls?.removeEventListener("start", handleControlsStart);
      controls?.removeEventListener("end", handleControlsEnd);
      intersection.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pagehide", handleVisibility);
      controls?.dispose();
      controlsRef.current = null;
      spinGroupRef.current = null;
      skyRig?.dispose();
      for (const g of disposableGeometries) g.dispose();
      for (const m of disposableMaterials) m.dispose();
      renderer.dispose();
    };
  }, [activated, model.id, model.obliquityDeg, model.optimizedGlb, model.defaultScale, model.proceduralFallback, scrollProgressRef]);

  const handleReset = () => {
    controlsRef.current?.reset();
    if (cameraRef.current) {
      cameraRef.current.position.set(0, 0.25, 5.1);
    }
    if (spinGroupRef.current) {
      spinGroupRef.current.rotation.set(0, 0, 0);
    } else if (modelRootRef.current) {
      modelRootRef.current.rotation.set(0, 0, 0);
    }
  };

  const handleZoomStep = (deltaZ: number) => {
    const cam = cameraRef.current;
    if (!cam) return;
    const len = cam.position.length();
    const nextLen = Math.max(3.1, Math.min(7.2, len + deltaZ));
    cam.position.setLength(nextLen);
  };

  const wrapperClass = frameless
    ? `relative w-full overflow-hidden bg-transparent ${heightClass}`
    : `relative w-full overflow-hidden rounded-[22px] border border-[var(--border-subtle)] bg-[radial-gradient(circle_at_50%_40%,#111830_0%,#070913_80%)] ${heightClass}`;

  return (
    <div className={wrapperClass}>
      <div
        ref={containerRef}
        role="region"
        className={`h-full w-full ${
          mode === "scrolly"
            ? "pointer-events-none select-none"
            : interactiveActive
              ? "cursor-grab active:cursor-grabbing"
              : "pointer-events-none select-none"
        }`}
        aria-label={`Vista 3D de ${model.name}`}
      />

      {mode === "scrolly" && scrollyPreset === "earth-tour" ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden select-none"
        >
          {EARTH_TOUR_LABEL_META.map((lbl) => (
            <span
              key={lbl.key}
              ref={(el) => {
                labelDomRefs.current[lbl.key] = el;
              }}
              className={`absolute top-0 left-0 whitespace-nowrap text-[11.5px] font-medium tracking-wide drop-shadow-[0_1px_6px_rgba(7,9,19,0.95)] transition-none ${
                lbl.isStar
                  ? "text-[var(--accent-cyan)]"
                  : "text-[var(--accent-gold)]"
              }`}
              style={{ opacity: 0 }}
            >
              {lbl.text}
            </span>
          ))}
        </div>
      ) : null}

      {loading ? (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2">
          <Box
            size={22}
            strokeWidth={1.85}
            className="animate-pulse text-[var(--accent-gold)]"
            aria-hidden="true"
          />
          <span className="font-telemetry text-xs text-[var(--text-secondary)]">
            Cargando vista 3D...
          </span>
        </div>
      ) : null}

      {loadNotice ? (
        <div className="pointer-events-none absolute top-3 left-3 rounded-full bg-[rgba(7,9,19,0.8)] px-3 py-1 text-xs text-[var(--text-secondary)]">
          {loadNotice}
        </div>
      ) : null}

      {mode === "interactive" ? (
        <div className="liquid-glass absolute bottom-3 left-1/2 flex max-w-[calc(100%-1rem)] -translate-x-1/2 items-center gap-0.5 rounded-full px-1.5 py-1.5 sm:gap-1 sm:px-2">
          <button
            type="button"
            onClick={() => setInteractiveActive((prev) => !prev)}
            className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-colors duration-150 sm:px-3 ${
              interactiveActive
                ? "bg-[var(--accent-gold)] text-[var(--accent-gold-ink)]"
                : "text-[var(--text-primary)] hover:bg-[rgba(244,246,251,0.1)]"
            }`}
          >
            {interactiveActive ? (
              <Check size={14} strokeWidth={2} aria-hidden="true" />
            ) : (
              <Hand size={14} strokeWidth={1.85} aria-hidden="true" />
            )}
            <span className="whitespace-nowrap">
              {interactiveActive ? "Listo" : "Girar modelo"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAutoRotate((prev) => !prev)}
            className="flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[rgba(244,246,251,0.1)] sm:px-3"
            aria-label={autoRotate ? "Pausar rotación" : "Rotar"}
          >
            {autoRotate ? (
              <Pause size={14} strokeWidth={1.85} aria-hidden="true" />
            ) : (
              <Play size={14} strokeWidth={1.85} aria-hidden="true" />
            )}
            {!compact ? (
              <span className="hidden sm:inline">{autoRotate ? "Pausar" : "Rotar"}</span>
            ) : null}
          </button>

          <button
            type="button"
            onClick={() => handleZoomStep(-0.7)}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[var(--text-primary)] transition-colors duration-150 hover:bg-[rgba(244,246,251,0.1)]"
            aria-label="Acercar modelo"
          >
            <Plus size={14} strokeWidth={1.85} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => handleZoomStep(0.7)}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[var(--text-primary)] transition-colors duration-150 hover:bg-[rgba(244,246,251,0.1)]"
            aria-label="Alejar modelo"
          >
            <Minus size={14} strokeWidth={1.85} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[rgba(244,246,251,0.1)] sm:px-3"
            aria-label="Centrar vista"
          >
            <RotateCcw size={14} strokeWidth={1.85} aria-hidden="true" />
            {!compact ? <span className="hidden sm:inline">Centrar</span> : null}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function buildFallbackMesh(kind: NasaModelSpec["proceduralFallback"]): THREE.Object3D {
  const group = new THREE.Group();
  const colors: Record<NasaModelSpec["proceduralFallback"], number> = {
    moon: 0xb9bec9,
    earth: 0x3b78b8,
    saturn: 0xd9c28f,
    jupiter: 0xc99c72,
    mars: 0xc9664c,
    jwst: 0xe8c167,
  };

  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 36),
    new THREE.MeshStandardMaterial({
      color: colors[kind],
      roughness: kind === "jwst" ? 0.25 : 0.82,
      metalness: kind === "jwst" ? 0.85 : 0.05,
    })
  );
  group.add(sphere);

  if (kind === "saturn") {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.35, 2.25, 64),
      new THREE.MeshStandardMaterial({
        color: 0xd8c398,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
        roughness: 0.7,
      })
    );
    ring.rotation.x = Math.PI / 2.3;
    group.add(ring);
  }
  return group;
}
