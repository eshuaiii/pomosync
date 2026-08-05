import { useState } from "react";
import "./ChatInput.css";
import SendIcon from "@mui/icons-material/Send";
import { useAppDispatch } from "@/app/store/hooks";
import { postMessage } from "../services/chatSlice";
import IconButton from "@/shared/components/buttons/IconButton";

export default function ChatInput() {
  const dispatch = useAppDispatch();
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);

  const send = async () => {
    const trimmed = body.trim();
    if (!trimmed || sending) {
      return;
    }
    setSending(true);
    try {
      await dispatch(postMessage({ body: trimmed })).unwrap();
      setBody("");
      setSendFailed(false);
    } catch {
      setSendFailed(true);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      send();
    }
  };

  return (
    <div>
      {sendFailed && (
        <p className="chat-input__error" role="alert">
          Message failed to send — try again.
        </p>
      )}
      <div className="chat-input__container">
        <input
          className="chat-input"
          type="text"
          placeholder="Message Chat..."
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={handleKeyDown}
        />

        <IconButton
          size="sm"
          variant="tertiary"
          onClick={send}
          disabled={!body.trim() || sending}
        >
          <SendIcon />
        </IconButton>
      </div>
    </div>
  );
}
