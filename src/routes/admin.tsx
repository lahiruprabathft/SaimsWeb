import { createFileRoute } from "@tanstack/react-router";
import { CmsAdmin } from "@/components/cms-admin";
import type { StudioLocation } from "@/components/studio/api";
import cmsStyles from "@/components/cms-admin.css?url";

export const Route = createFileRoute("/admin")({
  validateSearch: (search: Record<string, unknown>): StudioLocation => ({
    view: typeof search["view"] === "string" ? search["view"] : undefined,
    page: typeof search["page"] === "string" ? search["page"] : undefined,
    lead: typeof search["lead"] === "string" ? search["lead"] : undefined,
    kind: search["kind"] === "demo" || search["kind"] === "contact" ? search["kind"] : undefined,
    new: search["new"] === true,
  }),
  head: () => ({ links: [{ rel: "stylesheet", href: cmsStyles }], meta: [
    { title: "Website Administration | SAIMS" }, { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: AdminRoute,
});
function AdminRoute() {
  const navigate = Route.useNavigate();
  return <CmsAdmin location={Route.useSearch()} open={(search) => void navigate({ search })} />;
}
