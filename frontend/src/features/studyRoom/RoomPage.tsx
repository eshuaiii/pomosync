import SpotifyPlayer from "../SpotifyPlayer/SpotifyPlayer";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { Navigate, useParams } from "react-router";
import { CallSidebar } from "../CallSidebar/CallSidebar";
import PomoTimer from "../PomoTimer/PomoTimer";
import TaskBoard from "../TaskBoard/TaskBoard";
import ChatBox from "@/features/ChatBox/ChatBox";
import ShareRoomCard from "./components/ShareRoom/ShareRoomCard";
import RoomSettings from "./components/RoomSettings/RoomSettings";
import { useStudyRoomSync } from "./hooks/useStudyRoomSync";
import Button from "@/shared/components/buttons/Button";
import SettingsIcon from "@mui/icons-material/Settings";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutlineOutlined";
import { useNavigate } from "react-router";
import { useState } from "react";
import ExitToAppIcon from "@mui/icons-material/ExitToApp";
import IconButton from "@/shared/components/buttons/IconButton";
import AvatarMenu from "@/shared/components/AvatarMenu/AvatarMenu";
import "./RoomPage.css";
import { AudioRoomProvider } from "../CallSidebar/services/AudioRoomContext";
import { leaveRoom } from "./services/studyRoomApi";
import { setChatMinimized } from "@/features/ChatBox/services/chatSlice";

export default function RoomPage() {
  const { roomId } = useParams();
  const { roomCode, connectionStatus } = useAppSelector(
    (state) => state.studyRoom
  );
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { isMinimized: chatMinimized, unreadCount } = useAppSelector(
    (state) => state.chat
  );
  const [shareRoomCard, setShareRoomCard] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const roomName = useAppSelector((state) => state.studyRoom.roomName);

  // Hooks must run before any conditional return
  useStudyRoomSync(roomId);

  if (!roomId) {
    return <Navigate to="/" />;
  }

  const handleLeaveRoom = async () => {
    try {
      await leaveRoom(roomId);
    } catch (error) {
      console.error(error);
    } finally {
      navigate("/");
    }
  };

  return (
    <div className="room-page">
      {connectionStatus === "disconnected" && (
        <div className="room-page__reconnecting" role="status">
          Reconnecting…
        </div>
      )}

      <div className="room-page__header">
        <div className="room-page__header-left">
          <IconButton className="leave-button" onClick={handleLeaveRoom}>
            <ExitToAppIcon className="flip-icon" />
          </IconButton>
          <h1 className="room-page__room-name">
            {roomName}
          </h1>
          <Button onClick={() => setShareRoomCard(true)}>
            Share Room
          </Button>
        </div>

        <div className="room-page__header-right">
          <IconButton
            onClick={() => dispatch(setChatMinimized(!chatMinimized))}
            variant="tertiary"
            aria-label={chatMinimized ? "Expand chat" : "Minimize chat"}
            className="room-page__chat-toggle"
          >
            <ChatBubbleOutlineIcon />
            {unreadCount > 0 && (
              <span className="room-page__chat-badge">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </IconButton>
          <IconButton
            onClick={() => setSettingsOpen(true)}
            variant="tertiary"
            aria-label="Room settings"
          >
            <SettingsIcon />
          </IconButton>

          <AvatarMenu />
        </div>

      </div>

      <AudioRoomProvider>
      <main className="room-layout">
          <aside className="room-sidebar">
          <CallSidebar />
          </aside>

        <section className="room-center">
          <PomoTimer />
          <TaskBoard />
        </section>

        <aside className="room-right">
          <ChatBox />
          <SpotifyPlayer roomId={roomId} />
        </aside>
      </main>
      </AudioRoomProvider>

      {shareRoomCard && roomCode && (
        <ShareRoomCard
          roomCode={roomCode ? roomCode : "Error finding Room Code"}
          onDone={() => setShareRoomCard(false)}
        />
      )}

      {settingsOpen && (
        <RoomSettings onClose={() => setSettingsOpen(false)} />
      )}
    </div>
  );
}
