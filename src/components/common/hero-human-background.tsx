"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import * as CANNON from "cannon-es";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  HumanAnimationController,
  type AnimationState,
  type LoadedClipStatus,
} from "@/lib/three/human-animation-controller";

interface HeroHumanBackgroundProps {
  activeState: AnimationState;
  paused: boolean;
  speed: number;
  onStatusUpdate?: (statuses: LoadedClipStatus[]) => void;
  onReady?: () => void;
}

function createFootballTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#F8FAFC";
  ctx.fillRect(0, 0, 512, 256);

  const cols = 8;
  const rows = 4;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = (c + (r % 2) * 0.5) * (512 / cols);
      const cy = (r + 0.5) * (256 / rows);
      const isOrange = (r + c) % 3 === 0;
      const isBlack = (r + c) % 2 === 0;
      if (!isBlack && !isOrange) continue;

      ctx.fillStyle = isOrange ? "#FF5500" : "#111115";
      ctx.beginPath();
      for (let k = 0; k < 5; k++) {
        const angle = (k * Math.PI * 2) / 5 - Math.PI / 2;
        const px = cx + Math.cos(angle) * 20;
        const py = cy + Math.sin(angle) * 20;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.strokeStyle = "rgba(9,9,11,0.28)";
  ctx.lineWidth = 2;
  for (let y = 0; y < 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTurfPitchTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;

  // Dark stadium turf stripes
  const stripes = 12;
  const sw = canvas.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#0F2217" : "#132A1D";
    ctx.fillRect(i * sw, 0, sw, canvas.height);
  }

  // Crisp white chalk lines & orange accent ring
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 6;
  ctx.strokeRect(40, 40, 944, 944);
  ctx.beginPath();
  ctx.moveTo(40, 512);
  ctx.lineTo(984, 512);
  ctx.stroke();

  ctx.strokeStyle = "rgba(255,85,0,0.75)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(512, 512, 130, 0, Math.PI * 2);
  ctx.stroke();

  // Radial alpha vignette so pitch blends seamlessly into dark background
  const grad = ctx.createRadialGradient(512, 512, 180, 512, 512, 512);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(0.75, "rgba(0,0,0,0.35)");
  grad.addColorStop(1, "rgba(0,0,0,1)");
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function HeroHumanBackground({
  activeState,
  paused,
  speed,
  onStatusUpdate,
  onReady,
}: HeroHumanBackgroundProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<HumanAnimationController | null>(null);
  const stateRef = useRef<AnimationState>(activeState);
  const resetBallFnRef = useRef<((st: AnimationState) => void) | null>(null);

  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);

  // Sync external state changes into controller & physics ball placement
  useEffect(() => {
    stateRef.current = activeState;
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    ctrl.setState(activeState, 0.25);
    resetBallFnRef.current?.(activeState);
  }, [activeState]);

  useEffect(() => {
    controllerRef.current?.setPaused(paused);
  }, [paused]);

  useEffect(() => {
    controllerRef.current?.setSpeed(speed);
  }, [speed]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      queueMicrotask(() => setWebglUnavailable(true));
      return;
    }

    const isMobile = window.innerWidth < 768;
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.28;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Realistic PBR Studio Environment Reflections (skin, eyes, leather football)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.72;

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    const baseCam = new THREE.Vector3(isMobile ? 0.15 : -0.45, 1.55, isMobile ? 5.8 : 4.85);
    camera.position.copy(baseCam);

    // =========================================================
    // AAA STADIUM & STUDIO PBR LIGHTING (CLEARLY LIT ATHLETE)
    // =========================================================
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x27272a, 1.25);
    scene.add(hemiLight);

    // Front-top key light illuminating face, jersey, and sneakers
    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.8);
    keyLight.position.set(2.5, 6.2, 5.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.camera.left = -4.5;
    keyLight.shadow.camera.right = 4.5;
    keyLight.shadow.camera.top = 4.5;
    keyLight.shadow.camera.bottom = -4.5;
    keyLight.shadow.bias = -0.0004;
    scene.add(keyLight);

    // Front soft bounce fill so dark athletic kit shows muscle & fabric detail
    const frontFill = new THREE.DirectionalLight(0xe0f2fe, 1.35);
    frontFill.position.set(-2.5, 2.2, 4.5);
    scene.add(frontFill);

    // Blaze Orange rim backlight separating silhouette against Obsidian backdrop
    const orangeRim = new THREE.SpotLight(0xff5500, 52, 18, Math.PI / 3.2, 0.55, 1.2);
    orangeRim.position.set(-1.8, 3.8, -3.5);
    scene.add(orangeRim);

    // Cool stadium rim light on opposite edge
    const coolRim = new THREE.SpotLight(0x60a5fa, 28, 18, Math.PI / 3.2, 0.6, 1.2);
    coolRim.position.set(3.8, 3.2, -3.0);
    scene.add(coolRim);

    // =========================================================
    // GROUND STAGE + SHADOW RECEIVER + WATER SURFACE
    // =========================================================
    const anchorX = isMobile ? 0 : 1.05;

    const turfTex = createTurfPitchTexture();
    const turfGeo = new THREE.CircleGeometry(3.8, 64);
    turfGeo.rotateX(-Math.PI / 2);
    const turfMat = new THREE.MeshStandardMaterial({
      map: turfTex,
      roughness: 0.88,
      metalness: 0.02,
      transparent: true,
      opacity: 0.85,
    });
    const turfDisc = new THREE.Mesh(turfGeo, turfMat);
    turfDisc.position.set(anchorX, 0.002, 0.4);
    turfDisc.receiveShadow = true;
    scene.add(turfDisc);

    const shadowPlaneGeo = new THREE.PlaneGeometry(16, 16);
    shadowPlaneGeo.rotateX(-Math.PI / 2);
    const shadowPlaneMat = new THREE.ShadowMaterial({ opacity: 0.55 });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.position.y = 0.005;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    // Animated Translucent 3D Pool Water (visible only in Swim / Dive)
    const waterGeo = new THREE.CircleGeometry(3.4, 56);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      emissive: 0x082f49,
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1,
      transparent: true,
      opacity: 0,
    });
    const waterDisc = new THREE.Mesh(waterGeo, waterMat);
    waterDisc.position.set(anchorX, 0.35, 0.4);
    scene.add(waterDisc);

    // =========================================================
    // CANNON-ES REAL-TIME RIGID-BODY FOOTBALL PHYSICS WORLD
    // =========================================================
    const physicsWorld = new CANNON.World({
      gravity: new CANNON.Vec3(0, -9.82, 0),
    });

    const groundPhysMat = new CANNON.Material("turf");
    const ballPhysMat = new CANNON.Material("football");
    const turfBallContact = new CANNON.ContactMaterial(groundPhysMat, ballPhysMat, {
      friction: 0.42,
      restitution: 0.62,
    });
    physicsWorld.addContactMaterial(turfBallContact);

    const groundBody = new CANNON.Body({
      type: CANNON.Body.STATIC,
      shape: new CANNON.Plane(),
      material: groundPhysMat,
    });
    groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    physicsWorld.addBody(groundBody);

    const BALL_RADIUS = 0.115; // Regulation FIFA Size 5 radius (~11.5 cm)
    const ballBody = new CANNON.Body({
      mass: 0.43, // 430 grams
      shape: new CANNON.Sphere(BALL_RADIUS),
      material: ballPhysMat,
      linearDamping: 0.18,
      angularDamping: 0.25,
    });
    physicsWorld.addBody(ballBody);

    const ballTex = createFootballTexture();
    const ballGeo = new THREE.SphereGeometry(BALL_RADIUS, 36, 36);
    const ballMat = new THREE.MeshStandardMaterial({
      map: ballTex,
      roughness: 0.34,
      metalness: 0.08,
    });
    const footballMesh = new THREE.Mesh(ballGeo, ballMat);
    footballMesh.castShadow = true;
    footballMesh.receiveShadow = true;
    scene.add(footballMesh);

    // Character Anchor Group
    const stageGroup = new THREE.Group();
    stageGroup.position.set(anchorX, 0, 0);
    scene.add(stageGroup);

    // Ball strike / contact tracking
    let hasKickedThisCycle = false;
    let kickCooldownTimer = 0;
    const prevRightFootPos = new THREE.Vector3();
    const currRightFootPos = new THREE.Vector3();
    const currLeftFootPos = new THREE.Vector3();
    let hasPrevFoot = false;

    const getSpotPosition = (st: AnimationState): THREE.Vector3 => {
      const currentX = window.innerWidth < 768 ? 0 : 1.05;
      if (st === "kicking") {
        // Exact measured penalty spot for Soccer_Penalty_Kick.fbx:
        // Character starts at stageGroup (currentX, 0, -1.25) rotated +0.18 rad;
        // Strike happens at character-local (-0.82, 0.115, 2.32) -> world spot!
        const localSpot = new THREE.Vector3(-0.78, BALL_RADIUS, 2.3);
        localSpot.applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.18);
        return new THREE.Vector3(currentX + localSpot.x, BALL_RADIUS, -1.25 + localSpot.z);
      }
      if (st === "left_kick") {
        return new THREE.Vector3(currentX + 0.04, BALL_RADIUS, 0.78);
      }
      return new THREE.Vector3(currentX + 0.32, BALL_RADIUS, 0.45);
    };

    const resetBallToSpot = (st: AnimationState) => {
      const spot = getSpotPosition(st);
      ballBody.position.set(spot.x, spot.y, spot.z);
      ballBody.velocity.set(0, 0, 0);
      ballBody.angularVelocity.set(0, 0, 0);
      ballBody.quaternion.set(0, 0, 0, 1);
      hasKickedThisCycle = false;
      kickCooldownTimer = 0;
      hasPrevFoot = false;
    };
    resetBallFnRef.current = resetBallToSpot;
    resetBallToSpot(activeState);

    // =========================================================
    // LOAD REALISTIC HUMAN ATHLETE GLB + ALL MIXAMO MOCAP CLIPS
    // =========================================================
    let disposed = false;
    const gltfLoader = new GLTFLoader();
    let athleteModel: THREE.Object3D | null = null;
    let rightToeBone: THREE.Object3D | null = null;
    let leftFootBone: THREE.Object3D | null = null;
    let hipsBone: THREE.Object3D | null = null;

    gltfLoader.load(
      "/models/athlete-david.glb",
      async (gltf) => {
        if (disposed) return;
        const model = gltf.scene;

        model.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            mesh.frustumCulled = false;
          }
        });

        athleteModel = model;
        stageGroup.add(model);

        const controller = new HumanAnimationController(model);
        controllerRef.current = controller;

        rightToeBone =
          model.getObjectByName("mixamorigRightToeBase") ??
          model.getObjectByName("mixamorigRightFoot") ??
          null;
        leftFootBone = model.getObjectByName("mixamorigLeftFoot") ?? null;
        hipsBone = model.getObjectByName("mixamorigHips") ?? null;

        await controller.loadAllClips((done, total) => {
          if (!disposed) {
            setLoadProgress(Math.round(50 + (done / total) * 50));
          }
        });

        if (disposed) {
          controller.dispose();
          return;
        }

        // Handle natural post-kick follow-through -> replay / celebration transition
        controller.onAnimationFinished((finishedState) => {
          if (disposed) return;
          if (finishedState === "kicking" || finishedState === "left_kick") {
            kickCooldownTimer = 1.1; // brief natural recovery before next approach
          } else if (
            finishedState === "jumping" ||
            finishedState === "turning" ||
            finishedState === "diving"
          ) {
            setTimeout(() => {
              if (!disposed && stateRef.current === finishedState) {
                controller.setState(finishedState, 0.25);
              }
            }, 450);
          }
        });

        controller.setState(stateRef.current, 0.1);
        controller.setPaused(paused || prefersReducedMotion);
        controller.setSpeed(speed);
        resetBallToSpot(stateRef.current);
        onStatusUpdate?.(controller.getAllStatuses());
        setIsLoaded(true);
        onReady?.();
      },
      (xhr) => {
        if (xhr.total > 0 && !disposed) {
          setLoadProgress(Math.round((xhr.loaded / xhr.total) * 50));
        }
      },
      () => {
        setWebglUnavailable(true);
      }
    );

    // =========================================================
    // MOUSE PARALLAX & PERFORMANCE VISIBILITY GUARDS
    // =========================================================
    const pointer = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let isTabVisible = !document.hidden;
    let isInViewport = true;
    const onVisibilityChange = () => {
      isTabVisible = !document.hidden;
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    const observer = new IntersectionObserver(
      (entries) => {
        isInViewport = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    observer.observe(container);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const mobileNow = w < 768;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      const ax = mobileNow ? 0 : 1.05;
      stageGroup.position.x = ax;
      turfDisc.position.x = ax;
      waterDisc.position.x = ax;
      baseCam.set(mobileNow ? 0.15 : -0.45, 1.55, mobileNow ? 5.8 : 4.85);
    };
    window.addEventListener("resize", handleResize);

    // =========================================================
    // RENDER & REAL PHYSICS LOOP
    // =========================================================
    let rafId = 0;
    let lastTimeMs = performance.now();
    let elapsed = 0;
    const footVelVec = new THREE.Vector3();

    const animate = (nowMs: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((nowMs - lastTimeMs) / 1000, 0.04);
      lastTimeMs = nowMs;
      elapsed += dt;

      if (!isTabVisible || !isInViewport) {
        return;
      }

      const ctrl = controllerRef.current;
      const st = stateRef.current;

      if (ctrl && athleteModel) {
        ctrl.update(dt);
        athleteModel.updateMatrixWorld(true);

        const currentAnchorX = window.innerWidth < 768 ? 0 : 1.05;

        // Position athlete cleanly per activity so root motion & foot contact align naturally
        if (st === "kicking") {
          stageGroup.position.set(currentAnchorX, 0, -1.25);
          athleteModel.rotation.y = 0.18;
        } else if (st === "left_kick") {
          stageGroup.position.set(currentAnchorX, 0, 0);
          athleteModel.rotation.y = -0.15;
        } else if (st === "swimming" || st === "diving") {
          stageGroup.position.set(currentAnchorX, 0, 0);
          athleteModel.rotation.y = Math.PI * 0.42;
        } else {
          stageGroup.position.set(currentAnchorX, 0, 0);
          athleteModel.rotation.y = -0.22;
        }

        // Scroll turf pitch texture at exact mocap locomotion speed to eliminate foot sliding
        const mocapSpeed = ctrl.getLinearSpeedMps(st);
        if (
          mocapSpeed > 0.1 &&
          (st === "walking" || st === "running" || st === "sprinting")
        ) {
          turfTex.offset.y -= mocapSpeed * dt * 0.13;
        }

        // Handle post-kick natural reset timer
        if (kickCooldownTimer > 0 && !paused) {
          kickCooldownTimer -= dt;
          if (kickCooldownTimer <= 0 && (st === "kicking" || st === "left_kick")) {
            resetBallToSpot(st);
            ctrl.setState(st, 0.2);
          }
        }

        // Water visibility for Swimming / Diving
        const wantWater = st === "swimming" || st === "diving";
        waterMat.opacity = THREE.MathUtils.lerp(waterMat.opacity, wantWater ? 0.65 : 0, 0.08);
        waterDisc.visible = waterMat.opacity > 0.02;
        turfDisc.visible = !wantWater;

        // Football visibility
        const showBall =
          st === "kicking" ||
          st === "left_kick" ||
          st === "idle" ||
          st === "celebrating" ||
          st === "running" ||
          st === "walking";
        footballMesh.visible = showBall;

        // =====================================================
        // REAL FOOT-TO-BALL CONTACT COLLISION -> CANNON-ES IMPULSE
        // Ball NEVER moves until actual foot bone reaches ball!
        // =====================================================
        if ((st === "kicking" || st === "left_kick") && rightToeBone && !paused) {
          rightToeBone.getWorldPosition(currRightFootPos);
          if (leftFootBone) leftFootBone.getWorldPosition(currLeftFootPos);

          if (hasPrevFoot && dt > 0.0001) {
            footVelVec.copy(currRightFootPos).sub(prevRightFootPos).divideScalar(dt);
          } else {
            footVelVec.set(0, 0, 0);
          }
          prevRightFootPos.copy(currRightFootPos);
          hasPrevFoot = true;

          const distToBall = Math.hypot(
            currRightFootPos.x - ballBody.position.x,
            currRightFootPos.z - ballBody.position.z
          );
          const heightDiff = Math.abs(currRightFootPos.y - ballBody.position.y);
          const animTime = ctrl.getActionTime();

          // Exact contact window during forward leg swing (t > 0.45s for penalty / > 0.35s for pass)
          const minStrikeTime = st === "kicking" ? 0.55 : 0.32;
          if (
            !hasKickedThisCycle &&
            animTime >= minStrikeTime &&
            distToBall <= 0.36 &&
            heightDiff <= 0.42 &&
            footVelVec.length() > 1.8
          ) {
            hasKickedThisCycle = true;
            // Launch football along foot swing direction + realistic upward loft & topspin
            const dir = footVelVec.clone().normalize();
            const power = st === "kicking" ? 4.8 : 2.9;
            const loft = st === "kicking" ? 2.1 : 0.55;
            ballBody.applyImpulse(
              new CANNON.Vec3(dir.x * power, loft, Math.max(0.6, dir.z) * power)
            );
            ballBody.angularVelocity.set(8, -4, 6);
          }
        }

        // Step Cannon-es physics world & sync 3D football mesh
        if (!paused) {
          physicsWorld.step(1 / 60, dt, 3);
        }
        footballMesh.position.set(
          ballBody.position.x,
          ballBody.position.y,
          ballBody.position.z
        );
        footballMesh.quaternion.set(
          ballBody.quaternion.x,
          ballBody.quaternion.y,
          ballBody.quaternion.z,
          ballBody.quaternion.w
        );

        // Keep idle ball tucked neatly beside athlete's feet
        if (st === "idle" && hipsBone) {
          const spot = getSpotPosition("idle");
          ballBody.position.set(spot.x, BALL_RADIUS, spot.z);
          ballBody.velocity.set(0, 0, 0);
        }
      }

      // Smooth cinematic mouse-reactive camera
      const targetCamX = baseCam.x + pointer.x * 0.28;
      const targetCamY = baseCam.y - pointer.y * 0.14 + Math.sin(elapsed * 0.5) * 0.025;
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetCamX, 0.05);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetCamY, 0.05);

      const lookX = window.innerWidth < 768 ? 0 : 0.42;
      camera.lookAt(lookX, 0.96, 0.2);

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", handleResize);
      controllerRef.current?.dispose();
      envTarget.dispose();
      pmrem.dispose();
      turfTex.dispose();
      turfGeo.dispose();
      turfMat.dispose();
      shadowPlaneGeo.dispose();
      shadowPlaneMat.dispose();
      waterGeo.dispose();
      waterMat.dispose();
      ballTex.dispose();
      ballGeo.dispose();
      ballMat.dispose();
      renderer.dispose();
    };
    // Scene initializes once; state/speed/paused updates sync via dedicated effects.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (webglUnavailable) {
    return (
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#09090B] via-[#121218] to-[#1f1008]"
        aria-hidden="true"
      />
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div ref={containerRef} className="h-full w-full" />
      {!isLoaded && (
        <div className="absolute bottom-6 right-6 rounded-full border border-white/10 bg-black/85 px-3.5 py-1.5 font-mono-tech text-[11px] font-bold text-zinc-200 backdrop-blur-md">
          Loading Human Athlete &amp; Mocap Clips... {loadProgress}%
        </div>
      )}
    </div>
  );
}
