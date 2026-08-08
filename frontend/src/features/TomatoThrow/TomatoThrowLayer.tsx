import { useCallback, useEffect, useRef, useState } from "react";
import TomatoThrow from "./TomatoThrow";

const EDITABLE_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"]);

interface ThrowInstance {
  id: string;
  x: number;
  y: number;
}

export default function TomatoThrowLayer() {
  const [throws, setThrows] = useState<ThrowInstance[]>([]);
  const holdingRef = useRef(false);

  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null): boolean => {
      const el = target as HTMLElement | null;
      return Boolean(el && (EDITABLE_TAGS.has(el.tagName) || el.isContentEditable));
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "t" || e.repeat) return;
      if (isTypingTarget(e.target)) return;
      holdingRef.current = true;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "t") return;
      holdingRef.current = false;
    };

    const handleBlur = () => {
      holdingRef.current = false;
    };

    const handleClick = (e: MouseEvent) => {
      if (!holdingRef.current) return;
      if (isTypingTarget(e.target)) return;

      e.preventDefault();
      e.stopPropagation();

      const x = (e.clientX / window.innerWidth) * 100;
      const y = (e.clientY / window.innerHeight) * 100;
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      setThrows((prev) => [...prev, { id, x, y }]);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);
    window.addEventListener("click", handleClick, true);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("click", handleClick, true);
    };
  }, []);

  const handleComplete = useCallback((id: string) => {
    setThrows((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <>
      {throws.map(({ id, x, y }) => (
        <TomatoThrow
          key={id}
          targetX={x}
          targetY={y}
          onComplete={() => handleComplete(id)}
        />
      ))}
    </>
  );
}