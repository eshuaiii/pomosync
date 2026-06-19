import { CallSidebar } from "../CallSidebar/CallSidebar";
import PomoTimer from "../PomoTimer/PomoTimer";
import TaskBoard from "../TaskBoard/TaskBoard";

export default function RoomPage() {
  return (
    <>
      <CallSidebar />
      <PomoTimer />
      <TaskBoard />
    </>
  );
}
