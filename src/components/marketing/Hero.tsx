'use client';

import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUpRight, Sparkles } from 'lucide-react';

const windowsDownloadUrl = 'https://github.com/mody177177-cmyk/Mody-agent-download/releases/download/v0.2.1/MODY.Agent.Setup.0.2.1.exe';

export default function Hero() {
  return (
    <section className="relative flex min-h-[calc(100svh-5rem)] flex-col justify-center overflow-hidden px-5 pb-14 pt-28 sm:px-8 sm:pb-20 sm:pt-32">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-1/3 size-72 -translate-x-1/2 rounded-full bg-violet-500/[0.08] blur-[100px] sm:size-[500px]" />
      </div>

      <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-10 sm:gap-14 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="mx-auto flex max-w-2xl flex-col items-center text-center lg:order-1 lg:items-start lg:text-left">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[10px] font-medium tracking-[0.12em] text-white/70 sm:mb-8 sm:text-xs"
          >
            <Sparkles aria-hidden="true" className="size-3.5 text-violet-300" />
            FREE AI CHAT, ONE WORKSPACE
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.08 }}
            className="max-w-4xl text-[clamp(2.2rem,9.5vw,6rem)] font-['Share_Tech_Mono'] leading-[1.04] tracking-[-0.04em] text-white"
          >
            ONE PLACE
            <br />
            FOR YOUR IDEAS.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.16 }}
            className="mt-5 max-w-xl text-sm leading-6 text-white/55 sm:mt-7 sm:text-lg sm:leading-8"
          >
            Chat with available AI models in one focused workspace. Ask questions, explore ideas, and choose the model that fits your task.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.24 }}
            className="mt-7 flex w-full flex-col gap-3 sm:mt-9 sm:w-auto sm:flex-row"
          >
            <Link
              href="/chat"
              className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-black transition-colors hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-300 sm:w-auto sm:text-base"
            >
              Open Mody AI
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
            <a
              href={windowsDownloadUrl}
              className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border border-white/15 bg-white/[0.03] px-6 py-3 text-sm font-medium text-white transition-colors hover:border-white/30 hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-300 sm:w-auto sm:text-base"
            >
              Windows app
              <ArrowDown aria-hidden="true" className="size-4" />
            </a>
          </motion.div>
          <p className="mt-4 max-w-md text-xs leading-5 text-white/40">
            Model availability and usage limits depend on the provider.
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="order-first mx-auto w-full max-w-[88px] sm:max-w-[240px] lg:order-2 lg:max-w-[360px]"
        >
          <div className="rounded-[2rem] border border-white/10 bg-white/[0.03] p-3 shadow-[0_0_80px_rgba(139,92,246,0.12)] sm:rounded-[2.5rem] sm:p-4">
            <Image
              src="/logo.jpg"
              alt="Mody AI app icon"
              width={512}
              height={512}
              priority
              sizes="(max-width: 640px) 196px, (max-width: 1024px) 268px, 328px"
              className="size-full rounded-[1.5rem] object-cover sm:rounded-[2rem]"
            />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
