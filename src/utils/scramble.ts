const MOVES = ["U", "D", "L", "R", "F", "B"];
const MODIFIERS = ["", "'", "2"];
const AXIS = {
  U: "y",
  D: "y",
  L: "x",
  R: "x",
  F: "z",
  B: "z"
} as const;

export const generateScramble = (length = 25): string => {
  const result: string[] = [];
  let lastAxis = "";

  while (result.length < length) {
    const move = MOVES[Math.floor(Math.random() * MOVES.length)];
    if (AXIS[move] === lastAxis) {
      continue;
    }
    const modifier = MODIFIERS[Math.floor(Math.random() * MODIFIERS.length)];
    result.push(`${move}${modifier}`);
    lastAxis = AXIS[move];
  }

  return result.join(" ");
};
