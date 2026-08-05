import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import CreateRoomCard from "../CreateRoom/CreateRoomCard";
import JoinRoomCard from "../JoinRoom/JoinRoomCard";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import {
  createStudyRoom,
  joinStudyRoom,
  fetchRooms,
} from "@/features/studyRoom/stores/studyRoomSlice";
import {
  thunkErrorCode,
  thunkErrorMessage,
} from "@/app/store/createAppThunk";
import Button from "@/shared/components/buttons/Button";
import "./WelcomePanel.css";

export default function WelcomePanel() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const previousRoom = useAppSelector((state) => state.studyRoom.previousRoom);

  const [code, setCode] = useState("");
  const [roomName, setRoomName] = useState("");
  const [showCreateRoomCard, setShowCreateRoomCard] = useState(false);
  const [showJoinRoomCard, setShowJoinRoomCard] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joinPending, setJoinPending] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createPending, setCreatePending] = useState(false);

  useEffect(() => {
    dispatch(fetchRooms());
  }, [dispatch]);

  const handleRejoin = () => {
    if (previousRoom) {
      navigate(`/room/${previousRoom._id}`);
    }
  };

  const handleJoin = async () => {
    if (!code.trim() || joinPending) return;

    setJoinPending(true);
    setJoinError(null);
    try {
      const room = await dispatch(joinStudyRoom(code)).unwrap();
      navigate(`/room/${room._id}`);
    } catch (err) {
      setJoinError(
        thunkErrorCode(err) === "ROOM_NOT_FOUND"
          ? "Room not found — double-check the code."
          : thunkErrorMessage(err)
      );
    } finally {
      setJoinPending(false);
    }
  };

  const handleCreate = async () => {
    if (createPending) return;

    setCreatePending(true);
    setCreateError(null);
    try {
      const room = await dispatch(
        createStudyRoom(roomName.trim() || undefined)
      ).unwrap();
      navigate(`/room/${room._id}`);
    } catch (err) {
      setCreateError(thunkErrorMessage(err));
    } finally {
      setCreatePending(false);
    }
  };

  const closeJoinCard = () => {
    setShowJoinRoomCard(false);
    setJoinError(null);
  };

  const closeCreateCard = () => {
    setShowCreateRoomCard(false);
    setCreateError(null);
    setRoomName("");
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
      </div>
      {showCreateRoomCard && (
        <CreateRoomCard
          roomName={roomName}
          onRoomNameChange={setRoomName}
          onCreate={handleCreate}
          onCancel={closeCreateCard}
          pending={createPending}
          error={createError}
        />
      )}
      {showJoinRoomCard && (
        <JoinRoomCard
          roomCode={code}
          onRoomCodeChange={setCode}
          onJoin={handleJoin}
          onCancel={closeJoinCard}
          pending={joinPending}
          error={joinError}
        />
      )}
    </>
  );
}
