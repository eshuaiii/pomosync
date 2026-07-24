import { loginUser } from "../services/authSlice";
import { useAppDispatch } from "@/app/store/hooks";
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

  return (
    <div className="auth-card">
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

      {/* no callback is needed, App.tsx will handle state if user gets added into Redux */}
      <Button onClick={() => dispatch(loginUser({ email, password }))}>
        Login
      </Button>

      <p className="auth-card__account-exist">
        No account? <span className="link" onClick={switchToRegister}>Register</span>
      </p>
    </div>
  );
}
