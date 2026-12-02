import type { Metadata } from 'next';
import ChatView from '@/components/chat/ChatView';
import { createPageMetadata } from '@/lib/seo';

export const metadata: Metadata = {
  ...createPageMetadata(
    '/chat',
    'MODY AI Chat',
    'Open MODY AI to ask questions, work through code, and explore ideas.'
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
