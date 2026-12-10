import { getYearlyRecap } from "@/lib/recap";
import { todayVN } from "@/lib/payments";
import { jsonNoStore, requireAuthenticatedRequest } from "../_auth";

export async function GET(request: Request) {
  const unauthorized = await requireAuthenticatedRequest();
  if (unauthorized) return unauthorized;

  const currentYear = Number(todayVN().slice(0, 4));
  const yearParam = new URL(request.url).searchParams.get("year");
  const year = yearParam === null ? currentYear : Number(yearParam);
  if (
    !Number.isInteger(year) ||
    year < 1900 ||
    year > currentYear ||
    (yearParam !== null && !/^\d{4}$/.test(yearParam))
  ) {
    return jsonNoStore({ error: "Invalid year" }, { status: 400 });
  }

  return jsonNoStore(await getYearlyRecap(year));
}
