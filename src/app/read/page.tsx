import type { Metadata } from "next";
import ReadIndex from "./ReadIndex";

export const metadata: Metadata = {
  title: "Read | Gurbani Arth Milaan",
  description: "Read the Guru Granth Sahib page by page, with translations by 15 researchers.",
};

export default function ReadPage() {
  return <ReadIndex />;
}
