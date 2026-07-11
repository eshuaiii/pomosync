import "./ShareRoomCard.css";

import CloseIcon from "@mui/icons-material/Close";
import LinkIcon from "@mui/icons-material/Link";
import { useState } from "react";

type ShareRoomCardProps = {
  roomCode: string;
  onDone?: () => void;
};

export default function ShareRoomCard({ roomCode, onDone }: ShareRoomCardProps) {
  const [tooltip, setTooltip] = useState("Copy");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);

      setTooltip("Copied!");
      setTimeout(() => {
        setTooltip("Copy");
      }, 1500);
    } catch (err) {
      setTooltip("Error Copying");
      console.error("Failed to copy:", err);
    }
  };

  return (
    <div className="share-room-card__backdrop" onClick={onDone}>
      <div className="share-room-card" onClick={(e) => e.stopPropagation()}>
        <button className="share-room-card__close" onClick={onDone}>
          <CloseIcon />
        </button>

        <div className="share-room-card__header">
          <h1 className="share-room-card__title">Share Room</h1>
          {/* <p className="share-room-card__subtitle">
          AP Calculus 12 Study Session
        </p> */}
        </div>

        <div className="share-room-card__section">
          <p className="share-room-card__label">
            Send this code for others to join your room:
          </p>

          <button
            className="share-room-card__field"
            onClick={handleCopy}
            data-tooltip={tooltip}
          >
            <LinkIcon htmlColor="black" />

            <span className="share-room-card__field-code">{roomCode}</span>
          </button>
        </div>

        <div className="share-room-card__footer">
          <button className="share-room-card__done" onClick={onDone}>Done</button>
        </div>
      </div>
    </div>
  );
}
