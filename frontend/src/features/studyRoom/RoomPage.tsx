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
import ProfileMenu from "@/features/Auth/components/ProfileMenu/ProfileMenu";
import Button from "@/shared/components/buttons/Button";
import SettingsIcon from "@mui/icons-material/Settings";
import { useNavigate } from "react-router";
import { useState } from "react";
import { leaveRoom } from "./services/studyRoomApi";
import IconButton from "@/shared/components/buttons/IconButton";
import "./RoomPage.css"

export default function RoomPage() {
  const { roomId } = useParams();
  const dispatch = useAppDispatch();
  const { roomCode } = useAppSelector((state) => state.studyRoom);
  const navigate = useNavigate();
  const [shareRoomCard, setShareRoomCard] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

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

      <div className="room-page__actions">
        <div className="room-page__actions-left">
          <Button className="leave-button" onClick={handleLeaveRoom}>
            Leave Session
          </Button>
        </div>

        <div className="room-page__actions-right">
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

          <ProfileMenu />
        </div>

      </div>

      <main className="room-layout">
        {/* <aside className="room-sidebar">
          <CallSidebar />
        </aside> */}

        <section className="room-center">
          <PomoTimer />
          <TaskBoard />
        </section>

        <aside className="room-right">
          <ChatBox />
        </aside>
      </main>

      {/* Will be absolutely positioned later */}
      {/* <SpotifyPlayer /> */}

      {shareRoomCard && roomCode && (
        <ShareRoomCard
          roomCode={roomCode}
          onDone={() => setShareRoomCard(false)}
        />
      )}

      {settingsOpen && (
        <RoomSettings onClose={() => setSettingsOpen(false)} />
      )}
    </div>
  );
}
