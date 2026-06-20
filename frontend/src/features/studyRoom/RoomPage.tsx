import SpotifyPlayer from "../SpotifyPlayer/SpotifyPlayer";
import { CallSidebar } from "../CallSidebar/CallSidebar";
import PomoTimer from "../PomoTimer/PomoTimer";
import TaskBoard from "../TaskBoard/TaskBoard";
import { useStudyRoomSync } from "./hooks/useStudyRoomSync";

export default function RoomPage() {
  useStudyRoomSync();
  return (
    <>
      <CallSidebar />
      <PomoTimer />
      <SpotifyPlayer />
      <TaskBoard />
    </>
  );
}
