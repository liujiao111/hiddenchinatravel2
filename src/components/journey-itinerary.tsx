import Image from "next/image";
import type { ReactNode } from "react";
import type { JourneyDay } from "@/lib/journeys";
import { JourneyDisclosureList } from "@/components/journey-disclosure-list";

/** Full-width itinerary using the same disclosure rows as journey FAQs. */
export function JourneyItinerary({ title, intro, days, renderImage }: {
  title: string;
  intro: string;
  days: JourneyDay[];
  renderImage?: (day: JourneyDay) => ReactNode;
}) {
  return <section className="journey-itinerary section" id="itinerary" aria-labelledby="itinerary-heading">
    <div className="shell">
      <div className="editorial-season-heading"><h2 id="itinerary-heading">{title}</h2><p>{intro}</p></div>
      <JourneyDisclosureList groupName="journey-days" className="journey-itinerary-accordion" contentClassName="journey-itinerary-content" items={days.map(day => ({
        id: day.days,
        title: <span className="journey-itinerary-summary"><span>{day.days}</span><span>{day.title}</span></span>,
        content: <>
          <div className="journey-itinerary-copy">
            <p className="journey-itinerary-meta">{day.meta}</p>
            {day.description.split(/\n\n+/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            {day.meals ? <p className="journey-itinerary-stay">{day.meals}</p> : null}
          </div>
          {day.image ? <figure className="journey-itinerary-photo">{renderImage ? renderImage(day) : <Image src={day.image} alt={day.imageAlt || day.title} fill unoptimized sizes="(max-width:700px) 100vw, 42vw" />}</figure> : null}
        </>,
      }))} />
    </div>
  </section>;
}
