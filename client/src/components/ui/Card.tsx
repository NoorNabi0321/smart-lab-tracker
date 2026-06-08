export function Card({
  children,
  className = "",
  onClick
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={`
        bg-white 
        rounded-2xl 
        shadow-sm 
        border 
        border-gray-100 
        hover:shadow-md 
        transition 
        ${onClick ? "cursor-pointer" : ""}
        ${className}
      `}
    >
      {children}
    </div>
  );
}