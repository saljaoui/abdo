"use client";

import { useEffect } from "react";

export function ShopMotion() {
  useEffect(() => {
    const header = document.querySelector(".top");
    const steps = document.querySelector(".how ol");
    const cards = Array.from(document.querySelectorAll(".step-copy"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const story = window.matchMedia("(min-width: 900px) and (prefers-reduced-motion: no-preference)");

    // The unenhanced list pairs each photo with its own text at every width.
    function updateSteps() {
      if (!steps || !story.matches) return;
      const middle = window.innerHeight / 2;
      const index = cards.findIndex((card) => card.getBoundingClientRect().bottom >= middle);
      const active = cards[index < 0 ? cards.length - 1 : index].parentElement;
      if (active?.classList.contains("current")) return;
      steps.querySelector(".current")?.classList.remove("current");
      active?.classList.add("current");
    }

    let lastY = window.scrollY;
    let frame = 0;
    function update() {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      if (reduced.matches || y < 8 || Math.abs(y - lastY) > 8) {
        header?.classList.toggle("away", !reduced.matches && y > 72 && y > lastY);
        lastY = y;
      }
      updateSteps();
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    function syncMotion() {
      steps?.classList.toggle("story", story.matches);
      update();
    }

    syncMotion();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    story.addEventListener("change", syncMotion);
    reduced.addEventListener("change", syncMotion);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      story.removeEventListener("change", syncMotion);
      reduced.removeEventListener("change", syncMotion);
      steps?.classList.remove("story");
    };
  }, []);

  return null;
}
