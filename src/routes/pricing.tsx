import { createFileRoute } from "@tanstack/react-router";
import { PricingPage } from "@/components/saims-pages";
import { PublicContentProvider } from "@/components/public-content";
import { loadPublicPage, publicHead } from "@/lib/public-loader";

export const Route = createFileRoute("/pricing")({
  loader: () => loadPublicPage("/pricing"),
  head: publicHead,
  component: Page,
});
function Page() {
  return (
    <PublicContentProvider value={Route.useLoaderData()}>
      <PricingPage />
    </PublicContentProvider>
  );
}
