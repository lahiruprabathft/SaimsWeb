import { PublicContentProvider } from "@/components/public-content";
import { loadPublicPage, publicHead } from "@/lib/public-loader";
import { createFileRoute } from "@tanstack/react-router";
import { ModulePage } from "@/components/saims-pages";
export const Route = createFileRoute('/modules/inventory')({

loader: () => loadPublicPage('/modules/inventory'),
head: publicHead,
component: Page,
});
function Page() { return <PublicContentProvider value={Route.useLoaderData()}><ModulePage slug="inventory"/></PublicContentProvider>; }
