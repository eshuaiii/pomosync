import "./PomoTimer.css";
import { useEffect, useState } from "react";
import RestartAltIcon from "@mui/icons-material/RestartAlt";

// replace with BE logic
const POMO_TIME = 25 * 60;
const SHORT_BREAK_TIME = 5 * 60;
const LONG_BREAK_TIME = 15 * 60;
const CYCLES_BEFORE_LONG_BREAK = 4;

type Mode = "pomodoro" | "shortBreak" | "longBreak";

// Assisted with: https://dev.to/vaatiesther/how-to-build-a-pomodoro-timer-in-react-lad
export default function PomoTimer() {
  const [mode, setMode] = useState<Mode>("pomodoro");
  const [timeLeft, setTimeLeft] = useState(POMO_TIME);
  const [isRunning, setIsRunning] = useState(false);
  const [cycleCount, setCycleCount] = useState(0);

  const getDuration = (m: Mode) => {
    switch (m) {
      case "pomodoro":
        return POMO_TIME;
      case "shortBreak":
        return SHORT_BREAK_TIME;
      case "longBreak":
        return LONG_BREAK_TIME;
    }
  };

  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          if (mode === "pomodoro") {
            const nextCycle = cycleCount + 1;
            setCycleCount(nextCycle);

            const nextMode =
              nextCycle % CYCLES_BEFORE_LONG_BREAK === 0
                ? "longBreak"
                : "shortBreak";

            setMode(nextMode);
            return getDuration(nextMode);
          }

          setMode("pomodoro");
          return POMO_TIME;
        }

        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, mode, cycleCount]);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  const handleReset = () => {
    setIsRunning(false);
    setCycleCount(0);
    setTimeLeft(getDuration(mode));
  };

  return (
    <div className="pomo">
      <div className="pomo__actions">
        <button
          className="pomo__button pomo__pause-button"
          onClick={() => setIsRunning((prev) => !prev)}
        >
          {isRunning ? "Pause" : "Start"}
        </button>

        <button
          className="pomo__button pomo__reset-button"
          onClick={handleReset}
          aria-label="Reset Timer"
        >
          <RestartAltIcon fontSize="large" />
        </button>
      </div>

      <div className="pomo__time">
        <span>{String(minutes).padStart(2, "0")}</span>
        <span className="pomo__time-colon">:</span>
        <span>{String(seconds).padStart(2, "0")}</span>
      </div>

      <div className="pomo__modes">
        <button
          className={`pomo__mode ${mode === "pomodoro" ? "active" : ""}`}
          onClick={() => {
            setIsRunning(false);
            setMode("pomodoro");
            setTimeLeft(POMO_TIME);
          }}
        >
          Pomodoro
        </button>

        <button
          className={`pomo__mode ${mode === "shortBreak" ? "active" : ""}`}
          onClick={() => {
            setIsRunning(false);
            setMode("shortBreak");
            setTimeLeft(SHORT_BREAK_TIME);
          }}
        >
          Short Break
        </button>

        <button
          className={`pomo__mode ${mode === "longBreak" ? "active" : ""}`}
          onClick={() => {
            setIsRunning(false);
            setMode("longBreak");
            setTimeLeft(LONG_BREAK_TIME);
          }}
        >
          Long Break
        </button>
      </div>
    </div>
  );
}