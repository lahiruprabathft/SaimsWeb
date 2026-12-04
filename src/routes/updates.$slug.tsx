import { createFileRoute } from "@tanstack/react-router";
import { ArticlePage } from "@/components/articles";
import { PublicContentProvider } from "@/components/public-content";
import { loadPublicPage, publicHead } from "@/lib/public-loader";

export const Route = createFileRoute('/updates/$slug')({
  loader: ({ params }) => loadPublicPage('/updates/' + params.slug),
  head: publicHead,
  component: Page,
});
function Page() {
  return <PublicContentProvider value={Route.useLoaderData()}><ArticlePage /></PublicContentProvider>;
}
