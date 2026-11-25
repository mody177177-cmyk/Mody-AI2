import Link from 'next/link';
import { ChevronDown } from 'lucide-react';

export const faqItems = [
  {
    question: 'What is a free AI chatbot?',
    answer:
      'A free AI chatbot is a conversational assistant you can use online without paying to start. MODY AI provides browser-based chat with configured AI models, plus dedicated coding and image-generation modes. Provider availability and usage limits can vary.',
  },
  {
    question: 'How do I chat with AI online using MODY AI?',
    answer:
      'Open the MODY AI chat from this page, type a question or task, and send it. You can begin in your browser without creating an account or installing the optional Windows app.',
  },
  {
    question: 'Can I use multiple AI models with MODY AI?',
    answer:
      'MODY AI is connected to multiple configured AI models and providers. The service routes requests through currently available models, including fallback options; it does not promise that every model is always available or expose every provider choice as a manual selector.',
  },
  {
    question: 'Is MODY AI a free ChatGPT alternative?',
    answer:
      'MODY AI is an independent AI chat service that is currently free to access without registration. It uses models configured for MODY AI, so its features, model availability, and answers are different from ChatGPT and may change over time.',
  },
  {
    question: 'Is MODY AI free to use?',
    answer:
      'The browser chat is currently free to access and does not require registration. Model access, usage limits, and provider uptime may vary, and the current offer can change.',
  },
  {
    question: 'Can I use MODY AI for coding and programming?',
    answer:
      'Yes. The chat app includes a dedicated coding mode for programming questions, code explanations, debugging, and implementation help. Review generated code before using it in a project.',
  },
  {
    question: 'What can I ask an online AI assistant?',
    answer:
      'You can ask everyday questions, request explanations, practice learning, draft or revise writing, brainstorm ideas, and get help organizing a task. Avoid sharing sensitive information and verify important answers.',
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
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.16em] text-violet-300">Good to know</p>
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
                    Start a free AI chat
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
