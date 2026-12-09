"use client";

import type { MouseEvent, ReactNode } from "react";

type Props = {
  href: string;
  id?: string;
  className?: string;
  children: ReactNode;
  onJump?: () => void;
  "data-cta-location"?: string;
};

export function HashLink({ href, className, children, onJump, ...rest }: Props) {
  function go(event: MouseEvent<HTMLAnchorElement>) {
    if (!href.startsWith("#")) return;
    const anchor = document.getElementById(href.slice(1));
    const target = anchor?.querySelector<HTMLElement>("[data-enquiry-scroll-target]") ?? anchor;
    if (!target) return;
    event.preventDefault();
    const offset = Number.parseFloat(getComputedStyle(target).scrollMarginTop) || 90;
    const top = Math.max(0, window.scrollY + target.getBoundingClientRect().top - offset);
    const html = document.documentElement;
    const previous = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";
    window.scrollTo(0, top);
    html.style.scrollBehavior = previous;
    if (window.location.hash !== href) window.history.replaceState(null, "", href);
    onJump?.();
    if (anchor?.matches(".quick-ask-embedded")) {
      window.dispatchEvent(new CustomEvent("quick-ask:reset", { detail: { id: anchor.id } }));
    }

  }

  return <a href={href} className={className} onClick={go} {...rest}>{children}</a>;
}

export function scrollToConfirmation(node: HTMLDivElement | null) {
  if (!node) return;
  node.focus({ preventScroll: true });
  requestAnimationFrame(() => {
    if (!node.isConnected || !node.getClientRects().length) return;
    window.scrollTo({ top: Math.max(0, window.scrollY + node.getBoundingClientRect().top - 90), behavior: "instant" });
  });
}
