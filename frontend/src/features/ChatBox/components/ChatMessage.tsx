import "./ChatMessage.css";
import testAvatar from "@/assets/test.png";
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
  const day = date.toLocaleDateString();
  const time = date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
  return `${day} • ${time}`;
}

export default function ChatMessage({ message, isOwn = false }: ChatMessageProps) {
  const { user, body, createdAt } = message;
  const displayName = isOwn ? "You" : user.name ?? user.username ?? "Unknown";

  return (
    <div className={`message${isOwn ? " message--own" : ""}`}>
      <img
        className="message__avatar"
        src={user.profilePhoto ?? testAvatar}
        alt={displayName}
      />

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
