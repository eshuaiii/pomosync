import { Fragment, useEffect, useRef } from "react";
import "./ChatBox.css";
import ChatHeader from "./components/ChatHeader";
import ChatMessage from "./components/ChatMessage";
import ChatInput from "./components/ChatInput";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { setChatMinimized } from "./services/chatSlice";
import { useChatSync } from "./hooks/useChatSync";
import Skeleton from "@/shared/components/skeleton/Skeleton";

function formatDayLabel(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString([], {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export default function ChatBox() {
  const roomId = useAppSelector((state) => state.studyRoom.roomId);

  const messages = useAppSelector(
    (state) => state.chat.messages
  );

  const loadStatus = useAppSelector((state) => state.chat.loadStatus);

  const currentUserId = useAppSelector(
    (state) => state.auth.userProfile?._id ?? null
  );

  const dispatch = useAppDispatch();
  const isMinimized = useAppSelector((state) => state.chat.isMinimized);

  useChatSync(roomId ?? undefined);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isMinimized) {
      messagesEndRef.current?.scrollIntoView({
        behavior: "smooth",
      });
    }
  }, [messages, isMinimized]);

  if (isMinimized) {
    return null;
  }

  return (
      <div className="chat-box">
        <ChatHeader onClose={() => dispatch(setChatMinimized(true))} />

        <>
            <div className="chat-box__messages">
              {loadStatus === "loading" && messages.length === 0 && (
                <div className="chat-box__skeletons">
                  {[0, 1, 2].map((i) => (
                    <div className="chat-box__skeleton-row" key={i}>
                      <Skeleton width="30px" height="30px" circle />
                      <div className="chat-box__skeleton-lines">
                        <Skeleton width="35%" height="0.7rem" />
                        <Skeleton width="70%" height="0.9rem" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {loadStatus !== "loading" && messages.length === 0 && (
                <p className="chat-box__empty">
                  No messages yet — say hi to your room!
                </p>
              )}
              {messages.map((message, i) => {
                const newDay =
                  i === 0 ||
                  new Date(message.createdAt).toDateString() !==
                    new Date(messages[i - 1].createdAt).toDateString();
                return (
                  <Fragment key={message.messageId}>
                    {newDay && (
                      <div className="chat-box__day-divider">
                        {formatDayLabel(message.createdAt)}
                      </div>
                    )}
                    <ChatMessage
                      message={message}
                      isOwn={message.user.userId === currentUserId}
                    />
                  </Fragment>
                );
              })}

              <div ref={messagesEndRef} />
            </div>

            <ChatInput />
          </>
      </div>
  );
}