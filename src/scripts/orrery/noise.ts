/**
 * Deterministic 3D gradient noise & multi-continent FBM terrain sampler
 * tailored for Tiny Planet Engineer-style stepped islands, archipelagos, and branching hydro rivers.
 */

function hash3(ix: number, iy: number, iz: number): number {
  let h =
    Math.imul(ix | 0, 374761393) +
    Math.imul(iy | 0, 668265263) +
    Math.imul(iz | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h & 0x7fffffff) / 1073741824.0 - 1.0;
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3.0 - 2.0 * c);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function noise3D(x: number, y: number, z: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);

  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;

  const ux = smoothstep(fx);
  const uy = smoothstep(fy);
  const uz = smoothstep(fz);

  const n000 = hash3(ix, iy, iz);
  const n100 = hash3(ix + 1, iy, iz);
  const n010 = hash3(ix, iy + 1, iz);
  const n110 = hash3(ix + 1, iy + 1, iz);
  const n001 = hash3(ix, iy, iz + 1);
  const n101 = hash3(ix + 1, iy, iz + 1);
  const n011 = hash3(ix, iy + 1, iz + 1);
  const n111 = hash3(ix + 1, iy + 1, iz + 1);

  const nx00 = lerp(n000, n100, ux);
  const nx10 = lerp(n010, n110, ux);
  const nx01 = lerp(n001, n101, ux);
  const nx11 = lerp(n011, n111, ux);

  const nxy0 = lerp(nx00, nx10, uy);
  const nxy1 = lerp(nx01, nx11, uy);

  return lerp(nxy0, nxy1, uz);
}

export function fbm3D(x: number, y: number, z: number, octaves = 4): number {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1.0;
  let norm = 0;

  for (let i = 0; i < octaves; i++) {
    value += amplitude * noise3D(x * frequency, y * frequency, z * frequency);
    norm += amplitude;
    frequency *= 2.07;
    amplitude *= 0.5;
  }

  return value / norm;
}

export interface PlanetSurfaceSample {
  displacement: number;
  terraceLevel: number;
  channelMask: number;
  groveMask: number;
  flowCoord: number;
}

export function samplePlanetSurface(nx: number, ny: number, nz: number): PlanetSurfaceSample {
  // Domain warp for organic archipelago coastlines across all latitudes
  const warpX = fbm3D(nx * 2.1 + 3.1, ny * 2.1 - 1.4, nz * 2.1 + 0.7, 3) * 0.42;
  const warpY = fbm3D(nx * 2.1 - 2.3, ny * 2.1 + 4.2, nz * 2.1 - 1.9, 3) * 0.42;
  const warpZ = fbm3D(nx * 2.1 + 0.8, ny * 2.1 + 1.9, nz * 2.1 + 5.1, 3) * 0.42;

  const wx = nx + warpX;
  const wy = ny + warpY;
  const wz = nz + warpZ;

  // Multi-continent elevation across both hemispheres
  const rawContinent = fbm3D(wx * 2.25 + 1.7, wy * 2.25 - 1.2, wz * 2.25 + 2.9, 4);
  const detailRidge = fbm3D(wx * 4.4 - 0.9, wy * 4.4 + 2.1, wz * 4.4 - 1.5, 2) * 0.18;
  const normalizedHeight = Math.max(0, Math.min(1, (rawContinent + detailRidge + 0.52) / 1.04));

  // Crisp 5-tier architectural stepped terraces
  const steps = 5.0;
  const scaled = normalizedHeight * steps;
  const baseStep = Math.floor(scaled);
  const frac = scaled - baseStep;
  const bevel = smoothstep((frac - 0.62) / 0.3);
  const steppedHeight = (baseStep + bevel) / steps;

  // Two intersecting ridged river networks + ocean basins across the globe
  const riverA = Math.abs(fbm3D(wx * 2.65 - 4.1, wy * 2.65 + 2.7, wz * 2.65 - 1.3, 3));
  const riverB = Math.abs(fbm3D(wx * 2.35 + 2.2, wy * 2.35 - 3.4, wz * 2.35 + 4.1, 3));
  const ribbonDist = Math.min(riverA, riverB * 1.12);

  const riverBand = 1.0 - smoothstep((ribbonDist - 0.036) / 0.088);
  const oceanBasin = 1.0 - smoothstep((normalizedHeight - 0.43) / 0.09);
  const channelMask = Math.max(riverBand * 0.96, oceanBasin);

  const landDisplacement = (steppedHeight - 0.32) * 0.22;
  const carvedDisplacement = -0.068;
  const displacement = lerp(landDisplacement, carvedDisplacement, channelMask);

  // Lush botanical terraces on mid-elevations near rivers/coasts
  const midTerrace =
    smoothstep((steppedHeight - 0.34) / 0.14) * (1.0 - smoothstep((steppedHeight - 0.76) / 0.16));
  const dryEnough = 1.0 - smoothstep((channelMask - 0.08) / 0.22);
  const groveMask = midTerrace * dryEnough;

  const flowCoord = Math.atan2(nz, nx) / (Math.PI * 2) + ny * 0.8 + (riverA - riverB) * 2.2;

  return {
    displacement,
    terraceLevel: steppedHeight,
    channelMask,
    groveMask,
    flowCoord,
  };
}
