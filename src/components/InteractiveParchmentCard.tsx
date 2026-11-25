import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';

interface InteractiveParchmentCardProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
  scrollReveal?: boolean;
  delay?: number;
  as?: 'div' | 'aside';
  ariaLabelledBy?: string;
}

/**
 * Classic parchment card with subtle pointer-tracking warm golden ambient light
 * and smooth scroll-reveal / mount entrance transitions.
 */
export const InteractiveParchmentCard: React.FC<InteractiveParchmentCardProps> = ({
  children,
  className = '',
  id,
  scrollReveal = false,
  delay = 0,
  as = 'div',
  ariaLabelledBy,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [glowPos, setGlowPos] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setGlowPos({ x, y, active: true });
  };

  const handlePointerLeave = () => {
    setGlowPos((prev) => ({ ...prev, active: false }));
  };

  const MotionTag = as === 'aside' ? motion.aside : motion.div;

  const animationProps = scrollReveal
    ? {
        initial: { opacity: 0, y: 20 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.15 },
        transition: { duration: 0.45, delay, ease: [0.16, 1, 0.3, 1] as const },
      }
    : {
        initial: { opacity: 0, y: 14 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.38, delay, ease: [0.16, 1, 0.3, 1] as const },
      };

  return (
    <MotionTag
      ref={cardRef}
      id={id}
      aria-labelledby={ariaLabelledBy}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      {...animationProps}
      className={`relative bg-[#FDFBF7] border border-[#D8CCB8] hover:border-[#C59B38]/80 rounded-xl transition-[border-color,box-shadow] duration-200 hover:shadow-[0_10px_28px_-12px_rgba(138,98,30,0.28)] ${className}`}
    >
      {/* Subtle warm golden ambient spotlight on hover */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-xl transition-opacity duration-300"
        style={{
          opacity: glowPos.active ? 1 : 0,
          background: `radial-gradient(380px circle at ${glowPos.x}% ${glowPos.y}%, rgba(212, 175, 55, 0.12), transparent 65%)`,
        }}
      />
      {children}
    </MotionTag>
  );
};
