import { and, asc, eq, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import { attendances, players, sessions } from "@/db/schema";
import { summarizeYearlyRecap, type YearlyRecap } from "./recap-summary";
import { calculateSplit, type SplitAttendee, type SplitSession } from "./split";

type RecapSession = SplitSession & {
  id: number;
  date: string;
  venue: string | null;
  attendees: (SplitAttendee & { playerId: number; name: string })[];
};

export async function getYearlyRecap(year: number): Promise<YearlyRecap> {
  const rows = await db
    .select({
      sessionId: sessions.id,
      date: sessions.date,
      venue: sessions.venue,
      courts: sessions.courts,
      courtRatePerHour: sessions.courtRatePerHour,
      shuttlePrice: sessions.shuttlePrice,
      shuttlesUsed: sessions.shuttlesUsed,
      drinksTotal: sessions.drinksTotal,
      snackTotal: sessions.snackTotal,
      attendanceId: attendances.id,
      playerId: players.id,
      playerName: players.name,
      startHour: attendances.startHour,
      endHour: attendances.endHour,
      joinedDrinks: attendances.joinedDrinks,
      joinedSnack: attendances.joinedSnack,
    })
    .from(sessions)
    .leftJoin(attendances, eq(attendances.sessionId, sessions.id))
    .leftJoin(players, eq(players.id, attendances.playerId))
    .where(
      and(
        gte(sessions.date, `${year}-01-01`),
        lte(sessions.date, `${year}-12-31`),
      ),
    )
    .orderBy(asc(sessions.date), asc(sessions.id));

  const grouped = new Map<number, RecapSession>();
  for (const row of rows) {
    let group = grouped.get(row.sessionId);
    if (!group) {
      group = {
        id: row.sessionId,
        date: row.date,
        venue: row.venue,
        courts: row.courts,
        courtRatePerHour: row.courtRatePerHour,
        shuttlePrice: row.shuttlePrice,
        shuttlesUsed: row.shuttlesUsed,
        drinksTotal: row.drinksTotal,
        snackTotal: row.snackTotal,
        attendees: [],
      };
      grouped.set(row.sessionId, group);
    }

    if (row.attendanceId !== null) {
      if (
        row.playerId === null ||
        row.playerName === null ||
        row.startHour === null ||
        row.endHour === null ||
        row.joinedDrinks === null ||
        row.joinedSnack === null
      ) {
        throw new Error(`Attendance ${row.attendanceId} is incomplete.`);
      }
      group.attendees.push({
        id: row.attendanceId,
        playerId: row.playerId,
        name: row.playerName,
        startHour: row.startHour,
        endHour: row.endHour,
        joinedDrinks: row.joinedDrinks,
        joinedSnack: row.joinedSnack,
      });
    }
  }

  const summaries = Array.from(grouped.values(), (session) => ({
    date: session.date,
    venue: session.venue,
    spent:
      session.attendees.length > 0
        ? calculateSplit(session, session.attendees).totalSpent
        : 0,
    attendees: session.attendees.map((attendee) => ({
      playerId: attendee.playerId,
      name: attendee.name,
      hours: Math.max(0, attendee.endHour - attendee.startHour),
    })),
  }));
  return summarizeYearlyRecap(year, summaries);
}
