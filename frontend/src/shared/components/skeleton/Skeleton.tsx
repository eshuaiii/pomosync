import "./Skeleton.css";

type SkeletonProps = {
  width?: string | number;
  height?: string | number;
  circle?: boolean;
  className?: string;
};

export default function Skeleton({
  width,
  height,
  circle = false,
  className = "",
}: SkeletonProps) {
  return (
    <span
      className={`skeleton ${circle ? "skeleton--circle" : ""} ${className}`}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}
