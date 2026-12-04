import { PublicContentProvider } from "@/components/public-content";
import { loadPublicPage, publicHead } from "@/lib/public-loader";
import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "@/components/saims-home";
export const Route = createFileRoute('/')({

loader: () => loadPublicPage('/'),
head: publicHead,
component: Page,
});
function Page() { return <PublicContentProvider value={Route.useLoaderData()}><HomePage/></PublicContentProvider>; }
