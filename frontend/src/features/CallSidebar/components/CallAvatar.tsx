import Tooltip from "@mui/material/Tooltip";
import MicOffIcon from "@mui/icons-material/MicOff";

import "./CallAvatar.css";
import testAvatar from "@/assets/test.png";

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
        <img
          src={testAvatar}
          alt={participant.name}
          className="call-avatar__image"
        />

        {participant.isMuted && (
          <div className="call-avatar__status">
            <MicOffIcon color="error" fontSize="inherit" />
          </div>
        )}
      </div>
    </Tooltip>
  );
};
