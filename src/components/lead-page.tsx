import { useRef, useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PublicLayout, PageIntro, SiteLink } from "@/components/saims-site";
import { usePublicContent } from "@/components/public-content";

type Feedback = { text: string; fields?: { field: string; message: string }[] };
export function LeadPage({ demo = false }: { demo?: boolean }) {
  const data = usePublicContent();
  const enabled = data?.leadsEnabled;
  const contact = data?.settings;
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<"idle" | "done" | "error">("idle");
  const [feedback, setFeedback] = useState<Feedback>();
  const requestId = useRef("");
  const inFlight = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!enabled || inFlight.current) return;
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? "").trim();
    const id = requestId.current ||= crypto.randomUUID();
    const common = { id, name: value("name"), email: value("email"), message: value("message") };
    const payload = demo ? {
      ...common, businessName: value("businessName"), phone: value("phone"), businessType: value("businessType"),
      outlets: value("outlets"), currentSystem: value("currentSystem"), interests: form.getAll("interests"),
    } : { ...common, subject: value("subject") };
    inFlight.current = true;
    setBusy(true);
    try {
      const response = await fetch(`/api/leads/${demo ? "demo" : "contact"}`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok || data.saved !== true) {
        setFeedback({ text: data.message ?? "Your submission could not be saved.", fields: data.fields });
        setResult("error");
      } else setResult("done");
    } catch {
      setFeedback({ text: "The connection was interrupted. Try again to confirm your submission." });
      setResult("error");
    } finally {
      setBusy(false);
      inFlight.current = false;
    }
  }

  return <PublicLayout>
    <PageIntro title={demo ? "Request a demo" : "Contact SAIMS"} description="Tell us about your operation." eyebrow={demo ? "PRODUCT DEMO" : "CONTACT"} cta={false} />
    <section className="section"><div className="container form-layout">
      <div><h2>{demo ? "See a workflow like yours" : "How can we help?"}</h2>
      <p className="section-description">{demo ? "Tell us about your outlet and the workflows you want to see. We’ll use that information to prepare the demonstration and discuss implementation." : "Ask about the current POS, implementation, training or the product roadmap."}</p>
      {contact?.email && <p className="section-description"><a className="text-link direct-contact" href={`mailto:${contact.email}`}>{contact.email}</a></p>}
      {contact?.phone && <p className="section-description"><a className="text-link direct-contact" href={`tel:${contact.phone.replace(/[^+\d]/g,"")}`}>{contact.phone}</a></p>}
      <p className="section-description"><SiteLink className="text-link" to="/faq">Read frequently asked questions <ArrowRight aria-hidden /></SiteLink></p></div>
      {result === "done" ? <p className="form-success" role="status">{demo ? "Your demo request was received." : "Your message was received."} The SAIMS team can reply to the email address you entered.</p>
        : !enabled ? <p className="form-notice">Online submissions are currently unavailable.</p>
        : <form onSubmit={submit} method="post" action={demo ? "/api/leads/demo" : "/api/leads/contact"} className="form-fields" aria-busy={busy}>
          {demo && <label className="form-wide">Business name<input required name="businessName" maxLength={200} autoComplete="organization" /></label>}
          <label>{demo ? "Contact person" : "Your name"}<input required name="name" maxLength={150} autoComplete="name" /></label>
          <label>Email address<input required name="email" maxLength={254} type="email" autoComplete="email" /></label>
          {demo ? <>
            <label>Telephone / WhatsApp<input required name="phone" maxLength={60} type="tel" autoComplete="tel" /></label>
            <label>Business type<select required name="businessType" defaultValue=""><option value="" disabled>Select a type</option>
              {["Restaurant","Café","Hotel / Resort","Other"].map((type) => <option key={type}>{type}</option>)}</select></label>
            <label>Number of outlets<input required name="outlets" type="number" min={1} max={999} defaultValue={1} /></label>
            <label>Current system (optional)<input name="currentSystem" maxLength={255} /></label>
            <fieldset className="form-wide"><legend>Areas of interest (optional)</legend><div className="interest-options">
              {["POS demonstration","Implementation","Training & support"].map((item) => <label key={item}><input type="checkbox" name="interests" value={item} />{item}</label>)}
            </div></fieldset>
          </> : <label className="form-wide">Subject<input required name="subject" maxLength={255} /></label>}
          <label className="form-wide">{demo ? "Additional details (optional)" : "Message"}<textarea required={!demo} name="message" maxLength={4000} /></label>
          <p className="form-wide form-notice">We use the details you submit to respond to your inquiry. <SiteLink className="text-link" to="/privacy-policy">Privacy policy</SiteLink></p>
          {result === "error" && feedback && <div role="alert" className="form-wide form-error">
            <p>{feedback.text}</p>{feedback.fields?.map((item) => <p key={item.field}>{item.field.replace(/([A-Z])/g, " $1")}: {item.message}</p>)}
          </div>}
          <div className="form-wide"><Button disabled={busy} type="submit" size="lg">{busy ? "Sending…" : demo ? "Request a Demo" : "Send Message"}<ArrowRight aria-hidden /></Button></div>
          <noscript><p className="form-notice">Enable JavaScript to submit this form.</p></noscript>
        </form>}
    </div></section>
  </PublicLayout>;
}
