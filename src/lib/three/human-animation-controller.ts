import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { retargetMixamoFbxClip } from "@/lib/three/mixamo-retarget";

export type AnimationState =
  | "idle"
  | "walking"
  | "running"
  | "sprinting"
  | "kicking"
  | "left_kick"
  | "jumping"
  | "turning"
  | "celebrating"
  | "swimming"
  | "diving";

export interface AnimationClipSpec {
  state: AnimationState;
  label: string;
  fbxFile: string;
  loop: boolean;
  extractHorizontalVelocity: boolean;
  description: string;
}

export const ANIMATION_SPECS: AnimationClipSpec[] = [
  {
    state: "idle",
    label: "Idle",
    fbxFile: "/models/animations/Soccer_Idle.fbx",
    loop: true,
    extractHorizontalVelocity: true,
    description: "Mixamo Mocap: Soccer_Idle.fbx (Playing With Ball Idle)",
  },
  {
    state: "walking",
    label: "Walk",
    fbxFile: "/models/animations/Standard_Walk.fbx",
    loop: true,
    extractHorizontalVelocity: true,
    description: "Mixamo Mocap: Standard_Walk.fbx (Natural Human Walk)",
  },
  {
    state: "running",
    label: "Run",
    fbxFile: "/models/animations/Standard_Run.fbx",
    loop: true,
    extractHorizontalVelocity: true,
    description: "Mixamo Mocap: Standard_Run.fbx (Athletic Run)",
  },
  {
    state: "sprinting",
    label: "Sprint",
    fbxFile: "/models/animations/Sprint.fbx",
    loop: true,
    extractHorizontalVelocity: true,
    description: "Mixamo Mocap: Sprint.fbx (Full-Speed Sprint)",
  },
  {
    state: "kicking",
    label: "Kick (Right)",
    fbxFile: "/models/animations/Soccer_Penalty_Kick.fbx",
    loop: false,
    extractHorizontalVelocity: false,
    description: "Mixamo Mocap: Soccer_Penalty_Kick.fbx (Approach + Plant + Right-Foot Strike)",
  },
  {
    state: "left_kick",
    label: "Pass / Left",
    fbxFile: "/models/animations/Soccer_Pass.fbx",
    loop: false,
    extractHorizontalVelocity: false,
    description: "Mixamo Mocap: Soccer_Pass.fbx (Controlled Strike & Follow-Through)",
  },
  {
    state: "jumping",
    label: "Jump",
    fbxFile: "/models/animations/Standing_Jump.fbx",
    loop: false,
    extractHorizontalVelocity: false,
    description: "Mixamo Mocap: Standing_Jump.fbx (Crouch + Takeoff + Landing Compression)",
  },
  {
    state: "turning",
    label: "Turn",
    fbxFile: "/models/animations/Sprint_Turn.fbx",
    loop: false,
    extractHorizontalVelocity: false,
    description: "Mixamo Mocap: Sprint_Turn.fbx (Athletic 180° Pivot)",
  },
  {
    state: "celebrating",
    label: "Celebrate",
    fbxFile: "/models/animations/Victory.fbx",
    loop: true,
    extractHorizontalVelocity: true,
    description: "Mixamo Mocap: Victory.fbx (Goal Celebration)",
  },
  {
    state: "swimming",
    label: "Swim",
    fbxFile: "/models/animations/Swimming.fbx",
    loop: true,
    extractHorizontalVelocity: true,
    description: "Mixamo Mocap: Swimming.fbx (Underwater Swim)",
  },
  {
    state: "diving",
    label: "Dive",
    fbxFile: "/models/animations/Run_To_Dive.fbx",
    loop: false,
    extractHorizontalVelocity: false,
    description: "Mixamo Mocap: Run_To_Dive.fbx (Sprint Approach Dive)",
  },
];

export interface LoadedClipStatus {
  state: AnimationState;
  label: string;
  loaded: boolean;
  description: string;
  duration: number;
  linearSpeedMps: number;
}

export class HumanAnimationController {
  public readonly mixer: THREE.AnimationMixer;
  public readonly root: THREE.Object3D;
  private actions = new Map<AnimationState, THREE.AnimationAction>();
  private speeds = new Map<AnimationState, number>();
  private durations = new Map<AnimationState, number>();
  private specs = new Map<AnimationState, AnimationClipSpec>();
  private currentState: AnimationState = "idle";
  private currentAction: THREE.AnimationAction | null = null;
  private paused = false;
  private speed = 1;
  private onFinishCallback: ((finishedState: AnimationState) => void) | null = null;

  constructor(root: THREE.Object3D) {
    this.root = root;
    // Normalize ":" out of Mixamo bone names so retargeted FBX tracks bind cleanly
    root.traverse((obj) => {
      if ((obj as THREE.Bone).isBone && obj.name.includes(":")) {
        obj.name = obj.name.replace(/:/g, "");
      }
    });

    this.mixer = new THREE.AnimationMixer(root);
    for (const spec of ANIMATION_SPECS) {
      this.specs.set(spec.state, spec);
    }

    this.mixer.addEventListener("finished", (e) => {
      for (const [st, act] of this.actions.entries()) {
        if (act === e.action) {
          this.onFinishCallback?.(st);
          break;
        }
      }
    });
  }

  public onAnimationFinished(cb: (state: AnimationState) => void) {
    this.onFinishCallback = cb;
  }

  public async loadAllClips(onProgress?: (loadedCount: number, total: number) => void) {
    const fbxLoader = new FBXLoader();
    let done = 0;

    await Promise.all(
      ANIMATION_SPECS.map(async (spec) => {
        try {
          const fbx = await fbxLoader.loadAsync(spec.fbxFile);
          const rawClip = fbx.animations[0];
          if (rawClip) {
            const { clip, linearSpeedMps } = retargetMixamoFbxClip(rawClip, spec.state, {
              extractHorizontalVelocity: spec.extractHorizontalVelocity,
            });
            const action = this.mixer.clipAction(clip);
            if (!spec.loop) {
              action.setLoop(THREE.LoopOnce, 1);
              action.clampWhenFinished = true;
            } else {
              action.setLoop(THREE.LoopRepeat, Infinity);
            }
            this.actions.set(spec.state, action);
            this.speeds.set(spec.state, linearSpeedMps);
            this.durations.set(spec.state, clip.duration);
          }
        } catch (err) {
          console.error(`Failed loading mocap clip ${spec.fbxFile}:`, err);
        } finally {
          done += 1;
          onProgress?.(done, ANIMATION_SPECS.length);
        }
      })
    );
  }

  public setState(nextState: AnimationState, fadeDuration = 0.28) {
    const nextAction = this.actions.get(nextState);
    if (!nextAction) return;

    const spec = this.specs.get(nextState);
    nextAction.enabled = true;
    nextAction.reset();
    nextAction.setEffectiveTimeScale(this.speed);
    nextAction.setEffectiveWeight(1);

    if (spec && !spec.loop) {
      nextAction.setLoop(THREE.LoopOnce, 1);
      nextAction.clampWhenFinished = true;
    }

    if (this.currentAction && this.currentAction !== nextAction) {
      this.currentAction.crossFadeTo(nextAction, fadeDuration, true);
    }
    nextAction.play();

    this.currentAction = nextAction;
    this.currentState = nextState;
  }

  public getState(): AnimationState {
    return this.currentState;
  }

  public getLinearSpeedMps(state: AnimationState = this.currentState): number {
    return this.speeds.get(state) ?? 0;
  }

  public getCycleProgress(): number {
    if (!this.currentAction) return 0;
    const dur = this.currentAction.getClip().duration || 1;
    return (this.currentAction.time % dur) / dur;
  }

  public getActionTime(): number {
    return this.currentAction?.time ?? 0;
  }

  public getAllStatuses(): LoadedClipStatus[] {
    return ANIMATION_SPECS.map((spec) => ({
      state: spec.state,
      label: spec.label,
      loaded: this.actions.has(spec.state),
      description: spec.description,
      duration: this.durations.get(spec.state) ?? 0,
      linearSpeedMps: this.speeds.get(spec.state) ?? 0,
    }));
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
  }

  public setSpeed(speed: number) {
    this.speed = THREE.MathUtils.clamp(speed, 0.25, 2);
    if (this.currentAction) {
      this.currentAction.setEffectiveTimeScale(this.speed);
    }
  }

  public update(deltaSeconds: number) {
    if (!this.paused) {
      this.mixer.update(deltaSeconds * this.speed);
    }
  }

  public dispose() {
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.root);
  }
}
