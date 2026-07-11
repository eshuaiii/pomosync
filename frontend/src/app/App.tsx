import { useEffect } from "react";
import { disconnectSocket } from "./socket";
import { BrowserRouter, Routes, Route } from "react-router";

import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { fetchMe } from "@/features/Auth/services/authSlice";

import AuthPage from "@/features/Auth/AuthPage";
import RoomPage from "@/features/studyRoom/RoomPage";
import HomePage from "@/features/Home/HomePage";
import ErrorBanner from "@/shared/components/ErrorBanner";

function App() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.userProfile);

  useEffect(() => {
    dispatch(fetchMe());
  }, []);

  useEffect(() => {
    if (!user) {
      disconnectSocket();
    }
  }, [user]);

  return (
    <BrowserRouter>
    {/* Add React Router routes for home page, share page, and room page */}
      <ErrorBanner />
      <Routes>
        <Route path="/" element={user ? <HomePage /> : <AuthPage />} />
        <Route path="/room/:roomId" element={<RoomPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
