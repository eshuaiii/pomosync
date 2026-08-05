import { useState, useEffect } from "react";
import { listRooms } from "@/features/studyRoom/services/studyRoomApi";
import { useNavigate } from "react-router";
import type { RoomDetails } from "@/types/Room";
import "./AllRoomsList.css"
import Button from "@/shared/components/buttons/Button";
import Skeleton from "@/shared/components/skeleton/Skeleton";

type LoadStatus = "loading" | "error" | "idle";

export default function AllRoomsList() {
  const [focusRooms, setFocusRooms] = useState<RoomDetails[]>([]);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [reloadKey, setReloadKey] = useState(0);

  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const rooms = await listRooms();
        if (cancelled) return;
        setFocusRooms(rooms);
        setStatus("idle");
      } catch {
        if (!cancelled) setStatus("error");
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const retry = () => {
    setStatus("loading");
    setReloadKey((key) => key + 1);
  };

  return (
    <div className="all-rooms">
      <h2 className="all-rooms__title">All Rooms</h2>

      {status === "loading" && (
        <ul className="room-items">
          {[0, 1, 2].map((i) => (
            <li className="room-item" key={i}>
              <Skeleton width="40%" height="1rem" />
              <Skeleton width="4.5rem" height="2rem" />
            </li>
          ))}
        </ul>
      )}

      {status === "error" && (
        <div className="all-rooms__status" role="alert">
          <p>Couldn't load your rooms.</p>
          <Button variant="secondary" onClick={retry}>
            Retry
          </Button>
        </div>
      )}

      {status === "idle" && focusRooms.length === 0 && (
        <p className="all-rooms__status">
          No rooms yet — create one to get started!
        </p>
      )}

      {status === "idle" && focusRooms.length > 0 && (
        <ul className="room-items">
          {focusRooms.map((focusRoom) => (
            <li className="room-item" key={focusRoom._id}>
              <span>{focusRoom.name}</span>
              <span
                className={`room-item__status ${
                  focusRoom.isActive ? "room-item__status--active" : ""
                }`}
              >
                {focusRoom.isActive
                  ? `Active · ${focusRoom.activeParticipants ?? 0} in room`
                  : "Inactive"}
              </span>
              <Button onClick={() => {
                  if (!focusRoom._id) return;
                  navigate(`/room/${focusRoom._id}`)
              }}>Join</Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
