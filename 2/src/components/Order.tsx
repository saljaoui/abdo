"use client";

import Image from "next/image";
import type { MouseEvent } from "react";
import { Icon } from "./Artwork";

export function showOrder() {
  const form = document.getElementById("order");
  if (!form) return;

  // For a long review, align the send action instead of scrolling twice.
  const action = form.querySelector<HTMLElement>("#wa, #back");
  const headerSpace = parseFloat(getComputedStyle(form).scrollMarginTop);
  const height = window.visualViewport?.height ?? window.innerHeight;
  const available = height - headerSpace - 16;
  if (
    action &&
    action.getBoundingClientRect().bottom - form.getBoundingClientRect().top > available
  ) {
    action.scrollIntoView({ block: "end" });
  } else {
    form.scrollIntoView({ block: "start" });
  }
  form.querySelector<HTMLElement>("#name, #done")?.focus({ preventScroll: true });
}

function goToOrder(event: MouseEvent<HTMLAnchorElement>) {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  event.preventDefault();
  if (location.hash !== "#order") history.pushState(null, "", "#order");
  showOrder();
}

export function OrderLink({ bag = false }: { bag?: boolean }) {
  return (
    <a className="btn" href="#order" onClick={goToOrder}>
      {bag && <Icon name="bag" />}
      طلبها دابا
      {!bag && <Icon name="arrow" />}
    </a>
  );
}

export function OrderBand() {
  return (
    <section className="order-band">
      <div className="wrap">
        <Image
          className="scene kitchen"
          src="/img/new/kitchen.webp"
          alt="القطّاعة مع الخضرة فوق البوطاجي"
          width={1664}
          height={936}
          sizes="(min-width: 1654px) 1480px, 90vw"
          loading="lazy"
        />
        <div className="order-copy">
          <h2>طلبها دابا وخلّص حتى توصلك</h2>
          <OrderLink />
        </div>
      </div>
    </section>
  );
}
