import Button from "@/shared/components/buttons/Button";
import Input from "@/shared/components/input/Input";
import "./CreateRoomCard.css";

type CreateRoomCardProps = {
  roomName: string;
  onRoomNameChange: (value: string) => void;
  onCreate?: () => void;
  onCancel?: () => void;
  pending?: boolean;
  error?: string | null;
};

export default function CreateRoomCard({
  roomName,
  onRoomNameChange,
  onCreate,
  onCancel,
  pending = false,
  error = null,
}: CreateRoomCardProps) {
  return (
    <div className="create-room-card__backdrop" onClick={onCancel}>
      <div className="create-room-card" onClick={(e) => e.stopPropagation()}>
        <div className="create-room-card__header">
          <h1 className="create-room-card__title">Create Room</h1>

          <p className="create-room-card__description">
            Create a new study room where you can invite friends to collaborate.
          </p>
        </div>

        <Input
          type="text"
          placeholder="Room name (optional)"
          value={roomName}
          onChange={(e) => onRoomNameChange(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onCreate?.()}
        />

        {error && (
          <p className="create-room-card__error" role="alert">
            {error}
          </p>
        )}

        <div className="create-room-card__footer">
          <Button variant="tertiary" onClick={onCancel} disabled={pending}>
            Cancel
          </Button>

          <Button onClick={onCreate} disabled={pending}>
            {pending ? "Creating..." : "Create"}
          </Button>
        </div>
      </div>
    </div>
  );
}
