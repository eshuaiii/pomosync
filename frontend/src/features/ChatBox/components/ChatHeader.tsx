import "./ChatHeader.css";
import VolumeUpIcon from "@mui/icons-material/VolumeUp";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import MinimizeIcon from "@mui/icons-material/Minimize";
import OpenInFullIcon from "@mui/icons-material/OpenInFull";
import testAvatar from "@/assets/test.png";

interface ChatHeaderProps {
  isMinimized: boolean;
  onToggleMinimize: () => void;
}

export default function ChatHeader({
  isMinimized,
  onToggleMinimize,
}: ChatHeaderProps) {
  return (
    <div className="chat-header">
      <h2 className="chat-header__title">Team PomoSync</h2>

      <div className="chat-header__right">
        <button className="chat-header__voice">
          <VolumeUpIcon htmlColor="black" />
          <div className="chat-header__avatars-container">
            <img className="chat-header__avatar" src={testAvatar} alt="" />
            <img className="chat-header__avatar" src={testAvatar} alt="" />
            <img className="chat-header__avatar" src={testAvatar} alt="" />
          </div>
        </button>
        <MoreVertIcon />
        <button
          className="chat-header__minimize"
          onClick={onToggleMinimize}
          aria-label={isMinimized ? "Expand chat" : "Minimize chat"}
          title={isMinimized ? "Expand chat" : "Minimize chat"}
        >
          {isMinimized ? (
            <OpenInFullIcon fontSize="small" />
          ) : (
            <MinimizeIcon />
          )}
        </button>
      </div>
    </div>
  );
}
