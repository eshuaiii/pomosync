import "./ChatHeader.css";

import MoreVertIcon from "@mui/icons-material/MoreVert";
import MinimizeIcon from "@mui/icons-material/Minimize";
import OpenInFullIcon from "@mui/icons-material/OpenInFull";

import IconButton from "@/shared/components/buttons/IconButton";

import testAvatar from "@/assets/test.png";
import { useAppSelector } from "@/app/store/hooks";
import { CallSidebar } from "@/features/CallSidebar/CallSidebar";
import { JoinCallButton } from "@/features/CallSidebar/components/JoinCallButton";

interface ChatHeaderProps {
  isMinimized: boolean;
  onToggleMinimize: () => void;
}

export default function ChatHeader({
  isMinimized,
  onToggleMinimize,
}: ChatHeaderProps) {
  const participants = [
    {
      id: "1",
      name: "Leo",
      avatar: testAvatar,
    },
    {
      id: "2",
      name: "Aryan",
      avatar: testAvatar,
    },
    {
      id: "3",
      name: "Jay",
      avatar: testAvatar,
    },
    {
      id: "4",
      name: "Sirjak",
      avatar: testAvatar,
    },
    {
      id: "5",
      name: "Sarah",
      avatar: testAvatar,
    },
  ];

  const roomName = useAppSelector((state) => state.studyRoom.roomName);
  const visibleParticipants = participants.slice(0, 3);
  const remainingCount = participants.length - visibleParticipants.length;

  return (
    <div className="chat-header-container">
      {/* Main Header */}
      <header className="chat-header">
        <h2 className="chat-header__title">
          {roomName}
        </h2>

        <div className="chat-header__actions">
          {/* <IconButton
            variant="tertiary"
            aria-label="More options"
          >
            <MoreVertIcon />
          </IconButton> */}

          <IconButton
            variant="tertiary"
            onClick={onToggleMinimize}
            aria-label={
              isMinimized
                ? "Expand chat"
                : "Minimize chat"
            }
          >
            {isMinimized ? (
              <OpenInFullIcon />
            ) : (
              <MinimizeIcon />
            )}
          </IconButton>
        </div>
      </header>


      {/* Call Bar */}
      <div className="call-bar">
        <div className="call-bar__participants">
          <div className="call-bar__avatars">
            {visibleParticipants.map((participant) => (
              <img
                key={participant.id}
                src={participant.avatar}
                alt={participant.name}
                title={participant.name}
                className="call-bar__avatar"
              />
            ))}

            {remainingCount > 0 && (
              <div className="call-bar__avatar call-bar__avatar--more">
                +{remainingCount}
              </div>
            )}
          </div>
        </div>


        <JoinCallButton />
      </div>
    </div>
  );
}