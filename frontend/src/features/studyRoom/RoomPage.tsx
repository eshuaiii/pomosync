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

export default function RoomPage() {
  const { roomId } = useParams();
  console.log(`RoomPage: roomId = ${roomId}`);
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
      await leaveRoom(roomId);
      navigate("/");
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <>
      <Button onClick={() => navigate("/")}>Leave Session</Button>
      <div
        style={{
          position: "fixed",
          top: "1rem",
          right: "1rem",
          display: "flex",
          alignItems: "center",
          gap: "0.75rem",
        }}
      >
        <Button
          onClick={() => setSettingsOpen(true)}
          variant="tertiary"
          aria-label="Room settings"
        >
          <SettingsIcon fontSize="small" />
        </Button>
        <Button
          onClick={() => {
            dispatch(logoutUser());
            navigate("/");
          }}
          variant="tertiary"
        >
          Logout
        </Button>
        <Button onClick={() => setShareRoomCard(true)}>Share Room</Button>
      </div>
      <CallSidebar />
      <PomoTimer />
      {roomId && <SpotifyPlayer roomId={roomId} />}
      <TaskBoard />
      <ChatBox />
      {shareRoomCard && (
        <ShareRoomCard
          roomCode={roomCode}
          onDone={() => setShareRoomCard(false)}
        />
      )}
      {settingsOpen && <RoomSettings onClose={() => setSettingsOpen(false)} />}
    </>
  );
}
