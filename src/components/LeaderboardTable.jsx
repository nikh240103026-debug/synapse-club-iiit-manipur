import { Trophy } from 'lucide-react';

/** Each row's bar shows points relative to the highest score in the list. */
const LeaderboardTable = ({ data, caption }) => {
  if (!data.length) return <p className="py-10">No rankings published for this period yet.</p>;
  const top = Math.max(...data.map((u) => u.points), 1);

  return (
    <table className="w-full table-fixed text-left">
      <caption className="sr-only">{caption}</caption>
      <thead className="text-sm">
        <tr>
          <th scope="col" className="w-16 pb-3 font-medium sm:w-20">Rank</th>
          <th scope="col" className="pb-3 font-medium">Member</th>
          <th scope="col" className="w-24 pb-3 text-right font-medium">XP / Points</th>
        </tr>
      </thead>
      <tbody>
        {data.map((user) => (
          <tr key={`${user.rank}-${user.name}`} className="group border-t border-current/20">
            <td className="py-4 align-top font-display text-xl font-bold">
              <span className={`inline-flex items-center gap-1.5 ${user.rank > 3 ? 'opacity-65' : ''}`}>
                {user.rank}
                {user.rank <= 3 && <Trophy size={15} aria-hidden="true" />}
              </span>
            </td>
            <td className="py-4 pr-4">
              <span className="font-medium">{user.name}</span>
              <span className="mt-2.5 flex h-2 items-center" aria-hidden="true">
                <span
                  className="h-1 rounded-full bg-current/40"
                  style={{ width: `calc(${(user.points / top) * 100}% - 10px)` }}
                />
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-current" />
              </span>
            </td>
            <td className="py-4 text-right align-top text-lg font-semibold tabular-nums">{user.points.toLocaleString('en-IN')}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

export default LeaderboardTable;
