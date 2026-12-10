import { BRAND, copyrightLine, shortCopyrightLine } from '@qroove/config';
import { useLocation } from 'react-router';

/** "Follow us @qroove_official", linked to Qroove's Instagram. LinkedIn lives in the docs. */
function Follow() {
  const ig = BRAND.social.instagram;
  return (
    <>
      Follow us{' '}
      <a href={ig.url} target="_blank" rel="noopener noreferrer">
        @{ig.handle}
      </a>
    </>
  );
}

/** The landing page says who we are in two lines; every other page keeps the footer to one. */
export function Footer() {
  const { pathname } = useLocation();
  if (pathname !== '/') {
    return (
      <footer className="footer">
        <p>
          {shortCopyrightLine()}
          <span className="sep" aria-hidden="true">
            ·
          </span>
          <Follow />
        </p>
      </footer>
    );
  }
  return (
    <footer className="footer landing">
      <p>
        {copyrightLine()}. {BRAND.initiative}
      </p>
      <p>
        <a href={BRAND.company.url} rel="noopener">
          Contact us
        </a>{' '}
        to know more. {BRAND.contactLine}
        <span className="sep" aria-hidden="true">
          ·
        </span>
        <Follow />
      </p>
    </footer>
  );
}
