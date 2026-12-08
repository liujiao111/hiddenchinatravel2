import type { ReactNode } from "react";

type Item = { id: string; title: ReactNode; content: ReactNode };

/** Shared native accordion for practical information and daily itineraries. */
export function JourneyDisclosureList({ items, groupName, className = "", contentClassName = "journey-practical-answer" }: {
  items: Item[];
  groupName?: string;
  className?: string;
  contentClassName?: string;
}) {
  return <div className={`journey-practical-accordion ${className}`.trim()}>
    {items.map(item => <details key={item.id} name={groupName}>
      <summary><span>{item.title}</span><b aria-hidden="true">+</b></summary>
      <div className={contentClassName}>{item.content}</div>
    </details>)}
  </div>;
}
