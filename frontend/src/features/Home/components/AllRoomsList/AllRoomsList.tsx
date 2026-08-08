import { useNavigate } from "react-router";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { fetchRooms } from "@/features/studyRoom/stores/studyRoomSlice";
import "./AllRoomsList.css"
import Button from "@/shared/components/buttons/Button";
import Skeleton from "@/shared/components/skeleton/Skeleton";

export default function AllRoomsList() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const focusRooms = useAppSelector((state) => state.studyRoom.rooms);
  const status = useAppSelector((state) => state.studyRoom.roomsStatus);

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
          <Button variant="secondary" onClick={() => dispatch(fetchRooms())}>
            Retry
          </Button>
        </div>
      )}

      {status === "idle" && focusRooms.length === 0 && (
        <p className="all-rooms__status">
          No rooms yet. Create one to get started!
        </p>
      )}

      {status === "idle" && focusRooms.length > 0 && (
        <ul className="room-items">
          {focusRooms.map((focusRoom) => (
            <li className="room-item" key={focusRoom._id}>
              <span>{focusRoom.name}</span>
              <span
                className={`room-item__status ${
                  (focusRoom.activeParticipants ?? 0) > 0
                    ? "room-item__status--active"
                    : ""
                }`}
              >
                {(focusRoom.activeParticipants ?? 0) > 0
                  ? `Active · ${focusRoom.activeParticipants} in room`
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
