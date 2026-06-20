import { useState } from "react";

import LoginCard from "./components/LoginCard";
import RegisterCard from "./components/RegisterCard";

import "./Auth.css";

type Mode = "login" | "register";

export default function AuthPage() {
  const [mode, setMode] = useState<Mode>("login");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div className="auth-page">
      {mode === "login" ? (
        <LoginCard
          email={email}
          password={password}
          setEmail={setEmail}
          setPassword={setPassword}
          switchToRegister={() => setMode("register")}
        />
      ) : (
        <RegisterCard
          name={name}
          email={email}
          username={username}
          password={password}
          setName={setName}
          setEmail={setEmail}
          setUsername={setUsername}
          setPassword={setPassword}
          switchToLogin={() => setMode("login")}
        />
      )}
    </div>
  );
}
