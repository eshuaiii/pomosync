import "./PomoTimer.css";

import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import {
  clearTimerExpired,
  loadTimer,
  pauseTimer,
  resetTimer,
  startTimer,
  switchTimerMode,
} from "./services/PomoTimerSlice";
import { formatTimerSeconds } from "../../shared/utils/formatTimer";
import { usePomoTimerSync } from "./hooks/usePomoTimerSync";
import type { TimerMode } from "@/types/Timer";
import Button from "@/shared/components/buttons/Button";
import Loader from "@/shared/components/loader/SpinnerLoader";

export default function PomoTimer() {
  usePomoTimerSync();
  const dispatch = useAppDispatch();
  const { timer, timerExpired, loadStatus } = useAppSelector(
    (s) => s.pomoTimer
  );

  const handleStartPause = () => {
    if (!timer) return;

    if (timer.isRunning) {
      dispatch(pauseTimer());
    } else {
      dispatch(startTimer(undefined));
    }
  };

  const handleReset = () => {
    dispatch(clearTimerExpired());
    dispatch(resetTimer());
  };

  const handleModeChange = (mode: TimerMode) => {
    if (!timer || timer.isRunning || timer.mode === mode) return;
    dispatch(clearTimerExpired());
    dispatch(switchTimerMode(mode));
  };

  if (!timer) {
    return (
      <div className="pomo pomo__loader">
        {loadStatus === "error" ? (
          <div className="pomo__loading" role="alert">
            <p>Timer unavailable.</p>
            <Button variant="secondary" onClick={() => dispatch(loadTimer())}>
              Retry
            </Button>
          </div>
        ) : (
          <Loader />
        )}
      </div>
    );
  }

  const timeDisplay = formatTimerSeconds(timer.remainingSeconds);

  return (
    <div className="pomo">
      {timerExpired && (
        <p className="pomo__notice" role="status">
          Time&apos;s up!
          <Button
            type="button"
            onClick={() => dispatch(clearTimerExpired())}
          >
            Dismiss
          </Button>
        </p>
      )}

      <div className="pomo__modes">
        <button
          type="button"
          className={`pomo__mode ${timer.mode === "focus" ? "pomo__mode--active" : ""
            }`}
          disabled={timer.isRunning}
          onClick={() => handleModeChange("focus")}
        >
          Focus
        </button>

        <button
          type="button"
          className={`pomo__mode ${timer.mode === "break" ? "pomo__mode--active" : ""
            }`}
          disabled={timer.isRunning}
          onClick={() => handleModeChange("break")}
        >
          Short Break
        </button>

        <button
          type="button"
          className={`pomo__mode ${
            timer.mode === "longBreak" ? "pomo__mode--active" : ""
          }`}
          disabled={timer.isRunning}
          onClick={() => handleModeChange("longBreak")}
        >
          Long Break
        </button>
      </div>
      <div
        className={`pomo__time${timer.isRunning ? " pomo__time--running" : ""}`}
      >
        <span>{timeDisplay.slice(0, 2)}</span>
        <span className="pomo__time-colon">:</span>
        <span>{timeDisplay.slice(3)}</span>
      </div>
      <div className="pomo__actions">
        <Button
          onClick={handleStartPause}
        >
          {timer.isRunning ? "Pause" : "Start"}
        </Button>
          
        <Button
          onClick={handleReset}
          aria-label="Reset Timer"
          variant="tertiary"
          type="button"
          className="pomo__button pomo__reset-button">
          Reset
        </Button>

      </div>
    </div>
  );
}
