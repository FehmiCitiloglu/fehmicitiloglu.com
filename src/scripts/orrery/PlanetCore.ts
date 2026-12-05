import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  Color,
  ConeGeometry,
  CylinderGeometry,
  BoxGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import { fbm3D, samplePlanetSurface } from './noise';

const PLANET_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aSurfaceData; // x: terraceLevel, y: channelMask, z: flowCoord

  varying vec3 vNormalView;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying vec3 vViewDir;
  varying vec3 vSurfaceData;

  void main() {
    vSurfaceData = aSurfaceData;
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPosition.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    vNormalView = normalize(normalMatrix * normal);

    vec4 mvPosition = viewMatrix * worldPosition;
    vViewDir = normalize(-mvPosition.xyz);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const PLANET_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uDarkMix;
  uniform float uPulseProgress;
  uniform vec3 uActiveAccent;
  uniform float uAccentStrength;

  varying vec3 vNormalView;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying vec3 vViewDir;
  varying vec3 vSurfaceData;

  void main() {
    float terrace = vSurfaceData.x;
    float channel = vSurfaceData.y;
    float flow = vSurfaceData.z;

    vec3 smoothN = normalize(vNormalWorld);
    vec3 flatN = normalize(cross(dFdx(vWorldPos), dFdy(vWorldPos)));
    // Blend tactile architectural low-poly facets on land with smooth liquid normals on water
    vec3 N = normalize(mix(mix(smoothN, flatN, 0.52), smoothN, channel));
    vec3 V = normalize(vViewDir);
    vec3 Nv = normalize(vNormalView);

    // Studio directional key light + warm bounce fill
    vec3 keyDir = normalize(vec3(0.65, 0.78, 0.52));
    vec3 rimDir = normalize(vec3(-0.7, -0.35, -0.55));
    float diff = max(dot(N, keyDir), 0.0);
    float wrapDiff = max(dot(N, keyDir) * 0.55 + 0.45, 0.0);
    float backFill = max(dot(N, rimDir), 0.0) * 0.25;
    float fresnel = pow(1.0 - max(dot(Nv, V), 0.0), 3.0);

    // --- LIGHT MODE: Architectural Paper, Limestone, Pine Groves & Terracotta Peaks ---
    vec3 paperLow = vec3(0.845, 0.808, 0.735);      // warm sandstone coast
    vec3 paperMid = vec3(0.918, 0.892, 0.838);      // carved limestone plateau
    vec3 paperHigh = vec3(0.805, 0.435, 0.285);     // terracotta ridge cap
    vec3 paperPeak = vec3(0.965, 0.952, 0.925);     // chalk summit
    vec3 paperGrove = vec3(0.185, 0.435, 0.335);    // lush botanical pine

    vec3 lightLand = mix(paperLow, paperMid, smoothstep(0.28, 0.65, terrace));
    float groveBand = smoothstep(0.32, 0.46, terrace) * (1.0 - smoothstep(0.62, 0.76, terrace));
    lightLand = mix(lightLand, paperGrove, groveBand * (1.0 - channel) * 0.72);
    lightLand = mix(lightLand, paperHigh, smoothstep(0.72, 0.88, terrace) * 0.75);
    lightLand = mix(lightLand, paperPeak, smoothstep(0.90, 0.99, terrace) * 0.7);

    // --- DARK MODE: Volcanic Slate & Bioluminescent Night ---
    vec3 slateLow = vec3(0.095, 0.090, 0.082);      // deep basalt
    vec3 slateMid = vec3(0.148, 0.138, 0.122);      // carved slate
    vec3 slateHigh = vec3(0.225, 0.185, 0.155);     // warm bronze ridge
    vec3 slateGrove = vec3(0.115, 0.255, 0.205);    // nocturnal moss

    vec3 darkLand = mix(slateLow, slateMid, smoothstep(0.25, 0.72, terrace));
    darkLand = mix(darkLand, slateHigh, smoothstep(0.76, 0.96, terrace) * 0.8);
    darkLand = mix(darkLand, slateGrove, groveBand * (1.0 - channel) * 0.65);

    vec3 baseLand = mix(lightLand, darkLand, uDarkMix);

    // Anti-aliased topographic architectural contour lines
    float contourPhase = fract(terrace * 10.0);
    float contourFw = fwidth(terrace * 10.0);
    float contourLine = 1.0 - smoothstep(0.0, contourFw * 1.45, abs(contourPhase - 0.5) - 0.42);
    vec3 lightContour = vec3(0.45, 0.36, 0.29);
    vec3 darkContour = mix(vec3(0.38, 0.69, 0.56), uActiveAccent, uAccentStrength * 0.6);
    vec3 contourColor = mix(lightContour, darkContour, uDarkMix);
    float contourOpacity = mix(0.26, 0.38, uDarkMix) * (1.0 - channel * 0.85);
    baseLand = mix(baseLand, contourColor, contourLine * contourOpacity);

    // --- HYDRO-ENERGY CHANNELS (Water & Power Flow) ---
    float streamWave = 0.5 + 0.5 * sin(flow * 22.0 - uTime * 2.15);
    float streamFine = 0.5 + 0.5 * sin(flow * 46.0 + uTime * 1.35);
    float energyFlow = smoothstep(0.25, 0.95, streamWave * 0.72 + streamFine * 0.28);

    vec3 lightWaterDeep = vec3(0.118, 0.345, 0.282); // deep pine-teal canal
    vec3 lightWaterFoam = vec3(0.325, 0.655, 0.565); // sunlit mineral water
    vec3 lightChannel = mix(lightWaterDeep, lightWaterFoam, energyFlow * 0.68);
    lightChannel = mix(lightChannel, uActiveAccent, uAccentStrength * energyFlow * 0.35);

    vec3 darkWaterDeep = vec3(0.065, 0.215, 0.185);
    vec3 darkWaterGlow = mix(vec3(0.36, 0.86, 0.68), uActiveAccent, uAccentStrength * 0.55);
    vec3 darkChannel = mix(darkWaterDeep, darkWaterGlow, 0.35 + energyFlow * 0.65);

    vec3 channelColor = mix(lightChannel, darkChannel, uDarkMix);

    // Lighting assembly
    float landLit = mix(0.48 + wrapDiff * 0.58 + backFill, 0.26 + diff * 0.78 + backFill, uDarkMix);
    vec3 shadedLand = baseLand * landLit;

    // Specular glint on water channels
    vec3 halfVec = normalize(keyDir + V);
    float spec = pow(max(dot(N, halfVec), 0.0), 28.0) * channel;
    vec3 shadedChannel = channelColor * mix(0.75 + diff * 0.42, 1.08, uDarkMix) + vec3(spec * 0.28);

    vec3 color = mix(shadedLand, shadedChannel, smoothstep(0.18, 0.68, channel));

    // Alignment pulse wave sweeping from North to South pole
    if (uPulseProgress > 0.0 && uPulseProgress < 1.0) {
      float lat = 1.0 - (N.y * 0.5 + 0.5);
      float distToWave = abs(lat - uPulseProgress);
      float waveBand = exp(-distToWave * 11.0) * sin(uPulseProgress * 3.14159265);
      vec3 pulseHue = mix(vec3(0.77, 0.29, 0.12), vec3(0.38, 0.88, 0.68), uDarkMix);
      pulseHue = mix(pulseHue, uActiveAccent, 0.4);
      color += pulseHue * waveBand * (0.45 + channel * 0.65);
    }

    // Subtle rim aura
    vec3 rimColor = mix(vec3(0.96, 0.92, 0.84), mix(vec3(0.36, 0.72, 0.58), uActiveAccent, 0.35), uDarkMix);
    color += rimColor * fresnel * mix(0.16, 0.34, uDarkMix);

    gl_FragColor = vec4(color, 1.0);
  }
`;

const HALO_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const HALO_FRAGMENT_SHADER = /* glsl */ `
  uniform float uDarkMix;
  uniform vec3 uActiveAccent;

  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    float rim = pow(max(0.0, 0.68 - dot(-vNormalView, vViewDir)), 2.6);
    vec3 lightAura = vec3(0.78, 0.42, 0.25);
    vec3 darkAura = mix(vec3(0.28, 0.74, 0.56), uActiveAccent, 0.38);
    vec3 col = mix(lightAura, darkAura, uDarkMix);
    float alpha = rim * mix(0.12, 0.34, uDarkMix);
    gl_FragColor = vec4(col, alpha);
  }
`;

export class PlanetCore {
  public readonly group = new Group();
  private readonly planetMaterial: ShaderMaterial;
  private readonly haloMaterial: ShaderMaterial;
  private readonly pineMaterial: MeshStandardMaterial;
  private readonly solarMaterial: MeshStandardMaterial;
  private readonly beaconMaterial: MeshStandardMaterial;

  constructor(detail = 5) {
    const geometry = new IcosahedronGeometry(1.24, detail);
    const posAttr = geometry.attributes.position;
    const surfaceData = new Float32Array(posAttr.count * 3);

    const v = new Vector3();
    for (let i = 0; i < posAttr.count; i++) {
      v.fromBufferAttribute(posAttr, i);
      const normal = v.clone().normalize();
      const sample = samplePlanetSurface(normal.x, normal.y, normal.z);

      const displacedRadius = 1.24 + sample.displacement;
      v.copy(normal).multiplyScalar(displacedRadius);
      posAttr.setXYZ(i, v.x, v.y, v.z);

      surfaceData[i * 3] = sample.terraceLevel;
      surfaceData[i * 3 + 1] = sample.channelMask;
      surfaceData[i * 3 + 2] = sample.flowCoord;
    }

    geometry.setAttribute('aSurfaceData', new BufferAttribute(surfaceData, 3));
    geometry.computeVertexNormals();

    this.planetMaterial = new ShaderMaterial({
      vertexShader: PLANET_VERTEX_SHADER,
      fragmentShader: PLANET_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uDarkMix: { value: 0 },
        uPulseProgress: { value: 0 },
        uActiveAccent: { value: new Color('#c4491d') },
        uAccentStrength: { value: 0.25 },
      },
    });

    const planetMesh = new Mesh(geometry, this.planetMaterial);
    this.group.add(planetMesh);

    // Atmospheric Fresnel Halo
    const haloGeo = new SphereGeometry(1.44, 36, 36);
    this.haloMaterial = new ShaderMaterial({
      vertexShader: HALO_VERTEX_SHADER,
      fragmentShader: HALO_FRAGMENT_SHADER,
      side: BackSide,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        uDarkMix: { value: 0 },
        uActiveAccent: { value: new Color('#c4491d') },
      },
    });
    const haloMesh = new Mesh(haloGeo, this.haloMaterial);
    this.group.add(haloMesh);

    // Procedural Micro-Structures (Botanical Pines + Tiny Solar Collectors + Hydro Nodes)
    this.pineMaterial = new MeshStandardMaterial({
      color: '#245944',
      roughness: 0.78,
      metalness: 0.05,
      flatShading: true,
    });

    this.solarMaterial = new MeshStandardMaterial({
      color: '#345478',
      roughness: 0.28,
      metalness: 0.65,
      flatShading: true,
    });

    this.beaconMaterial = new MeshStandardMaterial({
      color: '#c4491d',
      emissive: '#c4491d',
      emissiveIntensity: 0.2,
      roughness: 0.4,
      metalness: 0.35,
    });

    this.populateMicroStructures();
  }

  private populateMicroStructures(): void {
    const pineSites: { pos: Vector3; normal: Vector3; scale: number }[] = [];
    const solarSites: { pos: Vector3; normal: Vector3 }[] = [];
    const hydroNodes: { pos: Vector3; normal: Vector3 }[] = [];

    // Fibonacci sphere sampling for deterministic, balanced surface distribution
    const samples = 210;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < samples; i++) {
      const y = 1 - (i / (samples - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const nx = Math.cos(theta) * r;
      const nz = Math.sin(theta) * r;
      const normal = new Vector3(nx, y, nz).normalize();

      const surf = samplePlanetSurface(normal.x, normal.y, normal.z);
      const radius = 1.24 + surf.displacement;
      const clusterNoise = fbm3D(normal.x * 5.2, normal.y * 5.2, normal.z * 5.2, 2);

      if (
        surf.groveMask > 0.42 &&
        Math.abs(y) < 0.82 &&
        clusterNoise > -0.02 &&
        pineSites.length < 56
      ) {
        pineSites.push({
          pos: normal.clone().multiplyScalar(radius + 0.028),
          normal,
          scale: 0.85 + Math.abs(clusterNoise) * 0.7,
        });
      } else if (
        surf.terraceLevel > 0.74 &&
        Math.abs(y) < 0.72 &&
        surf.channelMask < 0.12 &&
        clusterNoise > 0.14 &&
        solarSites.length < 9
      ) {
        solarSites.push({
          pos: normal.clone().multiplyScalar(radius + 0.018),
          normal,
        });
      } else if (
        surf.channelMask > 0.68 &&
        Math.abs(y) < 0.72 &&
        i % 15 === 0 &&
        hydroNodes.length < 9
      ) {
        hydroNodes.push({
          pos: normal.clone().multiplyScalar(radius + 0.012),
          normal,
        });
      }
    }

    const dummy = new Object3D();
    const up = new Vector3(0, 1, 0);
    const quat = new Quaternion();

    if (pineSites.length > 0) {
      const coneGeo = new ConeGeometry(0.032, 0.095, 5);
      const pines = new InstancedMesh(coneGeo, this.pineMaterial, pineSites.length);
      pineSites.forEach((site, idx) => {
        quat.setFromUnitVectors(up, site.normal);
        dummy.position.copy(site.pos);
        dummy.quaternion.copy(quat);
        dummy.scale.setScalar(site.scale);
        dummy.updateMatrix();
        pines.setMatrixAt(idx, dummy.matrix);
      });
      pines.instanceMatrix.needsUpdate = true;
      this.group.add(pines);
    }

    if (solarSites.length > 0) {
      const panelGeo = new BoxGeometry(0.068, 0.012, 0.048);
      const panels = new InstancedMesh(panelGeo, this.solarMaterial, solarSites.length);
      const tilt = new Matrix4().makeRotationX(0.28);
      solarSites.forEach((site, idx) => {
        quat.setFromUnitVectors(up, site.normal);
        dummy.position.copy(site.pos);
        dummy.quaternion.copy(quat);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        dummy.matrix.multiply(tilt);
        panels.setMatrixAt(idx, dummy.matrix);
      });
      panels.instanceMatrix.needsUpdate = true;
      this.group.add(panels);
    }

    if (hydroNodes.length > 0) {
      const nodeGeo = new CylinderGeometry(0.024, 0.028, 0.036, 8);
      const nodes = new InstancedMesh(nodeGeo, this.beaconMaterial, hydroNodes.length);
      hydroNodes.forEach((site, idx) => {
        quat.setFromUnitVectors(up, site.normal);
        dummy.position.copy(site.pos);
        dummy.quaternion.copy(quat);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        nodes.setMatrixAt(idx, dummy.matrix);
      });
      nodes.instanceMatrix.needsUpdate = true;
      this.group.add(nodes);
    }
  }

  public update(
    elapsed: number,
    darkMix: number,
    pulseProgress: number,
    activeAccent: Color,
    accentStrength: number
  ): void {
    this.planetMaterial.uniforms.uTime.value = elapsed;
    this.planetMaterial.uniforms.uDarkMix.value = darkMix;
    this.planetMaterial.uniforms.uPulseProgress.value = pulseProgress;
    this.planetMaterial.uniforms.uActiveAccent.value.copy(activeAccent);
    this.planetMaterial.uniforms.uAccentStrength.value = accentStrength;

    this.haloMaterial.uniforms.uDarkMix.value = darkMix;
    this.haloMaterial.uniforms.uActiveAccent.value.copy(activeAccent);

    // Subtle material adaptation on micro-structures
    this.pineMaterial.color.setHex(darkMix > 0.5 ? 0x2d7a5b : 0x245944);
    this.beaconMaterial.color.copy(activeAccent);
    this.beaconMaterial.emissive.copy(activeAccent);
    this.beaconMaterial.emissiveIntensity = 0.18 + darkMix * 0.65 + Math.sin(elapsed * 2.5) * 0.12;
  }

  public dispose(): void {
    this.group.traverse((obj) => {
      if (obj instanceof Mesh || obj instanceof InstancedMesh) {
        obj.geometry.dispose();
      }
    });
    this.planetMaterial.dispose();
    this.haloMaterial.dispose();
    this.pineMaterial.dispose();
    this.solarMaterial.dispose();
    this.beaconMaterial.dispose();
  }
}
