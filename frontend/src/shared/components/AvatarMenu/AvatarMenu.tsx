import { useState } from "react";
import { useNavigate } from "react-router";
import PersonIcon from "@mui/icons-material/Person";
import LogoutIcon from "@mui/icons-material/Logout";

import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { logoutUser } from "@/features/Auth/services/authSlice";
import EditProfile from "@/features/Auth/components/EditProfile/EditProfile";
import Menu from "@/shared/components/menu/Menu";
import testAvatar from "@/assets/test.png";

import "./AvatarMenu.css";

/**
 * Avatar dropdown for profile and logging out, can be reused on all pages.
 * "Edit Profile" opens the EditProfile modal.
 */
export default function AvatarMenu() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.userProfile);
  const [editOpen, setEditOpen] = useState(false);

  if (!user) return null;

  const avatarSrc = user.profilePhoto || testAvatar;

  return (
    <>
      <Menu
        items={[
          {
            label: "Edit Profile",
            icon: <PersonIcon fontSize="small" />,
            onClick: () => setEditOpen(true),
          },
          {
            label: "Log out",
            icon: <LogoutIcon fontSize="small" />,
            danger: true,
            onClick: () => {
              dispatch(logoutUser());
              navigate("/");
            },
          },
        ]}
      >
        <img
          className="avatar-menu__image"
          src={avatarSrc}
          alt={user.name || user.username}
        />
      </Menu>

      {editOpen && <EditProfile onClose={() => setEditOpen(false)} />}
    </>
  );
}
