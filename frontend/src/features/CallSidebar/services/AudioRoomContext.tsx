import {
  createContext,
  useContext,
  type ReactNode,
} from "react";

import { useAudioRoom } from "./useAudioRoom";


interface AudioRoomContextType {
  joinCall: () => void;
  leaveCall: () => void;
  toggleMute: () => void;
}


const AudioRoomContext =
  createContext<AudioRoomContextType | null>(null);

export const AudioRoomProvider = ({
  children,
}: {
  children: ReactNode;
}) => {

  const {
    joinCall,
    leaveCall,
    toggleMute,
  } = useAudioRoom();


  return (
    <AudioRoomContext.Provider
      value={{
        joinCall,
        leaveCall,
        toggleMute,
      }}
    >
      {children}
    </AudioRoomContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components -- context hook lives beside its provider
export const useAudioRoomContext = () => {
  const context = useContext(AudioRoomContext);

  if (!context) {
    throw new Error(
      "useAudioRoomContext must be used inside AudioRoomProvider"
    );
  }

  return context;
};