import "./PomoTimer.css";

import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import {
  clearTimerExpired,
  loadTimer,
  pauseTimer,
  resetTimer,
  startTimer,
  switchTimerMode,
} from "./services/PomoTimerSlice";
import {
  formatTimerMode,
  formatTimerSeconds,
} from "../../shared/utils/formatTimer";
import { usePomoTimerSync } from "./hooks/usePomoTimerSync";
import type { TimerMode } from "@/types/Timer";
import Button from "@/shared/components/buttons/Button";
import IconButton from "@/shared/components/buttons/IconButton";
import Tooltip from "@mui/material/Tooltip";
import FullscreenIcon from "@mui/icons-material/Fullscreen";
import FullscreenExitIcon from "@mui/icons-material/FullscreenExit";
import StarIcon from "@mui/icons-material/Star";
import StarBorderIcon from "@mui/icons-material/StarBorder";
import Loader from "@/shared/components/loader/SpinnerLoader";

interface Props {
  focusMode: boolean;
  setFocusMode: (value: boolean) => void;
}


export default function PomoTimer({focusMode, setFocusMode} : Props) {
  usePomoTimerSync();
  const dispatch = useAppDispatch();
  const { timer, timerExpired, loadStatus } = useAppSelector(
    (s) => s.pomoTimer
  );
  
  const hostId = useAppSelector((s) => s.studyRoom.hostId);
  const hostControlsTimer = useAppSelector(
    (s) => s.studyRoom.hostControlsTimer
  );
  const myId = useAppSelector((s) => s.auth.userProfile?._id);
  const timerLocked = hostControlsTimer && myId !== hostId;
  const currentTask = useAppSelector((s) => {
    const userId = s.auth.userProfile?._id;
    if (!userId) return null;
    const board = s.tasks.UserTasks.find((u) => u.userId === userId);
    return (
      board?.tasks.find((t) => t.isCurrent && t.status !== "completed") ?? null
    );
  });

  useEffect(() => {
    if (!focusMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFocusMode(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [focusMode]);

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


  const cycleDots = timer ? (
    <div
      className="pomo__cycle"
      title={`${Math.min(timer.cycleCount, timer.longBreakInterval)} of ${timer.longBreakInterval} focus sessions until the long break`}
      aria-label={`${Math.min(timer.cycleCount, timer.longBreakInterval)} of ${timer.longBreakInterval} focus sessions completed`}
    >
      {Array.from({ length: timer.longBreakInterval }, (_, i) => (
        <span
          key={i}
          className={`pomo__cycle-dot${
            i < timer.cycleCount ? " pomo__cycle-dot--done" : ""
          }`}
        />
      ))}
    </div>
  ) : null;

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
      <Tooltip title="Focus mode">
        <IconButton
          variant="tertiary"
          className="pomo__focus-toggle"
          onClick={() => setFocusMode(true)}
          aria-label="Enter focus mode"
        >
          <FullscreenIcon />
        </IconButton>
      </Tooltip>

      {focusMode && (
        <div className="pomo-focus" role="dialog" aria-label="Focus mode">
          <Tooltip title="Exit focus mode (Esc)">
            <IconButton
              variant="tertiary"
              className="pomo-focus__close"
              onClick={() => setFocusMode(false)}
              aria-label="Exit focus mode"
            >
              <FullscreenExitIcon />
            </IconButton>
          </Tooltip>

          <p className="pomo-focus__mode">{formatTimerMode(timer.mode)}</p>
          {cycleDots}

          <div
            className={`pomo-focus__time${
              timer.isRunning ? " pomo-focus__time--running" : ""
            }`}
          >
            {timeDisplay}
          </div>

          {currentTask ? (
            <p className="pomo-focus__task">
              <StarIcon className="pomo-focus__task-icon" />
              {currentTask.title}
            </p>
          ) : (
            <p className="pomo-focus__task pomo-focus__task--empty">
              <StarBorderIcon className="pomo-focus__task-icon" />
              Star a task to see it here
            </p>
          )}

          <div className="pomo-focus__controls">
            <Button onClick={handleStartPause} disabled={timerLocked}>
              {timer.isRunning ? "Pause" : "Start"}
            </Button>
            <Button variant="secondary" onClick={handleReset} disabled={timerLocked}>
              Reset
            </Button>
          </div>
        </div>
      )}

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
          disabled={timer.isRunning || timerLocked}
          onClick={() => handleModeChange("focus")}
        >
          Focus
        </button>

        <button
          type="button"
          className={`pomo__mode ${timer.mode === "break" ? "pomo__mode--active" : ""
            }`}
          disabled={timer.isRunning || timerLocked}
          onClick={() => handleModeChange("break")}
        >
          Short Break
        </button>

        <button
          type="button"
          className={`pomo__mode ${
            timer.mode === "longBreak" ? "pomo__mode--active" : ""
          }`}
          disabled={timer.isRunning || timerLocked}
          onClick={() => handleModeChange("longBreak")}
        >
          Long Break
        </button>
      </div>
      {cycleDots}
      <div
        className={`pomo__time${timer.isRunning ? " pomo__time--running" : ""}`}
      >
        <span>{timeDisplay.slice(0, 2)}</span>
        <span className="pomo__time-colon">:</span>
        <span>{timeDisplay.slice(3)}</span>
      </div>
      <Tooltip
        title={timerLocked ? "Only the host can control the timer" : ""}
        disableHoverListener={!timerLocked}
      >
        <div className="pomo__actions">
          <Button onClick={handleStartPause} disabled={timerLocked}>
            {timer.isRunning ? "Pause" : "Start"}
          </Button>

          <Button
            onClick={handleReset}
            aria-label="Reset Timer"
            variant="tertiary"
            type="button"
            disabled={timerLocked}
            className="pomo__button pomo__reset-button">
            Reset
          </Button>
        </div>
      </Tooltip>
    </div>
  );
}
