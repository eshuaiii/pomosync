import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import "./Menu.css";
import Button from "../buttons/Button";
import IconButton from "@/shared/components/buttons/IconButton";

interface MenuProps {
  items: MenuItem[];
  children: React.ReactNode;
}

interface MenuItem {
  label: string;
  icon?: ReactNode;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export default function Menu({
  children,
  items,
}: MenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClick);
    return () =>
      document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div className="menu" ref={ref}>
      <IconButton
        variant="tertiary"
        onClick={() => setOpen((o) => !o)}
      >
        {children}
      </IconButton>

      {open && (
        <div className="menu__popup">
          {items.map((item) => (
            <Button
              key={item.label}
              variant="tertiary"
              className={`menu__item ${
                item.danger ? "menu__item--danger" : ""
              }`}
              disabled={item.disabled}
              onClick={() => {
                item.onClick();
                setOpen(false);
              }}
            >
              {item.icon}

              <span>{item.label}</span>
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}