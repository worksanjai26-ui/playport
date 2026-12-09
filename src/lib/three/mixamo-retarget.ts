import * as THREE from "three";

export interface RetargetOptions {
  /**
   * When true, removes linear horizontal X/Z drift from Hips.position so looping
   * Walk/Run/Sprint clips loop seamlessly while returning the exact mocap velocity (m/s)
   * so world locomotion can move the character at true foot-locked speed.
   */
  extractHorizontalVelocity?: boolean;
}

export interface RetargetedClipResult {
  clip: THREE.AnimationClip;
  /** Forward mocap speed in meters/second (in character space) when horizontal drift is extracted. */
  linearSpeedMps: number;
}

/**
 * Retargets a raw Mixamo Y-up FBX AnimationClip (cm units, mixamorigHips)
 * onto a Blender-exported Mixamo GLB Armature (Z-up Armature @ 0.01 scale, +90deg X).
 */
export function retargetMixamoFbxClip(
  sourceClip: THREE.AnimationClip,
  clipName: string,
  options: RetargetOptions = {}
): RetargetedClipResult {
  const { extractHorizontalVelocity = false } = options;
  const qRxNeg90 = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(1, 0, 0),
    -Math.PI / 2
  );
  const tmpQuat = new THREE.Quaternion();
  const outTracks: THREE.KeyframeTrack[] = [];
  let linearSpeedMps = 0;

  for (const track of sourceClip.tracks) {
    // Normalize track node name (strip any ":" namespace so both mixamorig:Bone and mixamorigBone match)
    const dotIdx = track.name.indexOf(".");
    if (dotIdx === -1) continue;
    const rawNode = track.name.slice(0, dotIdx).replace(/:/g, "");
    const prop = track.name.slice(dotIdx + 1);

    // Ignore scale tracks (Armature carries 0.01 scale; bone scales stay 1,1,1)
    if (prop === "scale") continue;

    if (rawNode === "mixamorigHips" && prop === "position") {
      const vals = Float32Array.from(track.values);
      const count = vals.length / 3;
      const startX = vals[0];
      const startZ = vals[2];
      const endX = vals[(count - 1) * 3];
      const endZ = vals[(count - 1) * 3 + 2];

      if (extractHorizontalVelocity && sourceClip.duration > 0.05 && count > 1) {
        const dxMeters = (endX - startX) * 0.01;
        const dzMeters = (endZ - startZ) * 0.01;
        linearSpeedMps = Math.hypot(dxMeters, dzMeters) / sourceClip.duration;
      }

      for (let i = 0; i < count; i++) {
        const progress = count > 1 ? i / (count - 1) : 0;
        let px = vals[i * 3];
        const py = vals[i * 3 + 1]; // FBX vertical Y (up)
        let pz = vals[i * 3 + 2]; // FBX forward Z

        if (extractHorizontalVelocity) {
          // Keep natural per-stride hip sway/bob while removing forward drift for seamless looping
          px -= THREE.MathUtils.lerp(startX, endX, progress);
          pz -= THREE.MathUtils.lerp(startZ, endZ, progress);
        }

        // Convert Y-up (px, py, pz) into Armature Z-up local space: (px, pz, -py)
        vals[i * 3] = px;
        vals[i * 3 + 1] = pz;
        vals[i * 3 + 2] = -py;
      }

      outTracks.push(
        new THREE.VectorKeyframeTrack("mixamorigHips.position", Float32Array.from(track.times), vals)
      );
      continue;
    }

    if (rawNode === "mixamorigHips" && prop === "quaternion") {
      const vals = Float32Array.from(track.values);
      for (let i = 0; i < vals.length; i += 4) {
        tmpQuat.set(vals[i], vals[i + 1], vals[i + 2], vals[i + 3]);
        // Pre-multiply by R_x(-90deg) so Armature(+90deg X) * Hips = exact FBX world orientation
        tmpQuat.premultiply(qRxNeg90);
        vals[i] = tmpQuat.x;
        vals[i + 1] = tmpQuat.y;
        vals[i + 2] = tmpQuat.z;
        vals[i + 3] = tmpQuat.w;
      }
      outTracks.push(
        new THREE.QuaternionKeyframeTrack(
          "mixamorigHips.quaternion",
          Float32Array.from(track.times),
          vals
        )
      );
      continue;
    }

    if (prop === "quaternion") {
      outTracks.push(
        new THREE.QuaternionKeyframeTrack(
          `${rawNode}.quaternion`,
          Float32Array.from(track.times),
          Float32Array.from(track.values)
        )
      );
    }
  }

  return {
    clip: new THREE.AnimationClip(clipName, sourceClip.duration, outTracks),
    linearSpeedMps,
  };
}
