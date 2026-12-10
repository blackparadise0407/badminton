import { describe, expect, it } from "vitest";
import { summarizeYearlyRecap } from "./recap-summary";

describe("summarizeYearlyRecap", () => {
  it("summarizes sessions, player hours, venues, monthly activity, and costs", () => {
    const recap = summarizeYearlyRecap(2026, [
      {
        date: "2026-01-12",
        venue: "Court A",
        spent: 200000,
        attendees: [
          { playerId: 1, name: "Alex", hours: 2 },
          { playerId: 2, name: "Bo", hours: 1.5 },
        ],
      },
      {
        date: "2026-01-26",
        venue: "Court A",
        spent: 100000,
        attendees: [{ playerId: 1, name: "Alex", hours: 2 }],
      },
      {
        date: "2026-02-02",
        venue: null,
        spent: 0,
        attendees: [],
      },
    ]);

    expect(recap).toMatchObject({
      totalSessions: 3,
      sessionsWithPlayers: 2,
      attendanceCount: 3,
      playerHours: 5.5,
      totalSpent: 300000,
      averageSpendPerSession: 150000,
      topPlayers: [
        { id: 1, name: "Alex", sessions: 2, hours: 4 },
        { id: 2, name: "Bo", sessions: 1, hours: 1.5 },
      ],
      topVenue: { name: "Court A", sessions: 2 },
    });
    expect(recap.months.slice(0, 3)).toEqual([
      { month: 1, sessions: 2 },
      { month: 2, sessions: 1 },
      { month: 3, sessions: 0 },
    ]);
  });

  it("returns empty aggregates when there are no sessions", () => {
    expect(summarizeYearlyRecap(2026, [])).toMatchObject({
      totalSessions: 0,
      sessionsWithPlayers: 0,
      attendanceCount: 0,
      playerHours: 0,
      totalSpent: 0,
      averageSpendPerSession: 0,
      topPlayers: [],
      topVenue: null,
    });
  });
});
