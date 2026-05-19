import { useState, useEffect } from 'react';

// Breakpoints matching real devices
// xs: < 480  (small phones: Infinix, old iPhones)
// sm: < 640  (phones: iPhone 12, Pixel 6, Vivo Y20)
// md: < 768  (large phones / small tablets)
// lg: < 1024 (tablets, Chromebooks in portrait)
// xl: >= 1024 (Chromebook landscape, PC)

function getBreakpoint(w) {
  if (w < 480) return 'xs';
  if (w < 640) return 'sm';
  if (w < 768) return 'md';
  if (w < 1024) return 'lg';
  return 'xl';
}

export function useBreakpoint() {
  const [bp, setBp] = useState(() => getBreakpoint(window.innerWidth));
  const [width, setWidth] = useState(window.innerWidth);

  useEffect(() => {
    const handler = () => {
      setWidth(window.innerWidth);
      setBp(getBreakpoint(window.innerWidth));
    };
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);

  return {
    bp,
    width,
    isMobile: bp === 'xs' || bp === 'sm',        // phones
    isTablet: bp === 'md' || bp === 'lg',          // tablets / Chromebook portrait
    isDesktop: bp === 'xl',                        // PC / Chromebook landscape
    isSmallPhone: bp === 'xs',                     // tiny phones
    below: (b) => ({ xs: 0, sm: 1, md: 2, lg: 3, xl: 4 }[bp] < { xs: 0, sm: 1, md: 2, lg: 3, xl: 4 }[b]),
    above: (b) => ({ xs: 0, sm: 1, md: 2, lg: 3, xl: 4 }[bp] > { xs: 0, sm: 1, md: 2, lg: 3, xl: 4 }[b]),
  };
}
