import { useState, useEffect } from "react";
import { listRooms } from "@/features/studyRoom/services/studyRoomApi";
import { useNavigate } from "react-router";
import type { RoomDetails } from "@/types/Room";
import "./AllRoomsList.css"
import Button from "@/shared/components/buttons/Button";

export default function AllRoomsList() {
  const [focusRooms, setFocusRooms] = useState<RoomDetails[]>([]);

  const navigate = useNavigate();

  useEffect(() => {
    const fetchRooms = async () => {
      const rooms = await listRooms();
      setFocusRooms(rooms);
    };

    fetchRooms();
  }, []);

  return (
    <div className="all-rooms">
      <h2 className="all-rooms__title">All Rooms</h2>
      <ul className="room-items">
        {focusRooms.map((focusRoom) => (
          <li className="room-item" key={focusRoom._id}>
            <span>{focusRoom.name}</span>
            <Button onClick={() => {
                if (!focusRoom._id) return;
                navigate(`/room/${focusRoom._id}`)
            }}>Join</Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
