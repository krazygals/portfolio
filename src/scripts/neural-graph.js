import { Vector3 } from "three";
import { createNeurons, NOVA, PROJECT_COUNT } from "./neural-geometry.js";
import { sampleBust } from "./neural-bust.js";

const CELL_SIZE = 7;

export function createNeuralGraph(mobile, random) {
  const neurons = createNeurons(mobile ? 34 : 90, random);
  const nodes = [...neurons];
  const particles = [];
  const edges = [];
  const sets = [];
  const cells = new Map();

  function cellKey(x, y, z) {
    return `${x},${y},${z}`;
  }

  function indexNode(node, id) {
    node.id = id;
    node.restPosition = node.center;
    node.radius = node.size;
    node.depthTier = node.layer ?? (node.center.z < -20 ? 2 : node.center.z < -6 ? 1 : 0);
    node.activity = 0;
    sets[id] = id;
    const { x, y, z } = node.center;
    const key = cellKey(Math.floor(x / CELL_SIZE), Math.floor(y / CELL_SIZE), Math.floor(z / CELL_SIZE));
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(node);
  }

  function root(id) {
    while (sets[id] !== id) {
      sets[id] = sets[sets[id]];
      id = sets[id];
    }
    return id;
  }

  function connect(a, b) {
    if (a === b || a.edges.length >= a.limit || b.edges.length >= b.limit ||
        a.edges.some((edge) => edge.from === b.id || edge.to === b.id)) return false;
    const from = Math.min(a.id, b.id);
    const to = Math.max(a.id, b.id);
    const kind = to < neurons.length ? "neuron-neuron" : from < neurons.length ? "neuron-particle" : "particle-particle";
    const edge = { from, to, kind, conductivity: kind === "neuron-neuron" ? 1 : 0.78, activity: 0, lastFire: -Infinity };
    a.edges.push(edge);
    b.edges.push(edge);
    edges.push(edge);
    sets[root(a.id)] = root(b.id);
    return true;
  }

  function nearby(node, radius, filter) {
    const { x, y, z } = node.center;
    const result = [];
    for (let i = Math.floor((x - radius) / CELL_SIZE); i <= Math.floor((x + radius) / CELL_SIZE); i++) {
      for (let j = Math.floor((y - radius) / CELL_SIZE); j <= Math.floor((y + radius) / CELL_SIZE); j++) {
        for (let k = Math.floor((z - radius) / CELL_SIZE); k <= Math.floor((z + radius) / CELL_SIZE); k++) {
          for (const candidate of cells.get(cellKey(i, j, k)) ?? []) {
            if (candidate === node || !filter(candidate)) continue;
            const distance = node.center.distanceToSquared(candidate.center);
            if (distance <= radius ** 2) result.push({ node: candidate, distance });
          }
        }
      }
    }
    return result.sort((a, b) => a.distance - b.distance);
  }

  neurons.forEach((node, index) => indexNode(node, index));
  for (let project = 1; project < PROJECT_COUNT; project++) connect(neurons[NOVA], neurons[project]);
  for (const node of neurons) {
    for (const { node: neighbor } of nearby(node, 15, (candidate) => candidate.layer !== undefined)) {
      if (node.edges.length >= 3) break;
      if (neighbor.edges.length < 4) connect(node, neighbor);
    }
  }

  const count = (mobile ? 900 : 3000) - neurons.length;
  for (let index = 0; index < count; index++) {
    const home = sampleBust(index, random);
    const particle = {
      center: home, home, position: home.clone(), offset: new Vector3(), velocity: new Vector3(),
      phase: random() * Math.PI * 2, size: (0.065 + random() * 0.12) * (home.y < -28 ? 0.82 : 1),
      edges: [], limit: mobile ? 5 : 6, lastFire: -Infinity, type: "distantNeuron",
    };
    indexNode(particle, nodes.length);
    particles.push(particle);
    nodes.push(particle);
  }

  // Reserve a portion of the soma degree for fine fibers, then connect local relay nodes.
  for (const neuron of neurons) {
    for (const { node } of nearby(neuron, 8, (candidate) => candidate.type === "distantNeuron")) {
      if (neuron.edges.length >= neuron.limit - 1) break;
      if (node.edges.length === 0) connect(neuron, node);
    }
  }
  const targetEdges = mobile ? 1700 : 6700;
  for (const particle of particles) {
    for (const { node } of nearby(particle, 7, (candidate) => candidate.type === "distantNeuron")) {
      if (edges.length >= targetEdges || particle.edges.length >= (mobile ? 4 : 5)) break;
      if (node.edges.length < node.limit - 1) connect(particle, node);
    }
  }

  // Join components using the shortest available local links, subject to the same degree caps.
  const bridges = [];
  for (const node of nodes) {
    if (node.edges.length >= node.limit) continue;
    const options = nearby(node, 19, (candidate) =>
      candidate.edges.length < candidate.limit && root(candidate.id) !== root(node.id));
    for (const option of options.slice(0, 5)) bridges.push({ from: node, to: option.node, distance: option.distance });
  }
  bridges.sort((a, b) => a.distance - b.distance);
  for (const { from, to } of bridges) {
    if (root(from.id) !== root(to.id)) connect(from, to);
  }

  // Rare sparse root tips may need one more search after the short bridges settle.
  for (const node of nodes) {
    if (root(node.id) === root(NOVA) || node.edges.length >= node.limit) continue;
    const bridge = nearby(node, 55, (candidate) => root(candidate.id) === root(NOVA) && candidate.edges.length < candidate.limit)[0];
    if (bridge) connect(node, bridge.node);
  }

  return { nodes, neurons, particles, edges };
}
