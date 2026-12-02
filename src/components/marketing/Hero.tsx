import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, ArrowUpRight } from 'lucide-react';

const windowsDownloadUrl = 'https://github.com/mody177177-cmyk/Mody-agent-download/releases/download/v0.2.1/MODY.Agent.Setup.0.2.1.exe';

function ChatPreview() {
  return (
    <div
      aria-label="Example MODY AI chat conversation"
      role="img"
      className="w-full overflow-hidden rounded-2xl border border-white/10 bg-[#090a0a]"
    >
      <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <Image src="/logo.jpg" alt="" width={28} height={28} className="size-7 rounded-md object-cover" />
          <span className="text-sm font-medium text-white/90">MODY AI</span>
        </div>
        <span className="text-xs text-white/45">Example chat</span>
      </div>

      <div className="flex gap-5 border-b border-white/[0.08] px-4 py-3 text-xs text-white/50 sm:px-5">
        <span className="border-b border-white/70 pb-1 text-white">Chat</span>
        <span>Code</span>
        <span>Image</span>
      </div>

      <div className="space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <p className="ml-auto max-w-[82%] rounded-xl bg-white/[0.07] px-4 py-3 text-sm leading-6 text-white/90">
          How do I center a div?
        </p>
        <div className="max-w-[92%]">
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-white/65">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-[#a9c8b2]" />
            MODY AI
          </div>
          <p className="text-sm leading-6 text-white/80">
            Use Flexbox for a single row or column. Choose Grid when you need to control both rows and columns.
          </p>
        </div>
      </div>

      <div className="px-4 pb-4 sm:px-5 sm:pb-5">
        <div className="flex min-h-11 items-center justify-between rounded-lg border border-white/10 px-3.5 text-sm text-white/35">
          <span>Ask a question</span>
          <ArrowUpRight aria-hidden="true" className="size-4 text-white/45" />
        </div>
      </div>
    </div>
  );
}

export default function Hero() {
  return (
    <section className="flex min-h-[calc(100svh-5rem)] items-center px-5 pb-12 pt-28 sm:px-8 sm:pb-16 sm:pt-32">
      <div className="mx-auto grid w-full max-w-7xl items-center gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div className="flex max-w-xl flex-col items-start text-left">
          <p className="mb-5 text-sm text-white/55 sm:mb-6">One workspace for configured AI models</p>
          <h1 className="font-ui-heading text-[clamp(2.25rem,5vw,3.75rem)] font-medium leading-[1.08] text-white">
            Questions, code, ideas — one MODY workspace
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-white/60 sm:mt-6 sm:text-lg sm:leading-8">
            Bring a question, a piece of code, or an early idea. MODY AI routes your request through the models currently configured for the service.
          </p>

          <div className="mt-7 flex w-full flex-col gap-3 sm:mt-8 sm:w-auto sm:flex-row">
            <Link
              href="/chat"
              className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-lg bg-white px-5 py-3 text-sm font-medium text-black transition-colors hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:w-auto"
            >
              Open chat
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
            <a
              href={windowsDownloadUrl}
              className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-lg border border-white/15 px-5 py-3 text-sm font-medium text-white/85 transition-colors hover:border-white/30 hover:bg-white/[0.04] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:w-auto"
            >
              Download for Windows
              <ArrowDown aria-hidden="true" className="size-4" />
            </a>
          </div>
          <p className="mt-4 max-w-md text-xs leading-5 text-white/45">
            Free to access without an account. Model availability and usage limits depend on the provider.
          </p>
        </div>

        <div className="w-full lg:pl-2">
          <ChatPreview />
        </div>
      </div>
    </section>
  );
}
