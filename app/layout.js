import './globals.css';
import SoundEffects from '../components/SoundEffects';
import Nav from '../components/showroom/Nav';
import DemoBanner from '../components/DemoBanner';

export const metadata = {
  title: 'FitCheck — See it on you before you buy it',
  description: 'A 3D showroom that shows how clothes will fit your body before you order.',
};

export const viewport = { themeColor: '#0B0A0D' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Nav />
        {children}
        <DemoBanner />
        <SoundEffects />
      </body>
    </html>
  );
}
