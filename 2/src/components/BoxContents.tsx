import Image from "next/image";
import { Icon } from "./Artwork";

const contents = [
  "وعاء بمصفاة ويد",
  "غطا فيه فرّازة البيض",
  "6 شفرات",
  "واقي اليد",
  "قشّارة",
];

export function BoxContents() {
  return (
    <section className="box section">
      <div className="wrap">
        <h2>شنو كاين فالباكية؟</h2>
        <div className="tiles">
          <div className="kit">
            <Image
              src="/img/cutter-01.png" alt="قطّاعة الخضر"
              width={872} height={621}
              sizes="(min-width: 1654px) 554px, (min-width: 900px) 34vw, (min-width: 600px) 39vw, 81vw"
            />
            <Image
              src="/img/cutter-05.png" alt="واقي اليد والقشّارة"
              width={737} height={455}
              sizes="(min-width: 1654px) 212px, (min-width: 900px) 13vw, (min-width: 600px) 15vw, 31vw"
            />
            <Image
              src="/img/cutter-04.png" alt="6 شفرات"
              width={917} height={348}
              sizes="(min-width: 1654px) 318px, (min-width: 900px) 19vw, (min-width: 600px) 22vw, 46vw"
            />
          </div>
          <ul>
            {contents.map((item) => (
              <li key={item}><Icon name="check" />{item}</li>
            ))}
          </ul>
          <div className="egg">
            <Image
              className="scene"
              src="/img/new/egg.webp"
              alt="صفورية البيضة فالفرّازة"
              width={960}
              height={640}
              sizes="(min-width: 1654px) 462px, (min-width: 900px) 28vw, (min-width: 600px) 43vw, 90vw"
              loading="lazy"
            />
            <div>
              <h3>فرّازة البيض</h3>
              <p>فرّق البيوضة على الصفورية بلا ما توسخ يديك</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
