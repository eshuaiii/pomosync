import "./CreateRoomCard.css";

type CreateRoomCardProps = {
  onCreate?: () => void;
  onCancel?: () => void;
};

export default function CreateRoomCard() {
  return (
    <div className="create-room-card">
      <div className="create-room-card__header">
        <h1 className="create-room-card__title">Create Room</h1>

        <p className="create-room-card__description">
          Create a new study room where you can invite friends to collaborate.
        </p>
      </div>

      <div className="create-room-card__footer">
        <button
          className="create-room-card__cancel"
          onClick={() => {}}
        >
          Cancel
        </button>

        <button
          className="create-room-card__create"
          onClick={() => {}}
        >
          Create
        </button>
      </div>
    </div>
  );
}