'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';

const faqs = [
  {
    question: 'What is Mody AI Online?',
    answer: 'Mody AI Online lets you chat with AI right in your browser. No installation is needed to get started.',
  },
  {
    question: 'Is Mody AI Online free and unlimited?',
    answer: 'Yes. Mody AI Online is free and unlimited right now. We’re keeping it open while we grow and improve the service, but limits may be introduced in the future. Try it while it’s available.',
  },
  {
    question: 'Do I need to install anything?',
    answer: 'No. You can open the chat in your browser. The Windows app is an optional download.',
  },
  {
    question: 'Who processes my messages?',
    answer: 'Your prompt is sent to the provider for the model you select. Providers have different data and retention policies, so avoid sharing sensitive information unless you have checked the provider’s terms.',
  },
];

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section id="faq" className="scroll-mt-24 px-5 py-16 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-3xl">
        <div className="mb-10 text-center sm:mb-16">
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.16em] text-violet-300">Good to know</p>
          <h2 className="text-3xl font-['Share_Tech_Mono'] text-white sm:text-5xl">Frequently asked questions</h2>
        </div>

        <div className="flex flex-col gap-3">
          {faqs.map((faq, index) => {
            const isOpen = openIndex === index;
            const answerId = `faq-answer-${index}`;

            return (
              <motion.div
                key={faq.question}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: index * 0.05 }}
                className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={answerId}
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                  className="flex min-h-14 w-full items-center justify-between gap-4 px-4 py-4 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-violet-300 sm:px-6"
                >
                  <span className="text-sm font-medium leading-6 text-white sm:text-base">{faq.question}</span>
                  <ChevronDown aria-hidden="true" className={`size-5 shrink-0 text-white/50 transition-transform duration-300 ${isOpen ? 'rotate-180 text-white' : ''}`} />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={answerId}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                    >
                      <p className="px-4 pb-5 text-sm leading-6 text-white/55 sm:px-6 sm:pb-6">{faq.answer}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
