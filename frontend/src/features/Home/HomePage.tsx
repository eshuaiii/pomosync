import { useState } from "react";
import { useNavigate } from "react-router";
import CreateRoomCard from "./components/CreateRoom/CreateRoomCard";
import { useAppDispatch } from "@/app/store/hooks";
import {
  createStudyRoom,
  joinStudyRoom,
} from "@/features/StudyRoom/stores/studyRoomSlice";
import Button from "@/shared/components/buttons/Button";
import JoinRoomCard from "./components/JoinRoom/JoinRoomCard";

export default function HomePage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [showCreateRoomCard, setShowCreateRoomCard] = useState(false);
  const [showJoinRoomCard, setShowJoinRoomCard] = useState(false);

  // NOTE: right now join/create gets a code, sends it to the API, directs to the room page, which will then update Redux and populate the room.
  const handleJoin = async () => {
    if (!code.trim()) return;

    const room = await dispatch(joinStudyRoom(code)).unwrap(); // unwrap allows us to handle errors
    console.log(room);
    navigate(`/room/${room._id}`);
  };

  const handleCreate = async () => {
    const room = await dispatch(createStudyRoom()).unwrap();
    navigate(`/room/${room._id}`);
  };

  return (
    <div>
      <Button onClick={() => setShowJoinRoomCard(true)}>Join Room</Button>
      <Button onClick={() => setShowCreateRoomCard(true)}>Create Room</Button>
      {showCreateRoomCard && (
        <CreateRoomCard
          onCreate={handleCreate}
          onCancel={() => setShowCreateRoomCard(false)}
        />
      )}
      {showJoinRoomCard && (
        <JoinRoomCard
          roomCode={code}
          onRoomCodeChange={setCode}
          onJoin={handleJoin}
          onCancel={() => setShowJoinRoomCard(false)}
        />
      )}
    </div>
  );
}
