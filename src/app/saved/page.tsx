import type { Metadata } from "next";
import SavedVerses from "./SavedVerses";

export const metadata: Metadata = { title: "Saved Verses | Gurbani Arth Milaan" };

export default function SavedPage() {
  return <SavedVerses />;
}
