import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import {
  thunkErrorCode,
  thunkErrorMessage,
} from "@/app/store/createAppThunk";
import { joinStudyRoom } from "@/features/studyRoom/stores/studyRoomSlice";
import AuthPage from "@/features/Auth/AuthPage";
import Skeleton from "@/shared/components/skeleton/Skeleton";
import "./JoinViaLink.css";

export default function JoinViaLink() {
  const { code } = useParams();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.userProfile);
  const [error, setError] = useState<string | null>(null);
  const attemptedRef = useRef(false);

  useEffect(() => {
    if (!user || !code || attemptedRef.current) return;
    attemptedRef.current = true;

    dispatch(joinStudyRoom(code))
      .unwrap()
      .then((room) => {
        navigate(`/room/${room._id}`, { replace: true });
      })
      .catch((err) => {
        setError(
          thunkErrorCode(err) === "CODE_EXPIRED"
            ? "This invite has expired. Ask the host for a new link."
            : thunkErrorCode(err) === "ROOM_NOT_FOUND"
              ? "This invite link is no longer valid."
              : thunkErrorMessage(err)
        );
      });
  }, [user, code, dispatch, navigate]);

  if (!user) {
    return <AuthPage />;
  }

  return (
    <div className="join-via-link">
      <div className="join-via-link__card">
        {error ? (
          <>
            <h1 className="join-via-link__title">Couldn't join the room</h1>
            <p className="join-via-link__message" role="alert">
              {error}
            </p>
            <Link className="join-via-link__home" to="/">
              Back to home
            </Link>
          </>
        ) : (
          <>
            <h1 className="join-via-link__title">Joining room…</h1>
            <Skeleton width="100%" height="1rem" />
            <Skeleton width="70%" height="1rem" />
          </>
        )}
      </div>
    </div>
  );
}
