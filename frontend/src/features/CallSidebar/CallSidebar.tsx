import "./CallSidebar.css";

import { CallAvatar } from "./components/CallAvatar";
import { CallControls } from "./components/CallControls";
import { useAudioRoomContext } from "./services/AudioRoomContext";
import { useAppSelector } from "@/app/store/hooks";
import Skeleton from "@/shared/components/skeleton/Skeleton";
export const CallSidebar = () => {
  const { leaveCall, toggleMute } = useAudioRoomContext();
  const { participants, isMuted, isInCall, isConnecting } = useAppSelector(
    (state) => state.audio
  );
  const roomParticipants = useAppSelector(
    (state) => state.studyRoom.participants
  );
  const memberDirectory = useAppSelector(
    (state) => state.studyRoom.memberDirectory
  );
  const myProfile = useAppSelector((state) => state.auth.userProfile);

  const photoFor = (userId: string) => {
    if (myProfile && userId === myProfile._id) {
      return myProfile.profilePhoto ?? null;
    }
    return (
      memberDirectory[userId]?.profilePhoto ??
      roomParticipants.find((p) => p.userId === userId)?.profilePhoto ??
      null
    );
  };

  if (isConnecting) {
    return (
      <div className="call-sidebar">
        <div className="call-sidebar__participants">
          <Skeleton width="3rem" height="3rem" circle />
          <Skeleton width="3rem" height="3rem" circle />
        </div>
      </div>
    );
  }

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
              profilePhoto: photoFor(participant.userId),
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
