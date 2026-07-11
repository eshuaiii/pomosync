import "./CreateRoomCard.css";

type CreateRoomCardProps = {
  onCreate?: () => void;
  onCancel?: () => void;
};

export default function CreateRoomCard({
  onCreate,
  onCancel,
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

        <div className="create-room-card__footer">
          <button className="create-room-card__cancel" onClick={onCancel}>
            Cancel
          </button>

          <button className="create-room-card__create" onClick={onCreate}>
            Create
          </button>
        </div>
      </div>
    </div>
  );
}
