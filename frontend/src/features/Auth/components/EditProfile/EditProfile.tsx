import { useRef, useState } from "react";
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
import { thunkErrorMessage } from "@/app/store/createAppThunk";
import {
  changeUserPassword,
  deleteUserAccount,
  removeUserPhoto,
  updateUserProfile,
  uploadUserPhoto,
} from "../../services/authSlice";
import "./EditProfile.css";
import Input from "@/shared/components/input/Input";
import IconButton from "@/shared/components/buttons/IconButton";

const DELETE_CONFIRM_PHRASE = "DELETE";
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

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

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photoSaving, setPhotoSaving] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  if (!user) return null;

  const handlePhotoSelect = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-selecting the same file
    if (!file) return;

    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError("Image must be 5MB or smaller");
      return;
    }

    setPhotoSaving(true);
    setPhotoError(null);
    try {
      await dispatch(uploadUserPhoto(file)).unwrap();
    } catch (err) {
      setPhotoError(thunkErrorMessage(err));
    } finally {
      setPhotoSaving(false);
    }
  };

  const handlePhotoRemove = async () => {
    setPhotoSaving(true);
    setPhotoError(null);
    try {
      await dispatch(removeUserPhoto()).unwrap();
    } catch (err) {
      setPhotoError(thunkErrorMessage(err));
    } finally {
      setPhotoSaving(false);
    }
  };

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
    } catch (err) {
      setError(thunkErrorMessage(err));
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
    } catch (err) {
      setPasswordError(thunkErrorMessage(err));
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
    } catch (err) {
      setError(thunkErrorMessage(err));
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
        <IconButton
          type="button"
          variant="tertiary"
          className="edit-profile__close"
          onClick={onClose}
          aria-label="Close"
        >
          <CloseIcon fontSize="small" />
        </IconButton>

        <h1 className="edit-profile__title">Edit Profile</h1>

        <div className="edit-profile__avatar-block">
          {user.profilePhoto ? (
            <img
              className="edit-profile__avatar-image"
              src={user.profilePhoto}
              alt={`${user.name}'s profile photo`}
            />
          ) : (
            <InitialsAvatar name={name || user.name} size={96} />
          )}
          <div className="edit-profile__avatar-actions">
            <button
              type="button"
              className="edit-profile__change"
              onClick={() => fileInputRef.current?.click()}
              disabled={photoSaving}
            >
              {photoSaving
                ? "Saving..."
                : user.profilePhoto
                  ? "Change photo"
                  : "Upload photo"}
            </button>
            {user.profilePhoto && (
              <button
                type="button"
                className="edit-profile__change edit-profile__photo-remove"
                onClick={handlePhotoRemove}
                disabled={photoSaving}
              >
                Remove
              </button>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={handlePhotoSelect}
          />
          {photoError && <p className="edit-profile__error">{photoError}</p>}
        </div>

        <label className="edit-profile__field">
          <span className="edit-profile__label">Name</span>
          <Input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>

        <label className="edit-profile__field">
          <span className="edit-profile__label">Username</span>
          <Input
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
              <Input
                type="password"
                placeholder="Current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
              />
              <Input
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
            <Input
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
          <Input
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
            <Input
              type="text"
              placeholder={`Type "${DELETE_CONFIRM_PHRASE}" to confirm`}
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
            />
            <Button
              variant="danger"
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
