/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      // Small, short windows need a more compact headline.
      screens: { short: { raw: '(max-width: 1023px) and (max-height: 640px)' } },
      colors: {
        canvas: "#EDE6D6",     // unbleached cotton — main background
        ink: "#201A17",        // warm charcoal — primary text
        indigo: "#2B3A67",     // adire indigo — primary accent / dark sections
        gold: "#C9A227",       // thread gold — highlight / CTA
        rust: "#A6432D",       // aso-oke rust — secondary accent, "too tight" state
        blueFit: "#3E6B8A",    // "too loose" state
        greenFit: "#4A7A56",  // "good fit" state
        night: "#0B0A0D",      // showroom background
        tight: "#F0A441",      // warning text on dark
      },
      fontFamily: {
        display: ["Fraunces", "serif"],
        body: ["Work Sans", "sans-serif"],
        mono: ["IBM Plex Mono", "monospace"],
      },
      borderRadius: {
        seam: "2px",
      },
    },
  },
  plugins: [],
};
