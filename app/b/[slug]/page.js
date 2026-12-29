import Link from 'next/link';
import BRANDS from '../../../data/brands.json';

// Personalized pitch page for one brand: /b/<slug>. The name comes from the
// generated brand lookup, so the link in an outreach message opens with their
// own name on it. Nothing here uses the brand's own images or designs.
function titleFromSlug(slug) {
  return slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function findBrand(slug) {
  return BRANDS[slug] || null;
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const brand = findBrand(slug);
  const name = brand?.name || titleFromSlug(slug);
  return {
    title: `${name} × FitCheck`,
    description: `See how ${name}'s pieces fit before customers buy.`,
  };
}

const BENEFITS = [
  ['Over half of returns are a fit problem', 'Size and fit drive the majority of clothing returns — not the design. Industry survey data puts it above 50%.'],
  ['Brands report up to 40% fewer returns', 'Labels using 3D fit preview report large drops in returns. Keeping a sale costs you nothing; shipping it back costs twice.'],
  ['Fewer remakes and repeat fittings', 'Customers commit with confidence because they have already seen the fit on their own measurements.'],
  ['Sell beyond who can walk in', 'Customers anywhere can order knowing it will fit — not just the ones who can come for a fitting.'],
];

export default async function BrandPitch({ params }) {
  const { slug } = await params;
  const brand = findBrand(slug);
  const name = brand?.name || titleFromSlug(slug);
  const shopUrl = brand?.website || '';

  return (
    <main className="min-h-screen px-6 pt-28 pb-20 max-w-3xl mx-auto">
      <p className="font-mono text-xs tracking-widest uppercase text-gold">FitCheck · built for you</p>
      <h1 className="font-display text-4xl sm:text-5xl mt-4 leading-tight">
        {name}, let your customers see the fit before they buy.
      </h1>
      <p className="font-body text-canvas/70 mt-5 text-lg">
        Your customers enter their measurements once and see how a piece sits on their own body in 3D — before they
        order. Fewer wrong sizes, fewer returns, fewer remakes.
      </p>

      <div className="flex flex-wrap gap-3 mt-8">
        <Link href="/" className="pill-gold">Try the 3D showroom</Link>
        <Link href="/fit-check" className="pill-ghost">Check a fit</Link>
        {shopUrl && (
          <a href={shopUrl} target="_blank" rel="noopener noreferrer" className="pill-ghost">
            Shop {name} ↗
          </a>
        )}
      </div>

      <div className="grid sm:grid-cols-2 gap-4 mt-14">
        {BENEFITS.map(([title, body]) => (
          <div key={title} className="glass p-5">
            <h2 className="font-display text-xl">{title}</h2>
            <p className="font-body text-sm text-canvas/65 mt-2">{body}</p>
          </div>
        ))}
      </div>

      <div className="glass p-6 mt-10">
        <h2 className="font-display text-2xl">Want this on {name}?</h2>
        <p className="font-body text-canvas/70 mt-2">
          I can set your pieces up with fit prediction and a storefront like this one. Reply to the message I sent, or
          reach out below.
        </p>
        <div className="flex flex-wrap gap-3 mt-5">
          {process.env.NEXT_PUBLIC_CONTACT_WHATSAPP && (
            <a
              href={`https://wa.me/${process.env.NEXT_PUBLIC_CONTACT_WHATSAPP.replace(/[^0-9]/g, '')}`}
              className="pill-gold"
            >
              WhatsApp me
            </a>
          )}
          {process.env.NEXT_PUBLIC_CONTACT_EMAIL && (
            <a href={`mailto:${process.env.NEXT_PUBLIC_CONTACT_EMAIL}`} className="pill-ghost">Email me</a>
          )}
        </div>
      </div>

      <p className="font-body text-xs text-canvas/40 mt-10">
        This page was made for {name} as a demo. It uses FitCheck&apos;s own 3D garments — none of {name}&apos;s designs
        or photographs are reproduced here.
      </p>
    </main>
  );
}
