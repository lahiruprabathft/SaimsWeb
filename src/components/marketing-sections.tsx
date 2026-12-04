import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  CirclePlay,
  ClipboardList,
  Handshake,
  LifeBuoy,
  Settings2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Eyebrow, SiteLink } from "@/components/saims-site";
import { PlacedImage } from "@/components/public-content";
import { introductionMedia, marketingAssets } from "@/lib/marketing-assets";

const phases = [
  {
    name: "Map the way you work",
    copy: "Review outlets, table service, billing rules, roles and the reports your managers use.",
    Icon: Handshake,
  },
  {
    name: "Configure your operation",
    copy: "Set up tables, menus, item masters and permissions. Validate sample bills and settlement workflows.",
    Icon: Settings2,
  },
  {
    name: "Train on real service scenarios",
    copy: "Walk floor staff and cashiers through reservations, orders, billing and end-of-shift checks.",
    Icon: ClipboardList,
  },
  {
    name: "Go live with support",
    copy: "Move into live service with agreed go-live assistance and a clear route for follow-up support.",
    Icon: LifeBuoy,
  },
];

export function ImplementationJourney({ link = true }: { link?: boolean }) {
  return (
    <section className="section journey">
      <div className="container">
        <div className="journey-header">
          <div>
            <Eyebrow>IMPLEMENTATION & SUPPORT</Eyebrow>
            <h2>
              A guided start.
              <br />
              Support at every step.
            </h2>
            <p className="section-description">
              Build confidence with your own menu, bills and service scenarios before your first
              live shift.
            </p>
            {link && (
              <SiteLink to="/implementation" className="text-link">
                See the implementation plan <ArrowRight aria-hidden />
              </SiteLink>
            )}
          </div>
          <div className="journey-photo">
            <PlacedImage id="onboarding" initial={marketingAssets.onboarding} className="journey-primary" />
          </div>
        </div>
        <ol className="journey-steps">
          {phases.map(({ name, copy, Icon }, index) => (
            <li key={name}>
              <div className="journey-marker">
                <Icon size={20} aria-hidden />
                <span>0{index + 1}</span>
              </div>
              <h3>{name}</h3>
              <p>{copy}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function IntroductionVideo() {
  const [playing, setPlaying] = useState(false);
  const player = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (playing) player.current?.focus();
  }, [playing]);
  return (
    <section className="section intro-film" id="introduction">
      <div className="container platform-layout">
        <div>
          <Eyebrow>SAIMS POS OVERVIEW</Eyebrow>
          <h2>Follow a service from first order to final bill.</h2>
          <p className="section-description">
            Watch a short illustrated introduction to the workflow, from preparing tables to
            reviewing the shift.
          </p>
          <details className="media-transcript">
            <summary>Read the video transcript</summary>
            <ol>
              {introductionMedia.transcript.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ol>
          </details>
        </div>
        <figure className="film-figure">
          <div className="film-frame">
            {playing ? (
              <video
                ref={player}
                tabIndex={0}
                controls
                autoPlay
                playsInline
                preload="none"
                poster={introductionMedia.poster}
                aria-label="Illustrated SAIMS POS introduction"
              >
                <source src={introductionMedia.source} type="video/mp4" />
                <track
                  kind="captions"
                  src={introductionMedia.captions}
                  srcLang="en"
                  label="English"
                />
              </video>
            ) : (
              <button
                type="button"
                className="film-trigger"
                onClick={() => setPlaying(true)}
                aria-label="Play introduction to SAIMS POS"
              >
                <img
                  width={768}
                  height={432}
                  src={introductionMedia.poster}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
                <span>
                  <CirclePlay aria-hidden size={34} /> Play introduction
                </span>
              </button>
            )}
          </div>
          <figcaption>Illustrated overview · Demo visuals</figcaption>
        </figure>
      </div>
    </section>
  );
}

export function AboutStory() {
  return (
    <>
      <section className="section about-story">
        <div className="container platform-layout">
          <PlacedImage id="story" initial={marketingAssets.service} className="story-photo" />
          <div>
            <Eyebrow>WHY WE BUILT SAIMS</Eyebrow>
            <h2>Keep the whole service in view.</h2>
            <p className="section-description">
              A busy shift has dozens of handoffs. The host seats a party, a server takes the order,
              the kitchen prepares it, and a cashier settles the bill. SAIMS brings those moments
              into one point-of-sale workflow.
            </p>
            <p className="section-description">
              We focus on the practical needs of Sri Lankan restaurants, cafés and hotel dining
              teams, from menu setup through go-live and daily reporting.
            </p>
            <SiteLink className="text-link mt-6" to="/products/pos">
              Explore the available POS <ArrowRight aria-hidden />
            </SiteLink>
          </div>
        </div>
      </section>
      <section className="section section-tint">
        <div className="container platform-layout">
          <div>
            <Eyebrow>HOW WE WORK</Eyebrow>
            <h2>Start with an operation you know.</h2>
            <p className="section-description">
              Bring your current menu, a sample bill without personal details and the questions your
              staff ask most often. We use that context to discuss fit and implementation.
            </p>
            <ul className="about-points">
              {[
                "Plan the rollout around your outlets and roles.",
                "Use test bills and orders to validate your setup.",
                "Discuss the support you need after opening day.",
              ].map((line) => (
                <li key={line}>
                  <Check size={17} aria-hidden />
                  {line}
                </li>
              ))}
            </ul>
            <Button asChild>
              <SiteLink to="/request-demo">
                Speak with the SAIMS team <ArrowRight aria-hidden />
              </SiteLink>
            </Button>
          </div>
          <PlacedImage id="consultation" initial={marketingAssets.consultation} className="story-photo" />
        </div>
      </section>
    </>
  );
}
