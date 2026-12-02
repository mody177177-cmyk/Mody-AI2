import Link from 'next/link';
import { ArrowUpRight, BookOpen, Code2, Lightbulb } from 'lucide-react';

const useCases = [
  {
    icon: Code2,
    title: 'MODY AI for coding',
    description:
      'Ask MODY AI to explain unfamiliar code, help debug a problem, or work through an implementation one step at a time.',
  },
  {
    icon: BookOpen,
    title: 'Questions and learning',
    description:
      'Get a clear explanation, compare ideas, outline a topic, or find a useful starting point for research. Verify important details with reliable sources.',
  },
  {
    icon: Lightbulb,
    title: 'Writing and ideas',
    description:
      'Draft an outline, refine a passage, explore options, or use a conversation to develop an idea. You stay in control of the final result.',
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
            MODY AI
          </p>
          <h2
            id="how-it-works-title"
            className="text-3xl font-['Share_Tech_Mono'] leading-tight text-white sm:text-5xl"
          >
            A clear place for questions, code, and ideas
          </h2>
          <p className="mt-5 text-sm leading-7 text-white/60 sm:text-base sm:leading-8">
            MODY AI is an online assistant for conversation, coding help, writing, and problem-solving. Choose MODY Fast for quick replies, MODY Thinking for more careful analysis, or MODY Evil for a more direct voice.
          </p>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-white/50">
            Use one focused workspace for everyday questions, learning, and creative work. Check important answers against reliable sources.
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
            <h3 className="text-lg font-semibold text-white">Start a conversation with MODY AI</h3>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-white/55">
              Open the chat, choose a response style, and tell MODY what you want to work on. You can start in your browser without creating an account.
            </p>
          </div>
          <Link
            href="/chat"
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black transition-colors hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-300"
          >
            Open MODY AI
            <ArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
