import { motion } from 'framer-motion';

interface LogicTimelineProps {
  title: string;
  steps: string[];
}

export function LogicTimeline({ title, steps }: LogicTimelineProps) {
  return (
    <div className="vault-logic-block">
      <h3>{title}</h3>
      <ol className="vault-logic-timeline">
        {steps.map((step, index) => (
          <motion.li
            key={step}
            initial={{ opacity: 0, x: -8 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: index * 0.06, duration: 0.25 }}
          >
            <span className="vault-step-number">{index + 1}</span>
            <p>{step}</p>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}
