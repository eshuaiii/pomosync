import MicIcon from "@mui/icons-material/Mic";
import MicOffIcon from "@mui/icons-material/MicOff";
import CallEndIcon from "@mui/icons-material/CallEnd";

import "./CallControls.css";

interface CallControlsProps {
  isMuted: boolean;
  onToggleMute?: () => void;
  onLeaveCall?: () => void;
}

export const CallControls: React.FC<CallControlsProps> = ({
  isMuted,
  onToggleMute,
  onLeaveCall,
}) => {
  return (
    <div className="call-controls">
      <button
        className="call-controls__button"
        onClick={onToggleMute}
        aria-label="toggle mute"
      >
        {isMuted ? <MicOffIcon /> : <MicIcon />}
      </button>

      <button
        className="call-controls__button call-controls__leave-call"
        onClick={onLeaveCall}
        aria-label="leave call"
      >
        <CallEndIcon />
      </button>
    </div>
  );
};
