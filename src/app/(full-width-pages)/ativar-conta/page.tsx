import type { Metadata } from 'next';

import AtivarContaPageContent from './PageContent';

export const metadata: Metadata = {
  title: 'Ativar a conta | Spuri',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default function Page() {
  return <AtivarContaPageContent />;
}
