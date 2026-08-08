import { useEffect, useRef, useState } from "react";
import "./TomatoThrow.css";

const LAUNCH_SIDES = ["left", "right", "top-left", "top-right"] as const;
type LaunchSide = (typeof LAUNCH_SIDES)[number];

interface TomatoThrowProps {
  targetX?: number;
  targetY?: number;
  onComplete?: () => void;
}

type Phase = "flying" | "splat" | "done";

export default function TomatoThrow({
  onComplete,
  targetX = 50,
  targetY = 50,
}: TomatoThrowProps) {
  const [phase, setPhase] = useState<Phase>("flying");
  const launchSide = useRef<LaunchSide>(
    LAUNCH_SIDES[Math.floor(Math.random() * LAUNCH_SIDES.length)]
  );
  const spins = useRef(3 + Math.floor(Math.random() * 3));

  useEffect(() => {
    const flightTimer = setTimeout(() => setPhase("splat"), 500);
    const doneTimer = setTimeout(() => {
      setPhase("done");
      onComplete?.();
    }, 500 + 650);

    return () => {
      clearTimeout(flightTimer);
      clearTimeout(doneTimer);
    };
  }, [onComplete]);

  if (phase === "done") return null;

  return (
    <div
      className="tomato-throw-overlay"
      style={
        {
          "--target-x": `${targetX}%`,
          "--target-y": `${targetY}%`,
        } as React.CSSProperties
      }
      aria-hidden="true"
    >
      {phase === "flying" && (
        <div
          className={`tomato-throw__projectile tomato-throw__projectile--${launchSide.current}`}
          style={{ "--spins": spins.current } as React.CSSProperties}
        >
          <TomatoSvg />
        </div>
      )}

      {phase === "splat" && (
        <div className="tomato-throw__splat">
          <SplatSvg />
        </div>
      )}
    </div>
  );
}

function TomatoSvg() {
  return (
    <svg viewBox="0 0 64 64" className="tomato-throw__tomato-svg">
      <ellipse cx="32" cy="34" rx="26" ry="24" fill="#e0402c" />
      <ellipse cx="23" cy="25" rx="7" ry="5" fill="#f2705a" opacity="0.6" />
      <path
        d="M32 10 C28 4, 20 4, 18 8 C24 6, 28 8, 30 12 C32 8, 38 6, 44 8 C40 4, 34 4, 32 10 Z"
        fill="#3f8f3f"
      />
      <circle cx="32" cy="10" r="3" fill="#2f6b2f" />
    </svg>
  );
}

function SplatSvg() {
  return (
    <svg viewBox="0 0 200 200" className="tomato-throw__splat-svg">
      <g fill="#d13a24">
        <path d="M100 100 C60 70, 20 90, 10 100 C30 95, 55 105, 70 100 C40 110, 20 130, 15 150 C40 130, 65 120, 80 105 C70 140, 75 170, 90 185 C90 155, 95 125, 105 105 C115 140, 130 165, 150 175 C130 145, 120 120, 110 100 C135 115, 165 115, 185 105 C155 100, 130 95, 115 90 C145 80, 170 60, 180 40 C150 60, 120 75, 100 100 Z" />
      </g>
      <g fill="#a82c1a" opacity="0.7">
        <circle cx="70" cy="90" r="4" />
        <circle cx="130" cy="85" r="3" />
        <circle cx="150" cy="120" r="5" />
        <circle cx="55" cy="130" r="3" />
        <circle cx="95" cy="160" r="4" />
      </g>
    </svg>
  );
}