import "./CallSidebar.css";

import { CallAvatar } from "./components/CallAvatar";
import { CallControls } from "./components/CallControls";
import { useAudioRoomContext } from "./services/AudioRoomContext";
import { useAppSelector } from "@/app/store/hooks";
export const CallSidebar = () => {
  const { leaveCall, toggleMute } = useAudioRoomContext();
  const { participants, isMuted, isInCall } = useAppSelector(
    (state) => state.audio
  );

  if (!isInCall) {
    return null;
  }

  return (
    <div className="call-sidebar">
      <div className="call-sidebar__participants">
        {participants.map((participant) => (
          <CallAvatar
            key={participant.userId}
            participant={{
              userId: participant.userId,
              name: participant.name,
              isMuted: participant.isMuted,
              isDeafened: false, // TODO: deafen is client-side only, add later
              isSpeaking: participant.isSpeaking,
            }}
          />
        ))}
      </div>
      <CallControls
        isMuted={isMuted}
        onToggleMute={toggleMute}
        onLeaveCall={leaveCall}
      />
    </div>
  );
};
