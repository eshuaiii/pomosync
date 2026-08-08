import { useState, type DragEvent } from "react";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import {
  removeFromQueue,
  reorderQueue,
  type Track,
} from "../services/musicSlice";
import SongCard from "./SongCard";

interface Props {
  roomId: string;
}

type DropEdge = "before" | "after";

/**
 * Queue component
 */
export default function SpotifyQueue({ roomId }: Props) {
  const dispatch = useAppDispatch();
  const queue = useAppSelector((state) => state.music.queue);
  const currentTrack = useAppSelector((state) => state.music.currentTrack);
  const participants = useAppSelector((state) => state.studyRoom.participants);
  const memberDirectory = useAppSelector(
    (state) => state.studyRoom.memberDirectory
  );

  // NOTE: we keep a local items state so that we can first show the user's change while requesting the server to update the queue.
  const [items, setItems] = useState<Track[]>(queue);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [dropEdge, setDropEdge] = useState<DropEdge>("before"); // this is needed in the edge case (haha) when a user drags to the bottom or top of the list

  const [prevQueue, setPrevQueue] = useState<Track[]>(queue);
  if (prevQueue !== queue) {
    setPrevQueue(queue);
    setItems(queue);
  }

  const participantById = (userId?: string) =>
    (userId ? memberDirectory[userId] : undefined) ??
    participants.find((p) => p.userId === userId);

  const handleDragStart = (index: number) => (e: DragEvent) => {
    setDragIndex(index);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(index));
  };

  const handleDragOver = (index: number) => (e: DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const edge: DropEdge =
      e.clientY < rect.top + rect.height / 2 ? "before" : "after";
    setOverIndex(index);
    setDropEdge(edge);
  };

  const handleDrop = (index: number) => (e: DragEvent) => {
    e.preventDefault();
    const fromIndex = dragIndex;
    const edge = dropEdge;
    setDragIndex(null);
    setOverIndex(null);
    if (fromIndex === null) return;

    // Insert before this row, or after it (for bottom-of-list drops).
    let toIndex = edge === "after" ? index + 1 : index;
    if (fromIndex < toIndex) toIndex -= 1;
    if (fromIndex === toIndex) return;

    const next = [...items];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    setItems(next);

    const orderedTrackIds = currentTrack
      ? [currentTrack.trackId, ...next.map((t) => t.trackId)]
      : next.map((t) => t.trackId);

    dispatch(reorderQueue({ roomId, orderedTrackIds }));
  };

  const handleDragEnd = () => {
    setDragIndex(null);
    setOverIndex(null);
  };

  if (items.length === 0) {
    return (
      <p className="spotify-player__empty">
        Queue is empty. Search above to add songs.
      </p>
    );
  }

  return (
    <ul className="spotify-player__list">
      {items.map((track, index) => {
        const adder = participantById(track.addedBy);
        const showDrop =
          overIndex === index && dragIndex !== null && dragIndex !== index;
        return (
          <SongCard
            key={`${track.trackId}-${index}`}
            variant="queue"
            track={track}
            adderName={adder?.name ?? adder?.username}
            adderPhoto={adder?.profilePhoto}
            draggable
            isDragging={dragIndex === index}
            dropEdge={showDrop ? dropEdge : null}
            onDragStart={handleDragStart(index)}
            onDragOver={handleDragOver(index)}
            onDragLeave={() => setOverIndex(null)}
            onDrop={handleDrop(index)}
            onDragEnd={handleDragEnd}
            onRemove={() =>
              dispatch(removeFromQueue({ roomId, trackId: track.trackId }))
            }
          />
        );
      })}
    </ul>
  );
}
