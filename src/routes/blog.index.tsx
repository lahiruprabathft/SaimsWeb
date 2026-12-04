import { PublicContentProvider } from "@/components/public-content";
import { loadPublicPage, publicHead } from "@/lib/public-loader";
import { createFileRoute } from "@tanstack/react-router";
import { ResourcesPage } from "@/components/articles";
export const Route = createFileRoute('/blog/')({

loader: () => loadPublicPage('/blog/'),
head: publicHead,
component: Page,
});
function Page() { return <PublicContentProvider value={Route.useLoaderData()}><ResourcesPage updates={false}/></PublicContentProvider>; }
