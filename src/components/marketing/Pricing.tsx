'use client';

import { motion } from 'framer-motion';
import { Check } from 'lucide-react';

const tiers = [
  {
    name: 'BASIC',
    price: '$0',
    description: 'For individuals exploring AI.',
    features: ['100 queries / day', 'Standard response speed', 'Basic models', 'Community support'],
    buttonText: 'Start Free',
    isPopular: false,
  },
  {
    name: 'PRO',
    price: '$20',
    period: '/mo',
    description: 'For power users and professionals.',
    features: ['Unlimited queries', 'Zero latency priority', 'Advanced reasoning models', 'Early access to features', 'Priority support'],
    buttonText: 'Upgrade to Pro',
    isPopular: true,
  },
  {
    name: 'ENTERPRISE',
    price: 'Custom',
    description: 'For teams and organizations.',
    features: ['Custom model fine-tuning', 'Dedicated infrastructure', 'SSO & Advanced Security', 'SLA guarantee', 'Dedicated account manager'],
    buttonText: 'Contact Sales',
    isPopular: false,
  },
];

export default function Pricing() {
  return (
    <section id="pricing" className="py-32 relative">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-20">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="text-4xl md:text-5xl font-['Share_Tech_Mono'] text-white mb-4"
          >
            TRANSPARENT PRICING
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className="text-white/50 max-w-2xl mx-auto text-lg"
          >
            Choose the plan that matches your ambition. No hidden fees.
          </motion.p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {tiers.map((tier, i) => (
            <motion.div
              key={tier.name}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: i * 0.15 }}
              className={`relative rounded-3xl p-8 backdrop-blur-md transition-all duration-500 flex flex-col ${
                tier.isPopular 
                  ? 'bg-white/[0.05] border-white/20 shadow-[0_0_40px_rgba(255,255,255,0.05)] md:-translate-y-4 border' 
                  : 'bg-white/[0.01] border border-white/5 hover:border-white/10'
              }`}
            >
              {tier.isPopular && (
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 px-4 py-1 rounded-full bg-white text-black text-xs font-bold tracking-widest">
                  RECOMMENDED
                </div>
              )}
              
              <h3 className="text-xl font-['Share_Tech_Mono'] text-white mb-2">{tier.name}</h3>
              <div className="mb-4 flex items-baseline gap-1">
                <span className="text-4xl font-bold text-white">{tier.price}</span>
                {tier.period && <span className="text-white/40">{tier.period}</span>}
              </div>
              <p className="text-white/50 text-sm mb-8">{tier.description}</p>
              
              <ul className="space-y-4 mb-8 flex-1">
                {tier.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-3">
                    <Check className="w-5 h-5 text-white/80" />
                    <span className="text-white/70 text-sm">{feature}</span>
                  </li>
                ))}
              </ul>
              
              <button 
                className={`w-full py-4 rounded-xl font-semibold transition-all ${
                  tier.isPopular 
                    ? 'bg-white text-black hover:bg-white/90 hover:scale-[1.02] active:scale-95' 
                    : 'bg-white/5 text-white border border-white/10 hover:bg-white/10'
                }`}
              >
                {tier.buttonText}
              </button>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
