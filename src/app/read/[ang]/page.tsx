import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAngLines, getResearchers } from "@/lib/search";
import { parseAng } from "@/lib/ang";
import AngReader from "./AngReader";

type Props = { params: Promise<{ ang: string }> };

// Each Ang is built the first time someone opens it and kept from then on:
// the text only changes with a deploy, and building all 1430 up front would
// slow every one of those.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const ang = parseAng((await params).ang);
  return { title: ang ? `Page ${ang} | Gurbani Arth Milaan` : "Gurbani Arth Milaan" };
}

export default async function AngPage({ params }: Props) {
  const ang = parseAng((await params).ang);
  if (ang === null) notFound();
  return <AngReader key={ang} ang={ang} lines={getAngLines(ang)} researchers={getResearchers()} />;
}
