import { useState } from "react";
import { loginUser } from "../services/authSlice";
import { useAppDispatch } from "@/app/store/hooks";
import { thunkErrorMessage } from "@/app/store/createAppThunk";
import { isValidEmail } from "@/shared/utils/validation";
import "../Auth.css";
import Input from "@/shared/components/input/Input";
import Button from "@/shared/components/buttons/Button";

type Props = {
  email: string;
  password: string;
  setEmail: (v: string) => void;
  setPassword: (v: string) => void;
  switchToRegister: () => void;
};

export default function LoginCard({
  email,
  password,
  setEmail,
  setPassword,
  switchToRegister,
}: Props) {
  const dispatch = useAppDispatch();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }
    if (!isValidEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await dispatch(loginUser({ email: email.trim(), password })).unwrap();
    } catch (err) {
      setError(thunkErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="auth-card" onSubmit={handleSubmit}>
      <h2>Login</h2>

      <Input
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <Input
        placeholder="Password"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      {error && (
        <p className="auth-card__error" role="alert">
          {error}
        </p>
      )}

      <Button type="submit" disabled={submitting}>
        {submitting ? "Logging in..." : "Login"}
      </Button>

      <p className="auth-card__account-exist">
        No account? <span className="link" onClick={switchToRegister}>Register</span>
      </p>
    </form>
  );
}
