'use client';

import { motion } from 'framer-motion';
import { Cpu, Zap, Lock, Globe, Code, Box } from 'lucide-react';

const features = [
  {
    icon: <Cpu className="w-6 h-6" />,
    title: 'Neural Engine',
    description: 'Powered by advanced neural architectures for instantaneous response times and deep contextual understanding.',
  },
  {
    icon: <Zap className="w-6 h-6" />,
    title: 'Zero Latency',
    description: 'Optimized globally using edge computing. Commands are processed before you even finish thinking about them.',
  },
  {
    icon: <Lock className="w-6 h-6" />,
    title: 'Enterprise Security',
    description: 'Military-grade encryption with strict data isolation. Your inputs remain entirely yours, permanently.',
  },
  {
    icon: <Globe className="w-6 h-6" />,
    title: 'Global Mesh',
    description: 'Distributed infrastructure ensures 99.999% uptime, no matter where you are in the world.',
  },
  {
    icon: <Code className="w-6 h-6" />,
    title: 'Developer API',
    description: 'Integrate MODY AI directly into your stack with our comprehensive, GraphQL-powered API.',
  },
  {
    icon: <Box className="w-6 h-6" />,
    title: 'Modular Plugins',
    description: 'Extend capabilities infinitely with an ecosystem of plugins built by the community and verified by us.',
  },
];

export default function Features() {
  return (
    <section id="features" className="py-32 relative">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-20">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="text-4xl md:text-5xl font-['Share_Tech_Mono'] text-white mb-4"
          >
            BEYOND STANDARD
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className="text-white/50 max-w-2xl mx-auto text-lg"
          >
            Engineered for performance, designed for aesthetics. MODY AI provides a toolset that feels like magic.
          </motion.p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="group relative p-8 rounded-2xl bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] hover:border-white/20 transition-colors cursor-crosshair overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-white/[0.05] to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              
              <div className="w-12 h-12 rounded-xl bg-black border border-white/10 flex items-center justify-center text-white/70 group-hover:text-white mb-6 group-hover:scale-110 transition-all duration-500">
                {feature.icon}
              </div>
              
              <h3 className="text-xl font-semibold text-white mb-3 tracking-wide">{feature.title}</h3>
              <p className="text-white/40 leading-relaxed font-light">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
