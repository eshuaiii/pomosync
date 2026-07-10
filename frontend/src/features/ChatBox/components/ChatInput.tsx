import "./ChatInput.css";
import SendIcon from "@mui/icons-material/Send";

export default function ChatInput() {
  return (
    <div className="chat-input__container">
      <input
        className="chat-input"
        type="text"
        placeholder="Message Chat..."
      />

      <button className="chat-input__send-button">
        <SendIcon />
      </button>
    </div>
  );
}