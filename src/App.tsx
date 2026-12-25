import { useCallback, useState } from 'react';
import { useSingleClockScroll } from './hooks/useSmoothScroll';
import { WatercolourExperience } from './components/WatercolourExperience';
import { JapaneseBrushIntro } from './components/akihabara/JapaneseBrushIntro';
import { PartnerModal } from './components/PartnerModal';

export function App() {
  const [, setActiveChapter] = useState(0);
  const [partnerOpen, setPartnerOpen] = useState(false);
  const [introDone, setIntroDone] = useState(false);

  const handleChapterChange = useCallback((idx: number) => {
    setActiveChapter(idx);
  }, []);

  useSingleClockScroll(handleChapterChange);

  return (
    <div className="relative min-h-screen bg-[#0E2630] text-[#FAF4E8]">
      {!introDone && <JapaneseBrushIntro onComplete={() => setIntroDone(true)} />}

      <WatercolourExperience onOpenPartner={() => setPartnerOpen(true)} />

      <PartnerModal isOpen={partnerOpen} onClose={() => setPartnerOpen(false)} />
    </div>
  );
}

export default App;
