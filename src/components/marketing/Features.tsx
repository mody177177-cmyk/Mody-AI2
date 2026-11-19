'use client';

import { motion } from 'framer-motion';
import { MessageCircle, MonitorDown, Workflow } from 'lucide-react';

const features = [
  {
    icon: <MessageCircle aria-hidden="true" className="size-5" />,
    title: 'Chat in your browser',
    description: 'Start a conversation from the web app without installing the Windows version.',
  },
  {
    icon: <Workflow aria-hidden="true" className="size-5" />,
    title: 'Choose a model',
    description: 'Pick from the models currently available in Mody AI. Options and limits can vary by provider.',
  },
  {
    icon: <MonitorDown aria-hidden="true" className="size-5" />,
    title: 'Windows app available',
    description: 'Prefer a desktop app? Download the Windows version, or keep using Mody AI in your browser.',
  },
];

export default function Features() {
  return (
    <section id="features" className="px-5 py-16 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto mb-10 max-w-2xl text-center sm:mb-14">
          <motion.h2
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-3xl font-['Share_Tech_Mono'] text-white sm:text-5xl"
          >
            A simple place to start
          </motion.h2>
          <p className="mt-4 text-sm leading-6 text-white/55 sm:text-base">
            Use the web app, pick an available model, and start a conversation.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 sm:gap-6">
          {features.map((feature, index) => (
            <motion.article
              key={feature.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: index * 0.06 }}
              className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:p-7"
            >
              <div className="mb-5 grid size-10 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-violet-300">
                {feature.icon}
              </div>
              <h3 className="text-base font-semibold text-white sm:text-lg">{feature.title}</h3>
              <p className="mt-2 text-sm leading-6 text-white/55">{feature.description}</p>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
