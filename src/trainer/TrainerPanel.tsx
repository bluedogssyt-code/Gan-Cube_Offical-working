import React, { useMemo, useState, useEffect } from "react";
import algorithmsData from "./algorithms.json";
import { AlgorithmCase, loadFavorites, matchesQuery, toggleFavorite, validateAlgorithmProgress } from "./trainerUtils";

type TrainerPanelProps = {
  moveHistory: string[];
  sessionKey: number;
};

const TABS = ["Beginner", "CFOP", "F2L", "OLL", "PLL", "Roux", "LBL"];

export const TrainerPanel: React.FC<TrainerPanelProps> = ({ moveHistory, sessionKey }) => {
  const [activeTab, setActiveTab] = useState("Beginner");
  const [search, setSearch] = useState("");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [selectedCase, setSelectedCase] = useState<AlgorithmCase | null>(null);
  const [attemptMoves, setAttemptMoves] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<string>("Select a case to begin.");
  const [attemptStart, setAttemptStart] = useState<number | null>(null);

  useEffect(() => {
    setFavorites(loadFavorites());
  }, []);

  useEffect(() => {
    setAttemptMoves([]);
    setFeedback("Select a case to begin.");
    setAttemptStart(null);
  }, [sessionKey]);

  useEffect(() => {
    if (!selectedCase) {
      return;
    }
    const latestMove = moveHistory.at(-1);
    if (!latestMove) {
      return;
    }
    const now = performance.now();
    if (!attemptStart) {
      setAttemptStart(now);
    }
    setAttemptMoves((prev) => {
      const next = [...prev, latestMove];
      const result = validateAlgorithmProgress(selectedCase.algorithm, next);
      if (result.status === "todo") {
        setFeedback("Algorithm placeholder. Replace TODO in algorithms.json to enable validation.");
      } else if (result.status === "incorrect") {
        setFeedback(`Incorrect at move ${result.index + 1}. Expected "${selectedCase.algorithm}".`);
      } else if (result.status === "complete") {
        const startTime = attemptStart ?? now;
        const elapsed = ((performance.now() - startTime) / 1000).toFixed(2);
        setFeedback(`Correct! ${next.length} moves in ${elapsed}s.`);
      } else {
        setFeedback(`Progress: ${result.index}/${selectedCase.algorithm.split(/\s+/).length} moves.`);
      }
      return next;
    });
  }, [moveHistory, selectedCase, attemptStart]);

  const cases = (algorithmsData.cases as AlgorithmCase[])
    .filter((item) => item.category === activeTab)
    .filter((item) => matchesQuery(item, search));

  const favoriteCases = useMemo(
    () => (algorithmsData.cases as AlgorithmCase[]).filter((item) => favorites.includes(item.id)),
    [favorites]
  );

  return (
    <div className="panel grid">
      <h2>Trainer</h2>
      <div className="trainer-tabs">
        {TABS.map((tab) => (
          <button
            key={tab}
            className={tab === activeTab ? "active" : ""}
            onClick={() => setActiveTab(tab)}
            type="button"
          >
            {tab}
          </button>
        ))}
      </div>
      <input
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search algorithms or cases..."
      />
      <div className="grid">
        {cases.map((item) => {
          const isFavorite = favorites.includes(item.id);
          return (
            <div className="algo-card" key={item.id}>
              <header>
                <strong>{item.name}</strong>
                <button
                  className="secondary"
                  type="button"
                  onClick={() => setFavorites(toggleFavorite(favorites, item.id))}
                >
                  {isFavorite ? "★" : "☆"}
                </button>
              </header>
              <div>Alg: {item.algorithm}</div>
              <div>Scramble: {item.scramble}</div>
              <button
                type="button"
                onClick={() => {
                  setSelectedCase(item);
                  setAttemptMoves([]);
                  setAttemptStart(null);
                  setFeedback("Start turning the cube to match the algorithm.");
                }}
              >
                Train this case
              </button>
            </div>
          );
        })}
      </div>
      <div className="panel grid">
        <h3>Selected Case</h3>
        {selectedCase ? (
          <>
            <div>
              <strong>{selectedCase.name}</strong>
            </div>
            <div>Algorithm: {selectedCase.algorithm}</div>
            <div>Scramble: {selectedCase.scramble}</div>
            <div>Moves: {attemptMoves.join(" ") || "None yet"}</div>
          </>
        ) : (
          <div>No case selected.</div>
        )}
        <div>{feedback}</div>
      </div>
      <div className="panel grid">
        <h3>Favorites</h3>
        {favoriteCases.length === 0 ? <div>No favorites yet.</div> : null}
        {favoriteCases.map((item) => (
          <div key={item.id}>
            {item.name} - {item.algorithm}
          </div>
        ))}
      </div>
    </div>
  );
};
