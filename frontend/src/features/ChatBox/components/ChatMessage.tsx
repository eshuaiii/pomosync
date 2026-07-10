import "./ChatMessage.css";
import testAvatar from "@/assets/test.png";

interface ChatMessageProps {
    isOwner?: boolean; // prolly remove
}


export default function ChatMessage({isOwner = true} : ChatMessageProps) {
  return (
    <div className={`message`}>
      <img
        className="message__avatar"
        src={testAvatar}
        alt=""
      />

      <div className="message__content">
        <div className="message__header">
          <span className="message__author">Leo Shang</span>

          <span className="message__time">
            6/1/2026 • 8:45 PM
          </span>
        </div>

        <p className="message__text">
          Today I wanted to eat a croissant. So I went to a place
          that sells a croissant and then I bought the croissant. I
          went back home and ate my croissant.
        </p>
      </div>
    </div>
  );
}