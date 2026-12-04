import { PublicContentProvider } from "@/components/public-content";
import { loadPublicPage, publicHead } from "@/lib/public-loader";
import { createFileRoute } from "@tanstack/react-router";
import { FeaturePage } from "@/components/saims-pages";
export const Route = createFileRoute('/features/table-management')({

loader: () => loadPublicPage('/features/table-management'),
head: publicHead,
component: Page,
});
function Page() { return <PublicContentProvider value={Route.useLoaderData()}><FeaturePage slug="table-management"/></PublicContentProvider>; }
