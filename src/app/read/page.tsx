import type { Metadata } from "next";
import { getAngLines, getResearchers } from "@/lib/search";
import { FIRST_ANG } from "@/lib/ang";
import AngReader from "./[ang]/AngReader";

export const metadata: Metadata = {
  title: "Read | Gurbani Arth Milaan",
  description: "Read the Guru Granth Sahib page by page, with translations by 15 researchers.",
};

/** Opens at the beginning, offering the way back to where the reader was. */
export default function ReadPage() {
  return (
    <AngReader ang={FIRST_ANG} lines={getAngLines(FIRST_ANG)} researchers={getResearchers()} opening />
  );
}
