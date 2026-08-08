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
import SettingsIcon from "@mui/icons-material/Settings";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutlineOutlined";
import LibraryMusicIcon from "@mui/icons-material/LibraryMusic";
import { useNavigate } from "react-router";
import { useEffect, useState } from "react";
import ExitToAppIcon from "@mui/icons-material/ExitToApp";
import IconButton from "@/shared/components/buttons/IconButton";
import Button from "@/shared/components/buttons/Button";
import Tooltip from "@mui/material/Tooltip";
import AvatarMenu from "@/shared/components/AvatarMenu/AvatarMenu";
import "./RoomPage.css";
import { AudioRoomProvider } from "../CallSidebar/services/AudioRoomContext";
import { JoinCallButton } from "../CallSidebar/components/JoinCallButton";
import { leaveStudyRoom } from "./stores/studyRoomSlice";
import { thunkErrorCode } from "@/app/store/createAppThunk";
import { showToast } from "@/app/store/toastSlice";
import { setChatMinimized } from "@/features/ChatBox/services/chatSlice";
import { setFocusMode as setFocusModeAction } from "@/features/PomoTimer/services/PomoTimerSlice";
import { setMusicPanelOpen } from "@/features/SpotifyPlayer/services/musicSlice";
import TomatoThrowLayer from "../TomatoThrow/TomatoThrowLayer";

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
  const musicOpen = useAppSelector((state) => state.music.isPanelOpen);
  const [shareRoomCard, setShareRoomCard] = useState(false);
  const [showReconnecting, setShowReconnecting] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const roomName = useAppSelector((state) => state.studyRoom.roomName);
 const focusMode = useAppSelector((state) => state.pomoTimer.focusMode);
 const setFocusMode = (value: boolean) => dispatch(setFocusModeAction(value));
  // Hooks must run before any conditional return
  useStudyRoomSync(roomId);

  useEffect(() => {
    const disconnected = connectionStatus === "disconnected";
    const id = window.setTimeout(
      () => setShowReconnecting(disconnected),
      disconnected ? 1500 : 0
    );
    return () => window.clearTimeout(id);
  }, [connectionStatus]);

  if (!roomId) {
    return <Navigate to="/" />;
  }

  const handleLeaveRoom = async () => {
    try {
      await dispatch(leaveStudyRoom()).unwrap();
      navigate("/");
    } catch (error) {
      if (thunkErrorCode(error) === "TRANSFER_HOST_FIRST") {
        dispatch(
          showToast(
            "You're the host. Make another participant host before leaving, or end the room in settings."
          )
        );
      } else {
        navigate("/");
      }
    }
  };

  return (
    <div className="room-page">
      {showReconnecting && (
        <div className="room-page__reconnecting" role="status">
          Reconnecting…
        </div>
      )}
      <TomatoThrowLayer />
      <AudioRoomProvider>
      <div className="room-page__header">
        <div className="room-page__header-left">
          <Tooltip title="Leave room">
            <IconButton className="leave-button" onClick={handleLeaveRoom}>
              <ExitToAppIcon className="flip-icon" />
            </IconButton>
          </Tooltip>
          <h1 className="room-page__room-name">
            {roomName}
          </h1>
          <Button onClick={() => setShareRoomCard(true)}>
            Share Room
          </Button>
        </div>

        <div className="room-page__header-right">
          <JoinCallButton />
          <Tooltip title={musicOpen ? "Close music" : "Open music"}>
            <IconButton
              onClick={() => dispatch(setMusicPanelOpen(!musicOpen))}
              variant="tertiary"
              aria-label={musicOpen ? "Close music panel" : "Open music panel"}
            >
              <LibraryMusicIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title={chatMinimized ? "Open chat" : "Close chat"}>
            <IconButton
              onClick={() => dispatch(setChatMinimized(!chatMinimized))}
              variant="tertiary"
              aria-label={chatMinimized ? "Open chat" : "Close chat"}
              className="room-page__chat-toggle"
            >
              <ChatBubbleOutlineIcon />
              {unreadCount > 0 && (
                <span className="room-page__chat-badge">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </IconButton>
          </Tooltip>
          <Tooltip title="Room settings">
            <IconButton
              onClick={() => setSettingsOpen(true)}
              variant="tertiary"
              aria-label="Room settings"
            >
              <SettingsIcon />
            </IconButton>
          </Tooltip>

          <AvatarMenu />
        </div>

      </div>

      <main className="room-layout">
          <aside className="room-sidebar">
          <CallSidebar />
          </aside>

        <section className="room-center">
          <PomoTimer focusMode={focusMode} setFocusMode={setFocusMode}/>
          <TaskBoard />
        </section>

        <aside className="room-right">
          <ChatBox />
          <SpotifyPlayer roomId={roomId} variant={focusMode ? "docked" : "floating"} isFocusMode={focusMode}/>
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
