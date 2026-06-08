interface StatCardProps {
  label: string;
  value: number | string;
  icon?: string;
  color?: string;
}

export default function StatCard({
  label,
  value,
  icon,
  color = 'bg-gray-100',
}: StatCardProps) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <h3 className="text-2xl font-bold text-gray-900 mt-1">
            {value}
          </h3>
        </div>

        {icon && (
          <div
            className={`w-12 h-12 rounded-full flex items-center justify-center text-xl ${color}`}
          >
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}