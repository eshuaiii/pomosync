import { useState } from "react";
import { useNavigate } from "react-router";
import CloseIcon from "@mui/icons-material/Close";

import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import Button from "@/shared/components/buttons/Button";
import { setTimerDurations } from "@/features/PomoTimer/services/PomoTimerSlice";
import {
  deleteStudyRoom,
  updateRoomSettings,
} from "../../stores/studyRoomSlice";
import "./RoomSettings.css";

const END_CONFIRM_PHRASE = "END ROOM";

function secondsToMinutes(seconds: number): number {
  return Math.round(seconds / 60);
}

interface RoomSettingsProps {
  onClose: () => void;
}

export default function RoomSettings({ onClose }: RoomSettingsProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const roomName = useAppSelector((state) => state.studyRoom.roomName);
  const timer = useAppSelector((state) => state.pomoTimer.timer);

  const [name, setName] = useState(roomName ?? "");
  const [pomodoro, setPomodoro] = useState(
    String(secondsToMinutes(timer?.focusDurationSeconds ?? 25 * 60))
  );
  const [shortBreak, setShortBreak] = useState(
    String(secondsToMinutes(timer?.breakDurationSeconds ?? 5 * 60))
  );
  const [longBreak, setLongBreak] = useState(
    String(secondsToMinutes(timer?.longBreakDurationSeconds ?? 15 * 60))
  );
  const [endConfirm, setEndConfirm] = useState("");
  const [saving, setSaving] = useState(false);

  const handleMinutesChange =
    (setter: (value: string) => void) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const digitsOnly = e.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
      setter(digitsOnly);
    };

  const minutesToSeconds = (value: string): number | null => {
    if (value.trim() === "") return null;
    const minutes = Number(value);
    if (!Number.isFinite(minutes) || minutes < 0) return null;
    return minutes * 60;
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const trimmedName = name.trim();
      if (trimmedName && trimmedName !== roomName) {
        await dispatch(updateRoomSettings({ name: trimmedName }));
      }

      const focusDurationSeconds = minutesToSeconds(pomodoro);
      const breakDurationSeconds = minutesToSeconds(shortBreak);
      const longBreakDurationSeconds = minutesToSeconds(longBreak);
      const durations: {
        focusDurationSeconds?: number;
        breakDurationSeconds?: number;
        longBreakDurationSeconds?: number;
      } = {};

      if (
        focusDurationSeconds !== null &&
        focusDurationSeconds !== timer?.focusDurationSeconds
      ) {
        durations.focusDurationSeconds = focusDurationSeconds;
      }
      if (
        breakDurationSeconds !== null &&
        breakDurationSeconds !== timer?.breakDurationSeconds
      ) {
        durations.breakDurationSeconds = breakDurationSeconds;
      }
      if (
        longBreakDurationSeconds !== null &&
        longBreakDurationSeconds !== timer?.longBreakDurationSeconds
      ) {
        durations.longBreakDurationSeconds = longBreakDurationSeconds;
      }

      if (
        durations.focusDurationSeconds !== undefined ||
        durations.breakDurationSeconds !== undefined ||
        durations.longBreakDurationSeconds !== undefined
      ) {
        await dispatch(setTimerDurations(durations));
      }

      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleEndRoom = async () => {
    if (endConfirm.trim() !== END_CONFIRM_PHRASE) return;
    await dispatch(deleteStudyRoom());
    navigate("/");
  };

  return (
    <div className="room-settings__overlay" onClick={onClose}>
      <div
        className="room-settings"
        role="dialog"
        aria-modal="true"
        aria-label="Room Settings"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="room-settings__close"
          onClick={onClose}
          aria-label="Close settings"
        >
          <CloseIcon fontSize="small" />
        </button>

        <h1 className="room-settings__title">Room Settings</h1>

        <label className="room-settings__field">
          <span className="room-settings__label">Room Name</span>
          <input
            className="room-settings__input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>

        <label className="room-settings__field">
          <span className="room-settings__label">Pomodoro Length (minutes)</span>
          <input
            className="room-settings__input room-settings__input--small"
            type="number"
            min={0}
            value={pomodoro}
            onChange={handleMinutesChange(setPomodoro)}
          />
        </label>

        <label className="room-settings__field">
          <span className="room-settings__label">Short Break Length (minutes)</span>
          <input
            className="room-settings__input room-settings__input--small"
            type="number"
            min={0}
            value={shortBreak}
            onChange={handleMinutesChange(setShortBreak)}
          />
        </label>

        <label className="room-settings__field">
          <span className="room-settings__label">Long Break Length (minutes)</span>
          <input
            className="room-settings__input room-settings__input--small"
            type="number"
            min={0}
            value={longBreak}
            onChange={handleMinutesChange(setLongBreak)}
          />
        </label>

        <div className="room-settings__danger">
          <h2 className="room-settings__danger-title">End Room</h2>
          <p className="room-settings__danger-text">
            Warning! Doing so will delete this room for all participants.
            <br />
            Are you sure you would like to end the room?
          </p>
          <p className="room-settings__danger-hint">
            To confirm this type "{END_CONFIRM_PHRASE}"
          </p>
          <div className="room-settings__danger-row">
            <input
              className="room-settings__input"
              type="text"
              value={endConfirm}
              onChange={(e) => setEndConfirm(e.target.value)}
            />
            <Button
              variant="primary"
              className="room-settings__end-button"
              disabled={endConfirm.trim() !== END_CONFIRM_PHRASE}
              onClick={handleEndRoom}
            >
              End
            </Button>
          </div>
        </div>

        <div className="room-settings__actions">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSave} disabled={saving}>
            Save
          </Button>
        </div>
      </div>
    </div>
  );
}
