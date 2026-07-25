import { useEffect, useRef, useState } from "react";
import Draggable from "react-draggable";
import "./ChatBox.css";
import ChatHeader from "./components/ChatHeader";
import ChatMessage from "./components/ChatMessage";
import ChatInput from "./components/ChatInput";
import { useAppSelector } from "@/app/store/hooks";
import { useChatSync } from "./hooks/useChatSync";

export default function ChatBox() {

  const dragRef = useRef<HTMLDivElement>(null);
  const roomId = useAppSelector((state) => state.studyRoom.roomId);

  const messages = useAppSelector(
    (state) => state.chat.messages
  );

  const currentUserId = useAppSelector(
    (state) => state.auth.userProfile?._id ?? null
  );

  const [isMinimized, setIsMinimized] = useState(false);

  useChatSync(roomId ?? undefined);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const bounds = {
    top: -70,
    left: -(window.innerWidth - 400),
    right: 0,
    bottom: window.innerHeight - 600,
  };

  useEffect(() => {
    if (!isMinimized) {
      messagesEndRef.current?.scrollIntoView({
        behavior: "smooth",
      });
    }
  }, [messages, isMinimized]);

  return (
    <Draggable
      nodeRef={dragRef}
      handle=".chat-header"
      cancel="button"
      bounds={bounds}
    >
      <div
        ref={dragRef}
        className={`chat-box${isMinimized
          ? " chat-box--minimized"
          : ""
          }`}
      >
        <ChatHeader
          isMinimized={isMinimized}
          onToggleMinimize={() =>
            setIsMinimized((prev) => !prev)
          }
        />

        {!isMinimized && (
          <>
            <div className="chat-box__messages">
              {messages.map((message) => (
                <ChatMessage
                  key={message.messageId}
                  message={message}
                  isOwn={
                    message.user.userId === currentUserId
                  }
                />
              ))}

              <div ref={messagesEndRef} />
            </div>

            <ChatInput />
          </>
        )}
      </div>
    </Draggable>
  );
}