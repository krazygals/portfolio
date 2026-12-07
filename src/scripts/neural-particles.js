import { BufferAttribute, BufferGeometry, CatmullRomCurve3, DynamicDrawUsage, LineSegments, ShaderMaterial, Vector3 } from "three";

export function createParticleFibers(graph, mobile) {
  const { nodes } = graph;
  const edges = graph.edges.filter(({ kind }) => kind !== "neuron-neuron");
  const segments = mobile ? 2 : 3;
  const geometry = new BufferGeometry();
  const count = edges.length * segments * 2;
  const positions = new BufferAttribute(new Float32Array(count * 3), 3);
  const opacity = new BufferAttribute(new Float32Array(count), 1);
  positions.setUsage(DynamicDrawUsage);
  opacity.setUsage(DynamicDrawUsage);
  geometry.setAttribute("position", positions);
  geometry.setAttribute("aOpacity", opacity);
  const uniforms = {
    uPointerOrigin: { value: new Vector3() },
    uPointerDir: { value: new Vector3(0, 0, -1) },
    uForceRadius: { value: 0 },
    uForceStrength: { value: 0 },
    uBrush: { value: 0 },
    uTime: { value: 0 },
  };
  const material = new ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform vec3 uPointerOrigin;
      uniform vec3 uPointerDir;
      uniform float uForceRadius;
      uniform float uForceStrength;
      uniform float uBrush;
      uniform float uTime;
      attribute float aOpacity;
      varying float vOpacity, vDepth, vBrush;
      void main() {
        vec3 world = position;
        float along = dot(world - uPointerOrigin, uPointerDir);
        vec3 closest = uPointerOrigin + uPointerDir * along;
        vec3 away = world - closest;
        float distance = length(away);
        float soft = uBrush * uForceRadius > 0.0
          ? (1.0 - smoothstep(0.0, uForceRadius, distance))
          : 0.0;
        soft *= soft;
        if (distance > 0.0001) {
          world += normalize(away) * soft * uForceStrength * 18.0;
          world.y += soft * uForceStrength * 8.0;
        }
        world += vec3(
          sin(uTime * 0.52 + world.y * 0.08) * 0.12,
          cos(uTime * 0.43 + world.x * 0.07) * 0.09,
          sin(uTime * 0.37 + world.z * 0.06) * 0.08
        ) * (1.0 - soft * 0.35);
        vec4 view = modelViewMatrix * vec4(world, 1.0);
        vDepth = -view.z;
        vOpacity = aOpacity;
        vBrush = soft;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: `
      varying float vOpacity, vDepth, vBrush;
      void main() {
        float fade = smoothstep(0.35, 3.0, vDepth) * (1.0 - smoothstep(38.0, 190.0, vDepth) * 0.51);
        float glow = 1.0 + vBrush * 0.75;
        gl_FragColor = vec4(vec3(0.78 * glow), vOpacity * fade * (1.0 + vBrush * 0.35));
      }
    `,
  });
  const mesh = new LineSegments(geometry, material);
  mesh.frustumCulled = false;

  for (const edge of edges) {
    const from = nodes[edge.from];
    const to = nodes[edge.to];
    const direction = to.center.clone().sub(from.center);
    const bend = new Vector3(-direction.z, direction.x, direction.y).normalize().multiplyScalar(direction.length() * 0.19);
    const points = [from.center];
    if (edge.kind === "neuron-particle") {
      const branch = from.edges.find((candidate) => candidate.kind === "neuron-neuron");
      if (branch) {
        const attachment = branch.curve.getPointAt(branch.from === from.id ? 0.125 : 0.875);
        if (attachment.distanceTo(to.center) < direction.length() * 1.3) points.push(attachment);
      }
    }
    points.push(from.center.clone().lerp(to.center, 0.63).add(bend), to.center);
    const curve = new CatmullRomCurve3(points);
    edge.samples = curve.getSpacedPoints(segments);
    edge.length = curve.getLength();
  }

  const offsets = nodes.map(() => new Vector3());
  const point = new Vector3();
  const previous = new Vector3();

  function sample(edge, fraction, target) {
    const scaled = fraction * segments;
    const left = Math.min(segments - 1, Math.floor(scaled));
    return target.copy(edge.samples[left]).lerp(edge.samples[left + 1], scaled - left)
      .addScaledVector(offsets[edge.from], 1 - fraction).addScaledVector(offsets[edge.to], fraction);
  }

  function update(highlighted) {
    for (const node of nodes) offsets[node.id].subVectors(node.position, node.center);
    let cursor = 0;
    for (const edge of edges) {
      const relay = edge.kind === "particle-particle";
      const dim = !highlighted || highlighted.has(edge.from) || highlighted.has(edge.to) ? 1 : 0.48;
      const base = relay ? 0.09 : 0.18;
      const taper = relay ? 0.06 : 0.12;
      let alpha = base * dim;
      sample(edge, 0, previous);
      for (let segment = 1; segment <= segments; segment++) {
        const fraction = segment / segments;
        sample(edge, fraction, point);
        positions.setXYZ(cursor, previous.x, previous.y, previous.z);
        opacity.setX(cursor++, alpha);
        alpha = (base + taper * Math.sin(Math.PI * fraction)) * dim;
        positions.setXYZ(cursor, point.x, point.y, point.z);
        opacity.setX(cursor++, alpha);
        previous.copy(point);
      }
    }

    positions.needsUpdate = true;
    opacity.needsUpdate = true;
  }

  function setPointer(origin, direction, radius, strength, brush, time = 0) {
    uniforms.uPointerOrigin.value.copy(origin);
    uniforms.uPointerDir.value.copy(direction);
    uniforms.uForceRadius.value = radius;
    uniforms.uForceStrength.value = strength;
    uniforms.uBrush.value = brush;
    uniforms.uTime.value = time;
  }

  return { mesh, sample, update, setPointer };
}
