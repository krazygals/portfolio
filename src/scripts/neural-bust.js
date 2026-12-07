import { Vector3 } from "three";

export const BUST_SCALE = 20;
export const NOVA_CENTER = new Vector3(0, 1.25 * BUST_SCALE, 0);
export const BUST_TOP = 2.35 * BUST_SCALE;
export const BUST_HALF_WIDTH = 1.6 * BUST_SCALE;

export function sampleBust(index, random) {
  const region = index % 100;
  const angle = random() * Math.PI * 2;
  const radius = random() < 0.65 ? 0.72 + random() * 0.28 : Math.sqrt(random());
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;

  if (region < 43) {
    const height = 2 * random() - 1;
    const span = Math.sqrt(1 - height ** 2);
    const jaw = 1 - 0.22 * Math.max(0, -height);
    return new Vector3(x * 0.725 * span * jaw, 1.25 + height * 1.1, z * 0.675 * span).multiplyScalar(BUST_SCALE);
  }
  if (region < 55) {
    const y = -0.49 + random() * 0.79;
    const width = 0.325 + 0.16 * Math.max(0, -y) ** 2;
    return new Vector3(x * width, y, z * 0.36 - 0.07).multiplyScalar(BUST_SCALE);
  }
  if (region < 91) {
    const y = 0.04 - random() ** 0.8 * 2.0;
    const width = Math.min(1.61, 0.39 + Math.sqrt(-y + 0.04) * 1.36);
    const taper = 1 - 0.36 * Math.max(0, -y - 0.70);
    return new Vector3(x * width * taper, y, z * (0.49 + width * 0.1) - 0.14).multiplyScalar(BUST_SCALE);
  }

  // Taper loose axons below the torso and wrap the wider network around its rear.
  const reach = random();
  const root = region < 97;
  const sign = index % 2 ? 1 : -1;
  return new Vector3(
    root ? sign * (0.32 + reach * (0.55 + random() * 1.35)) : (random() - 0.5) * 5.7,
    root ? -1.32 - reach * (1.0 + random() * 1.7) : -1.3 + random() * 3.5,
    root ? -0.2 - reach * random() * 1.35 : -0.85 - reach * 2.9,
  ).multiplyScalar(BUST_SCALE);
}
