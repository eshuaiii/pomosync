import { useEffect, useRef } from "react";
import { disconnectSocket } from "./socket";
import { BrowserRouter, Routes, Route } from "react-router";

import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { fetchMe } from "@/features/Auth/services/authSlice";

import AuthPage from "@/features/Auth/AuthPage";
import RoomPage from "@/features/studyRoom/RoomPage";
import HomePage from "@/features/Home/HomePage";
import JoinViaLink from "@/features/Home/components/JoinViaLink";
import ToastStack from "@/shared/components/ToastStack";
import AppErrorBoundary from "@/shared/components/AppErrorBoundary";
import NotFoundPage from "@/shared/components/NotFoundPage";

function App() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.userProfile);

  useEffect(() => {
    dispatch(fetchMe());
  }, [dispatch]);

  const hadUser = useRef(false);
  useEffect(() => {
    if (user) {
      hadUser.current = true;
    } else if (hadUser.current) {
      hadUser.current = false;
      disconnectSocket();
    }
  }, [user]);

  return (
    <BrowserRouter>
      <ToastStack />
      <AppErrorBoundary>
        <Routes>
          <Route path="/" element={user ? <HomePage /> : <AuthPage />} />
          <Route path="/room/:roomId" element={<RoomPage />} />
          <Route path="/join/:code" element={<JoinViaLink />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AppErrorBoundary>
    </BrowserRouter>
  );
}

export default App;
