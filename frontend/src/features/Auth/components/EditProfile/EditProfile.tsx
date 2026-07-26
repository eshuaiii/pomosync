import { useState } from "react";
import { useNavigate } from "react-router";
import CloseIcon from "@mui/icons-material/Close";

import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { disconnectSocket } from "@/app/socket";
import Button from "@/shared/components/buttons/Button";
import InitialsAvatar from "@/shared/components/InitialsAvatar/InitialsAvatar";
import {
  isValidEmail,
  validatePassword,
  passwordErrorMessage,
  PASSWORD_REQUIREMENTS,
} from "@/shared/utils/validation";
import {
  changeUserPassword,
  deleteUserAccount,
  updateUserProfile,
} from "../../services/authSlice";
import "./EditProfile.css";

const DELETE_CONFIRM_PHRASE = "DELETE";

interface EditProfileProps {
  onClose: () => void;
}

export default function EditProfile({ onClose }: EditProfileProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.userProfile);

  const [name, setName] = useState(user?.name ?? "");
  const [username, setUsername] = useState(user?.username ?? "");

  const [emailEditing, setEmailEditing] = useState(false);
  const [email, setEmail] = useState(user?.email ?? "");

  const [passwordOpen, setPasswordOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);

  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) return null;

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const updates: {
        name?: string;
        username?: string;
        email?: string;
      } = {};

      const trimmedName = name.trim();
      const trimmedUsername = username.trim();
      const trimmedEmail = email.trim();

      if (trimmedName && trimmedName !== user.name) {
        updates.name = trimmedName;
      }
      if (trimmedUsername && trimmedUsername !== user.username) {
        updates.username = trimmedUsername;
      }
      if (emailEditing && trimmedEmail && trimmedEmail !== user.email) {
        if (!isValidEmail(trimmedEmail)) {
          setError("Please enter a valid email address");
          setSaving(false);
          return;
        }
        updates.email = trimmedEmail;
      }

      if (Object.keys(updates).length > 0) {
        await dispatch(updateUserProfile(updates)).unwrap();
      }

      onClose();
    } catch (err: any) {
      setError(
        typeof err === "string" ? err : err?.message ?? "Failed to update profile"
      );
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordUpdate = async () => {
    setPasswordError(null);
    setPasswordSuccess(false);

    if (!currentPassword) {
      setPasswordError("Please enter your current password");
      return;
    }

    const newPasswordErrors = validatePassword(newPassword);
    if (newPasswordErrors.length > 0) {
      setPasswordError(passwordErrorMessage(newPasswordErrors));
      return;
    }

    setPasswordSaving(true);
    try {
      await dispatch(
        changeUserPassword({ currentPassword, newPassword })
      ).unwrap();
      setPasswordSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setPasswordOpen(false);
    } catch (err: any) {
      setPasswordError(
        typeof err === "string" ? err : err?.message ?? "Failed to change password"
      );
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleDelete = async () => {
    if (deleteConfirm.trim() !== DELETE_CONFIRM_PHRASE) return;

    setDeleting(true);
    setError(null);
    try {
      await dispatch(deleteUserAccount()).unwrap();
      disconnectSocket();
      navigate("/");
    } catch (err: any) {
      setError(
        typeof err === "string" ? err : err?.message ?? "Failed to delete account"
      );
      setDeleting(false);
    }
  };

  return (
    <div className="edit-profile__overlay" onClick={onClose}>
      <div
        className="edit-profile"
        role="dialog"
        aria-modal="true"
        aria-label="Edit Profile"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="edit-profile__close"
          onClick={onClose}
          aria-label="Close"
        >
          <CloseIcon fontSize="small" />
        </button>

        <h1 className="edit-profile__title">Edit Profile</h1>

        <div className="edit-profile__avatar-block">
          <InitialsAvatar name={name || user.name} size={96} />
        </div>

        <label className="edit-profile__field">
          <span className="edit-profile__label">Name</span>
          <input
            className="edit-profile__input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>

        <label className="edit-profile__field">
          <span className="edit-profile__label">Username</span>
          <input
            className="edit-profile__input"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </label>

        <div className="edit-profile__field">
          <div className="edit-profile__label-row">
            <span className="edit-profile__label">Password</span>
            <button
              type="button"
              className="edit-profile__change"
              onClick={() => {
                setPasswordOpen((open) => !open);
                setPasswordError(null);
                setPasswordSuccess(false);
              }}
            >
              {passwordOpen ? "Cancel" : "Change"}
            </button>
          </div>

          {passwordOpen ? (
            <div className="edit-profile__subsection">
              <input
                className="edit-profile__input"
                type="password"
                placeholder="Current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
              />
              <input
                className="edit-profile__input"
                type="password"
                placeholder="New password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
              />
              <p className="edit-profile__hint">{PASSWORD_REQUIREMENTS}</p>
              {passwordError && (
                <p className="edit-profile__error">{passwordError}</p>
              )}
              <Button
                variant="primary"
                onClick={handlePasswordUpdate}
                disabled={passwordSaving}
              >
                {passwordSaving ? "Updating..." : "Update Password"}
              </Button>
            </div>
          ) : (
            <input
              className="edit-profile__input"
              type="password"
              value="************"
              disabled
              readOnly
            />
          )}
          {passwordSuccess && !passwordOpen && (
            <p className="edit-profile__success">Password updated.</p>
          )}
        </div>

        <div className="edit-profile__field">
          <div className="edit-profile__label-row">
            <span className="edit-profile__label">Email</span>
            <button
              type="button"
              className="edit-profile__change"
              onClick={() => {
                if (emailEditing) setEmail(user.email);
                setEmailEditing((editing) => !editing);
              }}
            >
              {emailEditing ? "Cancel" : "Change"}
            </button>
          </div>
          <input
            className={`edit-profile__input ${
              emailEditing ? "" : "edit-profile__input--muted"
            }`}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={!emailEditing}
            readOnly={!emailEditing}
          />
        </div>

        {error && <p className="edit-profile__error">{error}</p>}

        <div className="edit-profile__divider" />

        <div className="edit-profile__danger">
          <h2 className="edit-profile__danger-title">Delete account</h2>
          <p className="edit-profile__danger-text">
            Deleting your account removes all of your information from our
            database. This cannot be undone.
          </p>
          <div className="edit-profile__danger-row">
            <input
              className="edit-profile__input"
              type="text"
              placeholder={`Type "${DELETE_CONFIRM_PHRASE}" to confirm`}
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
            />
            <Button
              variant="secondary"
              className="edit-profile__delete-button"
              disabled={
                deleting || deleteConfirm.trim() !== DELETE_CONFIRM_PHRASE
              }
              onClick={handleDelete}
            >
              {deleting ? "Deleting..." : "Delete"}
            </Button>
          </div>
        </div>

        <div className="edit-profile__actions">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </Button>
        </div>
      </div>
    </div>
  );
}
