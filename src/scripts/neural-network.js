import { BUST_HALF_WIDTH, BUST_TOP, NOVA_CENTER } from "./neural-bust.js";
import gsap from "gsap";
import * as THREE from "three";
import { createBodies, createBranches, createLights, NOVA, PROJECT_COUNT, randomGenerator } from "./neural-geometry";

import { createParticleFibers } from "./neural-particles";
import { createNeuralGraph } from "./neural-graph";

const PULSE_CAPACITY = 512;
const FOCUS_SECONDS = 1.05;
const ENTRANCE_SECONDS = 2.45;
const ENTRY_DISTANCE = 35;
const MICRO_ENTRY = 13;

// Particleify-inspired motion (stay inside existing bust / NOVA path).
const POINTER_VIEW_FRACTION = 0.26;
const FORCE_BRUSH = 0.08;
const FORCE_REPEL = 0.12;
const SPRING = 0.13;
const DAMP = 0.76;
const MAX_OFFSET = 1.65;
const MAX_VELOCITY = 0.55;
const NEURON_MAX_OFFSET = 0.72;
const NEURON_MAX_VELOCITY = 0.28;
const AUTO_YAW = 0.028;
const AUTO_IDLE_SECONDS = 2.8;
const AMBIENT_SCALE = 0.55;
const ZOOM_LOG_CLAMP = 0.32;
const ZOOM_STEP = 16;

export function mountNeuralNetwork(canvas, { onHover, onProjectPosition }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#050505");
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 260);
  camera.position.copy(NOVA_CENTER).add(new THREE.Vector3(0, 0, ENTRY_DISTANCE));

  const mobileLayout = matchMedia("(max-width: 700px)");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const listeners = new AbortController();
  const random = randomGenerator(413287);
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const projected = new THREE.Vector3();
  const closest = new THREE.Vector3();
  const deltaPosition = new THREE.Vector3();
  const force = new THREE.Vector3();
  const transform = new THREE.Object3D();
  const cameraTarget = NOVA_CENTER.clone();
  const orbitCenter = NOVA_CENTER.clone();
  const orbit = new THREE.Spherical(ENTRY_DISTANCE, Math.PI / 2, 0);
  const orbitGoal = orbit.clone();
  const parallax = new THREE.Vector2();
  const parallaxGoal = new THREE.Vector2();
  const corridor = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, MICRO_ENTRY),
    new THREE.Vector3(1.2, 0.5, 10.5),
    new THREE.Vector3(3.8, 1.5, 7.2),
    new THREE.Vector3(4.6, 1.8, 4.5),
  ].map((point) => point.add(NOVA_CENTER)));
  const passage = new THREE.Vector3();
  const overviewPosition = new THREE.Vector3();
  const overviewTarget = new THREE.Vector3();
  let overviewDistance = 116;
  let renderScale = 1;
  let slowFrames = 0;
  let fastFrames = 0;
  let lastPointerFire = -Infinity;
  let pointerMoved = false;
  let travel = 0;
  let travelGoal = 0;
  let lastInteract = 0;
  let autoYawSign = 1;
  let flightTween;
  let entranceActive = false;
  let hasEntered = false;
  const entranceCalls = [];

  let field;
  let frame = 0;
  let lastFrame;
  let time = 0;
  let nextFire = 0.35;
  let nextNovaFire = 0.9;
  let width = 1;
  let height = 1;
  let hovering = false;
  let hit = -1;
  let keyboardHit = -1;
  let activeHover = -1;
  let selected = -1;
  let dragging = false;
  let contextLost = false;
  let disposed = false;
  let suspended = false;
  let previousView;
  let cameraFlight;
  let related = new Set();
  let pulses = [];

  function noteInteract() {
    lastInteract = time;
  }

  function forceRadiusAtDepth(depth) {
    const halfHeight = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * Math.max(depth, 1);
    return halfHeight * 2 * POINTER_VIEW_FRACTION;
  }

  function pointerForceAt(position, out, brush = true) {
    out.set(0, 0, 0);
    if (!hovering || dragging || selected >= 0) return 0;
    raycaster.ray.closestPointToPoint(position, closest);
    deltaPosition.subVectors(position, closest);
    const distance = deltaPosition.length();
    const depth = Math.max(0.001, closest.distanceTo(raycaster.ray.origin));
    const radius = forceRadiusAtDepth(depth);
    if (distance <= 0 || distance >= radius) return 0;
    const soft = (1 - distance / radius) ** 2;
    const strength = (brush ? FORCE_BRUSH : FORCE_REPEL) * soft;
    out.copy(deltaPosition).multiplyScalar(strength / distance);
    if (brush) out.y += strength * 0.35;
    return soft;
  }

  function integrateSpring(offset, velocity, impulse, step, maxOffset, maxVelocity) {
    velocity.addScaledVector(offset, -SPRING * step);
    velocity.addScaledVector(impulse, step);
    velocity.multiplyScalar(DAMP ** step).clampLength(0, maxVelocity);
    offset.addScaledVector(velocity, step).clampLength(0, maxOffset);
  }

  function clearEntranceCalls() {
    while (entranceCalls.length) entranceCalls.pop()?.kill?.();
  }

  function killFlight(snap) {
    if (flightTween) {
      flightTween.kill();
      flightTween = undefined;
    }
    if (snap && cameraFlight) {
      camera.position.copy(cameraFlight.destination);
      cameraTarget.copy(cameraFlight.lookAt);
    }
    cameraFlight = undefined;
    if (entranceActive) {
      entranceActive = false;
      hasEntered = true;
      clearEntranceCalls();
    }
  }

  function startFlight(destination, lookAt, {
    duration = FOCUS_SECONDS,
    ease = "power3.inOut",
    entrance = false,
    onComplete,
  } = {}) {
    killFlight(false);
    const state = {
      px: camera.position.x,
      py: camera.position.y,
      pz: camera.position.z,
      tx: cameraTarget.x,
      ty: cameraTarget.y,
      tz: cameraTarget.z,
    };
    cameraFlight = { destination, lookAt };
    if (entrance) {
      entranceActive = true;
      hasEntered = false;
    }
    flightTween = gsap.to(state, {
      duration,
      ease,
      px: destination.x,
      py: destination.y,
      pz: destination.z,
      tx: lookAt.x,
      ty: lookAt.y,
      tz: lookAt.z,
      onUpdate() {
        camera.position.set(state.px, state.py, state.pz);
        cameraTarget.set(state.tx, state.ty, state.tz);
        requestFrame();
      },
      onComplete() {
        cameraFlight = undefined;
        flightTween = undefined;
        if (entrance) {
          entranceActive = false;
          hasEntered = true;
        }
        syncOrbit();
        if (selected < 0) previousView = undefined;
        onComplete?.();
        requestFrame();
      },
    });
  }

  function startEntrance() {
    if (reducedMotion.matches) {
      camera.position.copy(NOVA_CENTER).add(new THREE.Vector3(0, 0, ENTRY_DISTANCE));
      cameraTarget.copy(NOVA_CENTER);
      syncOrbit();
      hasEntered = true;
      requestFrame();
      return;
    }

    // Gather: silhouette first, then dolly into the living network.
    camera.position.copy(overviewPosition);
    cameraTarget.copy(overviewTarget);
    syncOrbit();
    orbit.radius = overviewDistance;
    orbitGoal.radius = ENTRY_DISTANCE;

    const destination = NOVA_CENTER.clone().add(new THREE.Vector3(0, 0, ENTRY_DISTANCE));
    const lookAt = NOVA_CENTER.clone();
    clearEntranceCalls();

    // Staggered pulse cascade — periphery gathers toward NOVA as we approach.
    const gatherOrder = [
      ...Array.from({ length: PROJECT_COUNT }, (_, index) => index).reverse(),
      NOVA,
    ];
    gatherOrder.forEach((index, order) => {
      const call = gsap.delayedCall(0.28 + order * 0.22, () => {
        if (!entranceActive || disposed) return;
        fire(index, 0, undefined, true, 0.85 + order * 0.04);
        requestFrame();
      });
      entranceCalls.push(call);
    });

    startFlight(destination, lookAt, {
      duration: ENTRANCE_SECONDS,
      ease: "power3.inOut",
      entrance: true,
      onComplete() {
        clearEntranceCalls();
        fire(NOVA, 0, undefined, true, 1.15);
        noteInteract();
      },
    });
  }

  function interruptFlight() {
    if (!cameraFlight) return;
    killFlight(false);
    syncOrbit();
  }

  function syncPointerUniforms(radius, strength, brush) {
    if (!field) return;
    const { origin, direction } = raycaster.ray;
    field.bodies.setPointer(origin, direction, radius, strength, brush);
    field.branches.setPointer(origin, direction, radius, strength, brush);
    field.fibers.setPointer(origin, direction, radius, strength, brush, time);
  }

  function buildField() {
    disposeField();
    const mobile = mobileLayout.matches;
    const generator = randomGenerator(76483);
    const graph = createNeuralGraph(mobile, generator);
    const { nodes, neurons, particles, edges } = graph;
    const bodies = createBodies(neurons);
    const branches = createBranches(neurons, edges, generator, mobile);
    const fibers = createParticleFibers(graph, mobile);
    const lights = createLights(nodes.length + PULSE_CAPACITY);
    scene.add(fibers.mesh, branches.mesh, bodies.mesh, lights.mesh);
    field = { nodes, neurons, bodies, branches, particles, fibers, lights };
    pulses = [];
    hit = -1;
    activeHover = -1;
    setRelated();
    requestFrame();
  }

  function disposeField() {
    if (!field) return;
    field = undefined;
    for (const object of [...scene.children]) {
      scene.remove(object);
      object.geometry.dispose();
      object.material.dispose();
      object.dispose?.();
    }
  }

  function resize() {
    width = Math.max(1, canvas.clientWidth);
    height = Math.max(1, canvas.clientHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    overviewDistance = Math.max(116, BUST_HALF_WIDTH / (tanHalfFov * camera.aspect * 0.88) + 14);
    overviewPosition.set(0, 0, overviewDistance);
    const overviewY = BUST_TOP - 0.90 * overviewDistance * tanHalfFov;
    overviewPosition.y = overviewY;
    overviewTarget.set(0, overviewY, 0);
    camera.far = Math.max(260, overviewDistance + 120);
    camera.updateProjectionMatrix();
    orbitGoal.radius = Math.min(orbitGoal.radius, overviewDistance);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobileLayout.matches ? 1 : 1.5) * renderScale);
    renderer.setSize(width, height, false);
    requestFrame();
  }

  function setPointer(clientX, clientY) {
    const bounds = canvas.getBoundingClientRect();
    pointer.set((clientX - bounds.left) / width * 2 - 1, 1 - (clientY - bounds.top) / height * 2);
    hovering = true;
  }

  function rayHit() {
    raycaster.setFromCamera(pointer, camera);
    let nearest = -1;
    let depth = Infinity;
    const nova = field.neurons[NOVA];
    if (raycaster.ray.distanceSqToPoint(nova.position) < (nova.size * 0.85) ** 2 &&
        deltaPosition.subVectors(nova.position, raycaster.ray.origin).dot(raycaster.ray.direction) > 0) return NOVA;

    field.neurons.forEach((node, index) => {
      const radius = Math.max(1.25, node.size * 1.65);
      if (raycaster.ray.distanceSqToPoint(node.position) > radius ** 2) return;
      const position = deltaPosition.subVectors(node.position, raycaster.ray.origin).dot(raycaster.ray.direction);
      if (position > 0 && position < depth) {
        depth = position;
        nearest = index;
      }
    });
    return nearest;
  }

  function setRelated() {
    related = new Set([selected]);
    for (const edge of field.neurons[selected]?.edges ?? []) {
      related.add(edge.from === selected ? edge.to : edge.from);
    }
  }

  function fire(index, hops = 0, incoming, forceNeighbors = false, energy = 1) {
    const node = field.nodes[index];
    const relay = node.layer === undefined;
    if (reducedMotion.matches || time - node.lastFire < (relay ? 0.6 : 0.4)) return;
    node.lastFire = time;
    if (hops >= 6 || energy < 0.17) return;
    let relayCount = 0;
    for (const edge of node.edges) {
      if (edge === incoming || time - edge.lastFire < 0.28 || pulses.length >= PULSE_CAPACITY) continue;
      const secondary = edge.kind !== "neuron-neuron";
      if (secondary && (++relayCount > 3 || (relayCount > 1 && random() > 0.5))) continue;
      if (!secondary && hops > 0 && random() > 0.7) continue;
      edge.lastFire = time;
      edge.activity = energy;
      pulses.push({ edge, forward: edge.from === index, start: time, hops, forceNeighbors, energy });
    }
  }

  function updateHover() {
    const next = hovering && !dragging ? rayHit() : -1;
    if (next !== hit) {
      hit = next;
      onHover(hit);
    }
    const hovered = keyboardHit >= 0 ? keyboardHit : hit;
    if (hovered !== activeHover) {
      activeHover = hovered;
      if (hovered >= 0 && time - lastPointerFire >= 0.12) {
        fire(hovered, 0, undefined, true);
        lastPointerFire = time;
      }
    }
  }

  function syncOrbit() {
    orbitCenter.copy(cameraTarget);
    orbit.setFromVector3(deltaPosition.subVectors(camera.position, orbitCenter));
    orbitGoal.copy(orbit);
    parallax.set(0, 0);
    parallaxGoal.set(0, 0);
    travel = travelGoal = 0;
  }

  function updateCamera(dt) {
    if (cameraFlight) {
      // GSAP owns position/target during focus flights.
    } else if (!reducedMotion.matches) {
      if (
        hasEntered && !entranceActive && !dragging && selected < 0 && !hovering &&
        time - lastInteract > AUTO_IDLE_SECONDS
      ) {
        const next = orbitGoal.theta + autoYawSign * AUTO_YAW * dt;
        if (next > 1.15 || next < -1.15) autoYawSign *= -1;
        orbitGoal.theta = THREE.MathUtils.clamp(next, -1.15, 1.15);
      }
      const damping = 1 - 0.94 ** (dt * 60);
      orbit.theta = THREE.MathUtils.lerp(orbit.theta, orbitGoal.theta, damping);
      orbit.phi = THREE.MathUtils.lerp(orbit.phi, orbitGoal.phi, damping);
      orbit.radius = THREE.MathUtils.lerp(orbit.radius, orbitGoal.radius, damping);
      parallax.lerp(parallaxGoal, damping);
      camera.position.setFromSpherical(orbit).add(orbitCenter);
      camera.position.x += parallax.x;
      camera.position.y += parallax.y;
      cameraTarget.copy(orbitCenter);
      travel = THREE.MathUtils.lerp(travel, travelGoal, damping);
      if (selected < 0) {
        // Soft overview bias only — full framing was zeroing orbit once zoomed out.
        const framing = THREE.MathUtils.smoothstep(orbit.radius, ENTRY_DISTANCE, overviewDistance);
        const overviewBlend = dragging ? 0 : framing * framing * 0.42;
        overviewPosition.z = orbit.radius;
        if (overviewBlend > 0.001) {
          camera.position.lerp(overviewPosition, overviewBlend);
          cameraTarget.lerp(overviewTarget, overviewBlend);
        }
        if (travel > 0.001) {
          corridor.getPointAt(travel, passage);
          camera.position.lerp(passage, THREE.MathUtils.smoothstep(travel, 0, 0.35));
        }
      }
    }
    for (const neuron of field.neurons) {
      deltaPosition.subVectors(camera.position, neuron.position);
      const clearance = neuron.size * 1.7 + 1.4;
      const distance = deltaPosition.length();
      if (distance > 0 && distance < clearance) camera.position.addScaledVector(deltaPosition, (clearance - distance) / distance);
    }
    camera.lookAt(cameraTarget);
    camera.updateMatrixWorld();
  }

  function writeLight(index, x, y, z, size, intensity, core) {
    field.lights.centers.setXYZ(index, x, y, z);
    field.lights.styles.setXYZ(index, size, intensity, core);
  }

  function updateField(dt) {
    const { neurons, bodies, branches, particles, fibers, lights } = field;
    const staticMode = reducedMotion.matches;
    const easing = staticMode ? 1 : 1 - Math.exp(-9 * dt);
    const step = Math.min(dt * 60, 2);
    const brushActive = hovering && !dragging && selected < 0 && !staticMode;
    const sampleDepth = orbit.radius;
    const activeRadius = brushActive ? forceRadiusAtDepth(sampleDepth) : 0;
    const activeStrength = brushActive ? FORCE_BRUSH : 0;
    syncPointerUniforms(activeRadius, activeStrength, brushActive ? 1 : 0);

    let lightIndex = 0;
    neurons.forEach((node, index) => {
      const phase = time * Math.PI * 2 / node.period + node.phase;
      const isNova = index === NOVA;
      force.set(0, 0, 0);
      let brush = 0;
      if (!isNova && brushActive) {
        brush = pointerForceAt(node.center, force, true);
        force.multiplyScalar(0.55);
      }
      if (staticMode) {
        node.attraction.set(0, 0, 0);
        node.velocity.set(0, 0, 0);
      } else {
        integrateSpring(node.attraction, node.velocity, force, step, NEURON_MAX_OFFSET, NEURON_MAX_VELOCITY);
      }
      node.position.copy(node.center).add(node.attraction);
      if (!isNova && !staticMode) {
        node.position.x += Math.sin(phase * 0.57) * 0.095 * AMBIENT_SCALE;
        node.position.y += Math.cos(phase * 0.62) * 0.09 * AMBIENT_SCALE;
        node.position.z += Math.sin(phase * 0.49) * 0.06 * AMBIENT_SCALE;
      }
      node.hover = THREE.MathUtils.lerp(node.hover, index === activeHover ? 2.5 : 1 + brush * 0.85, easing);
      const dim = selected < 0 || related.has(index) ? 1 : 0.35;
      node.light = THREE.MathUtils.lerp(node.light, dim, easing);
      const age = time - node.lastFire;
      const fireLight = staticMode ? 0 : age < 0.12 ? age / 0.12 : Math.max(0, 1 - (age - 0.12) / 0.6);
      node.activity = fireLight;
      const novaGlow = isNova ? 0.58 + (staticMode ? 0 : 0.1 * Math.sin(phase)) : 0;
      const light = node.light * (node.hover + novaGlow + fireLight * (isNova ? 1.25 : 0.72) + (index === selected ? 1 : 0));
      const scale = node.size * (staticMode ? 1 : 1 + Math.sin(phase) * 0.04);
      transform.position.copy(node.position);
      transform.quaternion.copy(node.rotation);
      transform.scale.setScalar(scale);
      transform.updateMatrix();
      bodies.mesh.setMatrixAt(index, transform.matrix);
      bodies.lights.setX(index, light);
      branches.offsets[index].set(node.position.x - node.center.x, node.position.y - node.center.y, node.position.z - node.center.z, light);
      writeLight(lightIndex++, node.position.x, node.position.y, node.position.z, scale * (2.55 + Math.min(light, 4) * 0.28), light * (isNova ? 0.88 : index < PROJECT_COUNT ? 0.72 : 0.61), 0.92);
    });
    bodies.mesh.instanceMatrix.needsUpdate = true;
    bodies.lights.needsUpdate = true;

    const probe = pointerMoved && activeHover < 0 && time - lastPointerFire >= 0.18;
    pointerMoved = false;
    let closestRelay;
    let closestRelayDistance = 1.2;
    for (const particle of particles) {
      if (staticMode) {
        particle.offset.set(0, 0, 0);
        particle.velocity.set(0, 0, 0);
      } else {
        const brush = pointerForceAt(particle.position, force, true);
        if (probe) {
          const distance = Math.sqrt(raycaster.ray.distanceSqToPoint(particle.position));
          if (distance < closestRelayDistance &&
              raycaster.ray.direction.dot(projected.subVectors(particle.position, raycaster.ray.origin)) > 0) {
            closestRelay = particle;
            closestRelayDistance = distance;
          }
        }
        integrateSpring(particle.offset, particle.velocity, force, step, MAX_OFFSET, MAX_VELOCITY);
        particle.brush = brush;
      }
      const drift = time * 0.52 + particle.phase;
      const x = particle.home.x + particle.offset.x + (staticMode ? 0 : Math.sin(drift) * 0.53 * AMBIENT_SCALE);
      const y = particle.home.y + particle.offset.y + (staticMode ? 0 : Math.cos(drift * 0.82) * 0.41 * AMBIENT_SCALE);
      const z = particle.home.z + particle.offset.z + (staticMode ? 0 : Math.sin(drift * 0.7) * 0.35 * AMBIENT_SCALE);
      particle.position.set(x, y, z);
      const charge = staticMode ? 0 : Math.max(0, 1 - (time - particle.lastFire) * 4);
      particle.activity = charge;
      const contour = 1 - 0.55 * THREE.MathUtils.smoothstep(-particle.center.y, 33, 81);
      const distant = THREE.MathUtils.smoothstep(camera.position.distanceToSquared(particle.position), 400, 12000);
      const brushBoost = staticMode ? 0 : (particle.brush ?? 0) * 0.9;
      writeLight(
        lightIndex++,
        x, y, z,
        particle.size * (2.1 + distant * 2.9),
        ((selected < 0 ? 0.86 : 0.28) + charge * 0.9 + brushBoost) * contour,
        0.93,
      );
    }
    if (closestRelay) {
      fire(closestRelay.id);
      lastPointerFire = time;
    }
    if (!staticMode || !field.staticDrawn || field.highlighted !== selected) {
      fibers.update(selected >= 0 ? related : undefined);
      field.staticDrawn = staticMode;
      field.highlighted = selected;
    }

    const arrivals = [];
    const traveling = [];
    for (const pulse of pulses) {
      const { edge, forward, energy } = pulse;
      const main = edge.kind === "neuron-neuron";
      const progress = (time - pulse.start) * (main ? 12 : 17) / Math.max(0.15, edge.length);
      if (progress >= 1) {
        edge.activity = 0;
        arrivals.push(pulse);
        continue;
      }
      const t = forward ? progress : 1 - progress;
      if (main) {
        edge.curve.getPointAt(t, projected);
        const from = branches.offsets[edge.from];
        const to = branches.offsets[edge.to];
        projected.x += THREE.MathUtils.lerp(from.x, to.x, t);
        projected.y += THREE.MathUtils.lerp(from.y, to.y, t);
        projected.z += THREE.MathUtils.lerp(from.z, to.z, t);
      } else {
        fibers.sample(edge, t, projected);
      }
      const highlight = selected < 0 || related.has(edge.from) || related.has(edge.to) ? 1 : 0.38;
      writeLight(lightIndex++, projected.x, projected.y, projected.z, main ? 0.43 : 0.23, (main ? 1.65 : 1.15) * highlight * energy, 1.35);
      traveling.push(pulse);
    }
    pulses = traveling;
    for (const pulse of arrivals) {
      const relay = pulse.edge.kind === "particle-particle";
      const chance = relay ? 0.62 : 0.42;
      if (pulse.forceNeighbors || random() < chance) {
        fire(pulse.forward ? pulse.edge.to : pulse.edge.from, pulse.hops + 1, pulse.edge, false, pulse.energy * pulse.edge.conductivity * 0.82);
      }
    }

    lights.geometry.instanceCount = lightIndex;
    lights.centers.needsUpdate = true;
    lights.styles.needsUpdate = true;
  }

  function animate(timestamp) {
    frame = 0;
    const minInterval = mobileLayout.matches ? 1000 / 30 : 1000 / 60;
    const elapsed = lastFrame === undefined ? minInterval : timestamp - lastFrame;
    if (elapsed >= minInterval - 1.5 || lastFrame === undefined) {
      lastFrame = timestamp;
      const dt = elapsed / 1000;
      if (!reducedMotion.matches) time += dt;
      updateCamera(dt);
      updateHover();
      if (!reducedMotion.matches && time >= nextNovaFire) {
        fire(NOVA);
        nextNovaFire = time + 2.8 + random() * 1.8;
      }
      if (!reducedMotion.matches && time >= nextFire) {
        fire(Math.floor(random() * (random() < 0.78 ? field.neurons.length : field.nodes.length)));
        nextFire = time + 0.25 + random() * 0.25;
      }
      updateField(dt);
      for (let index = 0; index < PROJECT_COUNT; index++) {
        const position = field.neurons[index].position;
        deltaPosition.copy(position).applyMatrix4(camera.matrixWorldInverse);
        projected.copy(position).project(camera);
        const portraitOverview = camera.aspect < 0.8 && orbit.radius > overviewDistance * 0.62;
        const visible = !portraitOverview && deltaPosition.z < -camera.near && Math.abs(projected.x) < 1 && Math.abs(projected.y) < 1;
        onProjectPosition(index, (projected.x + 1) * width / 2, (1 - projected.y) * height / 2, visible);
      }
      renderer.render(scene, camera);
      if (!mobileLayout.matches && !reducedMotion.matches) {
        slowFrames = dt > 0.023 ? slowFrames + 1 : 0;
        fastFrames = dt < 0.0175 ? fastFrames + 1 : 0;
        if ((slowFrames > 48 && renderScale > 0.7) || (fastFrames > 240 && renderScale < 1)) {
          renderScale = slowFrames > 48 ? Math.max(0.7, renderScale - 0.15) : Math.min(1, renderScale + 0.15);
          slowFrames = fastFrames = 0;
          resize();
        }
      }
    }
    if (!reducedMotion.matches) requestFrame();
  }

  function requestFrame() {
    if (!frame && !disposed && !suspended && !document.hidden && !contextLost) frame = requestAnimationFrame(animate);
  }

  function resetFrame() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastFrame = undefined;
    requestFrame();
  }

  function select(index) {
    if (index === selected) return;
    if (index >= 0 && !previousView) {
      previousView = new THREE.Vector3().setFromSpherical(orbit);
    }
    selected = index;
    setRelated();
    noteInteract();
    if (!reducedMotion.matches) {
      const node = field.neurons[index];
      const lookAt = (node ?? field.neurons[NOVA]).center.clone();
      const destination = node
        ? camera.position.clone().sub(cameraTarget).normalize().multiplyScalar(13).add(lookAt)
        : previousView.clone().add(lookAt);
      startFlight(destination, lookAt);
      if (index >= 0) fire(index, 0, undefined, true);
    }
    if (index < 0 && reducedMotion.matches) previousView = undefined;
    resetFrame();
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  const { signal } = listeners;
  document.addEventListener("visibilitychange", resetFrame, { signal });
  mobileLayout.addEventListener("change", buildField, { signal });
  reducedMotion.addEventListener("change", () => {
    pulses = [];
    if (reducedMotion.matches) {
      if (previousView) {
        cameraTarget.copy(field.neurons[NOVA].center);
        camera.position.copy(previousView).add(cameraTarget);
        if (selected < 0) previousView = undefined;
      } else if (cameraFlight) {
        killFlight(true);
      }
      killFlight(false);
      syncOrbit();
    }
    resetFrame();
  }, { signal });
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    contextLost = true;
    resetFrame();
  }, { signal });
  canvas.addEventListener("webglcontextrestored", () => {
    contextLost = false;
    resetFrame();
  }, { signal });

  buildField();
  resize();
  startEntrance();
  return {
    move(x, y) {
      setPointer(x, y);
      pointerMoved = true;
      noteInteract();
      if (!dragging && selected < 0) parallaxGoal.copy(pointer).clampLength(0, 1).multiplyScalar(1.5);
      requestFrame();
    },
    leave() {
      hovering = false;
      parallaxGoal.set(0, 0);
      resetFrame();
    },
    pick(x, y) {
      setPointer(x, y);
      const index = rayHit();
      return index < PROJECT_COUNT ? index : -1;
    },
    setKeyboardFocus(index) {
      keyboardHit = index;
      resetFrame();
    },
    setDragging(active) {
      dragging = active;
      if (active) noteInteract();
    },
    rotate(dx, dy) {
      if (reducedMotion.matches) return;
      interruptFlight();
      noteInteract();
      orbitGoal.theta = THREE.MathUtils.clamp(orbitGoal.theta - dx * 0.0055, -1.15, 1.15);
      orbitGoal.phi = THREE.MathUtils.clamp(orbitGoal.phi - dy * 0.0055, 0.85, 2.25);
      requestFrame();
    },
    zoom(factor) {
      if (reducedMotion.matches) return false;
      interruptFlight();
      noteInteract();
      const current = selected >= 0 ? orbitGoal.radius : orbitGoal.radius - travelGoal * 12;
      const next = selected >= 0
        ? THREE.MathUtils.clamp(current * factor, 12, 65)
        : THREE.MathUtils.clamp(
          current + THREE.MathUtils.clamp(Math.log(factor), -ZOOM_LOG_CLAMP, ZOOM_LOG_CLAMP) * (ZOOM_STEP + current * 0.22),
          1,
          overviewDistance,
        );
      if (next === current) {
        requestFrame();
        return true;
      }
      const distance = selected >= 0 ? next : Math.max(MICRO_ENTRY, next);
      travelGoal = selected >= 0 ? 0 : (distance - next) / 12;
      orbitGoal.radius = distance;
      requestFrame();
      return true;
    },
    select,
    refresh: requestFrame,
    setSuspended(value) {
      suspended = value;
      resetFrame();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      clearEntranceCalls();
      killFlight(false);
      listeners.abort();
      resizeObserver.disconnect();
      disposeField();
      renderer.dispose();
    },
  };
}
