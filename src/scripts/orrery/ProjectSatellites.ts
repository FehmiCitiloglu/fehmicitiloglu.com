import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  DodecahedronGeometry,
  EdgesGeometry,
  Group,
  IcosahedronGeometry,
  Line,
  LineBasicMaterial,
  LineSegments,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  OctahedronGeometry,
  RingGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import type { LivingRings } from './LivingRings';
import type { OrreryProjectNode, ProjectCategory } from './types';

export interface ArchetypeSculpture {
  root: Group;
  primaryMat: MeshStandardMaterial;
  wireMat: LineBasicMaterial;
  dispose: () => void;
}

/**
 * Shared procedural 3D sculpture factory used both for orbiting satellites
 * on the homepage and as larger specimen sculptures on /projects/[slug]/ pages.
 */
export function createArchetypeSculpture(
  category: ProjectCategory,
  accentHex: string,
  scale = 1
): ArchetypeSculpture {
  const root = new Group();
  root.scale.setScalar(scale);

  const accent = new Color(accentHex);
  const primaryMat = new MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 0.22,
    roughness: 0.34,
    metalness: 0.35,
    flatShading: true,
  });

  const secondaryMat = new MeshStandardMaterial({
    color: '#dcd4c6',
    roughness: 0.42,
    metalness: 0.55,
    flatShading: true,
  });

  const wireMat = new LineBasicMaterial({
    color: accent.clone().lerp(new Color('#ffffff'), 0.35),
    transparent: true,
    opacity: 0.72,
  });

  const disposables: { dispose: () => void }[] = [primaryMat, secondaryMat, wireMat];

  if (category === 'game') {
    // Faceted mini-world crystal + tilted living ringlet
    const coreGeo = new DodecahedronGeometry(0.115, 0);
    const ringGeo = new TorusGeometry(0.175, 0.014, 10, 36);
    const core = new Mesh(coreGeo, primaryMat);
    const ring = new Mesh(ringGeo, secondaryMat);
    ring.rotation.set(0.85, 0.35, 0);
    root.add(core, ring);
    disposables.push(coreGeo, ringGeo);
  } else if (category === 'mobile-app') {
    // Tactile rounded monolith tablet + floating core jewel
    const slabGeo = new BoxGeometry(0.145, 0.205, 0.042);
    const edgesGeo = new EdgesGeometry(slabGeo);
    const nibGeo = new OctahedronGeometry(0.048, 0);
    const slab = new Mesh(slabGeo, primaryMat);
    slab.rotation.z = -0.15;
    const frame = new LineSegments(edgesGeo, wireMat);
    frame.rotation.z = -0.15;
    const nib = new Mesh(nibGeo, secondaryMat);
    nib.position.set(0.085, 0.055, 0.055);
    root.add(slab, frame, nib);
    disposables.push(slabGeo, edgesGeo, nibGeo);
  } else if (category === 'developer-tool') {
    // AI / Tooling octahedral core suspended inside a wireframe geodesic cage
    const innerGeo = new OctahedronGeometry(0.095, 0);
    const outerGeo = new IcosahedronGeometry(0.165, 0);
    const cageEdges = new EdgesGeometry(outerGeo);
    const inner = new Mesh(innerGeo, primaryMat);
    const cage = new LineSegments(cageEdges, wireMat);
    root.add(inner, cage);
    disposables.push(innerGeo, outerGeo, cageEdges);
  } else if (category === 'open-source') {
    // Twin interlocked systems cubes (NexKVM / Firik UI topology nod)
    const cubeGeo = new BoxGeometry(0.135, 0.135, 0.135);
    const cubeEdges = new EdgesGeometry(cubeGeo);
    const cubeA = new Mesh(cubeGeo, primaryMat);
    cubeA.rotation.set(0.6, 0.6, 0);
    const cubeB = new LineSegments(cubeEdges, wireMat);
    cubeB.scale.setScalar(1.38);
    cubeB.rotation.set(-0.4, 0.9, 0.3);
    root.add(cubeA, cubeB);
    disposables.push(cubeGeo, cubeEdges);
  } else {
    // Web / Workshop double-pyramid compass beacon + equatorial halo
    const coneTop = new ConeGeometry(0.095, 0.14, 6);
    const coneBot = new ConeGeometry(0.095, 0.14, 6);
    coneBot.rotateX(Math.PI);
    coneTop.translate(0, 0.072, 0);
    coneBot.translate(0, -0.072, 0);
    const haloGeo = new TorusGeometry(0.155, 0.01, 8, 32);
    haloGeo.rotateX(Math.PI / 2);
    root.add(
      new Mesh(coneTop, primaryMat),
      new Mesh(coneBot, secondaryMat),
      new Mesh(haloGeo, primaryMat)
    );
    disposables.push(coneTop, coneBot, haloGeo);
  }

  return {
    root,
    primaryMat,
    wireMat,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

export interface SatelliteInstance {
  project: OrreryProjectNode;
  anchor: Group;
  sculpture: ArchetypeSculpture;
  hitMesh: Mesh;
  ringIndex: number;
  angle: number;
  currentScale: number;
  targetScale: number;
  dimmed: boolean;
}

export class ProjectSatellites {
  public readonly satellites: SatelliteInstance[] = [];
  public readonly hitMeshes: Object3D[] = [];
  private readonly reticle: Mesh;
  private readonly reticleMat: MeshBasicMaterial;
  private readonly tetherLine: Line;
  private readonly tetherGeo: BufferGeometry;
  private readonly tetherMat: LineBasicMaterial;
  private readonly hitGeo = new SphereGeometry(0.28, 10, 10);
  private readonly hitMat = new MeshBasicMaterial({ visible: false });

  constructor(
    projects: OrreryProjectNode[],
    livingRings: LivingRings,
    parentGroup: Group
  ) {
    // Partition projects onto the 3 concentric rings
    const buckets: OrreryProjectNode[][] = [[], [], []];
    projects.forEach((proj) => {
      if (proj.category === 'game' || proj.category === 'mobile-app') {
        buckets[0].push(proj);
      } else if (proj.category === 'developer-tool' || proj.category === 'open-source') {
        buckets[1].push(proj);
      } else {
        buckets[2].push(proj);
      }
    });

    buckets.forEach((list, ringIdx) => {
      const ring = livingRings.rings[ringIdx];
      if (!ring || list.length === 0) return;

      list.forEach((proj, idx) => {
        const angle = (idx / list.length) * Math.PI * 2 + ringIdx * 0.55;
        const anchor = new Group();
        anchor.position.set(
          Math.cos(angle) * ring.radius,
          0,
          Math.sin(angle) * ring.radius
        );

        const sculpture = createArchetypeSculpture(proj.category, proj.accent, 1.0);
        anchor.add(sculpture.root);

        const hitMesh = new Mesh(this.hitGeo, this.hitMat);
        hitMesh.userData.projectId = proj.id;
        anchor.add(hitMesh);

        ring.spinGroup.add(anchor);
        this.hitMeshes.push(hitMesh);
        this.satellites.push({
          project: proj,
          anchor,
          sculpture,
          hitMesh,
          ringIndex: ringIdx,
          angle,
          currentScale: 1,
          targetScale: 1,
          dimmed: false,
        });
      });
    });

    // Active satellite selection reticle
    const reticleGeo = new RingGeometry(0.21, 0.245, 32);
    this.reticleMat = new MeshBasicMaterial({
      color: '#c4491d',
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    this.reticle = new Mesh(reticleGeo, this.reticleMat);
    parentGroup.add(this.reticle);

    // Orbital tether line from planet core to active satellite
    this.tetherGeo = new BufferGeometry();
    this.tetherGeo.setAttribute(
      'position',
      new BufferAttribute(new Float32Array(6), 3)
    );
    this.tetherMat = new LineBasicMaterial({
      color: '#c4491d',
      transparent: true,
      opacity: 0.45,
    });
    this.tetherLine = new Line(this.tetherGeo, this.tetherMat);
    parentGroup.add(this.tetherLine);
  }

  public setCategoryFilter(category: string): void {
    this.satellites.forEach((sat) => {
      sat.dimmed = category !== 'all' && sat.project.category !== category;
    });
  }

  public update(
    dt: number,
    elapsed: number,
    darkMix: number,
    activeProjectId: string | null,
    hoveredProjectId: string | null,
    cameraQuat: Object3D['quaternion'],
    parentGroup: Group,
    motionEnabled: boolean
  ): SatelliteInstance | null {
    let activeSat: SatelliteInstance | null = null;

    this.satellites.forEach((sat, i) => {
      const isSelected = sat.project.id === activeProjectId;
      const isHovered = sat.project.id === hoveredProjectId;
      if (isSelected) activeSat = sat;

      if (sat.dimmed && !isSelected && !isHovered) {
        sat.targetScale = 0.58;
      } else if (isHovered) {
        sat.targetScale = 1.42;
      } else if (isSelected) {
        sat.targetScale = 1.28;
      } else {
        sat.targetScale = 1.0;
      }

      sat.currentScale = MathUtils.damp(sat.currentScale, sat.targetScale, 7.5, dt);
      sat.sculpture.root.scale.setScalar(sat.currentScale);

      if (motionEnabled) {
        sat.sculpture.root.rotation.y = elapsed * 0.75 + i * 0.9;
        sat.sculpture.root.rotation.x = Math.sin(elapsed * 1.1 + i) * 0.22;
      }

      const glowBoost = (isSelected ? 0.45 : 0) + (isHovered ? 0.55 : 0);
      sat.sculpture.primaryMat.emissiveIntensity =
        (sat.dimmed ? 0.05 : 0.18 + darkMix * 0.42) + glowBoost;
      sat.sculpture.wireMat.opacity = sat.dimmed ? 0.18 : 0.65 + glowBoost * 0.35;
    });

    // Position billboard reticle and core-to-satellite tether
    const focusId = hoveredProjectId || activeProjectId;
    const focusSat =
      this.satellites.find((s) => s.project.id === focusId) || activeSat || this.satellites[0];

    if (focusSat) {
      const worldPos = new Vector3();
      focusSat.anchor.getWorldPosition(worldPos);
      parentGroup.worldToLocal(worldPos);

      this.reticle.visible = true;
      this.reticle.position.copy(worldPos);
      this.reticle.quaternion.copy(cameraQuat);
      const pulse = 1.0 + Math.sin(elapsed * 3.4) * 0.07;
      this.reticle.scale.setScalar(pulse);
      this.reticleMat.color.set(focusSat.project.accent);

      const posAttr = this.tetherGeo.attributes.position as BufferAttribute;
      const surfaceStart = worldPos.clone().normalize().multiplyScalar(1.26);
      posAttr.setXYZ(0, surfaceStart.x, surfaceStart.y, surfaceStart.z);
      posAttr.setXYZ(1, worldPos.x, worldPos.y, worldPos.z);
      posAttr.needsUpdate = true;
      this.tetherMat.color.set(focusSat.project.accent);
      this.tetherMat.opacity = 0.28 + darkMix * 0.32;
      this.tetherLine.visible = true;
    } else {
      this.reticle.visible = false;
      this.tetherLine.visible = false;
    }

    return focusSat || null;
  }

  public dispose(): void {
    this.satellites.forEach((s) => s.sculpture.dispose());
    this.reticle.geometry.dispose();
    this.reticleMat.dispose();
    this.tetherGeo.dispose();
    this.tetherMat.dispose();
    this.hitGeo.dispose();
    this.hitMat.dispose();
  }
}
