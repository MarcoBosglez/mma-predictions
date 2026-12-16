import { AccuracySection } from "@/components/home/accuracy-section";
import { FightList } from "@/components/home/fight-list";
import { MainEvent } from "@/components/home/main-event";
import { PastCards } from "@/components/home/past-cards";
import { accuracy, pastEvents, nextCard } from "@/lib/data";

export default function Home() {
  return (
    <main>
      <MainEvent card={nextCard} />
      <FightList card={nextCard} />
      <AccuracySection accuracy={accuracy} />
      <PastCards events={pastEvents} />
    </main>
  );
}
