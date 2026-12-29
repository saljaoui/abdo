"use client";

import { useEffect, useState } from "react";
import { dirhams, PRICE } from "@/config";
import { OrderLink } from "./Order";

export function StickyOrder() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const actions = document.querySelectorAll('main a[href="#order"], #order');

    const onScreen = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) onScreen.add(entry.target);
        else onScreen.delete(entry.target);
      }
      setVisible(onScreen.size === 0);
    });
    actions.forEach((action) => observer.observe(action));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="bar" id="bar" inert={!visible}>
      {PRICE > 0 && <b data-price>{dirhams(PRICE)}</b>}
      <OrderLink />
    </div>
  );
}
