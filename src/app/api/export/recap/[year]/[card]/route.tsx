import { ImageResponse } from "next/og";
import type { ReactNode } from "react";
import { getYearlyRecap } from "@/lib/recap";
import { todayVN } from "@/lib/payments";
import { vnd } from "@/lib/format";
import { loadFonts } from "@/lib/og";
import { translate, type Language } from "@/lib/i18n";
import { jsonNoStore, requireAuthenticatedRequest } from "@/app/api/app/_auth";

type RecapCardId = "overview" | "activity" | "players" | "venue" | "spending";
const recapCards: RecapCardId[] = [
  "overview",
  "activity",
  "players",
  "venue",
  "spending",
];
const isRecapCard = (card: string): card is RecapCardId =>
  recapCards.some((candidate) => candidate === card);

export async function GET(
  request: Request,
  { params }: { params: Promise<{ year: string; card: string }> },
) {
  const unauthorized = await requireAuthenticatedRequest();
  if (unauthorized) return unauthorized;

  const { year: yearParam, card } = await params;
  const year = Number(yearParam);
  const currentYear = Number(todayVN().slice(0, 4));
  if (
    !/^\d{4}$/.test(yearParam) ||
    !Number.isInteger(year) ||
    year < 1900 ||
    year > currentYear
  ) {
    return jsonNoStore({ error: "Invalid year" }, { status: 400 });
  }
  if (!isRecapCard(card)) {
    return jsonNoStore({ error: "Not found" }, { status: 404 });
  }

  const searchParams = new URL(request.url).searchParams;
  const language: Language = searchParams.get("lang") === "vi" ? "vi" : "en";
  const t = (message: string) => translate(language, message);
  const recap = await getYearlyRecap(year);
  if (recap.totalSessions === 0) {
    return jsonNoStore({ error: "No sessions in this year." }, { status: 404 });
  }

  let content: ReactNode;
  switch (card) {
    case "overview":
      content = (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
          {[
            [t("Total sessions"), String(recap.totalSessions)],
            [t("Player-hours"), String(Math.round(recap.playerHours * 10) / 10)],
            [t("Player attendances"), String(recap.attendanceCount)],
            [t("Total spent"), vnd(recap.totalSpent, language)],
          ].map(([label, value]) => (
            <div
              key={label}
              style={{
                display: "flex",
                flexDirection: "column",
                width: "46%",
                padding: 18,
                borderRadius: 16,
                background: "#eef4f7",
              }}
            >
              <div style={{ display: "flex", fontSize: 22, color: "#596b78" }}>
                {label}
              </div>
              <div style={{ display: "flex", marginTop: 8, fontSize: 38, fontWeight: 700 }}>
                {value}
              </div>
            </div>
          ))}
        </div>
      );
      break;
    case "activity": {
      const max = Math.max(1, ...recap.months.map((month) => month.sessions));
      content = (
        <div style={{ display: "flex", alignItems: "flex-end", gap: 10, height: 300 }}>
          {recap.months.map((month) => {
            const label = new Intl.DateTimeFormat(
              language === "vi" ? "vi-VN" : "en-GB",
              { month: "short", timeZone: "UTC" },
            ).format(new Date(Date.UTC(year, month.month - 1, 1)));
            return (
              <div
                key={month.month}
                style={{
                  display: "flex",
                  flex: 1,
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "flex-end",
                  height: "100%",
                  gap: 8,
                }}
              >
                <div style={{ display: "flex", fontSize: 18 }}>{month.sessions}</div>
                <div
                  style={{
                    display: "flex",
                    width: "100%",
                    height: `${Math.max(5, (month.sessions / max) * 220)}px`,
                    borderRadius: 8,
                    background: "#1f5c99",
                  }}
                />
                <div style={{ display: "flex", fontSize: 16, color: "#596b78" }}>
                  {label}
                </div>
              </div>
            );
          })}
        </div>
      );
      break;
    }
    case "players":
      content = (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {recap.topPlayers.length === 0 ? (
            <div style={{ display: "flex", fontSize: 32 }}>{t("No player data")}</div>
          ) : (
            recap.topPlayers.map((player, index) => (
              <div
                key={player.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "18px 22px",
                  borderRadius: 14,
                  background: "#eef4f7",
                  fontSize: 26,
                }}
              >
                <div style={{ display: "flex", fontWeight: 700 }}>
                  {index + 1}. {player.name}
                </div>
                <div style={{ display: "flex", color: "#596b78" }}>
                  {player.sessions} · {Math.round(player.hours * 10) / 10}h
                </div>
              </div>
            ))
          )}
        </div>
      );
      break;
    case "venue":
      content = (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", fontSize: 48, fontWeight: 700 }}>
            {recap.topVenue?.name ?? t("No venue recorded")}
          </div>
          {recap.topVenue && (
            <div style={{ display: "flex", fontSize: 28, color: "#596b78" }}>
              {recap.topVenue.sessions} · {t("Sessions played")}
            </div>
          )}
        </div>
      );
      break;
    case "spending":
      content = (
        <div style={{ display: "flex", gap: 20 }}>
          {[
            [t("Total spent"), vnd(recap.totalSpent, language)],
            [
              t("Average per session"),
              vnd(Math.round(recap.averageSpendPerSession), language),
            ],
          ].map(([label, value]) => (
            <div
              key={label}
              style={{
                display: "flex",
                flex: 1,
                flexDirection: "column",
                gap: 12,
                padding: 22,
                borderRadius: 16,
                background: "#eef4f7",
              }}
            >
              <div style={{ display: "flex", fontSize: 22, color: "#596b78" }}>
                {label}
              </div>
              <div style={{ display: "flex", fontSize: 36, fontWeight: 700 }}>
                {value}
              </div>
            </div>
          ))}
        </div>
      );
      break;
  }

  const titleByCard: Record<RecapCardId, string> = {
    overview: t("Year overview"),
    activity: t("Monthly activity"),
    players: t("Most active players"),
    venue: t("Popular venue"),
    spending: t("Yearly spending"),
  };
  const title = titleByCard[card];

  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        padding: 48,
        background: "#ffffff",
        color: "#17212b",
        fontFamily: "BeVietnam",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", fontSize: 22, color: "#1f5c99" }}>
          {t("Badminton year recap")}
        </div>
        <div style={{ display: "flex", fontSize: 42, fontWeight: 700 }}>
          {title} · {year}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", flex: 1 }}>
        {content}
      </div>
      <div style={{ display: "flex", fontSize: 18, color: "#7b8790" }}>
        Badminton · {year}
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      fonts: await loadFonts(),
      headers: { "Cache-Control": "no-store" },
    },
  );
}
