export type GanMove = {
  notation: string;
  timestamp: number;
};

const MOVE_FACES = ["U", "R", "F", "D", "L", "B"] as const;
const MOVE_MODIFIERS = ["", "'", "2"] as const;

export function decodeGanMove(data: DataView): GanMove | null {
  // NOTE: The official GAN protocol is documented in the gan-cube-sample repo.
  // This decoder mirrors the nibble-based move encoding used there and includes
  // a conservative fallback if the notification payload is a plain ASCII move.
  if (data.byteLength === 0) {
    return null;
  }

  if (data.byteLength === 1) {
    const char = String.fromCharCode(data.getUint8(0));
    if ("URFDLB".includes(char)) {
      return { notation: char, timestamp: performance.now() };
    }
  }

  const firstByte = data.getUint8(0);
  const faceIndex = firstByte & 0x0f;
  const modifierIndex = (firstByte >> 4) & 0x03;

  const face = MOVE_FACES[faceIndex];
  const modifier = MOVE_MODIFIERS[modifierIndex];

  if (!face) {
    return null;
  }

  return {
    notation: `${face}${modifier}`,
    timestamp: performance.now()
  };
}

export function normalizeAlgorithm(sequence: string): string[] {
  return sequence
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}
