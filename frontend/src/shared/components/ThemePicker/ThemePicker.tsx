import CloseIcon from "@mui/icons-material/Close";
import CheckIcon from "@mui/icons-material/Check";

import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { setTheme, THEME_OPTIONS } from "@/app/store/themeSlice";
import IconButton from "@/shared/components/buttons/IconButton";

import "./ThemePicker.css";

interface ThemePickerProps {
  onClose: () => void;
}

/**
 * Modal for choosing a colour theme. The choice applies instantly,
 * only affects the current user, and is saved on this device.
 */
export default function ThemePicker({ onClose }: ThemePickerProps) {
  const dispatch = useAppDispatch();
  const currentTheme = useAppSelector((state) => state.theme.current);

  return (
    <div className="theme-picker__overlay" onClick={onClose}>
      <div
        className="theme-picker"
        role="dialog"
        aria-modal="true"
        aria-label="Theme"
        onClick={(e) => e.stopPropagation()}
      >
        <IconButton
          type="button"
          variant="tertiary"
          className="theme-picker__close"
          onClick={onClose}
          aria-label="Close"
        >
          <CloseIcon fontSize="small" />
        </IconButton>

        <h1 className="theme-picker__title">Theme</h1>
        <p className="theme-picker__hint">
          Pick your colour palette. Only affects you, saved on this device.
        </p>

        <div className="theme-picker__options">
          {THEME_OPTIONS.map((option) => {
            const selected = option.id === currentTheme;
            return (
              <button
                key={option.id}
                type="button"
                className={`theme-picker__option ${
                  selected ? "theme-picker__option--selected" : ""
                }`}
                aria-pressed={selected}
                onClick={() => dispatch(setTheme(option.id))}
              >
                <span
                  className="theme-picker__swatch"
                  style={{ background: option.preview.background }}
                >
                  <span
                    className="theme-picker__swatch-accent"
                    style={{ background: option.preview.accent }}
                  >
                    {selected && <CheckIcon fontSize="inherit" />}
                  </span>
                </span>
                <span className="theme-picker__label">{option.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
