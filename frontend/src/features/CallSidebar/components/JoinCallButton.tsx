import CallIcon from "@mui/icons-material/Call";
import CallEndIcon from "@mui/icons-material/CallEnd";
import IconButton from "@/shared/components/buttons/IconButton";
import Tooltip from "@mui/material/Tooltip";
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
            <Tooltip title="Leave call">
                <IconButton
                    variant="tertiary"
                    className="join-call-button--leave"
                    onClick={leaveCall}
                    aria-label="Leave call"
                >
                    <CallEndIcon />
                </IconButton>
            </Tooltip>
            :
            <Tooltip title={isConnecting ? "Joining call" : "Join call"}>
                <span>
                    <IconButton
                        variant="tertiary"
                        disabled={isConnecting}
                        onClick={joinCall}
                        aria-label={isConnecting ? "Joining call" : "Join call"}
                    >
                        <CallIcon />
                    </IconButton>
                </span>
            </Tooltip>
    )
};
