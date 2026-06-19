import "./CallSidebar.css";

import { CallAvatar } from "./components/CallAvatar";
import { CallControls } from "./components/CallControls";
import { useAudioRoom } from "./services/useAudioRoom";
import { useAppSelector } from "@/app/store/hooks";

export const CallSidebar = () => {
  const { joinCall, leaveCall, toggleMute, isInCall } = useAudioRoom();
  const { participants, isMuted, isConnecting } = useAppSelector(
    (state) => state.audio
  );

  if (isConnecting) {
    return (
      <div className="call-sidebar">
        <p className="call-sidebar__status">Connecting to call...</p>
      </div>
    );
  }

  if (!isInCall) {
    return (
      <div className="call-sidebar">
        <button className="call-sidebar__join-btn" onClick={joinCall}>
          Join Call
        </button>
      </div>
    );
  }

  console.log("Participants in CallSidebar: ", participants);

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
