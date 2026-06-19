import "./auth.css";

type Props = {
  name: string;
  email: string;
  password: string;
  setName: (v: string) => void;
  setEmail: (v: string) => void;
  setPassword: (v: string) => void;
  switchToLogin: () => void;
};

export default function RegisterCard({
  name,
  email,
  password,
  setName,
  setEmail,
  setPassword,
  switchToLogin,
}: Props) {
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
        placeholder="Password"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      <button>Register</button>

      <p className="link" onClick={switchToLogin}>
        Already have an account? Login
      </p>
    </div>
  );
}