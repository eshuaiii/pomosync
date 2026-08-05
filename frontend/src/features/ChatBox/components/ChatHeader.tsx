import "./ChatHeader.css";

import RemoveIcon from "@mui/icons-material/Remove";
import OpenInFullIcon from "@mui/icons-material/OpenInFull";

import IconButton from "@/shared/components/buttons/IconButton";

import { JoinCallButton } from "@/features/CallSidebar/components/JoinCallButton";

interface ChatHeaderProps {
  isMinimized: boolean;
  onToggleMinimize: () => void;
}

export default function ChatHeader({
  isMinimized,
  onToggleMinimize,
}: ChatHeaderProps) {

  return (
    <div className="chat-header-container">
      {/* Main Header */}
      <header className="chat-header">
        <h2 className="chat-header__title">Chat</h2>

        <div className="chat-header__actions">
          {/* <IconButton
            variant="tertiary"
            aria-label="More options"
          >
            <MoreVertIcon />
          </IconButton> */}

          <JoinCallButton />
          <IconButton
            variant="tertiary"
            onClick={onToggleMinimize}
            aria-label={isMinimized ? "Expand chat" : "Minimize chat"}
          >
            {isMinimized ? <OpenInFullIcon /> : <RemoveIcon />}
          </IconButton>
        </div>
      </header>

      {/* Call Bar */}
      {/* <div className="call-bar">
        <JoinCallButton />
      </div> */}
    </div>
  );
}
