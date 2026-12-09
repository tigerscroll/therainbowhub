import { notFound } from "next/navigation";
import { DeathClockPage, deathClockMetadata } from "@/components/quiz/DeathClockPage";
import { isLocalizedDeathClockLocale, localizedDeathClockLocales } from "@/lib/deathClockRoutes";

type PageProps = { params: Promise<{ locale: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return localizedDeathClockLocales.map(locale => ({locale}));
}

export async function generateMetadata({ params }: PageProps) {
  const { locale } = await params;
  if (!isLocalizedDeathClockLocale(locale)) notFound();
  return deathClockMetadata(locale);
}

export default async function LocalizedDeathClockPage({ params }: PageProps) {
  const { locale } = await params;
  if (!isLocalizedDeathClockLocale(locale)) notFound();
  return <DeathClockPage locale={locale} />;
}
