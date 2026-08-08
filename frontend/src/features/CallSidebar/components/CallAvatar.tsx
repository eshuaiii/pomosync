import Tooltip from "@mui/material/Tooltip";
import MicOffIcon from "@mui/icons-material/MicOff";

import "./CallAvatar.css";
import InitialsAvatar from "@/shared/components/InitialsAvatar/InitialsAvatar";

import type { AudioParticipant } from "@/types/AudioParticipant";

interface ParticipantAvatarProps {
  participant: AudioParticipant;
}

export const CallAvatar: React.FC<ParticipantAvatarProps> = ({
  participant,
}) => {
  return (
    <Tooltip title={participant.name}>
      <div
        className={`call-avatar ${
          participant.isSpeaking ? "call-avatar--speaking" : ""
        }`}
      >
        {participant.profilePhoto ? (
          <img
            className="call-avatar__image"
            src={participant.profilePhoto}
            alt={participant.name}
          />
        ) : (
          <InitialsAvatar
            name={participant.name}
            size={54}
            className="call-avatar__image"
          />
        )}

        {participant.isMuted && (
          <div className="call-avatar__status">
            <MicOffIcon color="error" fontSize="inherit" />
          </div>
        )}
      </div>
    </Tooltip>
  );
};
