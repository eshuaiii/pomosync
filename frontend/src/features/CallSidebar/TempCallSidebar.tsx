import { CallSidebar } from "./CallSidebar";
import { mockAudioParticipants } from "./mockData";
export default function TempCallSidebar() {
  return (
    <CallSidebar
      audioState={mockAudioParticipants}
      currentUserId="user_123"
    />
  );
}
