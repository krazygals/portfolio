import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { neuralProjects, type NeuralProject } from "../data/neuralProjects";

type HoverState = {
  project: NeuralProject;
  x: number;
  y: number;
} | null;

const PALETTE = {
  node: new THREE.Color("#a78bfa"),
  nodeDim: new THREE.Color("#5b21b6"),
  project: new THREE.Color("#e9d5ff"),
  nova: new THREE.Color("#f5f3ff"),
  edge: new THREE.Color("#7c3aed"),
  pulse: new THREE.Color("#c4b5fd"),
};

function sampleBustPoints(count: number): THREE.Vector3[] {
  const points: THREE.Vector3[] = [];
  let guard = 0;

  while (points.length < count && guard < count * 20) {
    guard += 1;
    const u = Math.random();
    const v = Math.random();
    const w = Math.random();

    // Head ellipsoid
    if (u < 0.42) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 0.72 + Math.random() * 0.08;
      const x = r * Math.sin(phi) * Math.cos(theta) * 0.78;
      const y = 1.15 + r * Math.cos(phi) * 0.95;
      const z = r * Math.sin(phi) * Math.sin(theta) * 0.7;
      // Prefer front hemisphere slightly for readable silhouette
      if (z < -0.35 && Math.random() < 0.55) continue;
      points.push(new THREE.Vector3(x, y, z));
      continue;
    }

    // Neck
    if (u < 0.55) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 0.18 + Math.random() * 0.1;
      const y = 0.55 + Math.random() * 0.35;
      points.push(
        new THREE.Vector3(Math.cos(ang) * rad, y, Math.sin(ang) * rad * 0.85),
      );
      continue;
    }

    // Shoulders / upper torso
    const shoulderSpread = 1.15;
    const x = (v - 0.5) * 2.1 * shoulderSpread;
    const y = 0.05 + w * 0.55;
    const zCurve = 0.22 - Math.abs(x) * 0.08 + (Math.random() - 0.5) * 0.12;
    const torsoMask = Math.abs(x) < 1.05 + (0.55 - y) * 0.9;
    if (!torsoMask) continue;
    points.push(new THREE.Vector3(x, y, zCurve + Math.random() * 0.15));
  }

  return points;
}

function buildEdges(points: THREE.Vector3[], k = 4): [number, number][] {
  const edges: [number, number][] = [];
  const seen = new Set<string>();

  for (let i = 0; i < points.length; i++) {
    const dists: { j: number; d: number }[] = [];
    for (let j = 0; j < points.length; j++) {
      if (i === j) continue;
      dists.push({ j, d: points[i].distanceToSquared(points[j]) });
    }
    dists.sort((a, b) => a.d - b.d);
    for (const n of dists.slice(0, k)) {
      const a = Math.min(i, n.j);
      const b = Math.max(i, n.j);
      const key = `${a}-${b}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push([a, b]);
    }
  }
  return edges;
}

export default function NeuralNetwork() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const [hover, setHover] = useState<HoverState>(null);
  const [ready, setReady] = useState(false);
  const [hint, setHint] = useState("Scroll or pinch to reveal the network");

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isCoarse = window.matchMedia("(pointer: coarse)").matches;

    // Signal Base.astro particle field to yield into the network
    window.dispatchEvent(new CustomEvent("neural-network:awaken"));
    document.documentElement.classList.add("neural-active");

    const width = mount.clientWidth;
    const height = mount.clientHeight;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050505, 0.045);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    const novaPos = new THREE.Vector3(...neuralProjects[0].position);
    camera.position.set(novaPos.x + 0.35, novaPos.y + 0.12, novaPos.z + 1.05);
    camera.lookAt(novaPos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isCoarse,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xb794f6, 0.55);
    scene.add(ambient);
    const key = new THREE.PointLight(0xc4b5fd, 1.4, 12);
    key.position.set(1.2, 2.2, 2.4);
    scene.add(key);

    const structuralCount = isCoarse ? 220 : 420;
    const structural = sampleBustPoints(structuralCount);
    const projectOffsets = neuralProjects.map((p) => new THREE.Vector3(...p.position));
    const allPoints = [...structural, ...projectOffsets];
    const projectStart = structural.length;
    const edges = buildEdges(allPoints, isCoarse ? 3 : 4);

    const homePositions = allPoints.map((p) => p.clone());
    const livePositions = allPoints.map((p) => p.clone());
    const velocities = allPoints.map(() => new THREE.Vector3());

    // Seed a few particles near camera that migrate into the bust (handoff from bg pixels)
    const seedCount = isCoarse ? 24 : 48;
    for (let i = 0; i < seedCount; i++) {
      const idx = (Math.random() * structural.length) | 0;
      livePositions[idx].set(
        (Math.random() - 0.5) * 6,
        (Math.random() - 0.5) * 4 + 1,
        3 + Math.random() * 4,
      );
    }

    const nodeGeo = new THREE.BufferGeometry();
    const nodePos = new Float32Array(allPoints.length * 3);
    const nodeCol = new Float32Array(allPoints.length * 3);
    const nodeSize = new Float32Array(allPoints.length);

    for (let i = 0; i < allPoints.length; i++) {
      const p = livePositions[i];
      nodePos[i * 3] = p.x;
      nodePos[i * 3 + 1] = p.y;
      nodePos[i * 3 + 2] = p.z;

      const isProject = i >= projectStart;
      const isNova = isProject && i === projectStart;
      const c = isNova ? PALETTE.nova : isProject ? PALETTE.project : PALETTE.nodeDim;
      nodeCol[i * 3] = c.r;
      nodeCol[i * 3 + 1] = c.g;
      nodeCol[i * 3 + 2] = c.b;
      // Project neurons render as mesh spheres; points stay for the structural network.
      nodeSize[i] = isProject ? 0.01 : 2.8 + Math.random() * 1.8;
    }

    nodeGeo.setAttribute("position", new THREE.BufferAttribute(nodePos, 3));
    nodeGeo.setAttribute("color", new THREE.BufferAttribute(nodeCol, 3));
    nodeGeo.setAttribute("size", new THREE.BufferAttribute(nodeSize, 1));

    const nodeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uScale: { value: renderer.getPixelRatio() },
      },
      vertexShader: `
        attribute float size;
        attribute vec3 color;
        varying vec3 vColor;
        uniform float uScale;
        void main() {
          vColor = color;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = min(48.0 * uScale, size * (110.0 * uScale) / max(0.8, -mv.z));
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          float alpha = smoothstep(0.5, 0.0, d);
          gl_FragColor = vec4(vColor, alpha * 0.95);
        }
      `,
    });

    const nodes = new THREE.Points(nodeGeo, nodeMat);
    scene.add(nodes);

    const edgePos = new Float32Array(edges.length * 2 * 3);
    const edgeGeo = new THREE.BufferGeometry();
    edgeGeo.setAttribute("position", new THREE.BufferAttribute(edgePos, 3));
    const edgeMat = new THREE.LineBasicMaterial({
      color: PALETTE.edge,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
    scene.add(edgeLines);

    // Electrical pulses travel along a rotating subset of edges
    const pulseCount = isCoarse ? 10 : 18;
    const pulses = Array.from({ length: pulseCount }, (_, i) => ({
      edge: i % edges.length,
      t: Math.random(),
      speed: 0.35 + Math.random() * 0.55,
      active: false,
    }));
    const pulseGeo = new THREE.BufferGeometry();
    const pulsePos = new Float32Array(pulseCount * 3);
    pulseGeo.setAttribute("position", new THREE.BufferAttribute(pulsePos, 3));
    const pulseMat = new THREE.PointsMaterial({
      color: PALETTE.pulse,
      size: 0.07,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const pulsePoints = new THREE.Points(pulseGeo, pulseMat);
    scene.add(pulsePoints);

    // Hit + glow spheres for project neurons (visible fallback + picking)
    const hitGroup = new THREE.Group();
    scene.add(hitGroup);
    const hitRoots: THREE.Group[] = [];
    neuralProjects.forEach((_project, idx) => {
      const isNova = idx === 0;
      const glow = new THREE.Mesh(
        new THREE.SphereGeometry(isNova ? 0.045 : 0.032, 16, 16),
        new THREE.MeshBasicMaterial({
          color: isNova ? 0xf5f3ff : 0xd8b4fe,
          transparent: true,
          opacity: isNova ? 0.92 : 0.78,
          depthWrite: false,
        }),
      );
      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(isNova ? 0.09 : 0.06, 16, 16),
        new THREE.MeshBasicMaterial({
          color: 0xa78bfa,
          transparent: true,
          opacity: isNova ? 0.22 : 0.14,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      const pick = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 12, 12),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      const root = new THREE.Group();
      root.position.copy(homePositions[projectStart + idx]);
      root.userData.projectIndex = idx;
      root.add(glow);
      root.add(halo);
      root.add(pick);
      hitGroup.add(root);
      hitRoots.push(root);
    });

    const raycaster = new THREE.Raycaster();
    raycaster.params.Points = { threshold: 0.08 };
    const pointerNdc = new THREE.Vector2(-10, -10);
    const pointerWorld = new THREE.Vector3();
    let hasPointer = false;
    let hoveredIndex: number | null = null;

    const intro = { zoom: 0 };
    const camStart = camera.position.clone();
    const camWide = new THREE.Vector3(0.15, 1.05, 4.6);
    const lookWide = new THREE.Vector3(0, 0.85, 0);
    const lookTarget = novaPos.clone();

    if (!reduce) {
      gsap.to(intro, {
        zoom: 1,
        duration: 4.2,
        delay: 1.1,
        ease: "power2.inOut",
        onUpdate: () => {
          camera.position.lerpVectors(camStart, camWide, intro.zoom);
          lookTarget.lerpVectors(novaPos, lookWide, intro.zoom);
          camera.lookAt(lookTarget);
        },
        onComplete: () => setHint("Hover a glowing neuron · click to open"),
      });
    } else {
      camera.position.copy(camWide);
      camera.lookAt(lookWide);
      setHint("Select a glowing neuron to open a project");
    }

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      hasPointer = true;

      // Approximate world pointer on a plane through bust center
      pointerWorld.set(pointerNdc.x, pointerNdc.y, 0.5).unproject(camera);
      const dir = pointerWorld.sub(camera.position).normalize();
      const dist = (1.0 - camera.position.z) / dir.z;
      pointerWorld.copy(camera.position).add(dir.multiplyScalar(Math.abs(dist)));
    };

    const onPointerLeave = () => {
      hasPointer = false;
      hoveredIndex = null;
      setHover(null);
      document.body.style.cursor = "";
    };

    const onClick = () => {
      if (hoveredIndex == null) return;
      const project = neuralProjects[hoveredIndex];
      if (project.href.startsWith("http")) {
        window.open(project.href, "_blank", "noopener,noreferrer");
      } else {
        window.location.href = project.href;
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const next = THREE.MathUtils.clamp(intro.zoom + e.deltaY * 0.0012, 0, 1);
      intro.zoom = next;
      camera.position.lerpVectors(camStart, camWide, intro.zoom);
      lookTarget.lerpVectors(novaPos, lookWide, intro.zoom);
      camera.lookAt(lookTarget);
      gsap.killTweensOf(intro);
    };

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerleave", onPointerLeave);
    renderer.domElement.addEventListener("click", onClick);
    renderer.domElement.addEventListener("wheel", onWheel, { passive: false });

    let frame = 0;
    let raf = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    const tmp = new THREE.Vector3();

    const syncEdgeBuffer = () => {
      let w = 0;
      for (const [a, b] of edges) {
        const pa = livePositions[a];
        const pb = livePositions[b];
        edgePos[w++] = pa.x;
        edgePos[w++] = pa.y;
        edgePos[w++] = pa.z;
        edgePos[w++] = pb.x;
        edgePos[w++] = pb.y;
        edgePos[w++] = pb.z;
      }
      edgeGeo.attributes.position.needsUpdate = true;
    };

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.033);
      lastTime = now;
      elapsed += dt;
      frame += 1;

      for (let i = 0; i < livePositions.length; i++) {
        const p = livePositions[i];
        const home = homePositions[i];
        const vel = velocities[i];

        // Spring home
        tmp.copy(home).sub(p).multiplyScalar(0.045);
        vel.add(tmp);

        if (hasPointer) {
          const dx = p.x - pointerWorld.x;
          const dy = p.y - pointerWorld.y;
          const dz = p.z - pointerWorld.z;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < 0.85 && d2 > 0.0001) {
            const inv = 1 / Math.sqrt(d2);
            const force = (0.55 / d2) * dt * 60;
            vel.x += dx * inv * force;
            vel.y += dy * inv * force;
            vel.z += dz * inv * force * 0.65;

            // Trigger pulses on nearby edges occasionally
            if (frame % 8 === 0 && Math.random() < 0.2) {
              const pulse = pulses[(Math.random() * pulses.length) | 0];
              pulse.active = true;
              pulse.t = 0;
              pulse.edge = (Math.random() * edges.length) | 0;
            }
          }
        }

        vel.multiplyScalar(0.86);
        p.addScaledVector(vel, dt * 60);

        nodePos[i * 3] = p.x;
        nodePos[i * 3 + 1] = p.y;
        nodePos[i * 3 + 2] = p.z;

        if (i >= projectStart) {
          const hi = i - projectStart;
          hitRoots[hi].position.copy(p);
          const halo = hitRoots[hi].children[1] as THREE.Mesh;
          if (halo?.scale) {
            const pulse = 1 + Math.sin(elapsed * 2.6 + hi) * 0.12;
            halo.scale.setScalar(hi === 0 ? pulse * 1.05 : pulse);
          }
        }
      }
      nodeGeo.attributes.position.needsUpdate = true;
      syncEdgeBuffer();

      // Pulses
      for (let i = 0; i < pulses.length; i++) {
        const pulse = pulses[i];
        if (!pulse.active && Math.random() < 0.01) {
          pulse.active = true;
          pulse.t = 0;
          pulse.edge = (Math.random() * edges.length) | 0;
        }
        if (!pulse.active) {
          pulsePos[i * 3] = 999;
          pulsePos[i * 3 + 1] = 999;
          pulsePos[i * 3 + 2] = 999;
          continue;
        }
        pulse.t += pulse.speed * dt;
        if (pulse.t >= 1) {
          pulse.active = false;
          pulsePos[i * 3] = 999;
          continue;
        }
        const [a, b] = edges[pulse.edge];
        const pa = livePositions[a];
        const pb = livePositions[b];
        pulsePos[i * 3] = pa.x + (pb.x - pa.x) * pulse.t;
        pulsePos[i * 3 + 1] = pa.y + (pb.y - pa.y) * pulse.t;
        pulsePos[i * 3 + 2] = pa.z + (pb.z - pa.z) * pulse.t;
      }
      pulseGeo.attributes.position.needsUpdate = true;

      // Hover picking
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitGroup.children, true);
      let nextHover: number | null = null;
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && obj.userData.projectIndex == null) obj = obj.parent;
        if (obj && typeof obj.userData.projectIndex === "number") {
          nextHover = obj.userData.projectIndex;
        }
      }

      if (nextHover != null) {
        hoveredIndex = nextHover;
        document.body.style.cursor = "pointer";
        const project = neuralProjects[nextHover];
        const screen = livePositions[projectStart + nextHover].clone().project(camera);
        const rect = renderer.domElement.getBoundingClientRect();
        setHover({
          project,
          x: ((screen.x + 1) / 2) * rect.width,
          y: ((-screen.y + 1) / 2) * rect.height,
        });
      } else if (hoveredIndex != null) {
        hoveredIndex = null;
        document.body.style.cursor = "";
        setHover(null);
      }

      renderer.render(scene, camera);
    };

    animate();
    setReady(true);

    const onResize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      nodeMat.uniforms.uScale.value = renderer.getPixelRatio();
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      gsap.killTweensOf(intro);
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
      renderer.domElement.removeEventListener("click", onClick);
      renderer.domElement.removeEventListener("wheel", onWheel);
      document.body.style.cursor = "";
      document.documentElement.classList.remove("neural-active");
      window.dispatchEvent(new CustomEvent("neural-network:sleep"));
      nodeGeo.dispose();
      edgeGeo.dispose();
      pulseGeo.dispose();
      nodeMat.dispose();
      edgeMat.dispose();
      pulseMat.dispose();
      hitRoots.forEach((root) => {
        root.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.geometry.dispose();
            (child.material as THREE.Material).dispose();
          }
        });
      });
      renderer.dispose();
      if (renderer.domElement.parentElement === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    if (!tooltipRef.current || !hover) return;
    tooltipRef.current.style.transform = `translate(${hover.x + 18}px, ${hover.y - 12}px)`;
  }, [hover]);

  return (
    <div className="relative h-[100svh] w-full overflow-hidden bg-transparent">
      <div
        ref={mountRef}
        className={`absolute inset-0 transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`}
        aria-label="Interactive 3D neural network of portfolio projects"
        role="img"
      />

      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 px-6 pt-5 md:px-8 md:pt-6">
        <div className="flex items-center justify-between gap-4">
          <a
            href="/"
            className="pointer-events-auto font-[BodyFont,sans-serif] text-sm font-semibold tracking-[0.28em] text-[var(--color-ink)] no-underline md:text-base"
            aria-label="Oriana Olmstead home"
          >
            OO
          </a>
          <nav className="pointer-events-auto flex items-center gap-6 text-sm md:text-base">
            <a href="/about" className="no-underline hover:underline">
              About
            </a>
            <a href="/work" className="no-underline hover:underline">
              Work
            </a>
            <a href="/contact" className="no-underline hover:underline">
              Contact
            </a>
          </nav>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 px-6 pb-8 md:px-10 md:pb-10">
        <p className="max-w-xl font-[var(--font-display)] text-[clamp(2rem,6vw,4.5rem)] leading-[0.9] tracking-wide text-[var(--color-ink)]">
          ORIANA OLMSTEAD
        </p>
        <p className="mt-3 max-w-md text-sm opacity-80 md:text-base">
          AI + data systems — enter through the NOVA neuron, then zoom out into the network.
        </p>
        <p className="mt-4 text-[11px] uppercase tracking-[0.18em] opacity-55">{hint}</p>
      </div>

      {hover && (
        <div
          ref={tooltipRef}
          className="pointer-events-none absolute left-0 top-0 z-20 w-[min(280px,70vw)] rounded-sm border border-[color-mix(in_srgb,var(--color-brand)_55%,transparent)] bg-[color-mix(in_srgb,#050505_88%,transparent)] p-3 shadow-[0_0_40px_rgba(139,92,246,0.25)] backdrop-blur-sm"
        >
          <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--color-brand-ink)]">
            {hover.project.shortLabel}
          </p>
          <p className="mt-1 text-sm font-medium text-[var(--color-ink)]">
            {hover.project.title}
          </p>
          <p className="mt-1 text-xs opacity-70">{hover.project.note}</p>
          <p className="mt-2 text-xs leading-relaxed opacity-85">
            {hover.project.description}
          </p>
          <p className="mt-2 text-[10px] uppercase tracking-[0.16em] opacity-50">
            Click to open
          </p>
        </div>
      )}
    </div>
  );
}
