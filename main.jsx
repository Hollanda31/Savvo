import { createRoot } from 'react-dom/client';
import Silk from './Silk';

createRoot(document.getElementById('silk')).render(
  <Silk color="#5227FF" sheenColor="#ffffff" speed={5} scale={1} rotation={0}
    sheen={0.5} depth={0.5} glow={0.3} noiseIntensity={1.5}
    mouseInteraction clickRipple intro />
);
