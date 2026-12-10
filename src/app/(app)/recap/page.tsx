import { todayVN } from "@/lib/payments";
import { RecapPage } from "./recap-page";

export default function Page() {
  return <RecapPage currentYear={Number(todayVN().slice(0, 4))} />;
}
