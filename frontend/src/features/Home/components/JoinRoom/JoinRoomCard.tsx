import "./JoinRoomCard.css";

type JoinRoomCardProps = {
  roomCode: string;
  onRoomCodeChange: (value: string) => void;
  onJoin?: () => void;
  onCancel?: () => void;
};

export default function JoinRoomCard({
  roomCode,
  onRoomCodeChange,
  onJoin,
  onCancel,
}: JoinRoomCardProps) {
  return (
    <div className="join-room-card__backdrop" onClick={onCancel}>
      <div className="join-room-card" onClick={(e) => e.stopPropagation()}>
        <div className="join-room-card__header">
          <h1 className="join-room-card__title">Join Room</h1>

          <p className="join-room-card__description">
            Enter a room code to join an existing study session.
          </p>
        </div>

        <input
          className="join-room-card__input"
          type="text"
          placeholder="Enter room code"
          value={roomCode}
          onChange={(e) => onRoomCodeChange(e.target.value)}
        />

        <div className="join-room-card__footer">
          <button className="join-room-card__cancel" onClick={onCancel}>
            Cancel
          </button>

          <button className="join-room-card__join" onClick={onJoin}>
            Join
          </button>
        </div>
      </div>
    </div>
  );
}