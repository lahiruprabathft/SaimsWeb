import { createFileRoute } from "@tanstack/react-router";
import { FeaturePage } from "@/components/saims-pages";
import { PublicContentProvider } from "@/components/public-content";
import { loadPublicPage, publicHead } from "@/lib/public-loader";

export const Route = createFileRoute("/features/kitchen-order-tickets")({
  loader: () => loadPublicPage("/features/kitchen-order-tickets"),
  head: publicHead,
  component: Page,
});
function Page() {
  return (
    <PublicContentProvider value={Route.useLoaderData()}>
      <FeaturePage slug="kitchen-order-tickets" />
    </PublicContentProvider>
  );
}
