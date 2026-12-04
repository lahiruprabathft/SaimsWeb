import { PublicContentProvider } from "@/components/public-content";
import { loadPublicPage, publicHead } from "@/lib/public-loader";
import { createFileRoute } from "@tanstack/react-router";
import { FeaturePage } from "@/components/saims-pages";
export const Route = createFileRoute('/features/order-management')({

loader: () => loadPublicPage('/features/order-management'),
head: publicHead,
component: Page,
});
function Page() { return <PublicContentProvider value={Route.useLoaderData()}><FeaturePage slug="order-management"/></PublicContentProvider>; }
