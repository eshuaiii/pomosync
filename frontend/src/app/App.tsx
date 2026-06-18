import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import RoomPage from "@/features/studyRoom/RoomPage";
import TempCallSidebar from "@/features/CallSidebar/TempCallSidebar";
function App() {

  return (
    <>
    <TempCallSidebar />
    <RoomPage />
    </>
  );
}

export default App;