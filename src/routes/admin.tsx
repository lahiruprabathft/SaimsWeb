import { createFileRoute } from "@tanstack/react-router";
import { CmsAdmin } from "@/components/cms-admin";
import cmsStyles from "@/components/cms-admin.css?url";

export const Route = createFileRoute("/admin")({
  head: () => ({ links: [{ rel: "stylesheet", href: cmsStyles }], meta: [{ title: "Website Administration | SAIMS" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: CmsAdmin,
});
