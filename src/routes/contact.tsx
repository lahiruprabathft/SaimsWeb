import { PublicContentProvider } from "@/components/public-content";
import { loadPublicPage, publicHead } from "@/lib/public-loader";
import { createFileRoute } from "@tanstack/react-router";
import { LeadPage } from "@/components/lead-page";
export const Route = createFileRoute('/contact')({

loader: () => loadPublicPage('/contact'),
head: publicHead,
component: Page,
});
function Page() { return <PublicContentProvider value={Route.useLoaderData()}><LeadPage demo={false}/></PublicContentProvider>; }
