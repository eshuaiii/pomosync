import "./ChatBox.css";
import ChatHeader from "./components/ChatHeader";
import ChatMessage from "./components/ChatMessage";
import ChatInput from "./components/ChatInput";

export default function ChatBox() {
  return (
    <div className="chat-box">
      <ChatHeader />
      <div className="chat-box__messages">
        <ChatMessage />
      </div>
      <ChatInput />
    </div>
  );
}