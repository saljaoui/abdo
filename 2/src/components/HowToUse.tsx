import Image from "next/image";

const steps = [
  {
    title: "قطّع",
    scene: "04",
    alt: "يد شادة واقي اليد فوق بطاطا على القطّاعة",
    text: (
      <>
        <p>
          <strong>ركّب الشفرة</strong>{" "}
          ختار الشفرة لي بغيتي وركّبها فالغطا، وحطّ الغطا فوق الوعاء.
        </p>
        <p>
          <strong>زلّق الخضرة</strong>{" "}
          شدّ الخضرة بواقي اليد وزلّقها فوق الشفرة.
        </p>
      </>
    ),
  },
  {
    title: "غسل",
    scene: "02",
    alt: "الوعاء عامر بخيزو محكوك",
    text: (
      <p>
        <strong>غسل وصفّي فنفس البلاصة</strong>{" "}
        حيّد الغطا، غسل الخضرة فالوعاء وصفّيها من الثقابي.
      </p>
    ),
  },
  {
    title: "صفّي",
    scene: "03",
    alt: "الوعاء مايل والما خارج من الثقابي",
    text: (
      <p>الوعاء فيه ثقابي صغار من جنب واحد. عمّر الما، غسل الخضرة، وميّل الوعاء باش يخرج الما وتبقى الخضرة.</p>
    ),
  },
];

export function HowToUse() {
  return (
    <section className="how wrap section">
      <h2>كيفاش تستعملها</h2>
      <ol>
        {steps.map(({ title, scene, alt, text }) => (
          <li key={scene}>
            <div className="step-photo">
              <Image
                className="scene"
                src={`/img/scene-${scene}.png`}
                alt={alt}
                width={1500}
                height={1000}
                sizes="(min-width: 1654px) 756px, (min-width: 900px) 46vw, 90vw"
              />
            </div>
            <div className="step-copy">
              <h3>{title}</h3>
              {text}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
