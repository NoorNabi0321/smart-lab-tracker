type Props = {
  current: number;
  initial: number;
  unit: string;
};

export function QuantityBar({ current, initial, unit }: Props) {
  const percent = initial ? (current / initial) * 100 : 0;

  return (
    <div className="w-full">
      <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
        <div
          className="h-2 bg-green-500 transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>

      <p className="text-xs text-gray-500 mt-1">
        {current.toFixed(1)} / {initial} {unit}
      </p>
    </div>
  );
}