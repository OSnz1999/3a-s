export function ScoreBadge({ score }) {
  const getColor = () => {
    if (score === 100) return 'bg-green-500';
    if (score === 66) return 'bg-blue-500';
    if (score === 33) return 'bg-yellow-500';
    return 'bg-gray-400';
  };

  return (
    <div
      className={`${getColor()} text-white rounded-full w-16 h-16 flex items-center justify-center font-bold text-xl shadow-lg`}
    >
      {score}
    </div>
  );
}
