import { useCallback, useRef, useState } from 'react';

interface Slide {
  title: string;
  body: string;
  cta: string;
}

const SLIDES: Slide[] = [
  {
    title: 'Meet Your Orbital Co-Pilot',
    body: 'Manage your daily tasks, agenda, and live AI workflows from a calm, unified mobile command space.',
    cta: 'Next',
  },
  {
    title: 'Speak Naturally, Act Instantly',
    body: 'Launch hands-free voice mode anytime for real-time answers, calendar orchestration, and quick approvals.',
    cta: 'Next',
  },
  {
    title: 'Every Module in One Tray',
    body: 'Tap any round icon in your bottom dock to expand a card — and tap it again to tuck it away cleanly.',
    cta: 'Enter ATOM',
  },
];

export function Onboarding({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const isLast = step === SLIDES.length - 1;
  const scrollRef = useRef<HTMLDivElement>(null);

  const goToSlide = useCallback(
    (index: number) => {
      setStep(index);
      const container = scrollRef.current;
      const slide = container?.children[index];
      if (slide) {
        (slide as HTMLElement).scrollIntoView({
          behavior: 'smooth',
          inline: 'center',
        });
      }
    },
    []
  );

  const next = () => {
    if (isLast) {
      onDone();
    } else {
      goToSlide(step + 1);
    }
  };

  return (
    <div className="relative flex min-h-[100dvh] w-full max-w-[430px] flex-col overflow-hidden bg-dark-surface-container-lowest">
      <div
        ref={scrollRef}
        className="flex overflow-x-auto snap-x scroll-snap-mandatory no-scrollbar py-gutter-lg"
        onScroll={() => {
          const container = scrollRef.current;
          if (!container) return;
          const slides = Array.from(container.children) as HTMLElement[];
          const active = slides.findIndex((s) => {
            const rect = s.getBoundingClientRect();
            const containerRect = container.getBoundingClientRect();
            return (
              rect.left >= containerRect.left - 10 &&
              rect.right <= containerRect.right + 10
            );
          });
          if (active >= 0) setStep(active);
        }}
      >
        {SLIDES.map((slide) => (
          <div
            key={slide.title}
            className="snap-start flex shrink-0 grow basis-full w-[calc(100%-4rem)] max-w-[calc(100%-4rem)] flex-col items-center justify-center gap-gutter-lg px-gutter-lg text-center"
          >
            <div
              className="smoked-glass-panel flex flex-col items-center justify-center gap-gutter-md rounded-2xl p-gutter-xl w-full h-[420px] max-w-[340px] relative overflow-hidden"
            >
              <div className="absolute inset-0 -z-10 bg-dark-surface-container-low/60 blur-3xl" />
              <div className="relative z-10 flex h-20 w-24 items-center justify-center rounded-xl bg-dark-surface-container-low border border-dark-outline-variant/40 mb-gutter-sm">
                <img
                  src="/atom.svg"
                  alt="ATOM"
                  className="h-12 w-12 shrink-0 shadow-[0_0_32px_rgba(56,189,248,0.25)]"
                />
              </div>
              <h1 className="font-headline text-headline-md text-dark-on-surface text-balance leading-snug">
                {slide.title}
              </h1>
              <p className="font-body text-body-sm text-dark-on-surface-variant max-w-[260px] leading-relaxed">
                {slide.body}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-auto flex flex-col items-center gap-gutter-lg px-gutter-lg pb-gutter-xl pt-gutter-lg w-full max-w-[430px]">
        <div className="flex items-center justify-center gap-gutter-sm" role="tablist" aria-label="Onboarding steps">
          {SLIDES.map((_, index) => (
            <button
              key={index}
              type="button"
              aria-label={`Step ${index + 1}`}
              aria-selected={index === step}
              onClick={() => goToSlide(index)}
              className={`h-1.5 rounded-full transition-all duration-state-change ${
                index === step ? 'w-7 bg-dark-primary-container' : 'w-2 bg-dark-outline-variant'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={next}
          className="flex w-full items-center justify-center gap-gutter-sm rounded-md bg-dark-primary-container px-gutter-lg py-3.5 font-label text-label-lg font-semibold text-dark-on-primary-container transition-colors duration-state-change hover:bg-dark-primary"
        >
          <span>{isLast ? 'Get Started' : SLIDES[step].cta}</span>
          <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
            {isLast ? 'rocket_launch' : 'arrow_forward'}
          </span>
        </button>

        {!isLast && (
          <button
            type="button"
            onClick={onDone}
            className="font-label text-label-sm uppercase tracking-wide text-dark-on-surface-variant hover:text-dark-on-surface"
          >
            Skip intro
          </button>
        )}
      </div>
    </div>
  );
}
