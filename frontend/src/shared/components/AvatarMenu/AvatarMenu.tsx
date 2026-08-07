import { useState } from "react";
import { useNavigate } from "react-router";
import PersonIcon from "@mui/icons-material/Person";
import PaletteIcon from "@mui/icons-material/Palette";
import LogoutIcon from "@mui/icons-material/Logout";

import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { logoutUser } from "@/features/Auth/services/authSlice";
import EditProfile from "@/features/Auth/components/EditProfile/EditProfile";
import Menu from "@/shared/components/menu/Menu";
import InitialsAvatar from "@/shared/components/InitialsAvatar/InitialsAvatar";
import ThemePicker from "@/shared/components/ThemePicker/ThemePicker";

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
  const [themeOpen, setThemeOpen] = useState(false);

  if (!user) return null;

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
            label: "Theme",
            icon: <PaletteIcon fontSize="small" />,
            onClick: () => setThemeOpen(true),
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
        {user.profilePhoto ? (
          <img
            className="avatar-menu__image"
            src={user.profilePhoto}
            alt={user.name || user.username}
          />
        ) : (
          <InitialsAvatar
            name={user.name || user.username}
            size={36}
            className="avatar-menu__image"
          />
        )}
      </Menu>

      {editOpen && <EditProfile onClose={() => setEditOpen(false)} />}
      {themeOpen && <ThemePicker onClose={() => setThemeOpen(false)} />}
    </>
  );
}
