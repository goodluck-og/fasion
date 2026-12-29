import Stage from './Stage';

// Desktop: full-screen stage with a floating panel. Phone: stage on top, panel below.
export default function Shell({ side = 'right', stage, children, hint }) {
  return (
    <main className="min-h-[100svh]">
      <div className="fixed inset-x-0 top-24 h-[calc(52svh-6rem)] sm:top-16 sm:h-[calc(52svh-4rem)] lg:top-0 lg:h-[100svh]">
        <Stage {...stage} shift={side === 'right' ? 0.17 : -0.17} zoom />
      </div>
      <div className={`relative z-10 pt-[52svh] lg:pt-24 lg:pb-8 lg:flex lg:px-10 pointer-events-none ${side === 'right' ? 'lg:justify-end' : ''}`}>
        <section className="glass w-full lg:w-[27rem] p-6 sm:p-8 pointer-events-auto max-lg:rounded-b-none max-lg:!bg-night">
          {children}
        </section>
      </div>
      {hint && <p className={`hidden lg:block fixed bottom-4 font-mono text-xs text-canvas/50 ${side === 'right' ? 'left-10' : 'right-10'}`}>{hint}</p>}
    </main>
  );
}
