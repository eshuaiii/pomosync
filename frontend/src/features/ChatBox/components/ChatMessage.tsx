import "./ChatMessage.css";
import InitialsAvatar from "@/shared/components/InitialsAvatar/InitialsAvatar";
import type { ChatMessage as ChatMessageType } from "@/types/ChatMessage";

interface ChatMessageProps {
  message: ChatMessageType;
  isOwn?: boolean;
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const time = date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
  if (date.toDateString() === new Date().toDateString()) {
    return time;
  }
  return `${date.toLocaleDateString()} • ${time}`;
}

export default function ChatMessage({ message, isOwn = false }: ChatMessageProps) {
  const { user, body, createdAt } = message;
  const displayName = isOwn ? "You" : user.name ?? user.username ?? "Unknown";

  return (
    <div className={`message${isOwn ? " message--own" : ""}`}>
      {user.profilePhoto ? (
        <img
          className="message__avatar"
          src={user.profilePhoto}
          alt={displayName}
        />
      ) : (
        <InitialsAvatar
          name={user.name ?? user.username ?? "?"}
          size={30}
          className="message__avatar"
        />
      )}

      <div className="message__content">
        <div className="message__header">
          <span className="message__author">{displayName}</span>

          <span className="message__time">{formatTimestamp(createdAt)}</span>
        </div>

        <p className="message__text">{body}</p>
      </div>
    </div>
  );
}
