import CallIcon from "@mui/icons-material/Call";
import CallEndIcon from "@mui/icons-material/CallEnd";
import IconButton from "@/shared/components/buttons/IconButton";
import InitialsAvatar from "@/shared/components/InitialsAvatar/InitialsAvatar";
import Tooltip from "@mui/material/Tooltip";
import { useAppSelector } from "@/app/store/hooks";
import "./JoinCallButton.css";
import { useAudioRoomContext } from "../services/AudioRoomContext";

const MAX_ROSTER_AVATARS = 3;

export const JoinCallButton = () => {
  const { joinCall, leaveCall } = useAudioRoomContext();
  const { isConnecting, isInCall, callRoster } = useAppSelector(
    (state) => state.audio
  );

  const shown = callRoster.slice(0, MAX_ROSTER_AVATARS);
  const overflow = callRoster.length - shown.length;
  const rosterNames = callRoster.map((p) => p.name).join(", ");

  return (
    <div className="join-call">
      {callRoster.length > 0 && (
        <Tooltip title={`In call: ${rosterNames}`}>
          <div
            className="join-call__roster"
            aria-label={`In call: ${rosterNames}`}
          >
            {shown.map((p) =>
              p.profilePhoto ? (
                <img
                  key={p.userId}
                  className="join-call__roster-avatar"
                  src={p.profilePhoto}
                  alt={p.name}
                />
              ) : (
                <InitialsAvatar
                  key={p.userId}
                  name={p.name}
                  size={24}
                  className="join-call__roster-avatar"
                />
              )
            )}
            {overflow > 0 && (
              <span className="join-call__more">+{overflow}</span>
            )}
          </div>
        </Tooltip>
      )}
      {isInCall ? (
        <Tooltip title="Leave call">
          <IconButton
            variant="tertiary"
            className="join-call-button--leave"
            onClick={leaveCall}
            aria-label="Leave call"
          >
            <CallEndIcon />
          </IconButton>
        </Tooltip>
      ) : (
        <Tooltip title={isConnecting ? "Joining call" : "Join call"}>
          <span>
            <IconButton
              variant="tertiary"
              disabled={isConnecting}
              onClick={joinCall}
              aria-label={isConnecting ? "Joining call" : "Join call"}
            >
              <CallIcon />
            </IconButton>
          </span>
        </Tooltip>
      )}
    </div>
  );
};
