import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import FlightHome from "@/components/flight/flight-home";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <FlightHome lang={lang} />;
}
