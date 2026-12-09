import { DeathClockPage, deathClockMetadata } from "@/components/quiz/DeathClockPage";

export const metadata = deathClockMetadata("en");

export default function EnglishDeathClockPage() {
  return <DeathClockPage locale="en" />;
}
