import Cube from "cubejs";

export class CubeState {
  private cube: Cube;

  constructor() {
    this.cube = new Cube();
  }

  reset(): void {
    this.cube = new Cube();
  }

  applyMoves(moves: string[]): void {
    moves.forEach((move) => {
      this.cube.move(move);
    });
  }

  setToScramble(scramble: string): void {
    this.reset();
    this.applyMoves(scramble.split(/\s+/).filter(Boolean));
  }

  isSolved(): boolean {
    return this.cube.isSolved();
  }
}
