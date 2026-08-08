import "./ShareRoomCard.css";

import CloseIcon from "@mui/icons-material/Close";
import LinkIcon from "@mui/icons-material/Link";
import TagIcon from "@mui/icons-material/Tag";
import { useState } from "react";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { thunkErrorMessage } from "@/app/store/createAppThunk";
import { resetRoomCode } from "../../stores/studyRoomSlice";
import IconButton from "@/shared/components/buttons/IconButton";
import Button from "@/shared/components/buttons/Button";

type ShareRoomCardProps = {
  roomCode: string;
  onDone?: () => void;
};

export default function ShareRoomCard({ roomCode, onDone }: ShareRoomCardProps) {
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector((state) => state.auth.userProfile);
  const hostId = useAppSelector((state) => state.studyRoom.hostId);
  const isHost = Boolean(currentUser && hostId === currentUser._id);

  const [codeTooltip, setCodeTooltip] = useState("Copy code");
  const [linkTooltip, setLinkTooltip] = useState("Copy link");
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const inviteLink = `${window.location.origin}/join/${roomCode}`;

  const copy = (
    text: string,
    setTooltip: (v: string) => void,
    idle: string
  ) => {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setTooltip("Copied!");
        setTimeout(() => setTooltip(idle), 1500);
      })
      .catch(() => setTooltip("Error copying"));
  };

  const handleResetCode = async () => {
    setResetting(true);
    setError(null);
    try {
      await dispatch(resetRoomCode()).unwrap();
    } catch (err) {
      setError(thunkErrorMessage(err));
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="share-room-card__backdrop" onClick={onDone}>
      <div className="share-room-card" onClick={(e) => e.stopPropagation()}>
        <IconButton className="share-room-card__close" variant="tertiary" onClick={onDone}>
          <CloseIcon />
        </IconButton>

        <div className="share-room-card__header">
          <h1 className="share-room-card__title">Share Room</h1>
        </div>

        <div className="share-room-card__section">
          <p className="share-room-card__label">
            Send this code or link for others to join your room:
          </p>

          <Button
            variant="tertiary"
            className="share-room-card__field"
            onClick={() => copy(roomCode, setCodeTooltip, "Copy code")}
            data-tooltip={codeTooltip}
          >
            <TagIcon htmlColor="black" />
            <span className="share-room-card__field-code">{roomCode}</span>
          </Button>

          <Button
            variant="tertiary"
            className="share-room-card__field"
            onClick={() => copy(inviteLink, setLinkTooltip, "Copy link")}
            data-tooltip={linkTooltip}
          >
            <LinkIcon htmlColor="black" />
            <span className="share-room-card__field-link">{inviteLink}</span>
          </Button>

          <p className="share-room-card__hint">
            Codes renew automatically every 7 days. Room members can always
            rejoin without one.
          </p>
        </div>

        {error && (
          <p className="share-room-card__error" role="alert">
            {error}
          </p>
        )}

        <div className="share-room-card__footer">
          {isHost && (
            <Button
              variant="secondary"
              onClick={handleResetCode}
              disabled={resetting}
            >
              {resetting ? "Resetting…" : "Reset code"}
            </Button>
          )}
          <Button onClick={onDone}>Done</Button>
        </div>
      </div>
    </div>
  );
}
