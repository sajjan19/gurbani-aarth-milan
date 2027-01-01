import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findAuthor, findRaag, raagTitle } from "@/lib/authorship";
import { countShabads, getResearchers, getShabad } from "@/lib/search";
import ShabadReader from "./ShabadReader";

type Props = { params: Promise<{ id: string }> };

// Built when first opened and kept, as the pages under /read are.
export function generateStaticParams() {
  return [];
}

async function load({ params }: Props) {
  const { id } = await params;
  return /^[1-9]\d{0,4}$/.test(id) ? getShabad(Number(id)) : null;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const shabad = await load(props);
  if (!shabad) return { title: "Gurbani Arth Milaan" };
  const names = [findAuthor(shabad.author)?.en, raagTitle(findRaag(shabad.raag)!, "en")].filter(Boolean);
  return { title: `${names.join(", ")}, Page ${shabad.lines[0].page} | Gurbani Arth Milaan` };
}

export default async function ShabadPage(props: Props) {
  const shabad = await load(props);
  if (!shabad) notFound();
  return (
    <ShabadReader key={shabad.id} shabad={shabad} last={countShabads()} researchers={getResearchers()} />
  );
}
