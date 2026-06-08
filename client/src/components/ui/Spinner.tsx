type SpinnerProps = {
  size?: "sm" | "md" | "lg";
};

export function Spinner({ size = "md" }: SpinnerProps) {
  const sizeClass =
    size === "sm"
      ? "w-4 h-4"
      : size === "lg"
      ? "w-10 h-10"
      : "w-6 h-6";

  return (
    <div className={`animate-spin border-2 border-gray-300 border-t-blue-500 rounded-full ${sizeClass}`} />
  );
}