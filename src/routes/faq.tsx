import { createFileRoute } from "@tanstack/react-router";
import { ContentGallery, PublicContentProvider, usePublicContent } from "@/components/public-content";
import { PublicLayout, PageIntro } from "@/components/saims-site";
import { loadPublicPage, publicHead } from "@/lib/public-loader";

export const Route = createFileRoute("/faq")({
  loader: () => loadPublicPage("/faq"),
  head: publicHead,
  component: FaqRoute,
});
function FaqRoute() {
  return <PublicContentProvider value={Route.useLoaderData()}><FaqPage /></PublicContentProvider>;
}
function FaqPage() {
  const { document } = usePublicContent()!;
  return <PublicLayout renderSections={false}>
    <PageIntro title={document.heading} description={document.intro} eyebrow="SAIMS POS FAQ" />
    <section className="section">
      <div className="container faq-list">
        {document.sections.map((section, index) => <details key={index}>
          <summary>{section.heading}</summary>
          <p>{section.body}</p>
          <ContentGallery images={section.images} />
        </details>)}
      </div>
    </section>
  </PublicLayout>;
}
