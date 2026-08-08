import { useState } from "react";
import { useNavigate } from "react-router";
import CloseIcon from "@mui/icons-material/Close";

import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { thunkErrorMessage } from "@/app/store/createAppThunk";
import {
  NOTIFICATION_PREF_LABELS,
  setNotificationPref,
  type NotificationPrefs,
} from "@/app/store/notificationsSlice";
import Button from "@/shared/components/buttons/Button";
import { setTimerDurations } from "@/features/PomoTimer/services/PomoTimerSlice";
import {
  deleteStudyRoom,
  updateRoomSettings,
} from "../../stores/studyRoomSlice";
import "./RoomSettings.css";
import IconButton from "@/shared/components/buttons/IconButton";
import Input from "@/shared/components/input/Input";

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
  const currentUser = useAppSelector((state) => state.auth.userProfile);
  const hostId = useAppSelector((state) => state.studyRoom.hostId);
  const isHost = Boolean(currentUser && hostId === currentUser._id);
  const timer = useAppSelector((state) => state.pomoTimer.timer);
  const storedHostControlsTimer = useAppSelector(
    (state) => state.studyRoom.hostControlsTimer
  );
  const notificationPrefs = useAppSelector((state) => state.notifications);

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
  const [hostControlsTimer, setHostControlsTimer] = useState(
    storedHostControlsTimer
  );
  const [longBreakInterval, setLongBreakInterval] = useState(
    String(timer?.longBreakInterval ?? 4)
  );
  const [autoAdvance, setAutoAdvance] = useState(timer?.autoAdvance ?? true);
  const [endConfirm, setEndConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    setError(null);
    try {
      const trimmedName = name.trim();
      const updates: { name?: string; settings?: { hostControlsTimer: boolean } } =
        {};
      if (trimmedName && trimmedName !== roomName) {
        updates.name = trimmedName;
      }
      if (hostControlsTimer !== storedHostControlsTimer) {
        updates.settings = { hostControlsTimer };
      }
      if (updates.name || updates.settings) {
        await dispatch(updateRoomSettings(updates)).unwrap();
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

      const timerSettings: typeof durations & {
        longBreakInterval?: number;
        autoAdvance?: boolean;
      } = durations;
      const parsedInterval = Number(longBreakInterval);
      if (
        longBreakInterval.trim() !== "" &&
        Number.isInteger(parsedInterval) &&
        parsedInterval >= 1 &&
        parsedInterval <= 8 &&
        parsedInterval !== timer?.longBreakInterval
      ) {
        timerSettings.longBreakInterval = parsedInterval;
      }
      if (autoAdvance !== (timer?.autoAdvance ?? true)) {
        timerSettings.autoAdvance = autoAdvance;
      }

      if (Object.keys(timerSettings).length > 0) {
        await dispatch(setTimerDurations(timerSettings)).unwrap();
      }

      onClose();
    } catch (err) {
      setError(thunkErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleEndRoom = async () => {
    if (endConfirm.trim() !== END_CONFIRM_PHRASE) return;
    try {
      await dispatch(deleteStudyRoom()).unwrap();
      navigate("/");
    } catch (err) {
      setError(thunkErrorMessage(err));
    }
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
        <div className="room-settings__header">
          <div className="room-settings__header-row">
            <h1 className="room-settings__title">Room Settings</h1>
            <div className="room-settings__header-actions">
              {isHost && (
                <Button variant="primary" onClick={handleSave} disabled={saving}>
                  Save
                </Button>
              )}
              <IconButton
                type="button"
                variant="tertiary"
                className="room-settings__close"
                onClick={onClose}
                aria-label="Close settings"
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            </div>
          </div>
          {error && (
            <p className="room-settings__error" role="alert">
              {error}
            </p>
          )}
        </div>

        <div className="room-settings__body">
        <h2 className="room-settings__section-title">Host Settings</h2>
        <p className="room-settings__section-hint">
          {isHost
            ? "Applies to everyone in the room."
            : "Only the host can edit these settings."}
        </p>

        <label className="room-settings__field">
          <span className="room-settings__label">Room Name</span>
          <Input
            type="text"
            value={name}
            disabled={!isHost}
            onChange={(e) => setName(e.target.value)}
          />
        </label>

        <label className="room-settings__field">
          <span className="room-settings__label">Pomodoro Length (minutes)</span>
          <Input
            className="room-settings__input--small"
            type="number"
            min={0}
            value={pomodoro}
            disabled={!isHost}
            onChange={handleMinutesChange(setPomodoro)}
          />
        </label>

        <label className="room-settings__field">
          <span className="room-settings__label">Short Break Length (minutes)</span>
          <Input
            className="room-settings__input--small"
            type="number"
            min={0}
            value={shortBreak}
            disabled={!isHost}
            onChange={handleMinutesChange(setShortBreak)}
          />
        </label>

        <label className="room-settings__field">
          <span className="room-settings__label">Long Break Length (minutes)</span>
          <Input
            className="room-settings__input--small"
            type="number"
            min={0}
            value={longBreak}
            disabled={!isHost}
            onChange={handleMinutesChange(setLongBreak)}
          />
        </label>

        <label className="room-settings__field">
          <span className="room-settings__label">
            Focus sessions before long break
          </span>
          <Input
            className="room-settings__input--small"
            type="number"
            min={1}
            max={8}
            value={longBreakInterval}
            disabled={!isHost}
            onChange={(e) =>
              setLongBreakInterval(e.target.value.replace(/\D/g, ""))
            }
          />
        </label>

        <label className="room-settings__toggle room-settings__field">
          <input
            type="checkbox"
            checked={autoAdvance}
            disabled={!isHost}
            onChange={(e) => setAutoAdvance(e.target.checked)}
          />
          <span>Auto-start the next session</span>
        </label>

        <label className="room-settings__toggle room-settings__field">
          <input
            type="checkbox"
            checked={isHost ? hostControlsTimer : storedHostControlsTimer}
            disabled={!isHost}
            onChange={(e) => setHostControlsTimer(e.target.checked)}
          />
          <span>Only the host can control the timer</span>
        </label>

        <div className="room-settings__notifications">
          <h2 className="room-settings__section-title">Notifications</h2>
          <p className="room-settings__section-hint">
            Only affects you, saved on this device. Applies immediately.
          </p>
          {(
            Object.keys(NOTIFICATION_PREF_LABELS) as (keyof NotificationPrefs)[]
          ).map((pref) => (
            <label key={pref} className="room-settings__toggle">
              <input
                type="checkbox"
                checked={notificationPrefs[pref]}
                onChange={(e) =>
                  dispatch(
                    setNotificationPref({ pref, enabled: e.target.checked })
                  )
                }
              />
              <span>{NOTIFICATION_PREF_LABELS[pref]}</span>
            </label>
          ))}
        </div>

        {isHost && (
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
            <Input
              type="text"
              value={endConfirm}
              onChange={(e) => setEndConfirm(e.target.value)}
            />
            <Button
              variant="danger"
              disabled={endConfirm.trim() !== END_CONFIRM_PHRASE}
              onClick={handleEndRoom}
            >
              End
            </Button>
          </div>
        </div>
        )}
        </div>
      </div>
    </div>
  );
}
