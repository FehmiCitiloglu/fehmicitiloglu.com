import {
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  Group,
  LineBasicMaterial,
  LineSegments,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PointLight,
  Scene,
  TorusGeometry,
  WebGLRenderer,
} from 'three';
import { createArchetypeSculpture } from './ProjectSatellites';
import type { ProjectCategory } from './types';

export function bootDetailSpecimen(): void {
  const canvas = document.getElementById('detail-specimen-canvas') as HTMLCanvasElement | null;
  if (!canvas) return;

  const category = (canvas.dataset.category || 'developer-tool') as ProjectCategory;
  const accent = canvas.dataset.accent || '#c4491d';

  try {
    const renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
    });

    const container = canvas.parentElement || canvas;
    const setSize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(180, rect.width);
      const h = Math.max(160, rect.height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };

    const scene = new Scene();
    const camera = new PerspectiveCamera(34, 1, 0.1, 20);
    camera.position.set(0, 0.55, 2.35);
    camera.lookAt(0, 0, 0);
    setSize();

    const ambient = new AmbientLight('#f7f2e8', 1.3);
    const key = new DirectionalLight('#fffaf0', 1.9);
    key.position.set(3, 4, 3);
    const rim = new PointLight(accent, 1.2, 10);
    rim.position.set(-2.5, -1.5, -2);
    scene.add(ambient, key, rim);

    const stageGroup = new Group();
    scene.add(stageGroup);

    // Sculpted project archetype at hero scale
    const sculpture = createArchetypeSculpture(category, accent, 2.55);
    stageGroup.add(sculpture.root);

    // Equatorial brass / bioluminescent pedestal gimbal ring
    const ringGeo = new TorusGeometry(0.66, 0.012, 12, 72);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new MeshStandardMaterial({
      color: '#968268',
      roughness: 0.38,
      metalness: 0.62,
      transparent: true,
      opacity: 0.78,
    });
    const gimbal = new Mesh(ringGeo, ringMat);
    gimbal.rotation.set(0.26, 0, -0.18);
    stageGroup.add(gimbal);

    // Precision tick marks on pedestal ring
    const tickCount = 36;
    const tickPos = new Float32Array(tickCount * 6);
    for (let i = 0; i < tickCount; i++) {
      const a = (i / tickCount) * Math.PI * 2;
      const rIn = 0.7;
      const rOut = i % 3 === 0 ? 0.78 : 0.74;
      tickPos[i * 6] = Math.cos(a) * rIn;
      tickPos[i * 6 + 1] = 0;
      tickPos[i * 6 + 2] = Math.sin(a) * rIn;
      tickPos[i * 6 + 3] = Math.cos(a) * rOut;
      tickPos[i * 6 + 4] = 0;
      tickPos[i * 6 + 5] = Math.sin(a) * rOut;
    }
    const tickGeo = new BufferGeometry();
    tickGeo.setAttribute('position', new BufferAttribute(tickPos, 3));
    const tickMat = new LineBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.45,
    });
    gimbal.add(new LineSegments(tickGeo, tickMat));

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let isVisible = true;
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let rotY = 0.4;
    let rotX = 0.15;
    let velY = 0;
    let lastTime = performance.now();

    const syncTheme = () => {
      const dark = document.documentElement.getAttribute('data-theme') === 'dark';
      ambient.intensity = dark ? 0.75 : 1.35;
      rim.intensity = dark ? 1.8 : 0.7;
      ringMat.color.set(dark ? '#5ea98b' : '#968268');
      sculpture.primaryMat.emissiveIntensity = dark ? 0.52 : 0.22;
    };
    syncTheme();

    const mo = new MutationObserver(syncTheme);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((e) => e.isIntersecting);
      },
      { threshold: 0.05 }
    );
    io.observe(canvas);

    canvas.addEventListener('pointerdown', (e) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    });
    window.addEventListener(
      'pointermove',
      (e) => {
        if (!isDragging) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        rotY += dx * 0.01;
        rotX = MathUtils.clamp(rotX + dy * 0.008, -0.65, 0.65);
        velY = dx * 0.08;
      },
      { passive: true }
    );
    window.addEventListener(
      'pointerup',
      () => {
        isDragging = false;
      },
      { passive: true }
    );
    window.addEventListener('resize', setSize, { passive: true });

    const animate = (now: number) => {
      window.requestAnimationFrame(animate);
      if (!isVisible || document.hidden) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!isDragging) {
        if (!prefersReduced) {
          rotY += 0.38 * dt;
        }
        rotY += velY * dt;
        velY = MathUtils.damp(velY, 0, 4.0, dt);
      }

      sculpture.root.rotation.y = rotY;
      sculpture.root.rotation.x = rotX;
      gimbal.rotation.y = -rotY * 0.45;
      renderer.render(scene, camera);
    };
    window.requestAnimationFrame(animate);
  } catch {
    // Graceful fallback if WebGL context is unavailable
  }
}
