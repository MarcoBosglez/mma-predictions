import { AccuracySection } from "@/components/home/accuracy-section";
import { CardCompare } from "@/components/home/card-compare";
import { FightList } from "@/components/home/fight-list";
import { MainEvent } from "@/components/home/main-event";
import { accuracy, lastCard, nextCard } from "@/lib/data";

export default function Home() {
  return (
    <main>
      <MainEvent card={nextCard} />
      <CardCompare last={lastCard} next={nextCard} />
      <FightList card={nextCard} />
      <AccuracySection accuracy={accuracy} />
    </main>
  );
}
