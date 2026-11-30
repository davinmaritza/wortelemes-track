'use client';

import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface RevealBlockProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}

export const RevealBlock: React.FC<RevealBlockProps> = ({
  children,
  delay = 0,
  className = '',
}) => {
  const reduce = useReducedMotion();

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        reduce
          ? { duration: 0 }
          : {
              duration: 0.35,
              delay,
              ease: [0.22, 1, 0.36, 1],
            }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface StaggerCardProps {
  children: React.ReactNode;
  index: number;
  className?: string;
  onClick?: () => void;
}

export const StaggerCard: React.FC<StaggerCardProps> = ({
  children,
  index,
  className = '',
  onClick,
}) => {
  const reduce = useReducedMotion();
  const cappedDelay = Math.min(index, 7) * 0.04;

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        reduce
          ? { duration: 0 }
          : {
              duration: 0.3,
              delay: cappedDelay,
              ease: [0.22, 1, 0.36, 1],
            }
      }
      onClick={onClick}
      className={className}
    >
      {children}
    </motion.div>
  );
};
