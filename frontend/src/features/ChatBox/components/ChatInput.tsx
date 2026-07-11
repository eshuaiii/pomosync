import { useState } from "react";
import "./ChatInput.css";
import SendIcon from "@mui/icons-material/Send";
import { useAppDispatch } from "@/app/store/hooks";
import { postMessage } from "../services/chatSlice";

export default function ChatInput() {
  const dispatch = useAppDispatch();
  const [body, setBody] = useState("");

  const send = () => {
    const trimmed = body.trim();
    if (!trimmed) {
      return;
    }
    dispatch(postMessage({ body: trimmed }));
    setBody("");
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      send();
    }
  };

  return (
    <div className="chat-input__container">
      <input
        className="chat-input"
        type="text"
        placeholder="Message Chat..."
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={handleKeyDown}
      />

      <button
        className="chat-input__send-button"
        onClick={send}
        disabled={!body.trim()}
      >
        <SendIcon />
      </button>
    </div>
  );
}
