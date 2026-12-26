import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { cn } from '@/lib/utils';

interface MedWalletLogoProps {
  size?: number;
  animated?: boolean;
  showText?: boolean;
  className?: string;
  variant?: 'full' | 'icon' | 'compact';
}

/**
 * Official MedWallet mark.
 *
 * The 3D protected-wallet symbol is the source of truth for the brand across
 * the web app, PWA and social assets. The component keeps the old public API
 * so existing screens can adopt the new identity without layout changes.
 */
export function MedWalletLogo({
  size = 200,
  animated = true,
  showText = true,
  className = '',
  variant = 'full',
}: MedWalletLogoProps) {
  const markRef = useRef<HTMLImageElement>(null);
  const isIcon = variant === 'icon';
  const markSize = isIcon ? size : variant === 'compact' ? size * 0.62 : size * 0.42;

  useEffect(() => {
    if (!animated || !markRef.current) return;

    gsap.fromTo(
      markRef.current,
      { opacity: 0, scale: 0.88, y: 4 },
      { opacity: 1, scale: 1, y: 0, duration: 0.55, ease: 'power3.out' },
    );
  }, [animated]);

  return (
    <span
      className={cn(
        'inline-flex items-center',
        isIcon ? 'justify-center' : 'gap-2.5',
        className,
      )}
      style={{ minHeight: isIcon ? size : markSize }}
      aria-label="MedWallet"
      role="img"
    >
      <img
        ref={markRef}
        src="/brand/medwallet-symbol-3d.png"
        alt=""
        width={markSize}
        height={markSize}
        className={cn(
          'block shrink-0 object-contain',
          isIcon ? 'rounded-[28%]' : 'rounded-[24%]',
          animated && 'will-change-transform',
        )}
        draggable={false}
      />
      {!isIcon && showText && (
        <span
          className={cn(
            'font-black tracking-[-0.04em] leading-none text-foreground',
            variant === 'compact' ? 'text-base' : 'text-xl',
          )}
        >
          Med<span className="text-primary">Wallet</span>
        </span>
      )}
    </span>
  );
}

export default MedWalletLogo;
