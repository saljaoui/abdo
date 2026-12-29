import Image from "next/image";
import { dirhams, PRICE } from "@/config";
import { Icon } from "./Artwork";
import { OrderLink } from "./Order";
import { OrderForm } from "./OrderForm";

export function Hero() {
  return (
    <section className="hero">
      <div className="wrap">
        <div className="pitch">
          <Image
            className="hero-photo"
            src="/img/hero.webp"
            alt="قطّاعة الخضر بالغطا والوعاء"
            width={1080}
            height={720}
            sizes="(min-width: 1654px) 710px, (min-width: 1024px) 43vw, 90vw"
            preload
            fetchPriority="high"
          />
          <h1>
            <span>قطّع، حكّ، غسل،</span>{" "}
            <span>كلشي فوعاء واحد</span>
          </h1>
          <p>
            قطّاعة خضر بـ6 شفرات، بوعاء فيه المصفاة. الخضرة كتقطّع وكتطيح نيشان فالوعاء.
          </p>
          <div className="actions">
            {PRICE > 0 && <strong className="price" data-price>{dirhams(PRICE)}</strong>}
            <span className="payment"><Icon name="package" />الدفع عند الاستلام</span>
            <OrderLink />
          </div>
        </div>
        <OrderForm />
      </div>
    </section>
  );
}

const facts = [
  ["blades", "6 شفرات"],
  ["bowl", "وعاء بمصفاة"],
  ["guard", "واقي اليد"],
  ["egg", "فرّازة البيض"],
] as const;

export function Facts() {
  return (
    <div className="facts">
      <ul className="wrap">
        {facts.map(([icon, text]) => (
          <li key={icon}><Icon name={icon} />{text}</li>
        ))}
      </ul>
    </div>
  );
}

export function Cutting() {
  return (
    <section className="cutting wrap">
      <div>
        <h2><span>عييتي من تقطيع</span>{" "}<span>الخضرة بالموس؟</span></h2>
        <p>
          خيزو، بطاطا، خيار، قرعة. زلّق الخضرة فوق الشفرة، والتقطيعة كتجي متساوية
          وكتبقى مجموعة فالوعاء، ماشي مشتّتة فوق البوطاجي.
        </p>
      </div>
      <Image
        className="scene"
        src="/img/scene-02.png"
        alt="الوعاء عامر بخيزو محكوك"
        width={1500}
        height={1000}
        sizes="(min-width: 1654px) 1480px, 90vw"
      />
    </section>
  );
}

export function HandGuard() {
  return (
    <section className="guard wrap section">
      <div>
        <h2><span>خلّي صباعك</span>{" "}<span>بعيد على الشفرة</span></h2>
        <p>شدّ الخضرة بواقي اليد وزلّقها. يدّك كتبقى فوق الواقي، والشفرة لتحت.</p>
        <p className="warning">
          <Icon name="warning" />
          الشفرات ماضيين: ديما خدم بالواقي، وبعّدهم على الدراري الصغار.
        </p>
      </div>
      <Image
        className="scene"
        src="/img/scene-04.png"
        alt="يد شادة واقي اليد فوق بطاطا على القطّاعة"
        width={1500}
        height={1000}
        sizes="(min-width: 1654px) 725px, (min-width: 900px) 44vw, 90vw"
      />
    </section>
  );
}
