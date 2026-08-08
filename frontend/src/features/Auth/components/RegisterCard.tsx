import { useState } from "react";
import { useAppDispatch } from "@/app/store/hooks";
import { thunkErrorMessage } from "@/app/store/createAppThunk";
import "../Auth.css";
import { signupUser } from "../services/authSlice";
import Input from "@/shared/components/input/Input";
import Button from "@/shared/components/buttons/Button";
import {
  isValidEmail,
  validatePassword,
  passwordErrorMessage,
  PASSWORD_REQUIREMENTS,
} from "@/shared/utils/validation";

type Props = {
  name: string;
  email: string;
  username: string;
  password: string;
  setName: (v: string) => void;
  setEmail: (v: string) => void;
  setUsername: (v: string) => void;
  setPassword: (v: string) => void;
  switchToLogin: () => void;
};

export default function RegisterCard({
  name,
  email,
  username,
  password,
  setName,
  setEmail,
  setUsername,
  setPassword,
  switchToLogin,
}: Props) {
  const dispatch = useAppDispatch();
  const [confirmPassword, setConfirmPassword] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!name.trim() || !email.trim() || !username.trim() || !password) {
      setError("Please fill in every field.");
      return;
    }

    let valid = true;

    if (!isValidEmail(email)) {
      setEmailError("Please enter a valid email address");
      valid = false;
    } else {
      setEmailError("");
    }

    const passwordErrors = validatePassword(password);
    if (passwordErrors.length > 0) {
      setPasswordError(passwordErrorMessage(passwordErrors));
      valid = false;
    } else {
      setPasswordError("");
    }

    if (!valid) {
      setError(null);
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords don't match.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await dispatch(
        signupUser({
          name: name.trim(),
          email: email.trim(),
          username: username.trim(),
          password,
        })
      ).unwrap();
    } catch (err) {
      setError(thunkErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="auth-card" onSubmit={handleSubmit}>
      <h2>Register</h2>

      <Input
        placeholder="Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <Input
        placeholder="Email"
        type="email"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          if (emailError) setEmailError("");
        }}
        error={emailError || undefined}
      />

      <Input
        placeholder="Username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
      />

      <Input
        placeholder="Password"
        type="password"
        value={password}
        onChange={(e) => {
          setPassword(e.target.value);
          if (passwordError) setPasswordError("");
        }}
        error={passwordError || undefined}
        helperText={PASSWORD_REQUIREMENTS}
      />

      <Input
        placeholder="Confirm Password"
        type="password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
      />

      {error && (
        <p className="auth-card__error" role="alert">
          {error}
        </p>
      )}

      <Button type="submit" disabled={submitting}>
        {submitting ? "Creating account..." : "Register"}
      </Button>

      <p className="auth-card__account-exist">
        Already have an account? <span className="link" onClick={switchToLogin}>Login</span>
      </p>
    </form>
  );
}
