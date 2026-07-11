import "./ShareRoomCard.css";

import CloseIcon from "@mui/icons-material/Close";
import LinkIcon from "@mui/icons-material/Link";
import { useState } from "react";

export default function ShareRoomCard() {
  const roomLink = "https://pomosync.io/join/22da1e-cdce24-99a98f-c12a98"; // Replace with prop
  const [tooltip, setTooltip] = useState("Copy");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(roomLink);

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
    <div className="share-room-card">
      <button className="share-room-card__close">
        <CloseIcon />
      </button>

      <div className="share-room-card__header">
        <h1 className="share-room-card__title">Share Room</h1>
        <p className="share-room-card__subtitle">
          AP Calculus 12 Study Session
        </p>
      </div>

      <div className="share-room-card__section">
        <p className="share-room-card__label">
          Send this link for others to join your room:
        </p>

        <button
          className="share-room-card__field"
          onClick={handleCopy}
          data-tooltip={tooltip}
        >
          <LinkIcon htmlColor="black" />

          <span className="share-room-card__field-link">
            https://pomosync.io/join/22da1e-cdce24-99a98f-c12a98
          </span>
        </button>
      </div>

      <div className="share-room-card__footer">
        <button className="share-room-card__done">Done</button>
      </div>
    </div>
  );
}
