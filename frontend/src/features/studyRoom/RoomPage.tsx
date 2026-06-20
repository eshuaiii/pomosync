import SpotifyPlayer from "../SpotifyPlayer/SpotifyPlayer";
import { useAppDispatch } from "@/app/store/hooks";
import { CallSidebar } from "../CallSidebar/CallSidebar";
import PomoTimer from "../PomoTimer/PomoTimer";
import TaskBoard from "../TaskBoard/TaskBoard";
import { useStudyRoomSync } from "./hooks/useStudyRoomSync";
import { logoutUser } from "../Auth/services/AuthSlice";

export default function RoomPage() {
  useStudyRoomSync();
  const dispatch = useAppDispatch();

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
        <button onClick={() => dispatch(logoutUser())}>Logout</button>
      </div>
      <CallSidebar />
      <PomoTimer />
      <SpotifyPlayer />
      <TaskBoard />
    </>
  );
}
