import "./ChatHeader.css";

import MinimizeIcon from "@mui/icons-material/Minimize";
import OpenInFullIcon from "@mui/icons-material/OpenInFull";

import IconButton from "@/shared/components/buttons/IconButton";

import testAvatar from "@/assets/test.png";
import { useAppSelector } from "@/app/store/hooks";
import { JoinCallButton } from "@/features/CallSidebar/components/JoinCallButton";

interface ChatHeaderProps {
  isMinimized: boolean;
  onToggleMinimize: () => void;
}

export default function ChatHeader({
  isMinimized,
  onToggleMinimize,
}: ChatHeaderProps) {
  const roomName = useAppSelector((state) => state.studyRoom.roomName);

  return (
    <div className="chat-header-container">
      {/* Main Header */}
      <header className="chat-header">
        <h2 className="chat-header__title">{roomName}</h2>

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
            {isMinimized ? <OpenInFullIcon /> : <MinimizeIcon />}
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
