import { useAppDispatch } from "@/app/store/hooks";
import "../Auth.css";
import { signupUser } from "../services/AuthSlice";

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

  return (
    <div className="auth-card">
      <h2>Register</h2>

      <input
        placeholder="Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <input
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <input
        placeholder="Username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
      />

      <input
        placeholder="Password"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      {/* no callback is needed, App.tsx will handle state if user gets added into Redux */}
      <button
        onClick={() =>
          dispatch(signupUser({ name, email, username, password }))
        }
      >
        Register
      </button>

      <p className="link" onClick={switchToLogin}>
        Already have an account? Login
      </p>
    </div>
  );
}
