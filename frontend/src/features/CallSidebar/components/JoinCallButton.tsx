import Button from "@/shared/components/buttons/Button";
import { useAppSelector } from "@/app/store/hooks";
import "./JoinCallButton.css"
import { useAudioRoomContext } from "../services/AudioRoomContext";

export const JoinCallButton = () => {
    const {
        joinCall, leaveCall
    } = useAudioRoomContext();
    const { isConnecting, isInCall } = useAppSelector(
        (state) => state.audio
    );

    return (
        isInCall ?
            <Button
                size="sm"
                onClick={leaveCall}>
                Leave Call
            </Button>
            :
            <Button
                size="sm"
                disabled={isConnecting}
                onClick={joinCall}
            >
                {isConnecting ? (
                    <div className="call-sidebar__button-loader"></div>
                ) : (
                    "Join Call"
                )}
            </Button>
    )


};