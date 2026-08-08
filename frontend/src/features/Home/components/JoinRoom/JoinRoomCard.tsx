import Input from "@/shared/components/input/Input";
import "./JoinRoomCard.css";
import Button from "@/shared/components/buttons/Button";

type JoinRoomCardProps = {
  roomCode: string;
  onRoomCodeChange: (value: string) => void;
  onJoin?: () => void;
  onCancel?: () => void;
  pending?: boolean;
  error?: string | null;
};

export default function JoinRoomCard({
  roomCode,
  onRoomCodeChange,
  onJoin,
  onCancel,
  pending = false,
  error = null,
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

        <Input
          type="text"
          placeholder="Enter room code"
          value={roomCode}
          onChange={(e) => onRoomCodeChange(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onJoin?.()}
        />

        {error && (
          <p className="join-room-card__error" role="alert">
            {error}
          </p>
        )}

        <div className="join-room-card__footer">
          <Button variant="tertiary" onClick={onCancel} disabled={pending}>
            Cancel
          </Button>

          <Button onClick={onJoin} disabled={pending || !roomCode.trim()}>
            {pending ? "Joining..." : "Join"}
          </Button>
        </div>
      </div>
    </div>
  );
}
