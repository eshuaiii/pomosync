import "./auth.css";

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

      <button>Login</button>

      <p className="link" onClick={switchToRegister}>
        No account? Register
      </p>
    </div>
  );
}