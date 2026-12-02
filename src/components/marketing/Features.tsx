import { MessageCircle, MonitorDown, Workflow } from 'lucide-react';

const features = [
  {
    icon: MessageCircle,
    title: 'MODY AI in your browser',
    description: 'Start a conversation, ask a question, or work through an idea from one focused workspace.',
  },
  {
    icon: Workflow,
    title: 'MODY Fast and MODY Thinking',
    description: 'Choose quick replies for everyday tasks or more deliberate reasoning for complex questions.',
  },
  {
    icon: MonitorDown,
    title: 'MODY Evil',
    description: 'Switch to a more direct voice when you want candid feedback and clear answers.',
  },
];

export default function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="scroll-mt-24 px-5 py-16 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto mb-10 max-w-2xl text-center sm:mb-14">
          <h2 id="features-title" className="text-3xl font-['Share_Tech_Mono'] text-white sm:text-5xl">
            One assistant. Three ways to work.
          </h2>
          <p className="mt-4 text-sm leading-6 text-white/55 sm:text-base">
            Pick a MODY model that fits the task, then keep the conversation focused on what matters.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 sm:gap-6">
          {features.map(({ icon: Icon, title, description }) => (
            <article key={title} className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:p-7">
              <div className="mb-5 grid size-10 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-violet-300">
                <Icon aria-hidden="true" className="size-5" />
              </div>
              <h3 className="text-base font-semibold text-white sm:text-lg">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-white/55">{description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
