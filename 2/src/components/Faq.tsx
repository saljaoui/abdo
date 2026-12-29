"use client";

import { useRef, type MouseEvent } from "react";

const questions = [
  ["كيفاش غادي نخلّص؟", "الدفع عند الاستلام: كتخلّص ملي كتوصلك السلعة."],
  ["كيفاش نطلب؟", "عمّر الاستمارة، راجع الطلب، وصيفطو لينا فواتساب. من بعد كنتواصلو معاك باش نأكّدوه."],
  ["شنو نقدر نقطّع بيها؟", "خضرة بحال خيزو، البطاطا، الخيار والقرعة. وكاينة شفرة للثومة والسكينجبير."],
  ["واش خاصني نشري مصفاة؟", "لا. الوعاء فيه ثقابي كيصفّيو الما ملي كتميّلو."],
];

export function Faq() {
  const finish = useRef<(() => void) | null>(null);

  function toggle(event: MouseEvent<HTMLElement>) {
    finish.current?.();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const row = event.currentTarget.closest("details");
    const answer = row?.querySelector("p");
    if (!row || !answer?.animate) return;
    event.preventDefault();

    // Move the following rows by the answer's height without animating layout.
    const opening = !row.open;
    row.open = true;
    const shift = -answer.offsetHeight;
    const options: KeyframeAnimationOptions = {
      duration: 230,
      direction: opening ? "normal" : "reverse",
      easing: "ease-in-out",
      fill: "both",
    };
    const animations = [
      answer.animate([{ opacity: 0, transform: "translateY(-10px)" }, { opacity: 1, transform: "none" }], options),
    ];
    const following = document.querySelectorAll(".faq details, footer");
    for (const item of following) {
      if (row.compareDocumentPosition(item) & Node.DOCUMENT_POSITION_FOLLOWING) {
        animations.push(item.animate({ transform: [`translateY(${shift}px)`, "none"] }, options));
      }
    }

    finish.current = () => {
      row.open = opening;
      animations.forEach((animation) => animation.cancel());
      finish.current = null;
    };
    animations[0].onfinish = finish.current;
  }

  return (
    <section className="faq wrap section">
      <h2>أسئلة كيتعاودو</h2>
      <div>
        {questions.map(([question, answer], index) => (
          <details key={question} open={index === 0}>
            <summary onClick={toggle}>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
