import { notFound, redirect } from "next/navigation";
import { parseAng } from "@/lib/ang";
import { shabadOnPage } from "@/lib/search";

/** Going to a page while reading by shabad: on to the shabad it opens with. */
export default async function ShabadAtPage({ params }: { params: Promise<{ page: string }> }) {
  const ang = parseAng((await params).page);
  if (ang === null) notFound();
  redirect(`/shabad/${shabadOnPage(ang)}`);
}
