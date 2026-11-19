import HistoryPage from "@/components/history/HistoryPage";
import { APP_TITLE } from "@/lib/app-config";

const SEO_DESCRIPTION =
  "Super Acharya history — reopen your saved whiteboard lessons.";

export function meta() {
  const title = `${APP_TITLE} — History`;
  return [
    { title },
    { name: "description", content: SEO_DESCRIPTION },
    { property: "og:title", content: title },
    { property: "og:description", content: SEO_DESCRIPTION },
    { name: "twitter:card", content: "summary" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: SEO_DESCRIPTION },
  ];
}

export default function HistoryRoute() {
  return <HistoryPage />;
}
