"use client";

import Image from "next/image";
import { useState, type KeyboardEvent } from "react";
import { OrderLink } from "./Order";

const slices = { label: "شرائح", result: "cut-slices", alt: "خيار مقطّع دواير رقاق" };
const blades = [
  { label: "مموّج ومشبّك", result: "cut-wavy", alt: "بطاطا مقطّعة مموّجة" },
  { label: "محكوك رقيق", result: "cut-fine", alt: "خيزو محكوك رقيق" },
  { label: "محكوك غليظ", result: "cut-coarse", alt: "قرعة خضرا محكوكة غليظة" },
  slices,
  { label: "ثومة وسكينجبير", result: "cut-garlic", alt: "ثومة وسكينجبير محكوكين" },
  slices,
];

function Blade({ index }: { index: number }) {
  return (
    <Image
      className="blade"
      src={`/img/blade${index + 1}.webp`}
      alt=""
      width={300}
      height={740}
      unoptimized
    />
  );
}

export function Blades() {
  const [selected, setSelected] = useState(0);
  const { label, result, alt } = blades[selected];

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const buttons = event.currentTarget.querySelectorAll("button");
    const current = Array.from(buttons).findIndex((button) => button === event.target);
    const stacked = buttons[0].offsetTop !== buttons[3].offsetTop;
    const moves: Record<string, number> = {
      ArrowLeft: current + 1,
      ArrowRight: current - 1,
      ArrowDown: current + (stacked ? 3 : 1),
      ArrowUp: current - (stacked ? 3 : 1),
      Home: 0,
      End: blades.length - 1,
    };
    if (moves[event.key] === undefined) return;
    event.preventDefault();
    const next = (moves[event.key] + blades.length) % blades.length;
    buttons[next].focus();
    setSelected(next);
  }

  return (
    <section className="blades section">
      <div className="wrap">
        <h2 id="blade-title"><span>6 شفرات</span>{" "}<span>فقطّاعة وحدة</span></h2>
        <p>بدّل الشفرة وبدّل التقطيعة، على حساب شنو كتوجّد.</p>
        <div className="blade-stage">
          <Blade index={selected} />
          <Image
            className="scene"
            src={`/img/new/${result}.webp`}
            alt={alt}
            width={1080}
            height={720}
            sizes="(min-width: 860px) 496px, 58vw"
            loading="lazy"
          />
        </div>
        <h3 aria-live="polite" aria-atomic="true">
          <span key={selected}>{label}</span>
        </h3>
        <div className="picker" role="group" aria-labelledby="blade-title" onKeyDown={navigate}>
          {blades.map(({ label }, index) => (
            <button
              key={index}
              type="button"
              aria-label={`الشفرة ${index + 1}، ${label}`}
              aria-pressed={index === selected}
              onClick={() => setSelected(index)}
            >
              <Blade index={index} />
              {label}
            </button>
          ))}
        </div>
        <OrderLink />
      </div>
    </section>
  );
}
