import { loginUser } from "../services/AuthSlice";
import { useAppDispatch } from "@/app/store/hooks";
import "../Auth.css";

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
  /* TODO: add error handling:
  const error = useAppSelector(state => state.books.error);

return (
    <div>
        {error && <p className="error">{error}</p>}
        <button onClick={() => dispatch(fetchBooks())}>Load Books</button>
    </div>
);
  */

  return (
    <div className="auth-card">
      <h2>Login</h2>

      <input
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <input
        placeholder="Password"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      {/* no callback is needed, App.tsx will handle state if user gets added into Redux */}
      <button onClick={() => dispatch(loginUser({ email, password }))}>
        Login
      </button>

      <p className="link" onClick={switchToRegister}>
        No account? Register
      </p>
    </div>
  );
}
