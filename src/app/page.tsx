import { Suspense } from "react";
import { getResearchers } from "@/lib/search";
import SearchPage, { SearchFromUrl } from "./SearchPage";

export default function Home() {
  // Read while the page is built rather than fetched by the browser, so the
  // filter can't come up empty because a request failed.
  const researchers = getResearchers();

  // Reading the address bar has to wait for the browser. Until then the
  // page is the same search with nothing in it, so nothing moves when the
  // real one takes over.
  return (
    <Suspense
      fallback={<SearchPage researchers={researchers} urlMode="phrase" urlQuery="" author={null} raag={null} />}
    >
      <SearchFromUrl researchers={researchers} />
    </Suspense>
  );
}
