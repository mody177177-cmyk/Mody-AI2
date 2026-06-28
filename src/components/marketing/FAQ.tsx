'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';

const faqs = [
  {
    question: "What makes MODY AI different?",
    answer: "MODY AI combines state-of-the-art language models with an ultra-optimized, OLED-dark interface. It's built for speed, aesthetics, and power users who demand the best.",
  },
  {
    question: "Is my data secure?",
    answer: "Absolutely. We employ end-to-end encryption and strict data isolation policies. Your queries are not used to train public models unless you explicitly opt-in.",
  },
  {
    question: "Can I use it on mobile?",
    answer: "Yes, the interface is fully responsive. It provides a native-like app experience on mobile devices with optimized animations to preserve battery life.",
  },
  {
    question: "What is the refund policy?",
    answer: "We offer a 14-day money-back guarantee for all Pro subscriptions. No questions asked.",
  },
];

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section id="faq" className="py-32 relative">
      <div className="max-w-3xl mx-auto px-6">
        <div className="text-center mb-16">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-4xl md:text-5xl font-['Share_Tech_Mono'] text-white mb-4"
          >
            FAQ
          </motion.h2>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="border border-white/10 rounded-2xl bg-white/[0.01] overflow-hidden"
            >
              <button
                onClick={() => setOpenIndex(openIndex === i ? null : i)}
                className="w-full flex items-center justify-between p-6 text-left focus:outline-none"
              >
                <span className="text-white font-medium text-lg">{faq.question}</span>
                <ChevronDown 
                  className={`w-5 h-5 text-white/50 transition-transform duration-300 ${
                    openIndex === i ? 'rotate-180 text-white' : ''
                  }`} 
                />
              </button>
              
              <AnimatePresence>
                {openIndex === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <div className="px-6 pb-6 text-white/50 leading-relaxed">
                      {faq.answer}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
