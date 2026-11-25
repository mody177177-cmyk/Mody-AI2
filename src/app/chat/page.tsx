import type { Metadata } from 'next';
import ChatView from '@/components/chat/ChatView';
import { createPageMetadata } from '@/lib/seo';

export const metadata: Metadata = {
  ...createPageMetadata(
    '/chat',
    'AI Chat | MODY AI',
    'Use MODY AI chat online. This interactive application is not included in the public search index.',
  ),
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default function Home() {
  return <ChatView />;
}
