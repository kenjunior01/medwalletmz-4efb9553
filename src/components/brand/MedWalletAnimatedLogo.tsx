import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface MedWalletLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  animated?: boolean;
  showText?: boolean;
  className?: string;
}

const SIZES = {
  sm: { icon: 30, fontSize: 'text-xs' },
  md: { icon: 42, fontSize: 'text-sm' },
  lg: { icon: 58, fontSize: 'text-lg' },
  xl: { icon: 82, fontSize: 'text-2xl' },
};

/** Animated presentation of the official protected-wallet symbol. */
export function MedWalletAnimatedLogo({
  size = 'md',
  animated = true,
  showText = false,
  className,
}: MedWalletLogoProps) {
  const { icon, fontSize } = SIZES[size];

  return (
    <motion.div
      className={cn('inline-flex items-center gap-2.5', className)}
      initial={animated ? { opacity: 0, y: 5, scale: 0.94 } : false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
      role="img"
      aria-label="MedWallet"
    >
      <span className="relative block shrink-0" style={{ width: icon, height: icon }}>
        {animated && (
          <motion.span
            aria-hidden="true"
            className="absolute inset-[-5px] rounded-[30%] border border-primary/20"
            initial={{ opacity: 0.55, scale: 0.82 }}
            animate={{ opacity: 0, scale: 1.16 }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut' }}
          />
        )}
        <motion.img
          src="/brand/medwallet-symbol-3d.png"
          alt=""
          width={icon}
          height={icon}
          className="relative z-10 block h-full w-full rounded-[26%] object-contain drop-shadow-[0_5px_12px_rgba(31,91,73,0.18)]"
          draggable={false}
          initial={animated ? { rotate: -3 } : false}
          animate={{ rotate: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
      </span>

      {showText && (
        <motion.span
          className={cn('font-black tracking-[-0.04em] leading-none text-foreground', fontSize)}
          initial={animated ? { opacity: 0, x: -5 } : false}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.18, duration: 0.3 }}
        >
          Med<span className="text-primary">Wallet</span>
        </motion.span>
      )}
    </motion.div>
  );
}

export default MedWalletAnimatedLogo;
