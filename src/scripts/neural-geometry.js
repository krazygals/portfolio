import { NOVA_CENTER, sampleBust } from "./neural-bust.js";
import * as THREE from "three";

const TAU = Math.PI * 2;
export const NOVA = 0;
export const PROJECT_COUNT = 4;

export function randomGenerator(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function createNeurons(count, random) {
  const projects = [NOVA_CENTER, new THREE.Vector3(9, 20, 8), new THREE.Vector3(-11, -12, 5), new THREE.Vector3(16, -14, 5)];
  return Array.from({ length: count }, (_, index) => {
    const center = projects[index]?.clone() ?? sampleBust(Math.floor(index * 100 / count) + 100 * index, random);
    const layer = center.z < -17 ? 2 : index < PROJECT_COUNT || index % 3 === 0 ? 0 : 1;
    const size = index === NOVA ? 2.1 : index < PROJECT_COUNT ? 1.4 : (0.70 + random() * 0.70) * (1 - layer * 0.22);
    return {
      center,
      position: center.clone(),
      attraction: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
      size,
      type: index === NOVA ? "nova" : layer < 2 ? "primaryNeuron" : "secondaryNeuron",
      phase: random() * TAU,
      period: 3 + random() * 3,
      rotation: new THREE.Quaternion().setFromEuler(new THREE.Euler(random() * TAU, random() * TAU, random() * TAU)),
      light: 1,
      hover: 1,
      lastFire: -Infinity,
      edges: [],
      layer,
      limit: index === NOVA ? 10 : 8,
    };
  });
}

export function createBodies(neurons) {
  const geometry = new THREE.IcosahedronGeometry(1, 6);
  const lights = new THREE.InstancedBufferAttribute(new Float32Array(neurons.length), 1);
  lights.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute("aLight", lights);
  geometry.setAttribute("aPhase", new THREE.InstancedBufferAttribute(Float32Array.from(neurons, (node) => node.phase), 1));

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute float aLight, aPhase;
      varying vec3 vNormal, vView;
      varying float vLight, vTexture;
      void main() {
        vec3 p = position;
        float ridge = sin(p.x * 7.0 + p.z * 5.0 + aPhase) * cos(p.y * 6.0 - p.z * 3.0);
        float lobes = sin(p.x * 4.0 + aPhase) * cos(p.z * 4.0 + p.y * 3.0);
        p *= (1.0 + ridge * 0.12 + lobes * 0.18) * vec3(1.24, 0.86, 1.0);
        vec4 viewPosition = modelViewMatrix * instanceMatrix * vec4(p, 1.0);
        vNormal = normalize(normalMatrix * mat3(instanceMatrix) * normal);
        vView = -viewPosition.xyz;
        vLight = aLight;
        vTexture = ridge * 0.5 + lobes * 0.5;
        gl_Position = projectionMatrix * viewPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vNormal, vView;
      varying float vLight, vTexture;
      void main() {
        float facing = max(0.0, dot(normalize(vNormal), normalize(vView)));
        float rim = pow(1.0 - facing, 2.0);
        float key = max(0.0, dot(normalize(vNormal), normalize(vec3(-0.55, 0.7, 1.0))));
        float folds = smoothstep(-0.42, 0.67, vTexture);
        float mist = smoothstep(0.45, 3.0, length(vView)) * (1.0 - smoothstep(45.0, 118.0, length(vView)) * 0.90);
        vec3 tint = mix(vec3(0.15, 0.065, 0.29), vec3(0.59, 0.39, 0.82), rim * 0.6 + key * 0.35);
        tint += vec3(0.17, 0.09, 0.27) * folds;
        gl_FragColor = vec4(tint * min(vLight, 2.6), clamp((0.19 + rim * 0.52 + folds * 0.16) * mist * sqrt(vLight), 0.0, 0.94));
      }
    `,
  });

  const mesh = new THREE.InstancedMesh(geometry, material, neurons.length);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return { mesh, lights };
}

export function createBranches(neurons, edges, random, mobile) {
  const positions = [], normals = [], ends = [], along = [], strength = [], indices = [];
  const offsets = Array.from(neurons, () => new THREE.Vector4());
  const up = new THREE.Vector3(0, 1, 0);
  const east = new THREE.Vector3(1, 0, 0);

  function addTube(curve, from, to, tStart, tEnd, radius, opacity, segments) {
    const sides = mobile ? 4 : 5;
    const firstVertex = positions.length / 3;
    const frames = curve.computeFrenetFrames(segments, false);
    for (let index = 0; index <= segments; index++) {
      const t = index / segments;
      const center = curve.getPointAt(t);
      const u = frames.normals[index];
      const v = frames.binormals[index];
      const thickness = Math.max(0.002, radius(t));
      for (let side = 0; side < sides; side++) {
        const angle = side * TAU / sides;
        const normal = u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v, Math.sin(angle));
        const point = center.clone().addScaledVector(normal, thickness);
        positions.push(point.x, point.y, point.z);
        normals.push(normal.x, normal.y, normal.z);
        ends.push(from, to);
        along.push(THREE.MathUtils.lerp(tStart, tEnd, t));
        strength.push(opacity);
        if (index > 0) {
          const a = firstVertex + (index - 1) * sides + side;
          const b = firstVertex + (index - 1) * sides + (side + 1) % sides;
          indices.push(a, b, a + sides, b, b + sides, a + sides);
        }
      }
    }
  }

  function bend(start, end, amount) {
    const axis = end.clone().sub(start).normalize();
    const u = axis.clone().cross(Math.abs(axis.y) < 0.85 ? up : east).normalize();
    const v = axis.clone().cross(u);
    return new THREE.CatmullRomCurve3([
      start,
      start.clone().lerp(end, 0.22).addScaledVector(u, amount * (random() - 0.35)).addScaledVector(v, amount * (random() - 0.5)),
      start.clone().lerp(end, 0.54).addScaledVector(u, amount * (random() - 0.5)).addScaledVector(v, amount * (random() - 0.5)),
      start.clone().lerp(end, 0.79).addScaledVector(u, amount * (random() - 0.5)).addScaledVector(v, amount * (random() - 0.5)),
      end,
    ]);
  }

  for (const edge of edges) {
    if (edge.kind !== "neuron-neuron") continue;
    const { from, to } = edge;
    const node = neurons[from];
    const other = neurons[to];
    const distance = node.center.distanceTo(other.center);
    const curve = bend(node.center.clone(), other.center.clone(), Math.min(8, 1.3 + distance * 0.42));
    edge.curve = curve;
    edge.length = curve.getLength();
    addTube(curve, from, to, 0, 1, (t) =>
      0.018 + node.size * 0.3 * (1 - t) ** 8 + other.size * 0.3 * t ** 8,
      from === NOVA && to < PROJECT_COUNT ? 1 : 0.82, mobile ? 24 : 32);

    const sprouts = Math.max(1, (mobile ? 2 : 4) - Math.max(node.layer, other.layer)) + (from === NOVA ? 1 : 0);
    for (let i = 0; i < sprouts; i++) {
      const t = 0.11 + i * (0.78 / sprouts) + random() * 0.08;
      const start = curve.getPointAt(t);
      const heading = curve.getTangentAt(t).multiplyScalar(random() > 0.5 ? 1 : -1);
      const side = new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize();
      const twig = bend(start, start.clone().addScaledVector(heading, 1.2 + random() * 2.8).addScaledVector(side, 0.7 + random() * 1.9), 1.3);
      addTube(twig, from, to, t, t, (u) => 0.044 * (1 - u) ** 1.65, 0.69, 14);

      for (let fork = 0; fork < (mobile ? 1 : 2); fork++) {
        const origin = twig.getPointAt(0.34 + fork * 0.23);
        const end = origin.clone().addScaledVector(heading, 0.8 + random() * 1.2).addScaledVector(side, (fork ? -1 : 1) * (0.4 + random() * 1.2));
        addTube(bend(origin, end, 0.65), from, to, t, t, (u) => 0.017 * (1 - u) ** 1.4, 0.61, 9);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("aEnds", new THREE.Float32BufferAttribute(ends, 2));
  geometry.setAttribute("aAlong", new THREE.Float32BufferAttribute(along, 1));
  geometry.setAttribute("aStrength", new THREE.Float32BufferAttribute(strength, 1));
  geometry.setIndex(indices);

  const material = new THREE.ShaderMaterial({
    uniforms: { uNodes: { value: offsets } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform vec4 uNodes[${neurons.length}];
      attribute vec2 aEnds;
      attribute float aAlong, aStrength;
      varying float vLight, vStrength, vDepth;
      varying vec3 vNormal;
      void main() {
        vec4 node = mix(uNodes[int(aEnds.x)], uNodes[int(aEnds.y)], aAlong);
        vec4 view = modelViewMatrix * vec4(position + node.xyz, 1.0);
        vLight = node.w;
        vNormal = normalize(normalMatrix * normal);
        vStrength = aStrength;
        vDepth = -view.z;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: `
      varying float vLight, vStrength, vDepth;
      varying vec3 vNormal;
      void main() {
        float facing = abs(normalize(vNormal).z);
        float fog = smoothstep(0.4, 2.5, vDepth) * (1.0 - smoothstep(36.0, 175.0, vDepth));
        vec3 color = mix(vec3(0.27, 0.14, 0.48), vec3(0.69, 0.50, 0.88), pow(facing, 1.7));
        gl_FragColor = vec4(color * min(vLight, 1.85), vStrength * fog * (1.0 - smoothstep(38.0, 105.0, vDepth) * 0.62) * min(vLight, 1.1) * (0.45 + facing * 0.38));
      }
    `,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return { mesh, offsets, edges };
}

export function createLights(capacity) {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  const centers = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
  const styles = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
  centers.setUsage(THREE.DynamicDrawUsage);
  styles.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute("aCenter", centers);
  geometry.setAttribute("aStyle", styles);
  geometry.instanceCount = 0;
  const material = new THREE.ShaderMaterial({
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
      attribute vec3 aCenter, aStyle;
      varying vec2 vPoint;
      varying vec3 vStyle;
      varying float vDepth;
      void main() {
        vec4 p = modelViewMatrix * vec4(aCenter, 1.0);
        p.xy += position.xy * aStyle.x;
        vPoint = position.xy;
        vStyle = aStyle;
        vDepth = -p.z;
        gl_Position = projectionMatrix * p;
      }
    `,
    fragmentShader: `
      varying vec2 vPoint;
      varying vec3 vStyle;
      varying float vDepth;
      void main() {
        float r = length(vPoint);
        float halo = exp(-r * r * 5.0) * (1.0 - smoothstep(0.6, 1.0, r));
        float core = exp(-r * r * 62.0);
        float depth = smoothstep(0.4, 2.5, vDepth) * (1.0 - 0.44 * smoothstep(30.0, 190.0, vDepth));
        vec3 tint = mix(vec3(0.50, 0.24, 0.95), vec3(0.89, 0.71, 1.0), core);
        gl_FragColor = vec4(tint, depth * vStyle.y * (halo * 0.32 + core * vStyle.z));
      }
    `,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return { mesh, geometry, centers, styles };
}
