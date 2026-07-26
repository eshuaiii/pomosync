import { useState } from "react";

import { useAppSelector } from "@/app/store/hooks";
import InitialsAvatar from "@/shared/components/InitialsAvatar/InitialsAvatar";
import EditProfile from "../EditProfile/EditProfile";
import "./ProfileMenu.css";

export default function ProfileMenu() {
  const user = useAppSelector((state) => state.auth.userProfile);
  const [open, setOpen] = useState(false);

  if (!user) return null;

  return (
    <>
      <button
        type="button"
        className="profile-menu__trigger"
        onClick={() => setOpen(true)}
        aria-label="Edit profile"
        title="Edit profile"
      >
        <InitialsAvatar name={user.name} size={40} />
      </button>

      {open && <EditProfile onClose={() => setOpen(false)} />}
    </>
  );
}
