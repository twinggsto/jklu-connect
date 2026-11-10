import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export const ScrollToTop: React.FC = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      // Safely validate hash: only query if valid CSS ID selector
      const isValidSelector = /^#[a-zA-Z][\w-]*$/.test(hash);
      if (isValidSelector) {
        const scrollToHashElement = () => {
          try {
            const elem = document.querySelector(hash);
            if (elem) {
              elem.scrollIntoView({ behavior: 'smooth' });
              return true;
            }
          } catch {
            // Ignore any invalid DOM selectors gracefully
          }
          return false;
        };

        if (!scrollToHashElement()) {
          const timerId = setTimeout(scrollToHashElement, 80);
          return () => clearTimeout(timerId);
        }
      }
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [pathname, hash]);

  return null;
};

export default ScrollToTop;
