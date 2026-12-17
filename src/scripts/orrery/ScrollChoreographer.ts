import { MathUtils } from 'three';
import type { ScrollChapter } from './types';

export interface CameraPose {
  distance: number;
  polar: number;      // vertical angle (radians from +Y)
  azimuth: number;    // horizontal orbit base angle
  offsetX: number;    // pixel shift from viewport center
  offsetY: number;    // pixel shift from viewport center
  canvasOpacity: number;
}

export class ScrollChoreographer {
  public currentChapter: ScrollChapter = 'hero';
  public readonly currentPose: CameraPose = {
    distance: 7.4,
    polar: 1.12,
    azimuth: 0.35,
    offsetX: 240,
    offsetY: 0,
    canvasOpacity: 1.0,
  };

  private readonly targetPose: CameraPose = { ...this.currentPose };
  private heroViewportEl: HTMLElement | null;
  private chapterSections: { id: ScrollChapter; el: HTMLElement }[] = [];

  constructor(heroViewportEl: HTMLElement | null) {
    this.heroViewportEl = heroViewportEl;
    const ids: ScrollChapter[] = ['hero', 'apps', 'projects', 'writing', 'recognition', 'profiles'];
    ids.forEach((id) => {
      const el =
        document.querySelector<HTMLElement>(`[data-chapter="${id}"]`) ||
        document.getElementById(id);
      if (el) {
        this.chapterSections.push({ id, el });
      }
    });
    this.computeTargets(true);
  }

  public computeTargets(snap = false): ScrollChapter {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isMobile = vw < 960;
    const scrollY = window.scrollY;

    // Determine active chapter based on viewport upper-middle line
    const probeY = scrollY + vh * 0.38;
    let detected: ScrollChapter = 'hero';
    for (const sec of this.chapterSections) {
      const top = sec.el.offsetTop;
      if (probeY >= top) {
        detected = sec.id;
      }
    }
    this.currentChapter = detected;

    // Measure Hero stage viewport box if near the top of the page
    let heroBlend = 0;
    let stageOffsetX = isMobile ? 0 : vw * 0.23;
    let stageOffsetY = 0;
    let stageDistance = isMobile ? 8.1 : 7.35;

    if (this.heroViewportEl) {
      const rect = this.heroViewportEl.getBoundingClientRect();
      stageOffsetX = rect.left + rect.width * 0.5 - vw * 0.5;
      stageOffsetY = rect.top + rect.height * 0.43 - vh * 0.5;

      // Fit both width and height of the stage box so outer rings (R=2.32 + satellites) stay cleanly inside the frame
      const fovRad = (38 * Math.PI) / 180;
      const tanHalfFov = Math.tan(fovRad * 0.5);
      const aspect = vw / Math.max(1, vh);
      const desiredHalfWidth = 2.66;
      const desiredHalfHeight = 2.28;

      const distForWidth =
        desiredHalfWidth / (tanHalfFov * aspect * Math.max(0.18, rect.width / Math.max(1, vw)));
      const distForHeight =
        desiredHalfHeight / (tanHalfFov * Math.max(0.22, rect.height / Math.max(1, vh)));

      stageDistance = MathUtils.clamp(Math.max(distForWidth, distForHeight), 6.8, 19.5);

      // Smooth blend out as hero stage scrolls past the top
      const visibleRatio = MathUtils.clamp(
        (rect.bottom - vh * 0.14) / Math.max(1, rect.height * 0.85),
        0,
        1
      );
      heroBlend = MathUtils.smoothstep(visibleRatio, 0, 1);
    } else if (scrollY < vh * 0.5) {
      heroBlend = 1 - scrollY / (vh * 0.5);
    }

    // Chapter-specific ambient poses once scrolled past Hero
    let chapDist = isMobile ? 8.8 : 6.7;
    let chapPolar = 1.06;
    let chapAzimuth = 0.65;
    let chapOffsetX = isMobile ? vw * 0.22 : vw * 0.28;
    let chapOffsetY = isMobile ? -vh * 0.18 : vh * 0.03;
    let chapOpacity = isMobile ? 0.2 : 0.44;

    switch (detected) {
      case 'apps':
        // Low-angle pass along the Inner Tactile Storefront Ring
        chapDist = isMobile ? 8.4 : 6.25;
        chapPolar = 1.08;
        chapAzimuth = 0.95;
        chapOffsetX = isMobile ? vw * 0.24 : vw * 0.29;
        chapOffsetY = isMobile ? -vh * 0.2 : vh * 0.04;
        chapOpacity = isMobile ? 0.22 : 0.46;
        break;
      case 'projects':
        // High Astrolabe Plan View (topographic CAD perspective alongside catalog)
        chapDist = isMobile ? 8.9 : 6.95;
        chapPolar = 0.58;
        chapAzimuth = 1.65;
        chapOffsetX = isMobile ? vw * 0.24 : vw * 0.31;
        chapOffsetY = isMobile ? -vh * 0.22 : 0;
        chapOpacity = isMobile ? 0.22 : 0.5;
        break;
      case 'writing':
        // Calm Meridian Backdrop on opposite margin for crisp essay legibility
        chapDist = isMobile ? 9.2 : 7.65;
        chapPolar = 1.18;
        chapAzimuth = 2.35;
        chapOffsetX = isMobile ? -vw * 0.24 : -vw * 0.32;
        chapOffsetY = vh * 0.06;
        chapOpacity = isMobile ? 0.16 : 0.32;
        break;
      case 'recognition':
        // Restrained archive backdrop tucked behind the right edge so the medal photograph reads cleanly
        chapDist = isMobile ? 9.4 : 8.1;
        chapPolar = 0.94;
        chapAzimuth = 2.68;
        chapOffsetX = isMobile ? vw * 0.24 : vw * 0.34;
        chapOffsetY = isMobile ? -vh * 0.16 : -vh * 0.08;
        chapOpacity = isMobile ? 0.14 : 0.24;
        break;
      case 'profiles':
        // Warm / Bioluminescent Horizon Limb
        chapDist = isMobile ? 8.2 : 6.05;
        chapPolar = 1.28;
        chapAzimuth = 2.95;
        chapOffsetX = isMobile ? vw * 0.18 : vw * 0.27;
        chapOffsetY = vh * 0.16;
        chapOpacity = isMobile ? 0.22 : 0.42;
        break;
      default:
        break;
    }

    // Blend seamlessly between exact Hero Stage framing and Scrolled Chapter pose
    this.targetPose.distance = MathUtils.lerp(chapDist, stageDistance, heroBlend);
    this.targetPose.polar = MathUtils.lerp(chapPolar, 1.13, heroBlend);
    this.targetPose.azimuth = MathUtils.lerp(chapAzimuth, 0.36, heroBlend);
    this.targetPose.offsetX = MathUtils.lerp(chapOffsetX, stageOffsetX, heroBlend);
    this.targetPose.offsetY = MathUtils.lerp(chapOffsetY, stageOffsetY, heroBlend);
    this.targetPose.canvasOpacity = MathUtils.lerp(chapOpacity, 1.0, heroBlend);

    if (snap) {
      Object.assign(this.currentPose, this.targetPose);
    }

    return detected;
  }

  public update(dt: number, interactionBoost = 0): void {
    const lambda = 6.0;
    this.currentPose.distance = MathUtils.damp(
      this.currentPose.distance,
      this.targetPose.distance,
      lambda,
      dt
    );
    this.currentPose.polar = MathUtils.damp(
      this.currentPose.polar,
      this.targetPose.polar,
      lambda,
      dt
    );
    this.currentPose.azimuth = MathUtils.damp(
      this.currentPose.azimuth,
      this.targetPose.azimuth,
      lambda * 0.85,
      dt
    );
    this.currentPose.offsetX = MathUtils.damp(
      this.currentPose.offsetX,
      this.targetPose.offsetX,
      lambda * 1.35,
      dt
    );
    this.currentPose.offsetY = MathUtils.damp(
      this.currentPose.offsetY,
      this.targetPose.offsetY,
      lambda * 1.35,
      dt
    );

    const boostedTargetOpacity = Math.min(
      1.0,
      this.targetPose.canvasOpacity + interactionBoost * 0.28
    );
    this.currentPose.canvasOpacity = MathUtils.damp(
      this.currentPose.canvasOpacity,
      boostedTargetOpacity,
      lambda,
      dt
    );
  }
}
