import { useEffect } from "react";
import socket from "./socket";

import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { fetchMe } from "@/features/Auth/services/AuthSlice";

import AuthPage from "@/features/Auth/AuthPage";
import RoomPage from "@/features/studyRoom/RoomPage";
import ErrorBanner from "@/shared/components/ErrorBanner";


function App() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.userProfile);

  // Check if user is already logged in when app loads
  useEffect(() => {
    dispatch(fetchMe());
    // TODO: try this to debug users leaving without the socket disconnecting
    // const handleUnload = () => socket.disconnect();
    // window.addEventListener("beforeunload", handleUnload);

    // return () => {
    //     window.removeEventListener("beforeunload", handleUnload);
    // };
  }, []);

  // Establish socket connection
  useEffect(() => {
    if (user) {
      socket.connect();
    } else {
      socket.disconnect();
    }
  }, [user]);

  return (
    <>
      <ErrorBanner />
      {user ? <RoomPage /> : <AuthPage />}
    </>
  );
}

export default App;
