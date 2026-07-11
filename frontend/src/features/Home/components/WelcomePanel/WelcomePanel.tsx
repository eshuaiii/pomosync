import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import CreateRoomCard from "../CreateRoom/CreateRoomCard";
import JoinRoomCard from "../JoinRoom/JoinRoomCard";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import {
  createStudyRoom,
  joinStudyRoom,
  fetchRooms,
} from "@/features/StudyRoom/stores/studyRoomSlice";
import Button from "@/shared/components/buttons/Button";
import "./WelcomePanel.css";

export default function WelcomePanel() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const previousRoom = useAppSelector((state) => state.studyRoom.previousRoom);

  const [code, setCode] = useState("");
  const [showCreateRoomCard, setShowCreateRoomCard] = useState(false);
  const [showJoinRoomCard, setShowJoinRoomCard] = useState(false);

  useEffect(() => {
    dispatch(fetchRooms());
  }, [dispatch]);

  const handleRejoin = () => {
    if (previousRoom) {
      navigate(`/room/${previousRoom._id}`);
    }
  };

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
    <>
      <div className="welcome-panel">
        <div>
          <h1 className="welcome-panel__title">Welcome Back!</h1>
          <h2 className="welcome-panel__sub-title">Ready to Focus?</h2>
        </div>
        <div className="welcome-panel__room-options">
          <div className="rejoin-card">
            <div className="rejoin-card__text">
              <p className="rejoin-card__description">
                Rejoin your previous room
              </p>
              <h3 className="rejoin-card__room-name">
                {previousRoom ? previousRoom.name : "No previous room"}
              </h3>
            </div>
            <Button onClick={handleRejoin} disabled={!previousRoom}>
              Join
            </Button>
          </div>
          <div className="new-room">
            <div className="new-room__action">
              <span>Join a New Room</span>
              <Button onClick={() => setShowJoinRoomCard(true)}>
                Join Room
              </Button>
            </div>
            <div className="new-room__divider" />
            <div className="new-room__action">
              <span>Create a New Room</span>
              <Button onClick={() => setShowCreateRoomCard(true)}>
                Create Room
              </Button>
            </div>
          </div>
        </div>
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
    </>
  );
}
