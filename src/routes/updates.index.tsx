import { PublicContentProvider } from "@/components/public-content";
import { loadPublicPage, publicHead } from "@/lib/public-loader";
import { createFileRoute } from "@tanstack/react-router";
import { ResourcesPage } from "@/components/articles";
export const Route = createFileRoute('/updates/')({

loader: () => loadPublicPage('/updates/'),
head: publicHead,
component: Page,
});
function Page() { return <PublicContentProvider value={Route.useLoaderData()}><ResourcesPage updates={true}/></PublicContentProvider>; }
