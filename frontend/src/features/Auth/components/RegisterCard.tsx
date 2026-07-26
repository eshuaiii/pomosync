import { useState } from "react";

import { useAppDispatch } from "@/app/store/hooks";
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

  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const handleRegister = () => {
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

    if (!valid) return;

    dispatch(signupUser({ name, email, username, password }));
  };

  return (
    <div className="auth-card">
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

      {/* no callback is needed, App.tsx will handle state if user gets added into Redux */}
      <Button onClick={handleRegister}>Register</Button>

      <p className="auth-card__account-exist">
        Already have an account? <span className="link" onClick={switchToLogin}>Login</span>
      </p>
    </div>
  );
}
