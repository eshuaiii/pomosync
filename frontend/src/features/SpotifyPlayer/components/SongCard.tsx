import CloseIcon from "@mui/icons-material/Close";
import type { DragEvent } from "react";
import type { Track } from "../services/musicSlice";
import type { SearchResult } from "../services/SpotifyPlayerApi";

type QueueProps = {
  variant: "queue";
  track: Track;
  adderName?: string;
  adderPhoto?: string | null;
  draggable?: boolean;
  isDragging?: boolean;
  /** Where the insert line should appear relative to this row */
  dropEdge?: "before" | "after" | null;
  onDragStart?: (e: DragEvent) => void;
  onDragOver?: (e: DragEvent) => void;
  onDragLeave?: () => void;
  onDrop?: (e: DragEvent) => void;
  onDragEnd?: () => void;
  onRemove?: () => void;
};

type SearchProps = {
  variant: "search";
  track: SearchResult;
  onAdd: () => void;
};

type Props = QueueProps | SearchProps;

function Art({ src, alt }: { src: string | null | undefined; alt: string }) {
  if (src) {
    return <img className="spotify-song-card__art" src={src} alt={alt} />;
  }
  return (
    <div
      className="spotify-song-card__art spotify-song-card__art--placeholder"
      aria-hidden
    />
  );
}

export default function SongCard(props: Props) {
  const { track, variant } = props;

  if (variant === "search") {
    return (
      <li className="spotify-song-card">
        <Art src={track.albumImage} alt="" />
        <div className="spotify-song-card__meta">
          <span className="spotify-song-card__title">{track.title}</span>
          <span className="spotify-song-card__artist">{track.artist}</span>
        </div>
        <button
          type="button"
          className="spotify-song-card__add"
          onClick={props.onAdd}
        >
          Add
        </button>
      </li>
    );
  }

  const initials = (props.adderName ?? "?").slice(0, 1).toUpperCase();

  return (
    <li
      className={[
        "spotify-song-card",
        "spotify-song-card--queue",
        props.isDragging ? "spotify-song-card--dragging" : "",
        props.dropEdge === "before" ? "spotify-song-card--drop-before" : "",
        props.dropEdge === "after" ? "spotify-song-card--drop-after" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      draggable={props.draggable}
      onDragStart={props.onDragStart}
      onDragOver={props.onDragOver}
      onDragLeave={props.onDragLeave}
      onDrop={props.onDrop}
      onDragEnd={props.onDragEnd}
    >
      <Art src={track.albumImage} alt="" />
      <div className="spotify-song-card__meta">
        <span className="spotify-song-card__title">{track.title}</span>
        <span className="spotify-song-card__artist">{track.artist}</span>
      </div>
      <div className="spotify-song-card__actions">
        {props.adderPhoto ? (
          <img
            className="spotify-song-card__avatar"
            src={props.adderPhoto}
            alt={props.adderName ?? "Added by"}
            title={props.adderName}
          />
        ) : (
          <span
            className="spotify-song-card__avatar spotify-song-card__avatar--fallback"
            title={props.adderName}
            aria-hidden
          >
            {initials}
          </span>
        )}
        <button
          type="button"
          className="spotify-song-card__remove"
          aria-label="Remove from queue"
          onClick={(e) => {
            e.stopPropagation();
            props.onRemove?.();
          }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <CloseIcon fontSize="inherit" />
        </button>
      </div>
    </li>
  );
}
