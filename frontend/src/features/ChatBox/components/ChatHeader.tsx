import "./ChatHeader.css";

import CloseIcon from "@mui/icons-material/Close";

import IconButton from "@/shared/components/buttons/IconButton";

interface ChatHeaderProps {
  onClose: () => void;
}

export default function ChatHeader({ onClose }: ChatHeaderProps) {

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

          <IconButton
            variant="tertiary"
            onClick={onClose}
            aria-label="Close chat"
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </div>
      </header>

    </div>
  );
}
