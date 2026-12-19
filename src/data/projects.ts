/**
 * Every project on the site. The Work menu, the phone menu and the Home tiles all
 * read from this list. To replace Encrypt-Decrypt later, edit its entry and add the
 * new page (spec Section 3.3).
 */
export interface Project {
  readonly slug: string;
  readonly title: string;
  readonly href: `/${string}/`;
  /** The big title on the Home tile. */
  readonly tileTitle: string;
  /** A file in src/assets/projects/. */
  readonly imageFile: string;
  readonly imageAlt: string;
  readonly status: 'live' | 'placeholder';
}

export const projects: readonly Project[] = [
  {
    slug: 'polynomial-solver',
    title: 'Polynomial Solver',
    href: '/polynomial-solver/',
    tileTitle: 'Try now',
    imageFile: 'polynomial.jpg',
    imageAlt: 'Polynomial Solver preview',
    status: 'live',
  },
  {
    slug: 'encrypt-decrypt',
    title: 'Encrypt-Decrypt',
    href: '/encrypt-decrypt/',
    tileTitle: 'Encrypt data',
    imageFile: 'encrypt.png',
    imageAlt: 'Encryption tool preview',
    status: 'placeholder',
  },
];
