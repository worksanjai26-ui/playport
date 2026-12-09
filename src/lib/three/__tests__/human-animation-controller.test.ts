import fs from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { describe, expect, it } from "vitest";
import {
  ANIMATION_SPECS,
  HumanAnimationController,
} from "@/lib/three/human-animation-controller";
import { retargetMixamoFbxClip } from "@/lib/three/mixamo-retarget";

function createDavidLikeArmature() {
  const root = new THREE.Group();
  const armature = new THREE.Group();
  armature.name = "Armature";
  armature.scale.setScalar(0.01);
  armature.rotation.set(Math.PI / 2, 0, 0);
  root.add(armature);

  const hips = new THREE.Bone();
  hips.name = "mixamorig:Hips";
  armature.add(hips);

  const spine = new THREE.Bone();
  spine.name = "mixamorig:Spine";
  hips.add(spine);

  const rightUpLeg = new THREE.Bone();
  rightUpLeg.name = "mixamorig:RightUpLeg";
  hips.add(rightUpLeg);

  const rightLeg = new THREE.Bone();
  rightLeg.name = "mixamorig:RightLeg";
  rightUpLeg.add(rightLeg);

  const rightFoot = new THREE.Bone();
  rightFoot.name = "mixamorig:RightFoot";
  rightLeg.add(rightFoot);

  return { root, hips };
}

describe("Mixamo Retargeting & HumanAnimationController", () => {
  it("retargets every real Mixamo FBX clip cleanly onto David Z-up Armature", () => {
    const loader = new FBXLoader();
    const { root, hips } = createDavidLikeArmature();
    const controller = new HumanAnimationController(root);
    const mixer = controller.mixer;

    for (const spec of ANIMATION_SPECS) {
      const fbxPath = path.resolve(process.cwd(), "public", spec.fbxFile.slice(1));
      expect(fs.existsSync(fbxPath)).toBe(true);

      const buf = fs.readFileSync(fbxPath);
      const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
      const fbx = loader.parse(ab, "");
      const rawClip = fbx.animations[0];
      expect(rawClip).toBeDefined();

      const { clip, linearSpeedMps } = retargetMixamoFbxClip(rawClip, spec.state, {
        extractHorizontalVelocity: spec.extractHorizontalVelocity,
      });
      expect(clip.tracks.length).toBeGreaterThan(20);

      if (spec.state === "walking" || spec.state === "running" || spec.state === "sprinting") {
        expect(linearSpeedMps).toBeGreaterThan(1.0);
      }

      const action = mixer.clipAction(clip);
      action.play();
      mixer.setTime(0.1);
      root.updateMatrixWorld(true);

      const worldHips = new THREE.Vector3();
      hips.getWorldPosition(worldHips);
      // Confirm upright human hip height (~0.6m to ~1.1m) and NOT flipped underground
      expect(worldHips.y).toBeGreaterThan(0.5);
      expect(worldHips.y).toBeLessThan(1.25);
      action.stop();
    }

    controller.dispose();
  });
});
