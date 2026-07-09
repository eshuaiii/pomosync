import { useEffect } from "react";
import socket from "./socket";

import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { fetchMe } from "@/features/Auth/services/authSlice";

import AuthPage from "@/features/Auth/AuthPage";
import RoomPage from "@/features/studyRoom/RoomPage";
import ErrorBanner from "@/shared/components/ErrorBanner";

function App() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.userProfile);

  useEffect(() => {
    dispatch(fetchMe());
  }, []);

  useEffect(() => {
    if (user) {
      socket.connect();
    } else {
      socket.disconnect();
    }

    return () => {
      socket.disconnect();
    };
  }, [user]);

  return (
    <>
      <ErrorBanner />
      {user ? <RoomPage /> : <AuthPage />}
    </>
  );
}

export default App;
