import {
  AmbientLight,
  Color,
  DirectionalLight,
  Group,
  MathUtils,
  PerspectiveCamera,
  PointLight,
  Raycaster,
  Scene,
  Vector2,
  WebGLRenderer,
} from 'three';
import { LivingRings } from './LivingRings';
import { PlanetCore } from './PlanetCore';
import { ProjectSatellites } from './ProjectSatellites';
import { ScrollChoreographer } from './ScrollChoreographer';
import type { OrreryProjectNode, ScrollChapter } from './types';

export class LivingOrreryApp {
  private readonly canvas: HTMLCanvasElement;
  private readonly stageHitEl: HTMLElement | null;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera: PerspectiveCamera;
  private readonly rootGroup = new Group();

  private readonly planet: PlanetCore;
  private readonly rings: LivingRings;
  private readonly satellites: ProjectSatellites;
  private readonly choreographer: ScrollChoreographer;

  private readonly ambientLight: AmbientLight;
  private readonly keyLight: DirectionalLight;
  private readonly rimLight: PointLight;

  private readonly raycaster = new Raycaster();
  private readonly pointerNDC = new Vector2(-99, -99);

  private readonly projects: OrreryProjectNode[];
  private activeProjectId: string | null = null;
  private hoveredProjectId: string | null = null;
  private domHoverBoost = 0;

  private darkMix = 0;
  private targetDarkMix = 0;
  private activeAccent = new Color('#c4491d');
  private targetAccent = new Color('#c4491d');

  private userRotY = 0;
  private userRotX = 0;
  private velRotY = 0;
  private velRotX = 0;
  private isDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private dragMoved = 0;

  private pulseProgress = 0;
  private isPulsing = false;

  private motionEnabled = true;
  private isTabVisible = true;
  private rafId: number | null = null;
  private lastTime = performance.now();
  private elapsed = 0;
  private needsStaticRender = true;

  // HUD DOM elements
  private hudNodeCodeEl: HTMLElement | null;
  private hudNodeTitleEl: HTMLElement | null;
  private hudNodeMetaEl: HTMLElement | null;
  private hudNodeLinkEl: HTMLAnchorElement | null;
  private hudNodeDotEl: HTMLElement | null;
  private hudChapterEl: HTMLElement | null;
  private alignBtnEl: HTMLButtonElement | null;
  private motionBtnEl: HTMLButtonElement | null;
  private chapterMap: Record<ScrollChapter, string>;

  constructor(canvas: HTMLCanvasElement, projects: OrreryProjectNode[]) {
    this.canvas = canvas;
    this.projects = projects;
    this.stageHitEl = document.getElementById('orrery-stage-viewport');

    this.hudNodeCodeEl = document.getElementById('orrery-hud-code');
    this.hudNodeTitleEl = document.getElementById('orrery-hud-title');
    this.hudNodeMetaEl = document.getElementById('orrery-hud-meta');
    this.hudNodeLinkEl = document.getElementById('orrery-hud-link') as HTMLAnchorElement | null;
    this.hudNodeDotEl = document.getElementById('orrery-hud-dot');
    this.hudChapterEl = document.getElementById('orrery-hud-chapter');
    this.alignBtnEl = document.getElementById('orrery-align-btn') as HTMLButtonElement | null;
    this.motionBtnEl = document.getElementById('orrery-motion-btn') as HTMLButtonElement | null;

    this.chapterMap = {
      hero: canvas.dataset.chHero || 'CH.00 // PLANETARY CORE',
      apps: canvas.dataset.chApps || 'CH.01 // TACTILE RING',
      projects: canvas.dataset.chProjects || 'CH.02 // ASTROLABE ARCHIVE',
      writing: canvas.dataset.chWriting || 'CH.03 // MERIDIAN DISPATCHES',
      recognition: canvas.dataset.chRecognition || 'CH.04 // HONOR RECORD',
      profiles: canvas.dataset.chProfiles || 'CH.05 // HORIZON CHANNELS',
    };

    const isMobile = window.innerWidth < 820;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const savedMotion = this.readSavedMotion();
    this.motionEnabled = savedMotion !== null ? savedMotion : !prefersReduced;

    this.renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: !isMobile,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);

    this.camera = new PerspectiveCamera(
      38,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      60
    );

    this.scene.add(this.rootGroup);

    // Lighting rig for Paper Maquette & Slate Bioluminescence
    this.ambientLight = new AmbientLight('#f7f2e8', 1.25);
    this.keyLight = new DirectionalLight('#fffaf0', 1.85);
    this.keyLight.position.set(5, 7, 5);
    this.rimLight = new PointLight('#60b18f', 0.6, 18);
    this.rimLight.position.set(-4.5, -2.5, -3.5);
    this.scene.add(this.ambientLight, this.keyLight, this.rimLight);

    // Build 3D subsystems
    this.planet = new PlanetCore(isMobile ? 4 : 5);
    this.rings = new LivingRings(isMobile);
    this.satellites = new ProjectSatellites(projects, this.rings, this.rootGroup);

    this.rootGroup.add(this.planet.group);
    this.rootGroup.add(this.rings.group);

    this.choreographer = new ScrollChoreographer(this.stageHitEl);

    // Default active project = first featured project (Tiny Planet Engineer)
    if (projects.length > 0) {
      this.selectProject(projects[0].id, 'init');
    }

    this.syncThemeImmediate();
    this.syncMotionButton();
    this.bindEvents();

    document.documentElement.classList.add('orrery-ready');
    this.startLoop();
  }

  private readSavedMotion(): boolean | null {
    try {
      const val = localStorage.getItem('fc-orrery-motion');
      if (val === 'on') return true;
      if (val === 'off') return false;
    } catch {
      // ignore storage restrictions
    }
    return null;
  }

  private syncThemeImmediate(): void {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    this.targetDarkMix = isDark ? 1 : 0;
    this.darkMix = this.targetDarkMix;
  }

  private syncMotionButton(): void {
    if (!this.motionBtnEl) return;
    const onLabel = this.motionBtnEl.dataset.labelOn || '3D: Live';
    const offLabel = this.motionBtnEl.dataset.labelOff || '3D: Static';
    this.motionBtnEl.setAttribute('aria-pressed', this.motionEnabled ? 'true' : 'false');
    const textSpan = this.motionBtnEl.querySelector('[data-motion-label]');
    if (textSpan) {
      textSpan.textContent = this.motionEnabled ? onLabel : offLabel;
    }
  }

  private selectProject(projectId: string, source: '3d' | 'dom' | 'init'): void {
    const found = this.projects.find((p) => p.id === projectId);
    if (!found) return;

    this.activeProjectId = found.id;
    this.targetAccent.set(found.accent);
    this.needsStaticRender = true;

    const idx = this.projects.indexOf(found);
    const prefix = this.canvas.dataset.nodePrefix || 'SAT';
    if (this.hudNodeCodeEl) {
      this.hudNodeCodeEl.textContent = `${prefix}-${String(idx + 1).padStart(2, '0')}`;
    }
    if (this.hudNodeTitleEl) {
      this.hudNodeTitleEl.textContent = found.title;
    }
    if (this.hudNodeMetaEl) {
      this.hudNodeMetaEl.textContent = `${found.platforms.slice(0, 2).join(' · ')} — ${found.subtitle}`;
    }
    if (this.hudNodeLinkEl) {
      this.hudNodeLinkEl.href = found.href;
    }
    if (this.hudNodeDotEl) {
      this.hudNodeDotEl.style.backgroundColor = found.accent;
      this.hudNodeDotEl.style.boxShadow = `0 0 12px ${found.accent}`;
    }

    if (source === '3d') {
      // Highlight matching card/row in DOM subtly
      document.querySelectorAll<HTMLElement>('[data-project-id]').forEach((el) => {
        el.classList.toggle('is-orrery-Selected', el.dataset.projectId === found.id);
      });
    }
  }

  public triggerAlignmentPulse(): void {
    this.isPulsing = true;
    this.pulseProgress = 0.001;
    this.rings.triggerAlignment();
    this.velRotY += 0.35;
    this.needsStaticRender = true;

    if (this.alignBtnEl) {
      const alignedText = this.alignBtnEl.dataset.alignedLabel;
      const defaultText = this.alignBtnEl.dataset.defaultLabel;
      const labelEl = this.alignBtnEl.querySelector('[data-align-label]');
      this.alignBtnEl.classList.add('is-pulsing');
      if (labelEl && alignedText) labelEl.textContent = alignedText;
      window.setTimeout(() => {
        this.alignBtnEl?.classList.remove('is-pulsing');
        if (labelEl && defaultText) labelEl.textContent = defaultText;
      }, 2100);
    }
  }

  private bindEvents(): void {
    // Resize
    window.addEventListener(
      'resize',
      () => {
        const w = window.innerWidth;
        const h = Math.max(1, window.innerHeight);
        this.camera.aspect = w / h;
        this.renderer.setSize(w, h, false);
        this.choreographer.computeTargets();
        this.needsStaticRender = true;
      },
      { passive: true }
    );

    // Passive Scroll Choreography
    window.addEventListener(
      'scroll',
      () => {
        const prev = this.choreographer.currentChapter;
        const next = this.choreographer.computeTargets();
        if (next !== prev && this.hudChapterEl) {
          this.hudChapterEl.textContent = this.chapterMap[next];
        }
        this.needsStaticRender = true;
      },
      { passive: true }
    );

    // Theme MutationObserver (<html data-theme="light|dark">)
    const observer = new MutationObserver(() => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      this.targetDarkMix = isDark ? 1 : 0;
      this.needsStaticRender = true;
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    // Tab visibility battery saver
    document.addEventListener('visibilitychange', () => {
      this.isTabVisible = !document.hidden;
      if (this.isTabVisible) {
        this.lastTime = performance.now();
        this.needsStaticRender = true;
      }
    });

    // HUD buttons
    this.alignBtnEl?.addEventListener('click', () => {
      this.triggerAlignmentPulse();
    });

    this.motionBtnEl?.addEventListener('click', () => {
      this.motionEnabled = !this.motionEnabled;
      try {
        localStorage.setItem('fc-orrery-motion', this.motionEnabled ? 'on' : 'off');
      } catch {
        // ignore
      }
      this.syncMotionButton();
      this.needsStaticRender = true;
    });

    // Interactive Drag & Satellite Raycasting inside Hero Stage Viewport
    if (this.stageHitEl) {
      this.stageHitEl.addEventListener('pointerdown', (ev) => {
        // Ignore clicks on buttons/links inside the HUD overlay
        if ((ev.target as HTMLElement).closest('a, button')) return;
        this.isDragging = true;
        this.dragMoved = 0;
        this.dragStartX = ev.clientX;
        this.dragStartY = ev.clientY;
        this.lastPointerX = ev.clientX;
        this.lastPointerY = ev.clientY;
        this.stageHitEl?.classList.add('is-dragging');
      });

      window.addEventListener(
        'pointermove',
        (ev) => {
          if (this.isDragging) {
            const dx = ev.clientX - this.lastPointerX;
            const dy = ev.clientY - this.lastPointerY;
            this.lastPointerX = ev.clientX;
            this.lastPointerY = ev.clientY;
            this.dragMoved = Math.hypot(
              ev.clientX - this.dragStartX,
              ev.clientY - this.dragStartY
            );

            this.userRotY += dx * 0.0065;
            this.userRotX = MathUtils.clamp(this.userRotX + dy * 0.0045, -0.58, 0.58);
            this.velRotY = dx * 0.08;
            this.velRotX = dy * 0.05;
            this.needsStaticRender = true;
            return;
          }

          // Raycast hover only when pointer is inside the Hero stage viewport
          if (!this.stageHitEl) return;
          const rect = this.stageHitEl.getBoundingClientRect();
          const inside =
            ev.clientX >= rect.left &&
            ev.clientX <= rect.right &&
            ev.clientY >= rect.top &&
            ev.clientY <= rect.bottom;

          if (!inside) {
            if (this.hoveredProjectId && this.domHoverBoost === 0) {
              this.hoveredProjectId = null;
              this.stageHitEl.style.cursor = '';
              this.needsStaticRender = true;
            }
            return;
          }

          this.updatePointerNDC(ev.clientX, ev.clientY);
          const hitId = this.pickSatellite();
          if (hitId !== this.hoveredProjectId) {
            this.hoveredProjectId = hitId;
            this.stageHitEl.style.cursor = hitId ? 'pointer' : 'grab';
            if (hitId) {
              const p = this.projects.find((item) => item.id === hitId);
              if (p) this.targetAccent.set(p.accent);
            } else if (this.activeProjectId) {
              const active = this.projects.find((item) => item.id === this.activeProjectId);
              if (active) this.targetAccent.set(active.accent);
            }
            this.needsStaticRender = true;
          }
        },
        { passive: true }
      );

      const endDrag = (ev: PointerEvent) => {
        if (!this.isDragging) return;
        this.isDragging = false;
        this.stageHitEl?.classList.remove('is-dragging');

        // Clean click/tap on a 3D satellite
        if (this.dragMoved < 6) {
          this.updatePointerNDC(ev.clientX, ev.clientY);
          const hitId = this.pickSatellite();
          if (hitId) {
            this.selectProject(hitId, '3d');
          }
        }
      };

      window.addEventListener('pointerup', endDrag, { passive: true });
      window.addEventListener('pointercancel', endDrag, { passive: true });
    }

    // Two-way sync: hovering/focusing store cards & catalog rows in DOM
    document.querySelectorAll<HTMLElement>('[data-project-id]').forEach((card) => {
      const pid = card.dataset.projectId;
      if (!pid) return;

      const onEnter = () => {
        this.hoveredProjectId = pid;
        this.domHoverBoost = 1;
        this.selectProject(pid, 'dom');
      };
      const onLeave = () => {
        if (this.hoveredProjectId === pid) {
          this.hoveredProjectId = null;
        }
        this.domHoverBoost = 0;
        this.needsStaticRender = true;
      };

      card.addEventListener('pointerenter', onEnter, { passive: true });
      card.addEventListener('pointerleave', onLeave, { passive: true });
      card.addEventListener('focusin', onEnter);
      card.addEventListener('focusout', onLeave);
    });

    // Sync with ProjectCatalog category filters
    window.addEventListener('orrery:filter', ((ev: CustomEvent<{ category: string }>) => {
      const category = ev.detail?.category || 'all';
      this.rings.setCategoryFilter(category);
      this.satellites.setCategoryFilter(category);
      this.domHoverBoost = category === 'all' ? 0 : 0.85;
      this.needsStaticRender = true;
    }) as EventListener);
  }

  private updatePointerNDC(clientX: number, clientY: number): void {
    this.pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
    this.pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
  }

  private pickSatellite(): string | null {
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.satellites.hitMeshes, false);
    if (hits.length > 0) {
      return (hits[0].object.userData.projectId as string) || null;
    }
    return null;
  }

  private startLoop(): void {
    const tick = (now: number) => {
      this.rafId = window.requestAnimationFrame(tick);
      if (!this.isTabVisible) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;

      if (this.motionEnabled || this.isPulsing || this.isDragging) {
        this.elapsed += dt;
      }

      // Inertial spin decay
      if (!this.isDragging) {
        this.userRotY += this.velRotY * dt;
        this.userRotX = MathUtils.clamp(this.userRotX + this.velRotX * dt, -0.58, 0.58);
        this.velRotY = MathUtils.damp(this.velRotY, 0, 4.2, dt);
        this.velRotX = MathUtils.damp(this.velRotX, 0, 4.2, dt);
        // Gentle return of X tilt when idle
        if (this.motionEnabled) {
          this.userRotX = MathUtils.damp(this.userRotX, 0, 0.8, dt);
        }
      }

      // Alignment pulse progression
      if (this.isPulsing) {
        this.pulseProgress += dt * 0.62;
        if (this.pulseProgress >= 1.0) {
          this.pulseProgress = 0;
          this.isPulsing = false;
        }
      }

      const prevDark = this.darkMix;
      this.darkMix = MathUtils.damp(this.darkMix, this.targetDarkMix, 5.0, dt);
      this.activeAccent.lerp(this.targetAccent, Math.min(1, dt * 6.0));

      this.choreographer.update(dt, this.domHoverBoost);
      const pose = this.choreographer.currentPose;

      // Skip GPU render if static mode is chosen and all damped transitions have settled
      const settled =
        !this.motionEnabled &&
        !this.isDragging &&
        !this.isPulsing &&
        Math.abs(this.velRotY) < 0.001 &&
        Math.abs(this.darkMix - this.targetDarkMix) < 0.002 &&
        Math.abs(prevDark - this.darkMix) < 0.0005 &&
        !this.needsStaticRender;

      if (settled) return;
      this.needsStaticRender = false;

      // Update camera spherical orbit + exact view offset
      const w = window.innerWidth;
      const h = Math.max(1, window.innerHeight);
      const sinP = Math.sin(pose.polar);
      const cosP = Math.cos(pose.polar);
      const az = pose.azimuth;

      this.camera.position.set(
        pose.distance * sinP * Math.sin(az),
        pose.distance * cosP,
        pose.distance * sinP * Math.cos(az)
      );
      this.camera.lookAt(0, 0, 0);
      this.camera.setViewOffset(w, h, -pose.offsetX, -pose.offsetY, w, h);

      this.canvas.style.opacity = pose.canvasOpacity.toFixed(3);

      // Rotate planetary core + user drag gimbal
      const idleSpin = this.motionEnabled ? this.elapsed * 0.09 : 0.4;
      this.planet.group.rotation.y = idleSpin + this.userRotY;
      this.rootGroup.rotation.y = this.userRotY * 0.65;
      this.rootGroup.rotation.x = this.userRotX;

      // Adapt scene lights to Paper vs Slate mode
      this.ambientLight.intensity = MathUtils.lerp(1.35, 0.65, this.darkMix);
      this.keyLight.intensity = MathUtils.lerp(1.9, 1.25, this.darkMix);
      this.rimLight.intensity = MathUtils.lerp(0.35, 1.65, this.darkMix);
      this.rimLight.color.copy(this.activeAccent);

      const accentStrength = this.hoveredProjectId ? 0.85 : 0.38;
      this.planet.update(
        this.elapsed,
        this.darkMix,
        this.pulseProgress,
        this.activeAccent,
        accentStrength
      );
      this.rings.update(
        dt,
        this.elapsed,
        this.darkMix,
        this.pulseProgress,
        this.activeAccent,
        this.motionEnabled
      );
      this.satellites.update(
        dt,
        this.elapsed,
        this.darkMix,
        this.activeProjectId,
        this.hoveredProjectId,
        this.camera.quaternion,
        this.rootGroup,
        this.motionEnabled
      );

      this.renderer.render(this.scene, this.camera);
    };

    this.rafId = window.requestAnimationFrame(tick);
  }

  public dispose(): void {
    if (this.rafId !== null) window.cancelAnimationFrame(this.rafId);
    this.planet.dispose();
    this.rings.dispose();
    this.satellites.dispose();
    this.renderer.dispose();
  }
}

export function bootLivingOrrery(): void {
  const canvas = document.getElementById('living-orrery-canvas') as HTMLCanvasElement | null;
  const dataEl = document.getElementById('orrery-projects-data');
  if (!canvas || !dataEl) return;

  try {
    const projects = JSON.parse(dataEl.textContent || '[]') as OrreryProjectNode[];
    new LivingOrreryApp(canvas, projects);
  } catch {
    // Graceful fallback: static SVG astrolabe remains visible if WebGL fails
  }
}
