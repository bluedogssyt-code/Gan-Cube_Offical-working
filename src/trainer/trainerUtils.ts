import { normalizeAlgorithm } from "../ble/gan-protocol";

export type AlgorithmCase = {
  id: string;
  name: string;
  category: string;
  algorithm: string;
  scramble: string;
};

const FAVORITES_KEY = "gan-cube-favorites";

export const loadFavorites = (): string[] => {
  const stored = localStorage.getItem(FAVORITES_KEY);
  if (!stored) {
    return [];
  }
  try {
    return JSON.parse(stored) as string[];
  } catch {
    return [];
  }
};

export const toggleFavorite = (favorites: string[], id: string): string[] => {
  const next = favorites.includes(id)
    ? favorites.filter((fav) => fav !== id)
    : [...favorites, id];
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
  return next;
};

export const matchesQuery = (item: AlgorithmCase, query: string): boolean => {
  if (!query.trim()) {
    return true;
  }
  const lower = query.toLowerCase();
  return (
    item.name.toLowerCase().includes(lower) ||
    item.category.toLowerCase().includes(lower) ||
    item.algorithm.toLowerCase().includes(lower)
  );
};

export const validateAlgorithmProgress = (algorithm: string, moves: string[]) => {
  const sequence = normalizeAlgorithm(algorithm);
  if (sequence.length === 0 || algorithm === "TODO") {
    return {
      status: "todo" as const,
      index: 0
    };
  }

  for (let i = 0; i < moves.length; i += 1) {
    if (sequence[i] !== moves[i]) {
      return {
        status: "incorrect" as const,
        index: i
      };
    }
  }

  if (moves.length === sequence.length) {
    return {
      status: "complete" as const,
      index: sequence.length
    };
  }

  return {
    status: "progress" as const,
    index: moves.length
  };
};
