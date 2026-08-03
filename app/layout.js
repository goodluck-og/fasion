import './globals.css';
import SoundEffects from '../components/SoundEffects';
import SoundToggle from '../components/SoundToggle';

export const metadata = {
  title: 'FitCheck — See it on you before you buy it',
  description: 'A 3D fit-check tool that shows how clothes will look on your body before you order.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        {/* EDIT HERE: global click/hover sound layer + mute button — see
            components/SoundEffects.jsx and lib/sound.js to change the feel. */}
        <SoundEffects />
        <SoundToggle />
      </body>
    </html>
  );
}
