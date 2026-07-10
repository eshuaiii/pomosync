import "./ChatHeader.css";
import VolumeUpIcon from "@mui/icons-material/VolumeUp";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import MinimizeIcon from '@mui/icons-material/Minimize';
import testAvatar from "@/assets/test.png";

export default function ChatHeader() {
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
        <button className="chat-header__minimize">
          <MinimizeIcon /> 
        </button>
      </div>
    </div>
  );
}
