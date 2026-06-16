import reactLogo from "../assets/react.svg";
import viteLogo from "../assets/vite.svg";
import heroImg from "../assets/hero.png";
import "./App.css";

import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { increment } from "@/features/example/exampleSlice";

function App() {
  const dispatch = useAppDispatch();

  const count = useAppSelector(
    (state) => state.example.value
  );

  return (
    <section id="center">
      <div className="hero">
        <img src={heroImg} className="base" width="170" height="179" alt="" />
        <img src={reactLogo} className="framework" alt="React logo" />
        <img src={viteLogo} className="vite" alt="Vite logo" />
      </div>

      <h1>Redux Counter Example</h1>

      <p>Count is {count}</p>

      <button
        type="button"
        className="counter"
        onClick={() => dispatch(increment())}
      >
        Increment
      </button>
    </section>
  );
}

export default App;