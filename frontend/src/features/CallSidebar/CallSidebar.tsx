import "./CallSidebar.css";

import { CallAvatar } from "./components/CallAvatar";
import { CallControls } from "./components/CallControls";

import type { AudioParticipantsResponse } from "@/types/AudioParticipant";

interface CallSidebarProps {
  audioState: AudioParticipantsResponse;
  currentUserId: string;
}

export const CallSidebar: React.FC<CallSidebarProps> = ({
  audioState,
  currentUserId,
}) => {
  const currentUser = audioState.participants.find(
    (participant) => participant.userId === currentUserId
  );

  const onToggleMute = () => {

  }
  const onLeaveCall = () => {

  }

  return (
    <div className="call-sidebar">
      <div className="call-sidebar__participants">
        {audioState.participants.map((participant) => (
          <CallAvatar
            key={participant.userId}
            participant={participant}
          />
        ))}
      </div>

      <CallControls
        isMuted={currentUser?.isMuted ?? false}
        onToggleMute={onToggleMute}
        onLeaveCall={onLeaveCall}
      />
    </div>
  );
};