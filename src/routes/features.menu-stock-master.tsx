import { createFileRoute } from "@tanstack/react-router";
import { FeaturePage } from "@/components/saims-pages";
import { PublicContentProvider } from "@/components/public-content";
import { loadPublicPage, publicHead } from "@/lib/public-loader";

export const Route = createFileRoute("/features/menu-stock-master")({
  loader: () => loadPublicPage("/features/menu-stock-master"),
  head: publicHead,
  component: Page,
});
function Page() {
  return (
    <PublicContentProvider value={Route.useLoaderData()}>
      <FeaturePage slug="menu-stock-master" />
    </PublicContentProvider>
  );
}
