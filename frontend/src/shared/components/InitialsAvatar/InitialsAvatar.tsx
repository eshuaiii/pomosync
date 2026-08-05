import "./InitialsAvatar.css";

type InitialsAvatarProps = {
  name: string;
  size?: number;
  className?: string;
};

// eslint-disable-next-line react-refresh/only-export-components -- small helper shared with the avatar
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function InitialsAvatar({
  name,
  size = 40,
  className = "",
}: InitialsAvatarProps) {
  return (
    <span
      className={`initials-avatar ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.4),
      }}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  );
}
