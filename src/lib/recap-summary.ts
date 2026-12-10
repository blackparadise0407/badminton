export type RecapMonth = {
  month: number;
  sessions: number;
};

export type RecapPlayer = {
  id: number;
  name: string;
  sessions: number;
  hours: number;
};

export type YearlyRecap = {
  year: number;
  totalSessions: number;
  sessionsWithPlayers: number;
  attendanceCount: number;
  playerHours: number;
  totalSpent: number;
  averageSpendPerSession: number;
  months: RecapMonth[];
  topPlayers: RecapPlayer[];
  topVenue: { name: string; sessions: number } | null;
};

export type RecapSessionSummaryInput = {
  date: string;
  venue: string | null;
  spent: number;
  attendees: { playerId: number; name: string; hours: number }[];
};

export function summarizeYearlyRecap(
  year: number,
  sessions: RecapSessionSummaryInput[],
): YearlyRecap {
  const months: RecapMonth[] = Array.from({ length: 12 }, (_, index) => ({
    month: index + 1,
    sessions: 0,
  }));
  const playerStats = new Map<number, RecapPlayer>();
  const venueCounts = new Map<string, number>();
  let attendanceCount = 0;
  let playerHours = 0;
  let totalSpent = 0;
  let sessionsWithPlayers = 0;

  for (const session of sessions) {
    const month = Number(session.date.slice(5, 7));
    months[month - 1].sessions++;
    if (session.venue?.trim()) {
      const venue = session.venue.trim();
      venueCounts.set(venue, (venueCounts.get(venue) ?? 0) + 1);
    }
    if (session.attendees.length === 0) continue;

    sessionsWithPlayers++;
    totalSpent += session.spent;
    for (const attendee of session.attendees) {
      attendanceCount++;
      playerHours += attendee.hours;
      const player = playerStats.get(attendee.playerId) ?? {
        id: attendee.playerId,
        name: attendee.name,
        sessions: 0,
        hours: 0,
      };
      player.sessions++;
      player.hours += attendee.hours;
      playerStats.set(attendee.playerId, player);
    }
  }

  const topPlayers = Array.from(playerStats.values())
    .sort(
      (a, b) =>
        b.sessions - a.sessions ||
        b.hours - a.hours ||
        a.name.localeCompare(b.name),
    )
    .slice(0, 3);
  const topVenue =
    Array.from(venueCounts, ([name, count]) => ({ name, sessions: count }))
      .sort((a, b) => b.sessions - a.sessions || a.name.localeCompare(b.name))[0] ??
    null;

  return {
    year,
    totalSessions: sessions.length,
    sessionsWithPlayers,
    attendanceCount,
    playerHours,
    totalSpent,
    averageSpendPerSession:
      sessionsWithPlayers > 0 ? totalSpent / sessionsWithPlayers : 0,
    months,
    topPlayers,
    topVenue,
  };
}
