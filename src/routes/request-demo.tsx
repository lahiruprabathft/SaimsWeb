import { PublicContentProvider } from "@/components/public-content";
import { loadPublicPage, publicHead } from "@/lib/public-loader";
import { createFileRoute } from "@tanstack/react-router";
import { LeadPage } from "@/components/lead-page";
export const Route = createFileRoute('/request-demo')({

loader: () => loadPublicPage('/request-demo'),
head: publicHead,
component: Page,
});
function Page() { return <PublicContentProvider value={Route.useLoaderData()}><LeadPage demo={true}/></PublicContentProvider>; }
