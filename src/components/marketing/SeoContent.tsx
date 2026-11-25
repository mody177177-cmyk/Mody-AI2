import Link from 'next/link';
import { ArrowUpRight, BookOpen, Code2, Lightbulb } from 'lucide-react';

const useCases = [
  {
    icon: Code2,
      title: 'Free AI for coding and programming',
    description:
      'Use the dedicated code chat to explain unfamiliar code, work through bugs, explore implementation ideas, or get help learning a programming concept.',
  },
  {
    icon: BookOpen,
    title: 'Everyday questions and learning',
    description:
      'Ask for a clear explanation, compare ideas, outline a topic, or get a starting point for research. Check important answers against reliable sources.',
  },
  {
    icon: Lightbulb,
    title: 'Writing and brainstorming',
    description:
      'Draft an outline, improve a passage, generate options, or use a conversation to think through a new idea. You stay in control of the final result.',
  },
];

export default function SeoContent() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-title"
      className="scroll-mt-24 border-y border-white/10 bg-white/[0.015] px-5 py-16 sm:px-8 sm:py-24"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-3xl text-center">
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.16em] text-violet-300">
            A practical AI workspace
          </p>
          <h2
            id="how-it-works-title"
            className="text-3xl font-['Share_Tech_Mono'] leading-tight text-white sm:text-5xl"
          >
            A free online AI assistant for questions, code, and ideas
          </h2>
          <p className="mt-5 text-sm leading-7 text-white/60 sm:text-base sm:leading-8">
            MODY AI is a free-to-access browser-based AI chatbot and assistant. It brings multiple configured AI models into one workspace, with general chat, a dedicated coding mode, and image generation. The app routes requests to the models currently configured by the service; available models and provider limits can change.
          </p>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-white/50">
            Looking for a free ChatGPT alternative? MODY AI is an independent online AI chat. It does not require an OpenAI account, and its model access and answers may differ from other assistants.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:mt-14 sm:grid-cols-2 lg:grid-cols-3 sm:gap-6">
          {useCases.map(({ icon: Icon, title, description }) => (
            <article
              key={title}
              className="rounded-2xl border border-white/10 bg-black/40 p-5 sm:p-7"
            >
              <div className="mb-5 grid size-10 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-violet-300">
                <Icon aria-hidden="true" className="size-5" />
              </div>
              <h3 className="text-base font-semibold text-white sm:text-lg">{title}</h3>
              <p className="mt-3 text-sm leading-7 text-white/55">{description}</p>
            </article>
          ))}
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-5 rounded-2xl border border-violet-300/20 bg-violet-300/[0.05] p-5 sm:mt-10 sm:flex-row sm:items-center sm:p-7">
          <div>
            <h3 className="text-lg font-semibold text-white">Start chatting online, no account needed</h3>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-white/55">
              Open the web app and send a prompt to begin. The browser chat is currently free to access; you do not need to register or install the optional Windows app. Model availability and usage limits depend on the providers.
            </p>
          </div>
          <Link
            href="/chat"
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black transition-colors hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-300"
          >
            Try free AI chat
            <ArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
