"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export type SportScene = "football" | "swimming" | "badminton";

interface ThreeSportCanvasProps {
  sceneType: SportScene;
}

function createTurfTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;

  // Dark sporty turf stripes
  const stripeCount = 12;
  const stripeW = canvas.width / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#0D2418" : "#112D1E";
    ctx.fillRect(i * stripeW, 0, stripeW, canvas.height);
  }

  // Subtle turf grain
  ctx.fillStyle = "rgba(255,255,255,0.03)";
  for (let i = 0; i < 4000; i++) {
    ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2);
  }

  // Crisp pitch lines
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 8;
  ctx.strokeRect(48, 48, 928, 928);

  // Penalty box & halfway line
  ctx.beginPath();
  ctx.moveTo(48, 512);
  ctx.lineTo(976, 512);
  ctx.stroke();

  // Penalty area top (goal side)
  ctx.strokeRect(256, 48, 512, 210);
  ctx.strokeRect(362, 48, 300, 90);

  // Blaze orange center circle
  ctx.strokeStyle = "#FF5500";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(512, 512, 110, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createFootballTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#F8FAFC";
  ctx.fillRect(0, 0, 512, 256);

  // Hex/pentagon geometric sport panels (black + blaze orange)
  const cols = 8;
  const rows = 4;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = (c + (r % 2) * 0.5) * (512 / cols);
      const cy = (r + 0.5) * (256 / rows);
      const isOrange = (r + c) % 3 === 0;
      const isBlack = (r + c) % 2 === 0;
      if (!isBlack && !isOrange) continue;

      ctx.fillStyle = isOrange ? "#FF5500" : "#09090B";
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

  // Seam lines
  ctx.strokeStyle = "rgba(9,9,11,0.25)";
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

function createCourtTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#101014";
  ctx.fillRect(0, 0, 1024, 1024);

  // Wood plank subtle lines
  ctx.strokeStyle = "rgba(255,255,255,0.035)";
  ctx.lineWidth = 2;
  for (let x = 0; x < 1024; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 1024);
    ctx.stroke();
  }

  // Outer BWF court lines
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 8;
  ctx.strokeRect(110, 70, 804, 884);
  ctx.strokeRect(160, 70, 704, 884);

  // Service lines
  ctx.beginPath();
  ctx.moveTo(110, 390);
  ctx.lineTo(914, 390);
  ctx.moveTo(110, 634);
  ctx.lineTo(914, 634);
  ctx.moveTo(512, 70);
  ctx.lineTo(512, 390);
  ctx.moveTo(512, 634);
  ctx.lineTo(512, 954);
  ctx.stroke();

  // Center blaze orange line under net
  ctx.strokeStyle = "#FF5500";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(90, 512);
  ctx.lineTo(934, 512);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function ThreeSportCanvas({ sceneType }: ThreeSportCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      queueMicrotask(() => setWebglError(true));
      return;
    }

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 310;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070709);
    scene.fog = new THREE.FogExp2(0x070709, 0.045);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 3.6, 8.6);
    camera.lookAt(0, 0.7, 0);

    // Studio & Stadium Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
    keyLight.position.set(5, 10, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 30;
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.camera.top = 8;
    keyLight.shadow.camera.bottom = -8;
    scene.add(keyLight);

    const orangeRim = new THREE.SpotLight(0xff5500, 48, 26, Math.PI / 4, 0.55, 1.5);
    orangeRim.position.set(-5, 6, -4);
    scene.add(orangeRim);

    const fillLight = new THREE.PointLight(0x38bdf8, 6, 18);
    fillLight.position.set(4, 3, -5);
    scene.add(fillLight);

    // Track disposable resources
    const texturesToDispose: THREE.Texture[] = [];
    const geometriesToDispose: THREE.BufferGeometry[] = [];
    const materialsToDispose: THREE.Material[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T) => {
      geometriesToDispose.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T) => {
      materialsToDispose.push(m);
      return m;
    };

    // Ambient Stadium Particles
    const starCount = 160;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 16;
      starPositions[i * 3 + 1] = Math.random() * 6 + 0.3;
      starPositions[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    const starGeo = trackGeo(new THREE.BufferGeometry());
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const starMat = trackMat(
      new THREE.PointsMaterial({
        color: 0xff6a1a,
        size: 0.055,
        transparent: true,
        opacity: 0.55,
      })
    );
    const ambientParticles = new THREE.Points(starGeo, starMat);
    scene.add(ambientParticles);

    // Mouse parallax
    const pointer = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointer.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    container.addEventListener("pointermove", onPointerMove);

    let updateScene: (t: number, dt: number) => void = () => {};

    // =========================================================
    // SCENE 1: FOOTBALL TURF STRIKE
    // =========================================================
    if (sceneType === "football") {
      camera.position.set(-2.6, 3.1, 7.6);
      const turfTex = createTurfTexture();
      texturesToDispose.push(turfTex);

      const pitchGeo = trackGeo(new THREE.PlaneGeometry(14, 14));
      const pitchMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: turfTex,
          roughness: 0.72,
          metalness: 0.08,
        })
      );
      const pitch = new THREE.Mesh(pitchGeo, pitchMat);
      pitch.rotation.x = -Math.PI / 2;
      pitch.receiveShadow = true;
      scene.add(pitch);

      // 3D Goal Frame at z = -4.2
      const goalGroup = new THREE.Group();
      goalGroup.position.set(0, 0, -4.2);
      const postMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.25,
          metalness: 0.6,
        })
      );
      const postGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 16));
      const leftPost = new THREE.Mesh(postGeo, postMat);
      leftPost.position.set(-2.2, 1.1, 0);
      leftPost.castShadow = true;
      const rightPost = new THREE.Mesh(postGeo, postMat);
      rightPost.position.set(2.2, 1.1, 0);
      rightPost.castShadow = true;

      const barGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 4.52, 16));
      const crossbar = new THREE.Mesh(barGeo, postMat);
      crossbar.rotation.z = Math.PI / 2;
      crossbar.position.set(0, 2.2, 0);
      crossbar.castShadow = true;

      // Net mesh box
      const netGeo = trackGeo(new THREE.BoxGeometry(4.4, 2.2, 1.2, 12, 6, 4));
      const netMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xff5500,
          wireframe: true,
          transparent: true,
          opacity: 0.28,
        })
      );
      const netMesh = new THREE.Mesh(netGeo, netMat);
      netMesh.position.set(0, 1.1, -0.62);

      goalGroup.add(leftPost, rightPost, crossbar, netMesh);
      scene.add(goalGroup);

      // High-Detail 3D Soccer Ball
      const ballTex = createFootballTexture();
      texturesToDispose.push(ballTex);
      const ballGeo = trackGeo(new THREE.SphereGeometry(0.38, 48, 48));
      const ballMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: ballTex,
          roughness: 0.35,
          metalness: 0.15,
        })
      );
      const ball = new THREE.Mesh(ballGeo, ballMat);
      ball.castShadow = true;
      scene.add(ball);

      // Glowing 3D Ball Trail
      const trailCount = 22;
      const trailMeshes: THREE.Mesh[] = [];
      const trailGeo = trackGeo(new THREE.SphereGeometry(0.18, 12, 12));
      for (let i = 0; i < trailCount; i++) {
        const tm = trackMat(
          new THREE.MeshBasicMaterial({
            color: i % 2 === 0 ? 0xff5500 : 0xffffff,
            transparent: true,
            opacity: 0,
          })
        );
        const m = new THREE.Mesh(trailGeo, tm);
        scene.add(m);
        trailMeshes.push(m);
      }

      // Impact Shockwave Ring
      const ringGeo = trackGeo(new THREE.TorusGeometry(0.55, 0.04, 16, 48));
      const ringMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xff5500,
          transparent: true,
          opacity: 0,
        })
      );
      const shockRing = new THREE.Mesh(ringGeo, ringMat);
      shockRing.position.set(0.95, 1.35, -4.35);
      scene.add(shockRing);

      const history: THREE.Vector3[] = [];
      updateScene = (t) => {
        const cycle = (t * 0.42) % 1; // ~2.4s loop
        let bx = 0;
        let by = 0.38;
        let bz = 3.2;

        if (cycle < 0.16) {
          // Ball tee-up pulse on penalty spot
          const p = cycle / 0.16;
          bx = -1.2;
          by = 0.38 + Math.sin(p * Math.PI) * 0.14;
          bz = 3.2;
          netMesh.scale.set(1, 1, 1);
          ringMat.opacity = 0;
        } else if (cycle < 0.72) {
          // Curved free-kick flight into top-right corner
          const p = (cycle - 0.16) / 0.56;
          const ease = 1 - Math.pow(1 - p, 2);
          bx = THREE.MathUtils.lerp(-1.2, 0.95, ease) + Math.sin(p * Math.PI) * 1.15;
          by = 0.38 + Math.sin(p * Math.PI * 0.85) * 2.15;
          bz = THREE.MathUtils.lerp(3.2, -4.45, p);
          ball.rotation.x -= 0.24;
          ball.rotation.z -= 0.18;
        } else {
          // Goal net impact + bounce drop
          const p = (cycle - 0.72) / 0.28;
          bx = THREE.MathUtils.lerp(0.95, 0.65, p);
          by = Math.max(0.38, THREE.MathUtils.lerp(1.4, 0.38, p * p));
          bz = -4.55 - Math.sin(p * Math.PI) * 0.35;
          netMesh.scale.z = 1 + Math.sin(p * Math.PI) * 0.22;
          shockRing.scale.setScalar(0.5 + p * 2.8);
          ringMat.opacity = Math.max(0, 1 - p * 1.2);
          ball.rotation.x -= 0.06;
        }

        ball.position.set(bx, by, bz);

        history.unshift(ball.position.clone());
        if (history.length > trailCount) history.pop();

        for (let i = 0; i < trailMeshes.length; i++) {
          const tm = trailMeshes[i];
          const mat = tm.material as THREE.MeshBasicMaterial;
          if (i < history.length && cycle >= 0.16 && cycle < 0.78) {
            tm.position.copy(history[i]);
            const fade = 1 - i / trailCount;
            tm.scale.setScalar(fade * 1.1);
            mat.opacity = fade * 0.55;
          } else {
            mat.opacity = 0;
          }
        }
      };
    }

    // =========================================================
    // SCENE 2: OLYMPIC POOL DIVE & 3D WATER PHYSICS
    // =========================================================
    if (sceneType === "swimming") {
      camera.position.set(0.4, 3.8, 7.8);
      fillLight.intensity = 16;

      // Pool Basin Surround
      const deckGeo = trackGeo(new THREE.BoxGeometry(15, 0.6, 12));
      const deckMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x121216, roughness: 0.6, metalness: 0.2 })
      );
      const deck = new THREE.Mesh(deckGeo, deckMat);
      deck.position.set(0, -0.45, 0);
      deck.receiveShadow = true;
      scene.add(deck);

      // Starting Block on Left
      const blockGroup = new THREE.Group();
      blockGroup.position.set(-4.2, 0.35, 0);
      const baseBlock = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.95, 0.75, 1.1)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.7, roughness: 0.3 }))
      );
      const topPlate = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.05, 0.12, 1.15)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xff5500, roughness: 0.35, metalness: 0.2 }))
      );
      topPlate.position.set(0.08, 0.42, 0);
      topPlate.rotation.z = -0.18;
      blockGroup.add(baseBlock, topPlate);
      scene.add(blockGroup);

      // Real-time Vertex-Animated 3D Water Mesh
      const waterGeo = trackGeo(new THREE.PlaneGeometry(13, 9.5, 76, 56));
      waterGeo.rotateX(-Math.PI / 2);
      const baseWaterPos = Float32Array.from(waterGeo.attributes.position.array);
      const waterMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0x0b4f75,
          emissive: 0x041e30,
          roughness: 0.1,
          metalness: 0.15,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
          transparent: true,
          opacity: 0.9,
          flatShading: false,
        })
      );
      const waterMesh = new THREE.Mesh(waterGeo, waterMat);
      waterMesh.position.set(0.5, 0.02, 0);
      waterMesh.receiveShadow = true;
      scene.add(waterMesh);

      // 3D Lane Rope Buoys (White + Orange)
      const buoys: THREE.Mesh[] = [];
      const buoyGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 12));
      buoyGeo.rotateZ(Math.PI / 2);
      const whiteBuoyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }));
      const orangeBuoyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xff5500, roughness: 0.3 }));
      for (const zLine of [-1.7, 1.7]) {
        for (let x = -3.4; x <= 5.4; x += 0.38) {
          const b = new THREE.Mesh(buoyGeo, Math.round(x * 2) % 2 === 0 ? orangeBuoyMat : whiteBuoyMat);
          b.position.set(x, 0.06, zLine);
          scene.add(b);
          buoys.push(b);
        }
      }

      // 3D Hydrodynamic Diver Pod + Streamline Trail
      const diverGeo = trackGeo(new THREE.CapsuleGeometry(0.2, 0.72, 12, 24));
      diverGeo.rotateZ(Math.PI / 2);
      const diverMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: 0xff5500,
          emissiveIntensity: 0.35,
          roughness: 0.2,
          metalness: 0.65,
        })
      );
      const diver = new THREE.Mesh(diverGeo, diverMat);
      diver.castShadow = true;
      scene.add(diver);

      // Splash Torus Shockwaves
      const rippleRings = [0, 1].map(() => {
        const r = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.5, 0.035, 16, 48)),
          trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }))
        );
        r.rotation.x = -Math.PI / 2;
        r.position.set(0.4, 0.06, 0);
        scene.add(r);
        return r;
      });

      // 3D Splash Droplet Spray
      const dropCount = 48;
      const dropPos = new Float32Array(dropCount * 3);
      const dropVel = Array.from({ length: dropCount }, () => ({
        vx: (Math.random() - 0.5) * 2.2,
        vy: Math.random() * 2.8 + 1.2,
        vz: (Math.random() - 0.5) * 2.2,
      }));
      const dropGeo = trackGeo(new THREE.BufferGeometry());
      dropGeo.setAttribute("position", new THREE.BufferAttribute(dropPos, 3));
      const dropMat = trackMat(
        new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.1, transparent: true, opacity: 0 })
      );
      const droplets = new THREE.Points(dropGeo, dropMat);
      scene.add(droplets);

      let lastSplashTime = -10;
      updateScene = (t) => {
        const cycle = (t * 0.36) % 1;
        let impactBoost = 0;

        // Diver parabolic launch -> clean water entry -> glide
        if (cycle < 0.48) {
          const p = cycle / 0.48;
          const x = THREE.MathUtils.lerp(-3.8, 0.4, p);
          const y = 0.85 + Math.sin(p * Math.PI * 0.92) * 1.95 - p * 0.95;
          diver.position.set(x, y, 0);
          diver.rotation.z = THREE.MathUtils.lerp(0.45, -0.82, p);
          diver.visible = true;
        } else if (cycle < 0.85) {
          const p = (cycle - 0.48) / 0.37;
          if (p < 0.08) lastSplashTime = t;
          const x = THREE.MathUtils.lerp(0.4, 4.2, p);
          const y = THREE.MathUtils.lerp(-0.18, -0.35, Math.sin(p * Math.PI * 0.5));
          diver.position.set(x, y, 0);
          diver.rotation.z = THREE.MathUtils.lerp(-0.65, 0.04, p);
          diver.visible = p < 0.78;
        } else {
          diver.visible = false;
        }

        // Splash animation since entry
        const sinceSplash = t - lastSplashTime;
        if (sinceSplash >= 0 && sinceSplash < 1.8) {
          impactBoost = Math.exp(-sinceSplash * 2.2);
          rippleRings.forEach((ring, idx) => {
            const rp = Math.max(0, sinceSplash - idx * 0.18);
            ring.scale.setScalar(0.35 + rp * 2.7);
            (ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 - rp * 0.65);
          });

          const posAttr = dropGeo.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < dropCount; i++) {
            const v = dropVel[i];
            posAttr.setXYZ(
              i,
              0.4 + v.vx * sinceSplash,
              Math.max(0.02, 0.1 + v.vy * sinceSplash - 4.8 * sinceSplash * sinceSplash),
              v.vz * sinceSplash
            );
          }
          posAttr.needsUpdate = true;
          dropMat.opacity = Math.max(0, 1 - sinceSplash * 1.1);
        } else {
          rippleRings.forEach((r) => ((r.material as THREE.MeshBasicMaterial).opacity = 0));
          dropMat.opacity = 0;
        }

        // Update 3D water mesh vertices
        const wAttr = waterGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < wAttr.count; i++) {
          const bx = baseWaterPos[i * 3];
          const bz = baseWaterPos[i * 3 + 2];
          const wave =
            Math.sin(bx * 1.3 + t * 2.8) * 0.055 +
            Math.cos(bz * 1.7 + t * 2.2) * 0.045;
          const dist = Math.hypot(bx - 0.0, bz);
          const radial =
            impactBoost > 0.02
              ? Math.sin(dist * 4.5 - sinceSplash * 11) * 0.18 * impactBoost * Math.exp(-dist * 0.32)
              : 0;
          wAttr.setY(i, wave + radial);
        }
        wAttr.needsUpdate = true;
        waterGeo.computeVertexNormals();

        // Bob buoys gently on waves
        for (const b of buoys) {
          b.position.y = 0.06 + Math.sin(b.position.x * 1.3 + t * 2.8) * 0.045;
        }
      };
    }

    // =========================================================
    // SCENE 3: BWF BADMINTON SMASH ARENA
    // =========================================================
    if (sceneType === "badminton") {
      camera.position.set(3.4, 3.2, 7.6);
      const courtTex = createCourtTexture();
      texturesToDispose.push(courtTex);

      const floor = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(13, 13)),
        trackMat(new THREE.MeshStandardMaterial({ map: courtTex, roughness: 0.35, metalness: 0.25 }))
      );
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      scene.add(floor);

      // 3D Net & Posts at z = 0
      const postMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.7, roughness: 0.2 }));
      const postGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 1.55, 14));
      const pL = new THREE.Mesh(postGeo, postMat);
      pL.position.set(-4.2, 0.77, 0);
      const pR = new THREE.Mesh(postGeo, postMat);
      pR.position.set(4.2, 0.77, 0);
      scene.add(pL, pR);

      const netBody = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(8.4, 0.85, 24, 6)),
        trackMat(
          new THREE.MeshBasicMaterial({
            color: 0xffffff,
            wireframe: true,
            transparent: true,
            opacity: 0.22,
          })
        )
      );
      netBody.position.set(0, 1.12, 0);
      scene.add(netBody);

      const tape = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(8.4, 0.07, 0.04)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xff5500, emissive: 0xff5500, emissiveIntensity: 0.4 }))
      );
      tape.position.set(0, 1.54, 0);
      scene.add(tape);

      // 3D Feathered Shuttlecock Group
      const shuttle = new THREE.Group();
      const cork = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.14, 24, 24)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }))
      );
      const band = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 24)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xff5500, emissive: 0xff5500, emissiveIntensity: 0.5 }))
      );
      band.position.y = 0.08;
      shuttle.add(cork, band);

      const featherGeo = trackGeo(new THREE.ConeGeometry(0.05, 0.42, 8));
      const featherMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5, transparent: true, opacity: 0.92 })
      );
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        const f = new THREE.Mesh(featherGeo, featherMat);
        f.position.set(Math.cos(angle) * 0.16, 0.28, Math.sin(angle) * 0.16);
        f.rotation.z = -Math.cos(angle) * 0.36;
        f.rotation.x = Math.sin(angle) * 0.36;
        shuttle.add(f);
      }
      shuttle.scale.setScalar(1.35);
      scene.add(shuttle);

      // 3D Smash Racket
      const racket = new THREE.Group();
      const head = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.48, 0.035, 12, 32)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xff5500, metalness: 0.8, roughness: 0.2 }))
      );
      head.scale.set(0.82, 1.12, 1);
      const shaft = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.025, 0.03, 0.95, 12)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.7, roughness: 0.2 }))
      );
      shaft.position.y = -0.95;
      racket.add(head, shaft);
      racket.position.set(-1.4, 2.35, -2.5);
      scene.add(racket);

      // Court Impact Ring
      const hitRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.45, 0.035, 14, 40)),
        trackMat(new THREE.MeshBasicMaterial({ color: 0xff5500, transparent: true, opacity: 0 }))
      );
      hitRing.rotation.x = -Math.PI / 2;
      hitRing.position.set(1.3, 0.05, 3.2);
      scene.add(hitRing);

      updateScene = (t) => {
        const cycle = (t * 0.45) % 1;
        if (cycle < 0.22) {
          // Racket cocking back + shuttle drop
          const p = cycle / 0.22;
          racket.rotation.x = THREE.MathUtils.lerp(-0.9, 0.25, p);
          racket.rotation.z = 0.25;
          shuttle.position.set(-1.35, THREE.MathUtils.lerp(3.1, 2.45, p), -2.4);
          shuttle.rotation.set(0, t * 4, 0.2);
          (hitRing.material as THREE.MeshBasicMaterial).opacity = 0;
        } else if (cycle < 0.7) {
          // High-speed jump smash over net
          const p = (cycle - 0.22) / 0.48;
          racket.rotation.x = THREE.MathUtils.lerp(0.25, 1.35, Math.min(1, p * 2.6));
          shuttle.position.set(
            THREE.MathUtils.lerp(-1.35, 1.3, p),
            THREE.MathUtils.lerp(2.45, 0.14, p * 0.92 + p * p * 0.08),
            THREE.MathUtils.lerp(-2.4, 3.2, p)
          );
          shuttle.rotation.set(2.15, t * 14, -0.3);
        } else {
          // Floor impact ripple
          const p = (cycle - 0.7) / 0.3;
          shuttle.position.set(1.3, 0.14, 3.2);
          shuttle.rotation.set(1.4, 0, 0.4);
          hitRing.scale.setScalar(0.5 + p * 3.0);
          (hitRing.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - p * 1.25);
        }
      };
    }

    // Resize Observer
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 310;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    // Render Loop
    let rafId = 0;
    const clock = new THREE.Clock();
    const baseCamPos = camera.position.clone();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = clock.getDelta();
      const elapsed = clock.getElapsedTime();

      ambientParticles.rotation.y = elapsed * 0.04;
      updateScene(elapsed, dt);

      // Smooth cinematic mouse-reactive camera orbit
      const targetX = baseCamPos.x + pointer.x * 0.85;
      const targetY = baseCamPos.y - pointer.y * 0.45 + Math.sin(elapsed * 0.9) * 0.08;
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, 0.06);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, 0.06);
      camera.lookAt(0, 0.65, 0);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      container.removeEventListener("pointermove", onPointerMove);
      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
      texturesToDispose.forEach((tx) => tx.dispose());
      renderer.dispose();
    };
  }, [sceneType]);

  if (webglError) {
    return (
      <div className="flex h-full w-full items-center justify-center rounded-2xl bg-[#070709] text-xs text-zinc-400">
        WebGL 3D acceleration unavailable in this browser context.
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="h-full w-full cursor-grab active:cursor-grabbing"
      aria-label="Interactive Three.js 3D Sports Arena"
    />
  );
}
