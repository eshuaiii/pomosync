import { useState } from "react";
import { useNavigate } from "react-router";

import { useAppDispatch } from "@/app/store/hooks";
import {
  createStudyRoom,
  joinStudyRoom,
} from "@/features/StudyRoom/stores/studyRoomSlice";
import Button from "@/shared/components/buttons/Button";

export default function HomePage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [code, setCode] = useState("");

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
      <input
        type="text"
        placeholder="Enter room code"
        value={code}
        onChange={(e) => setCode(e.target.value)}
      />
      <Button onClick={handleJoin}>Join Room</Button>
      <Button onClick={handleCreate}>Create Room</Button>
    </div>
  );
}
