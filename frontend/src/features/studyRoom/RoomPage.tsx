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
import { logoutUser } from "../Auth/services/authSlice";
import Button from "@/shared/components/buttons/Button";
import SettingsIcon from "@mui/icons-material/Settings";
import { useNavigate } from "react-router";
import { useState } from "react";
import { leaveRoom } from "./services/studyRoomApi";
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import IconButton from "@/shared/components/buttons/IconButton";
import "./RoomPage.css"
import { AudioRoomProvider } from "../CallSidebar/services/AudioRoomContext";

export default function RoomPage() {
  const { roomId } = useParams();
  const dispatch = useAppDispatch();
  const { roomCode } = useAppSelector((state) => state.studyRoom);
  const navigate = useNavigate();
  const [shareRoomCard, setShareRoomCard] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const roomName = useAppSelector((state) => state.studyRoom.roomName);

  // Hooks must run before any conditional return
  useStudyRoomSync(roomId);

  if (!roomId) {
    return <Navigate to="/" />;
  }

  const handleLeaveRoom = async () => {
    // Add to slice later
    if (!roomId) return;

    try {
      // await leaveRoom(roomId);
      navigate("/")
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="room-page">

      <div className="room-page__header">
        <div className="room-page__header-left">
          <IconButton className="leave-button" onClick={handleLeaveRoom}>
            <ExitToAppIcon className="flip-icon" />
          </IconButton>
          <h1 className="room-page__room-name">
            {roomName}
          </h1>
        </div>

        <div className="room-page__header-right">
          <IconButton
            onClick={() => setSettingsOpen(true)}
            variant="tertiary"
            aria-label="Room settings"
          >
            <SettingsIcon />
          </IconButton>

          <Button
            variant="tertiary"
            onClick={() => {
              dispatch(logoutUser());
              navigate("/");
            }}
          >
            Logout
          </Button>

          <Button onClick={() => setShareRoomCard(true)}>
            Share Room
          </Button>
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
          </aside>
        </main>
      </AudioRoomProvider>
      {/* Will be absolutely positioned later */}
      {/* <SpotifyPlayer /> */}

      {shareRoomCard && (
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
