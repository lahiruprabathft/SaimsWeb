import { PublicContentProvider } from "@/components/public-content";
import { loadPublicPage, publicHead } from "@/lib/public-loader";
import { createFileRoute } from "@tanstack/react-router";
import { ContentPageView, getContentPage } from "@/components/saims-pages";
export const Route = createFileRoute('/solutions/restaurants')({

loader: () => loadPublicPage('/solutions/restaurants'),
head: publicHead,
component: Page,
});
function Page() { return <PublicContentProvider value={Route.useLoaderData()}><ContentPageView page={getContentPage('/solutions/restaurants')}/></PublicContentProvider>; }
