import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { Footer } from './Footer';

const at = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Footer />
    </MemoryRouter>,
  );

const IG = 'https://www.instagram.com/qroove_official/';

describe('Footer', () => {
  afterEach(cleanup);

  it('introduces the company on the landing page, in two lines', () => {
    const { container } = at('/');
    expect(container.querySelectorAll('footer p')).toHaveLength(2);
    expect(screen.getByText(/Copyright © Sataklela OÜ 2026/)).toBeInTheDocument();
    expect(screen.getByText(/Qroove is a CSR initiative/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Contact us' })).toHaveAttribute(
      'href',
      'https://sataklela.com',
    );
    expect(screen.getByText(/We're a friendly bunch :\)/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '@qroove_official' })).toHaveAttribute('href', IG);
  });

  it('is one line everywhere else, with the Instagram link', () => {
    const { container } = at('/e/ABC123');
    expect(container.querySelectorAll('footer p')).toHaveLength(1);
    expect(container.textContent).toBe('Copyright © Sataklela OÜ 2026·Follow us @qroove_official');
    expect(screen.getByRole('link', { name: '@qroove_official' })).toHaveAttribute('href', IG);
    expect(container.textContent).not.toMatch(/linkedin/i);
  });
});
