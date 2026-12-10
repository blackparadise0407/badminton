"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { useApiData, PageDataState } from "../api-data";
import { useI18n } from "../../i18n-provider";
import { ShareImageActions } from "../sessions/[id]/share/share-image-actions";
import { vnd } from "@/lib/format";
import type { YearlyRecap } from "@/lib/recap-summary";

type CardId = "overview" | "activity" | "players" | "venue" | "spending";

function RecapCard({
  id,
  year,
  title,
  children,
}: {
  id: CardId;
  year: number;
  title: string;
  children: ReactNode;
}) {
  const { language, t } = useI18n();
  const imageUrl = `/api/export/recap/${year}/${id}?lang=${language}`;

  return (
    <article className="space-y-3 rounded-xl border border-line bg-paper p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="min-w-0 flex-1 text-lg font-semibold">{title}</h2>
        <ShareImageActions
          imageUrl={imageUrl}
          fileName={`badminton-recap-${year}-${id}.png`}
          title="Badminton year recap"
        />
      </div>
      {children}
    </article>
  );
}

export function RecapPage({ currentYear }: { currentYear: number }) {
  const { language, t } = useI18n();
  const searchParams = useSearchParams();
  const requestedYear = Number(searchParams.get("year"));
  const year =
    Number.isInteger(requestedYear) &&
    requestedYear >= 1900 &&
    requestedYear <= currentYear
      ? requestedYear
      : currentYear;
  const { data, error, loading, retry } = useApiData<YearlyRecap>(
    `/api/app/recap?year=${year}`,
  );

  if (!data) {
    return <PageDataState loading={loading} error={error} retry={retry} />;
  }

  const monthLabel = (month: number) =>
    new Intl.DateTimeFormat(language === "vi" ? "vi-VN" : "en-GB", {
      month: "short",
      timeZone: "UTC",
    }).format(new Date(Date.UTC(year, month - 1, 1)));
  const maxSessions = Math.max(1, ...data.months.map((month) => month.sessions));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold leading-tight">{t("Year recap")}</h1>
          <p className="text-sm text-muted">{year}</p>
        </div>
        <div className="flex gap-2">
          {year > 1900 && (
            <Link
              href={`/recap?year=${year - 1}`}
              className="btn btn-sm"
              aria-label={t("Previous year")}
            >
              ‹
            </Link>
          )}
          {year < currentYear && (
            <Link
              href={`/recap?year=${year + 1}`}
              className="btn btn-sm"
              aria-label={t("Next year")}
            >
              ›
            </Link>
          )}
        </div>
      </div>

      {data.totalSessions === 0 ? (
        <div className="rounded-xl border border-line bg-paper p-4 text-muted">
          {t("No sessions in this year.")}
        </div>
      ) : (
        <>
          <RecapCard id="overview" year={year} title={t("Year overview")}>
            <div className="grid grid-cols-2 gap-3">
              <Metric label={t("Total sessions")} value={data.totalSessions} />
              <Metric
                label={t("Player-hours")}
                value={formatNumber(data.playerHours, language)}
              />
              <Metric
                label={t("Player attendances")}
                value={data.attendanceCount}
              />
              <Metric label={t("Total spent")} value={vnd(data.totalSpent, language)} />
            </div>
          </RecapCard>

          <RecapCard id="activity" year={year} title={t("Monthly activity")}>
            <div className="grid grid-cols-6 gap-2">
              {data.months.map((month) => (
                <div key={month.month} className="space-y-1 text-center">
                  <div className="flex h-16 items-end justify-center rounded bg-court-tint p-1">
                    <div
                      className="w-full rounded-sm bg-court"
                      style={{
                        height: `${Math.max(4, (month.sessions / maxSessions) * 100)}%`,
                      }}
                    />
                  </div>
                  <div className="text-xs text-muted">{monthLabel(month.month)}</div>
                  <div className="text-xs font-medium tabular-nums">
                    {month.sessions}
                  </div>
                </div>
              ))}
            </div>
          </RecapCard>

          <RecapCard id="players" year={year} title={t("Most active players")}>
            {data.topPlayers.length === 0 ? (
              <p className="text-sm text-muted">{t("No player data")}</p>
            ) : (
              <ol className="space-y-2">
                {data.topPlayers.map((player, index) => (
                  <li
                    key={player.id}
                    className="flex items-center justify-between gap-3"
                  >
                    <span className="min-w-0 truncate">
                      <span className="mr-2 text-muted">{index + 1}.</span>
                      {player.name}
                    </span>
                    <span className="shrink-0 text-sm tabular-nums text-muted">
                      {t("{count} sessions", { count: player.sessions })} ·{" "}
                      {formatNumber(player.hours, language)}h
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </RecapCard>

          <RecapCard id="venue" year={year} title={t("Popular venue")}>
            {data.topVenue ? (
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate text-xl font-bold">{data.topVenue.name}</span>
                <span className="shrink-0 text-sm text-muted">
                  {t("{count} sessions", { count: data.topVenue.sessions })}
                </span>
              </div>
            ) : (
              <p className="text-sm text-muted">{t("No venue recorded")}</p>
            )}
          </RecapCard>

          <RecapCard id="spending" year={year} title={t("Yearly spending")}>
            <div className="grid grid-cols-2 gap-3">
              <Metric label={t("Total spent")} value={vnd(data.totalSpent, language)} />
              <Metric
                label={t("Average per session")}
                value={vnd(Math.round(data.averageSpendPerSession), language)}
              />
            </div>
          </RecapCard>
        </>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="min-w-0 rounded-lg bg-floor p-3">
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-1 truncate text-lg font-bold tabular-nums">{value}</div>
    </div>
  );
}

function formatNumber(value: number, language: "en" | "vi") {
  return new Intl.NumberFormat(language === "vi" ? "vi-VN" : "en-GB", {
    maximumFractionDigits: 1,
  }).format(Math.round(value * 10) / 10);
}
