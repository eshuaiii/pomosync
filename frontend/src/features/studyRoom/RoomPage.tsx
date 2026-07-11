import SpotifyPlayer from "../SpotifyPlayer/SpotifyPlayer";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { Navigate, useParams } from "react-router";
import { CallSidebar } from "../CallSidebar/CallSidebar";
import PomoTimer from "../PomoTimer/PomoTimer";
import TaskBoard from "../TaskBoard/TaskBoard";
import ChatBox from "@/features/ChatBox/ChatBox";
import { useStudyRoomSync } from "./hooks/useStudyRoomSync";
import { logoutUser } from "../Auth/services/authSlice";
import Button from "@/shared/components/buttons/Button";
import { useNavigate } from "react-router";

export default function RoomPage() {
  const { roomId } = useParams();
  const dispatch = useAppDispatch();
  const { roomCode } = useAppSelector((state) => state.studyRoom);
  const navigate = useNavigate();

  // Hooks must run before any conditional return
  useStudyRoomSync(roomId);

  if (!roomId) {
    return <Navigate to="/" />;
  }

  return (
    <>
      <div
        style={{
          position: "fixed",
          top: "1rem",
          right: "1rem",
          display: "flex",
          alignItems: "center",
          gap: "0.75rem",
          zIndex: 100,
        }}
      >
        <Button onClick={() => {
          dispatch(logoutUser());
          navigate("/");
        }} variant="tertiary">Logout</Button>
      </div>
      <Button variant="tertiary">Test</Button>
      <p>{roomCode}</p>
      <CallSidebar />
      <PomoTimer />
      <SpotifyPlayer />
      <TaskBoard />
      <ChatBox />
    </>
  );
}
