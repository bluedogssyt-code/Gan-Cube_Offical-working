import React, { useEffect, useMemo, useRef, useState } from "react";
import { GanCubeBle, ConnectionStatus, GanCubeTelemetry } from "./ble/GanCube";
import { GanMove } from "./ble/gan-protocol";
import { CubeRenderer, CubeRendererHandle } from "./cube/CubeRenderer";
import { CubeState } from "./cube/cubeState";
import { TrainerPanel } from "./trainer/TrainerPanel";
import { generateScramble } from "./utils/scramble";
import { formatSeconds } from "./utils/time";

const App: React.FC = () => {
  const cubeRef = useRef<CubeRendererHandle | null>(null);
  const cubeStateRef = useRef<CubeState>(new CubeState());
  const bleRef = useRef<GanCubeBle | null>(null);

  const [status, setStatus] = useState<ConnectionStatus>("disconnected");
  const [error, setError] = useState<string | null>(null);
  const [telemetry, setTelemetry] = useState<GanCubeTelemetry>({ batteryLevel: null, signalStrength: null });
  const [moves, setMoves] = useState<GanMove[]>([]);
  const [bestTps, setBestTps] = useState(0);
  const [timerStart, setTimerStart] = useState<number | null>(null);
  const [timerStop, setTimerStop] = useState<number | null>(null);
  const [tick, setTick] = useState(0);
  const [scrambleInput, setScrambleInput] = useState("");
  const [sessionKey, setSessionKey] = useState(0);
  const [isSolved, setIsSolved] = useState(true);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setTick((value) => value + 1);
    }, 100);
    return () => window.clearInterval(interval);
  }, []);

  const moveStream = useMemo(() => moves.map((move) => move.notation).join(" "), [moves]);

  const elapsedSeconds = useMemo(() => {
    if (!timerStart) {
      return 0;
    }
    const end = timerStop ?? performance.now();
    return Math.max((end - timerStart) / 1000, 0);
  }, [timerStart, timerStop, tick]);

  const tps = useMemo(() => {
    if (elapsedSeconds === 0) {
      return 0;
    }
    return moves.length / elapsedSeconds;
  }, [moves.length, elapsedSeconds]);

  useEffect(() => {
    if (tps > bestTps) {
      setBestTps(tps);
    }
  }, [tps, bestTps]);

  const handleMove = (move: GanMove) => {
    setMoves((prev) => [...prev, move]);
    if (!timerStart) {
      setTimerStart(move.timestamp);
      setTimerStop(null);
    }
    cubeRef.current?.enqueueMove(move.notation);
    cubeStateRef.current.applyMoves([move.notation]);
    const solved = cubeStateRef.current.isSolved();
    setIsSolved(solved);
    if (solved && timerStart && !timerStop) {
      setTimerStop(performance.now());
    }
  };

  const handleStatus = (nextStatus: ConnectionStatus, message?: string) => {
    setStatus(nextStatus);
    setError(message ?? null);
  };

  const handleTelemetry = (nextTelemetry: GanCubeTelemetry) => {
    setTelemetry(nextTelemetry);
  };

  const connect = async () => {
    if (!bleRef.current) {
      bleRef.current = new GanCubeBle({
        onStatus: handleStatus,
        onMove: handleMove,
        onTelemetry: handleTelemetry
      });
    }
    await bleRef.current.connect();
  };

  const disconnect = async () => {
    await bleRef.current?.disconnect();
  };

  const resetSession = () => {
    setMoves([]);
    setBestTps(0);
    setTimerStart(null);
    setTimerStop(null);
    setSessionKey((value) => value + 1);
    cubeStateRef.current.reset();
    setIsSolved(true);
    cubeRef.current?.reset();
  };

  const applyScramble = (scramble: string) => {
    resetSession();
    setScrambleInput(scramble);
    const movesArray = scramble.split(/\s+/).filter(Boolean);
    cubeStateRef.current.setToScramble(scramble);
    setIsSolved(false);
    cubeRef.current?.applyScramble(movesArray);
  };

  return (
    <div className="app">
      <nav className="nav">
        <div className="nav__left">
          <strong>GAN Cube Trainer</strong>
          <span className={`status-pill ${status === "connected" ? "connected" : status === "error" ? "error" : ""}`}>
            {status === "pairing" ? "Pairing..." : status}
          </span>
          {error ? <span className="status-pill error">{error}</span> : null}
        </div>
        <div className="nav__right">
          <button type="button" onClick={connect} disabled={status === "connected" || status === "pairing"}>
            Connect
          </button>
          <button type="button" className="secondary" onClick={disconnect}>
            Disconnect
          </button>
          <button type="button" className="secondary" onClick={() => cubeRef.current?.resetView()}>
            Reset View
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? "Light Mode" : "Dark Mode"}
          </button>
        </div>
      </nav>
      <main className="container">
        <section className="grid">
          <div className="panel grid">
            <h2>Connection</h2>
            <div>Battery: {telemetry.batteryLevel !== null ? `${telemetry.batteryLevel}%` : "Unknown"}</div>
            <div>Signal (RSSI): {telemetry.signalStrength ?? "Not supported in Web Bluetooth"}</div>
            <div>Browser: Web Bluetooth requires Chrome/Edge desktop with HTTPS.</div>
          </div>
          <div className="panel grid">
            <h2>Live Moves</h2>
            <div className="move-stream">{moveStream || "Waiting for moves..."}</div>
            <div className="metrics">
              <div className="metric">
                <div>Moves</div>
                <strong>{moves.length}</strong>
              </div>
              <div className="metric">
                <div>TPS</div>
                <strong>{tps.toFixed(2)}</strong>
              </div>
              <div className="metric">
                <div>Best TPS</div>
                <strong>{bestTps.toFixed(2)}</strong>
              </div>
              <div className="metric">
                <div>Time</div>
                <strong>{formatSeconds(elapsedSeconds)}</strong>
              </div>
              <div className="metric">
                <div>Solved</div>
                <strong>{isSolved ? "Yes" : "No"}</strong>
              </div>
            </div>
            <button type="button" onClick={resetSession}>
              Reset session
            </button>
          </div>
          <div className="panel grid">
            <h2>Scramble & Timer</h2>
            <div className="grid">
              <button type="button" className="secondary" onClick={() => applyScramble(generateScramble())}>
                Generate scramble
              </button>
              <input
                value={scrambleInput}
                onChange={(event) => setScrambleInput(event.target.value)}
                placeholder="Enter scramble (e.g. R U R' U')"
              />
              <button type="button" onClick={() => applyScramble(scrambleInput)}>
                Apply scramble
              </button>
              <div>Timer starts on first move, stops when solved.</div>
            </div>
          </div>
          <CubeRenderer ref={cubeRef} />
        </section>
        <section>
          <TrainerPanel moveHistory={moves.map((move) => move.notation)} sessionKey={sessionKey} />
        </section>
      </main>
      <footer className="footer">
        Built with Web Bluetooth, Vite, React, and Three.js. Requires HTTPS and a compatible browser.
      </footer>
    </div>
  );
};

export default App;
