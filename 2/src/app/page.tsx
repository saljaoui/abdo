import Image from "next/image";
import { Blades } from "@/components/Blades";
import { BoxContents } from "@/components/BoxContents";
import { Faq } from "@/components/Faq";
import { HowToUse } from "@/components/HowToUse";
import { OrderBand } from "@/components/Order";
import { Cutting, Facts, HandGuard, Hero } from "@/components/PhotoSections";
import { ShopMotion } from "@/components/ShopMotion";
import { StickyOrder } from "@/components/StickyOrder";
import { Footer, TopBar } from "@/components/StoreInfo";

export default function Home() {
  return (
    <>
      <TopBar />
      <main>
        <Hero />
        <Facts />
        <Cutting />
        <HowToUse />
        <Blades />
        <Image
          className="wrap scene salad"
          src="/img/new/salad.webp"
          alt="شلاضة مغربية واجدة والقطّاعة وراها"
          width={1536}
          height={1024}
          sizes="(min-width: 1654px) 1480px, 90vw"
          loading="lazy"
        />
        <HandGuard />
        <BoxContents />
        <OrderBand />
        <Faq />
      </main>
      <Footer />
      <StickyOrder />
      <ShopMotion />
    </>
  );
}
