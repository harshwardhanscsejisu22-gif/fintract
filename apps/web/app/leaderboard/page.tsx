import { LeaderboardTable } from "@/components/leaderboard/LeaderboardTable";

export const metadata = { title: "Leaderboard — ForesightX" };

export default function LeaderboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Leaderboard</h1>
        <p className="text-sm text-muted-foreground">
          Top forecasters ranked by reputation, win rate, and total Forecast Points.
        </p>
      </div>
      <LeaderboardTable />
    </div>
  );
}
