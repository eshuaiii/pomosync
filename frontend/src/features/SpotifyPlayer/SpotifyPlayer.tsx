import { useEffect, useRef, useState } from "react";
import CloseIcon from "@mui/icons-material/Close";
import QueueMusicIcon from "@mui/icons-material/QueueMusic";
import SkipNextIcon from "@mui/icons-material/SkipNext";
import PauseIcon from "@mui/icons-material/Pause";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import VolumeUpIcon from "@mui/icons-material/VolumeUp";
import VolumeOffIcon from "@mui/icons-material/VolumeOff";
import LibraryMusicIcon from "@mui/icons-material/LibraryMusic";
import HeadsetIcon from "@mui/icons-material/Headset";
import HeadsetOffIcon from "@mui/icons-material/HeadsetOff";
import Tooltip from "@mui/material/Tooltip";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import {
  addToQueue,
  controlPlayback,
  setMusicPanelOpen,
  setDeafened,
  syncPlayback,
} from "./services/musicSlice";
import {
  useSpotifyPlayer,
  pauseSharedPlayer,
  reviveSharedPlayer,
} from "./hooks/useSpotifyPlayer";
import { useMusicSync } from "./hooks/useMusicSync";
import {
  searchTracks,
  searchPlaylists,
  fetchPlaylistCovers,
  type SearchResult,
  type PlaylistResult,
} from "./services/SpotifyPlayerApi";
import {
  parseSpotifyTrackId,
  parseSpotifyPlaylistId,
} from "./utils/parseSpotifyTrack";
import { SUGGESTED_PLAYLISTS } from "./suggestedPlaylists";
import SongCard from "./components/SongCard";
import SpotifyQueue from "./components/SpotifyQueue";
import Button from "@/shared/components/buttons/Button";
import IconButton from "@/shared/components/buttons/IconButton";
import "./SpotifyPlayer.css";

type PanelMode = "compact" | "queue" | "search";
type PlayerVariant = "floating" | "docked";
type SearchTab = "songs" | "playlists";

interface Props {
  roomId: string;
  variant?: PlayerVariant;
  isFocusMode?: boolean;
}

interface PlaylistRowData {
  playlistId: string;
  name: string;
  owner: string;
  image: string | null;
}

export default function SpotifyPlayer({
  roomId,
  variant = "floating",
  isFocusMode = false,
}: Props) {
  const dispatch = useAppDispatch();
  const { currentTrack, isPlaying, isDeafened, context } = useAppSelector(
    (state) => state.music
  );

  const {
    isLinked,
    isReady,
    isMuted,
    error,
    isConnecting,
    isCheckingLink,
    oauthMessage,
    playerRef,
    deviceIdRef,
    connectSpotify,
    play,
    pause,
    skip,
    handleToggleMute,
    dismissOauthMessage,
  } = useSpotifyPlayer(roomId);

  useMusicSync(playerRef, deviceIdRef);

  const isOpen = useAppSelector((state) => state.music.isPanelOpen);
  const [panelMode, setPanelMode] = useState<PanelMode>("compact");
  const [searchTab, setSearchTab] = useState<SearchTab>("songs");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [playlistResults, setPlaylistResults] = useState<PlaylistResult[]>([]);
  const [suggestedCovers, setSuggestedCovers] = useState<
    Record<string, string | null>
  >({});
  const [isSearching, setIsSearching] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const searchDebounceRef = useRef<number | null>(null);

  const isExpanded = panelMode === "queue" || panelMode === "search";

  useEffect(() => {
    if (!oauthMessage) return;
    const id = window.setTimeout(dismissOauthMessage, 5000);
    return () => window.clearTimeout(id);
  }, [oauthMessage, dismissOauthMessage]);

  // Click outside → collapse to compact
  useEffect(() => {
    if (!isOpen || !isExpanded) return;

    const onPointerDown = (e: PointerEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setPanelMode("compact");
        setSearchResults([]);
        setPlaylistResults([]);
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [isOpen, isExpanded]);

  useEffect(() => {
    if (!isExpanded || !isReady || searchTab !== "playlists") return;
    if (Object.keys(suggestedCovers).length > 0) return;
    let cancelled = false;
    fetchPlaylistCovers(SUGGESTED_PLAYLISTS.map((p) => p.playlistId)).then(
      (covers) => {
        if (!cancelled) setSuggestedCovers(covers);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [isExpanded, isReady, searchTab, suggestedCovers]);

  const closePanel = () => {
    dispatch(setMusicPanelOpen(false));
    setPanelMode("compact");
    setSearchResults([]);
    setPlaylistResults([]);
    setSearchQuery("");
  };

  const toggleQueue = () => {
    if (panelMode === "compact") {
      setPanelMode("queue");
    } else {
      setPanelMode("compact");
      setSearchResults([]);
      setPlaylistResults([]);
    }
  };

  const clearSearch = () => {
    setSearchQuery("");
    setSearchResults([]);
    setPlaylistResults([]);
    setPanelMode("queue");
  };

  const switchTab = (tab: SearchTab) => {
    setSearchTab(tab);
    setSearchResults([]);
    setPlaylistResults([]);
    setPanelMode("queue");
  };

  const handleAddSong = (track: { trackId: string; uri: string }) => {
    dispatch(addToQueue({ roomId, trackId: track.trackId, uri: track.uri }));
    setSearchResults([]);
    setSearchQuery("");
    setPanelMode("queue");
  };

  const handlePlayPlaylist = (playlistId: string) => {
    dispatch(controlPlayback({ roomId, action: "playlist", playlistId }));
    setPlaylistResults([]);
    setSearchQuery("");
    setPanelMode("queue");
  };

  const handleSearch = async () => {
    if (searchDebounceRef.current) {
      window.clearTimeout(searchDebounceRef.current);
      searchDebounceRef.current = null;
    }

    const q = searchQuery.trim();
    if (!q) return;

    const trackIdFromLink = parseSpotifyTrackId(q);
    if (trackIdFromLink) {
      handleAddSong({
        trackId: trackIdFromLink,
        uri: `spotify:track:${trackIdFromLink}`,
      });
      return;
    }

    const playlistIdFromLink = parseSpotifyPlaylistId(q);
    if (playlistIdFromLink) {
      handlePlayPlaylist(playlistIdFromLink);
      return;
    }

    setIsSearching(true);
    try {
      if (searchTab === "songs") {
        setSearchResults(await searchTracks(q));
      } else {
        setPlaylistResults(await searchPlaylists(q));
      }
      setPanelMode("search");
    } catch {
      setSearchResults([]);
      setPlaylistResults([]);
      setPanelMode("search");
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    const q = searchQuery.trim();

    if (!q) {
      if (searchDebounceRef.current) {
        window.clearTimeout(searchDebounceRef.current);
        searchDebounceRef.current = null;
      }
      return;
    }

    searchDebounceRef.current = window.setTimeout(() => {
      handleSearch();
    }, 500); // 0.5s

    return () => {
      if (searchDebounceRef.current) {
        window.clearTimeout(searchDebounceRef.current);
      }
    };
  }, [searchQuery]);

  const handleToggleDeafen = async () => {
    const next = !isDeafened;
    dispatch(setDeafened(next));
    if (next) {
      pauseSharedPlayer();
      return;
    }
    if (!deviceIdRef.current) return;
    const result = await dispatch(
      syncPlayback({ roomId, deviceId: deviceIdRef.current })
    );
    if (
      syncPlayback.rejected.match(result) &&
      result.payload?.code === "SPOTIFY_NO_DEVICE"
    ) {
      const freshDeviceId = await reviveSharedPlayer();
      if (freshDeviceId) {
        deviceIdRef.current = freshDeviceId;
        dispatch(syncPlayback({ roomId, deviceId: freshDeviceId }));
      }
    }
  };

  const renderPlaylistRow = (playlist: PlaylistRowData) => (
    <li key={playlist.playlistId} className="spotify-player__playlist">
      {playlist.image ? (
        <img
          className="spotify-player__playlist-art"
          src={playlist.image}
          alt=""
        />
      ) : (
        <div
          className="spotify-player__playlist-art spotify-player__art--placeholder"
          aria-hidden
        />
      )}
      <div className="spotify-player__playlist-info">
        <span className="spotify-player__playlist-name">{playlist.name}</span>
        <span className="spotify-player__playlist-owner">{playlist.owner}</span>
      </div>
      <Button size="sm" onClick={() => handlePlayPlaylist(playlist.playlistId)}>
        Play
      </Button>
    </li>
  );

  if (!isOpen) {
    return null;
  }

if (variant === "docked") {
    if (isFocusMode && isMuted) return null;
    if (!isLinked || !isReady) return null;

    return (
      <section
        className="spotify-player spotify-player--docked"
        aria-label="Now playing"
      >
        <div className="spotify-player__now-left">
          {currentTrack?.albumImage ? (
            <img
              className="spotify-player__art"
              src={currentTrack.albumImage}
              alt=""
            />
          ) : (
            <div
              className="spotify-player__art spotify-player__art--placeholder"
              aria-hidden
            />
          )}
          <div className="spotify-player__track-info">
            <p className="spotify-player__eyebrow">Now Playing</p>
            <p className="spotify-player__track-title">
              {currentTrack?.title ?? "Nothing playing"}
            </p>
            <p className="spotify-player__track-artist">
              {currentTrack?.artist ?? ""}
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={panelRef}
      className={[
        "spotify-player",
        `spotify-player--${variant}`,
        isExpanded ? "spotify-player--expanded" : "spotify-player--compact",
      ].join(" ")}
      aria-label="Music player"
    >
      <header className="spotify-player__header">
        <h2 className="spotify-player__title">Now Playing</h2>
        <div className="spotify-player__header-actions">
          {isLinked && isReady && (
            <Tooltip
              title={
                isDeafened
                  ? "Undeafen to hear the room's music again"
                  : "Deafen to stop room music on this device"
              }
            >
              <IconButton
                variant="tertiary"
                onClick={handleToggleDeafen}
                className={isDeafened ? "spotify-player__deafened" : ""}
                aria-label={isDeafened ? "Undeafen" : "Deafen"}
              >
                {isDeafened ? (
                  <HeadsetOffIcon fontSize="small" />
                ) : (
                  <HeadsetIcon fontSize="small" />
                )}
              </IconButton>
            </Tooltip>
          )}
          <IconButton
            variant="tertiary"
            onClick={closePanel}
            aria-label="Close music panel"
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </div>
      </header>

      {oauthMessage && (
        <div className="spotify-player__notice">
          <span>{oauthMessage}</span>
          <button type="button" onClick={dismissOauthMessage}>
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <p className="spotify-player__error" role="alert">
          {error}
        </p>
      )}

      {isCheckingLink ? (
        <div className="spotify-player__setup">
          <LibraryMusicIcon className="spotify-player__setup-icon" aria-hidden />
          <p className="spotify-player__status">Checking Spotify status…</p>
        </div>
      ) : !isLinked ? (
        <div className="spotify-player__setup spotify-player__connect">
          <LibraryMusicIcon className="spotify-player__setup-icon" aria-hidden />
          <p className="spotify-player__status">
            Link Spotify to play music with your room.
          </p>
          <Button onClick={connectSpotify} disabled={isConnecting} size="sm">
            {isConnecting ? "Connecting…" : "Connect Spotify"}
          </Button>
        </div>
      ) : !isReady ? (
        <div className="spotify-player__setup">
          <LibraryMusicIcon className="spotify-player__setup-icon" aria-hidden />
          <p className="spotify-player__status">Connecting player…</p>
        </div>
      ) : (
        <>
          {isDeafened && (
            <p className="spotify-player__deafen-hint">
              Deafened. Room music won't play on this device.
            </p>
          )}
          <div className="spotify-player__now-playing">
            <div className="spotify-player__now-left">
              {currentTrack?.albumImage ? (
                <img
                  className="spotify-player__art"
                  src={currentTrack.albumImage}
                  alt=""
                />
              ) : (
                <div
                  className="spotify-player__art spotify-player__art--placeholder"
                  aria-hidden
                />
              )}
              <div className="spotify-player__track-info">
                <p className="spotify-player__track-title">
                  {currentTrack?.title ?? "Nothing playing"}
                </p>
                <p className="spotify-player__track-artist">
                  {currentTrack?.artist ?? "Add songs to the queue"}
                </p>
              </div>
            </div>

            <div className="spotify-player__controls spotify-player__controls--transport">
              <button
                type="button"
                className="spotify-player__control spotify-player__control--play"
                onClick={isPlaying ? pause : play}
                aria-label={isPlaying ? "Pause" : "Play"}
              >
                {isPlaying ? (
                  <PauseIcon fontSize="inherit" />
                ) : (
                  <PlayArrowIcon fontSize="inherit" />
                )}
              </button>
              <button
                type="button"
                className="spotify-player__control"
                onClick={skip}
                aria-label="Skip"
              >
                <SkipNextIcon fontSize="inherit" />
              </button>
            </div>

            <div className="spotify-player__controls spotify-player__controls--secondary">
              <button
                type="button"
                className={[
                  "spotify-player__control",
                  isMuted ? "spotify-player__control--muted" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={handleToggleMute}
                aria-label={isMuted ? "Unmute" : "Mute"}
              >
                {isMuted ? (
                  <VolumeOffIcon fontSize="inherit" />
                ) : (
                  <VolumeUpIcon fontSize="inherit" />
                )}
              </button>
              <button
                type="button"
                className={[
                  "spotify-player__control",
                  "spotify-player__control--queue",
                  isExpanded ? "spotify-player__control--queue-active" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={toggleQueue}
                aria-label={isExpanded ? "Hide queue" : "Show queue"}
                aria-expanded={isExpanded}
              >
                <QueueMusicIcon fontSize="inherit" />
              </button>
            </div>
          </div>

          <div
            className={[
              "spotify-player__drawer",
              isExpanded ? "spotify-player__drawer--open" : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <div className="spotify-player__drawer-inner">
              <div className="spotify-player__search">
                <input
                  type="text"
                  className="spotify-player__search-input"
                  placeholder={
                    searchTab === "songs"
                      ? "Search songs or paste a Spotify link..."
                      : "Search playlists or paste a playlist link..."
                  }
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  onFocus={() => {
                    if (panelMode === "compact") setPanelMode("queue");
                  }}
                />
              </div>

              <div
                className="spotify-player__tabs"
                role="tablist"
                aria-label="Search type"
              >
                {(["songs", "playlists"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={searchTab === tab}
                    className={[
                      "spotify-player__tab",
                      searchTab === tab ? "spotify-player__tab--active" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    onClick={() => switchTab(tab)}
                  >
                    {tab === "songs" ? "Songs" : "Playlists"}
                  </button>
                ))}
              </div>

              {panelMode === "search" && searchTab === "songs" ? (
                <>
                  <div className="spotify-player__section-header">
                    <span>SEARCH RESULTS</span>
                    <button
                      type="button"
                      className="spotify-player__clear-search"
                      onClick={clearSearch}
                    >
                      Clear Search
                    </button>
                  </div>
                  {isSearching ? (
                    <p className="spotify-player__empty">Searching…</p>
                  ) : searchResults.length === 0 ? (
                    <p className="spotify-player__empty">No results</p>
                  ) : (
                    <ul className="spotify-player__list">
                      {searchResults.map((track) => (
                        <SongCard
                          key={track.trackId}
                          variant="search"
                          track={track}
                          onAdd={() => handleAddSong(track)}
                        />
                      ))}
                    </ul>
                  )}
                </>
              ) : panelMode === "search" && searchTab === "playlists" ? (
                <>
                  <div className="spotify-player__section-header">
                    <span>PLAYLISTS</span>
                    <button
                      type="button"
                      className="spotify-player__clear-search"
                      onClick={clearSearch}
                    >
                      Clear Search
                    </button>
                  </div>
                  {isSearching ? (
                    <p className="spotify-player__empty">Searching…</p>
                  ) : playlistResults.length === 0 ? (
                    <p className="spotify-player__empty">No playlists found</p>
                  ) : (
                    <ul className="spotify-player__list">
                      {playlistResults.map((playlist) =>
                        renderPlaylistRow(playlist)
                      )}
                    </ul>
                  )}
                </>
              ) : searchTab === "playlists" ? (
                <>
                  <div className="spotify-player__section-header">
                    <span>SUGGESTED PLAYLISTS</span>
                  </div>
                  <ul className="spotify-player__list">
                    {SUGGESTED_PLAYLISTS.map((playlist) =>
                      renderPlaylistRow({
                        ...playlist,
                        image: suggestedCovers[playlist.playlistId] ?? null,
                      })
                    )}
                  </ul>
                </>
              ) : (
                <>
                  <div className="spotify-player__section-header">
                    <span>UP NEXT</span>
                    {context && (
                      <span className="spotify-player__context-chip">
                        Playing from {context.name}
                      </span>
                    )}
                  </div>
                  <SpotifyQueue roomId={roomId} />
                </>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
