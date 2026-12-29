export const metadata = { title: 'FitCheck — early access ended' };

export default function Expired() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  const whatsapp = process.env.NEXT_PUBLIC_CONTACT_WHATSAPP;
  return (
    <main className="min-h-[100svh] grid place-items-center px-6 text-center">
      <div className="max-w-lg">
        <p className="font-mono text-xs tracking-widest uppercase text-gold">FitCheck</p>
        <h1 className="font-display text-4xl sm:text-5xl mt-4 leading-tight">The early-access demo has ended.</h1>
        <p className="font-body text-canvas/70 mt-4">
          Thanks for looking. FitCheck lets shoppers see how clothes will fit their body before they buy — fewer returns,
          fewer wrong sizes. Want it for your brand, or a full walkthrough? Let&apos;s talk.
        </p>
        <div className="mt-8 flex flex-wrap gap-3 justify-center">
          {email && <a href={`mailto:${email}`} className="pill-gold">Email us</a>}
          {whatsapp && <a href={`https://wa.me/${whatsapp.replace(/[^0-9]/g, '')}`} className="pill-ghost">WhatsApp</a>}
          {!email && !whatsapp && (
            <p className="font-mono text-xs text-canvas/50">Set NEXT_PUBLIC_CONTACT_EMAIL to show a contact button here.</p>
          )}
        </div>
      </div>
    </main>
  );
}
