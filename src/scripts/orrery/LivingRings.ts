import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  LineBasicMaterial,
  LineSegments,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  Points,
  PointsMaterial,
  TorusGeometry,
} from 'three';
import type { ProjectCategory } from './types';

export interface RingBand {
  group: Group;
  spinGroup: Group;
  radius: number;
  baseSpeed: number;
  categories: ProjectCategory[];
  torusMat: MeshStandardMaterial;
  tickMat: LineBasicMaterial;
  flowPoints: Points;
  flowMat: PointsMaterial;
  currentOpacity: number;
  targetOpacity: number;
}

export class LivingRings {
  public readonly group = new Group();
  public readonly rings: RingBand[] = [];
  private readonly dustPoints: Points;
  private readonly dustMat: PointsMaterial;
  private alignLockTimer = 0;

  constructor(reducedParticles = false) {
    const specs: {
      radius: number;
      tube: number;
      tiltX: number;
      tiltZ: number;
      speed: number;
      categories: ProjectCategory[];
    }[] = [
      {
        radius: 1.64,
        tube: 0.02,
        tiltX: 0.36,
        tiltZ: -0.16,
        speed: 0.13,
        categories: ['game', 'mobile-app'],
      },
      {
        radius: 1.98,
        tube: 0.016,
        tiltX: -0.26,
        tiltZ: 0.28,
        speed: -0.085,
        categories: ['developer-tool', 'open-source'],
      },
      {
        radius: 2.32,
        tube: 0.012,
        tiltX: 0.18,
        tiltZ: -0.32,
        speed: 0.055,
        categories: ['web'],
      },
    ];

    specs.forEach((spec, idx) => {
      const bandGroup = new Group();
      bandGroup.rotation.set(spec.tiltX, idx * 0.7, spec.tiltZ);

      const spinGroup = new Group();
      bandGroup.add(spinGroup);

      // Primary sculpted astrolabe ring
      const torusGeo = new TorusGeometry(spec.radius, spec.tube, 14, 128);
      torusGeo.rotateX(Math.PI / 2);

      const torusMat = new MeshStandardMaterial({
        color: '#8f7d65',
        roughness: 0.38,
        metalness: 0.62,
        transparent: true,
        opacity: 0.88,
      });

      const torusMesh = new Mesh(torusGeo, torusMat);
      spinGroup.add(torusMesh);

      // Precision degree ticks around the ring (astrolabe / compass markings)
      const tickCount = 72;
      const tickPositions = new Float32Array(tickCount * 2 * 3);
      for (let i = 0; i < tickCount; i++) {
        const angle = (i / tickCount) * Math.PI * 2;
        const isMajor = i % 6 === 0;
        const innerR = spec.radius + (isMajor ? 0.035 : 0.045);
        const outerR = spec.radius + (isMajor ? 0.115 : 0.078);

        const cos = Math.cos(angle);
        const sin = Math.sin(angle);

        tickPositions[i * 6] = cos * innerR;
        tickPositions[i * 6 + 1] = 0;
        tickPositions[i * 6 + 2] = sin * innerR;

        tickPositions[i * 6 + 3] = cos * outerR;
        tickPositions[i * 6 + 4] = 0;
        tickPositions[i * 6 + 5] = sin * outerR;
      }

      const tickGeo = new BufferGeometry();
      tickGeo.setAttribute('position', new BufferAttribute(tickPositions, 3));
      const tickMat = new LineBasicMaterial({
        color: '#9c8b72',
        transparent: true,
        opacity: 0.48,
      });
      const ticks = new LineSegments(tickGeo, tickMat);
      spinGroup.add(ticks);

      // Flowing hydro-signal beads along the ring circumference
      const beadCount = reducedParticles ? 18 : 34;
      const beadPos = new Float32Array(beadCount * 3);
      for (let b = 0; b < beadCount; b++) {
        const a = (b / beadCount) * Math.PI * 2;
        beadPos[b * 3] = Math.cos(a) * spec.radius;
        beadPos[b * 3 + 1] = (Math.sin(a * 3.0) * 0.012);
        beadPos[b * 3 + 2] = Math.sin(a) * spec.radius;
      }
      const beadGeo = new BufferGeometry();
      beadGeo.setAttribute('position', new BufferAttribute(beadPos, 3));
      const flowMat = new PointsMaterial({
        color: '#245944',
        size: 0.036,
        transparent: true,
        opacity: 0.65,
        sizeAttenuation: true,
      });
      const flowPoints = new Points(beadGeo, flowMat);
      spinGroup.add(flowPoints);

      this.group.add(bandGroup);
      this.rings.push({
        group: bandGroup,
        spinGroup,
        radius: spec.radius,
        baseSpeed: spec.speed,
        categories: spec.categories,
        torusMat,
        tickMat,
        flowPoints,
        flowMat,
        currentOpacity: 0.88,
        targetOpacity: 0.88,
      });
    });

    // Subtle orbital dust field around the outer astrolabe
    const dustCount = reducedParticles ? 45 : 110;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const r = 1.65 + ((i * 73) % 100) / 100 * 1.65;
      const theta = i * 2.39996;
      const y = (((i * 31) % 100) / 100 - 0.5) * 1.15;
      dustPositions[i * 3] = Math.cos(theta) * r;
      dustPositions[i * 3 + 1] = y;
      dustPositions[i * 3 + 2] = Math.sin(theta) * r;
    }
    const dustGeo = new BufferGeometry();
    dustGeo.setAttribute('position', new BufferAttribute(dustPositions, 3));
    this.dustMat = new PointsMaterial({
      color: '#c4491d',
      size: 0.024,
      transparent: true,
      opacity: 0.32,
      sizeAttenuation: true,
    });
    this.dustPoints = new Points(dustGeo, this.dustMat);
    this.group.add(this.dustPoints);
  }

  public setCategoryFilter(category: string): void {
    this.rings.forEach((ring) => {
      if (category === 'all') {
        ring.targetOpacity = 0.88;
      } else {
        const matches = ring.categories.includes(category as ProjectCategory);
        ring.targetOpacity = matches ? 1.0 : 0.2;
      }
    });
  }

  public triggerAlignment(): void {
    this.alignLockTimer = 2.4;
  }

  public update(
    dt: number,
    elapsed: number,
    darkMix: number,
    pulseProgress: number,
    activeAccent: Color,
    motionEnabled: boolean
  ): void {
    if (this.alignLockTimer > 0) {
      this.alignLockTimer = Math.max(0, this.alignLockTimer - dt);
    }

    const brassLight = new Color('#968268');
    const slateNeon = new Color('#4d8f75').lerp(activeAccent, 0.28);
    const ringBaseColor = brassLight.clone().lerp(slateNeon, darkMix);

    const tickLight = new Color('#b5a894');
    const tickDark = new Color('#5ea98b');
    const tickColor = tickLight.clone().lerp(tickDark, darkMix);

    this.rings.forEach((ring, idx) => {
      ring.currentOpacity = MathUtils.damp(ring.currentOpacity, ring.targetOpacity, 5.5, dt);

      if (this.alignLockTimer > 0) {
        // Smoothly align cardinal axes & level out gimbal tilt slightly
        const nearestTurn =
          Math.round(ring.spinGroup.rotation.y / (Math.PI * 2)) * (Math.PI * 2);
        ring.spinGroup.rotation.y = MathUtils.damp(
          ring.spinGroup.rotation.y,
          nearestTurn,
          5.0,
          dt
        );
      } else if (motionEnabled) {
        ring.spinGroup.rotation.y += ring.baseSpeed * dt;
      }

      if (motionEnabled) {
        ring.flowPoints.rotation.y += ring.baseSpeed * 1.8 * dt;
      }

      const waveBoost =
        pulseProgress > 0 && pulseProgress < 1
          ? Math.exp(-Math.abs(pulseProgress - (idx + 1) * 0.26) * 8.0) * 0.75
          : 0;

      ring.torusMat.color.copy(ringBaseColor);
      ring.torusMat.emissive.copy(darkMix > 0.4 ? slateNeon : activeAccent);
      ring.torusMat.emissiveIntensity = darkMix * 0.28 + waveBoost * 0.85;
      ring.torusMat.opacity = ring.currentOpacity;

      ring.tickMat.color.copy(tickColor);
      ring.tickMat.opacity = ring.currentOpacity * (0.42 + darkMix * 0.22 + waveBoost * 0.35);

      ring.flowMat.color.copy(darkMix > 0.5 ? new Color('#60b18f') : new Color('#c4491d'));
      ring.flowMat.opacity = ring.currentOpacity * (0.55 + darkMix * 0.3 + waveBoost * 0.4);
    });

    if (motionEnabled) {
      this.dustPoints.rotation.y = elapsed * 0.025;
    }
    this.dustMat.color.setHex(darkMix > 0.5 ? 0x60b18f : 0xc4491d);
    this.dustMat.opacity = 0.22 + darkMix * 0.24;
  }

  public dispose(): void {
    this.rings.forEach((r) => {
      r.spinGroup.traverse((obj) => {
        if (obj instanceof Mesh || obj instanceof LineSegments || obj instanceof Points) {
          obj.geometry.dispose();
        }
      });
      r.torusMat.dispose();
      r.tickMat.dispose();
      r.flowMat.dispose();
    });
    this.dustPoints.geometry.dispose();
    this.dustMat.dispose();
  }
}
