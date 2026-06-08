interface BadgeProps {
  label: string;
  severity: "SUCCESS" | "DANGER" | "INFO";
}

export function Badge({ label, severity }: BadgeProps) {
  const colors =
    severity === "SUCCESS"
      ? "bg-green-100 text-green-700"
      : severity === "DANGER"
      ? "bg-red-100 text-red-700"
      : "bg-blue-100 text-blue-700";

  return (
    <span className={`px-2 py-1 text-xs rounded ${colors}`}>
      {label}
    </span>
  );
}