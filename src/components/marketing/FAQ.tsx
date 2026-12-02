import Link from 'next/link';
import { ChevronDown } from 'lucide-react';

export const faqItems = [
  {
    question: 'What is MODY AI?',
    answer:
      'MODY AI is an online assistant for questions, coding, writing, and ideas. Choose MODY Fast, MODY Thinking, or MODY Evil to match how you want to work.',
  },
  {
    question: 'What are MODY Fast and MODY Thinking?',
    answer:
      'MODY Fast is designed for quick, direct replies. MODY Thinking takes a more deliberate approach to complex questions and multi-step tasks.',
  },
  {
    question: 'What is MODY Evil?',
    answer:
      'MODY Evil is a more direct conversational style for candid feedback and clear answers.',
  },
  {
    question: 'Can MODY AI help with coding?',
    answer:
      'Yes. Ask MODY to explain code, troubleshoot an error, review an approach, or work through an implementation. Check generated code before using it.',
  },
  {
    question: 'How do I start a conversation?',
    answer:
      'Open the MODY AI chat, type a question or describe a task, then send it. You can start in your browser without creating an account.',
  },
  {
    question: 'What can I ask MODY AI?',
    answer:
      'Ask everyday questions, request explanations, draft or revise writing, brainstorm, or organize a task. Avoid sharing sensitive information and verify important answers.',
  },
  {
    question: 'Does MODY AI always get things right?',
    answer:
      'No. AI can make mistakes or miss context. Check important details against reliable sources.',
  },
];

export default function FAQ() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqItems.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  };

  return (
    <section id="faq" aria-labelledby="faq-title" className="scroll-mt-24 px-5 py-16 sm:px-8 sm:py-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema).replace(/</g, '\\u003c') }}
      />
      <div className="mx-auto max-w-3xl">
        <div className="mb-10 text-center sm:mb-16">
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.16em] text-violet-300">About MODY AI</p>
          <h2 id="faq-title" className="text-3xl font-['Share_Tech_Mono'] text-white sm:text-5xl">
            Frequently asked questions
          </h2>
        </div>

        <div className="flex flex-col gap-3">
          {faqItems.map(({ question, answer }, index) => (
            <details
              key={question}
              open={index === 0}
              className="group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]"
            >
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-4 py-4 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-violet-300 [&::-webkit-details-marker]:hidden sm:px-6">
                <span className="text-sm font-medium leading-6 text-white sm:text-base">{question}</span>
                <ChevronDown aria-hidden="true" className="size-5 shrink-0 text-white/50 transition-transform group-open:rotate-180 group-open:text-white" />
              </summary>
              <div className="px-4 pb-5 text-sm leading-7 text-white/60 sm:px-6 sm:pb-6">
                <p>{answer}</p>
                {index === 1 && (
                  <Link href="/chat" className="mt-3 inline-flex min-h-10 items-center text-violet-200 underline decoration-violet-200/40 underline-offset-4 hover:text-white">
                    Open MODY AI
                  </Link>
                )}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
