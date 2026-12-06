'use client';

import * as React from 'react';
import { Slot, Slottable } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const liquidbuttonVariants = cva(
  "inline-flex items-center justify-center cursor-pointer gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-[color,box-shadow,transform] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        default:
          'bg-white/45 text-[#0F172A] hover:scale-[1.03] active:scale-[0.98] hover:text-[#235DDF] dark:bg-slate-950/25 dark:text-white dark:hover:text-[#A5F3FC] duration-300 transition',
        primary:
          'bg-gradient-to-r from-[#235DDF]/95 via-[#2C62D8]/90 to-[#3770EE]/95 dark:from-[#235DDF]/90 dark:via-[#3770EE]/85 dark:to-[#0EA5E9]/85 hover:scale-[1.03] active:scale-[0.98] duration-300 transition text-white shadow-lg shadow-[#2C62D8]/35 dark:shadow-[#3770EE]/35',
        destructive:
          'bg-destructive/85 text-white hover:bg-destructive/95 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40',
        outline:
          'border border-[#2C62D8]/25 bg-white/45 text-[#0F172A] hover:bg-white/75 hover:text-[#235DDF] dark:border-white/20 dark:bg-slate-900/45 dark:text-slate-100 dark:hover:bg-white/10 dark:hover:text-[#A5F3FC]',
        secondary:
          'bg-[#2C62D8]/10 text-[#0F172A] hover:bg-[#2C62D8]/15 dark:bg-slate-900/55 dark:text-slate-100 dark:hover:bg-slate-800/75 dark:hover:text-white',
        ghost:
          'text-slate-700 hover:bg-[#2C62D8]/10 hover:text-[#235DDF] dark:hover:bg-white/10 dark:hover:text-[#A5F3FC] dark:text-slate-200',
        link: 'text-[#235DDF] dark:text-[#A5F3FC] underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-5 py-2 has-[>svg]:px-4',
        sm: 'h-9 text-xs gap-1.5 px-4 has-[>svg]:px-3.5',
        lg: 'h-11 px-6 has-[>svg]:px-5',
        xl: 'h-12 px-8 has-[>svg]:px-6',
        xxl: 'h-14 px-10 has-[>svg]:px-8',
        icon: 'size-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'lg',
    },
  }
);

function GlassFilter({ filterId }) {
  return (
    <svg className="hidden" aria-hidden="true">
      <defs>
        <filter
          id={filterId}
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.05 0.05"
            numOctaves="1"
            seed="1"
            result="turbulence"
          />
          <feGaussianBlur in="turbulence" stdDeviation="2" result="blurredNoise" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="blurredNoise"
            scale="70"
            xChannelSelector="R"
            yChannelSelector="B"
            result="displaced"
          />
          <feGaussianBlur in="displaced" stdDeviation="4" result="finalBlur" />
          <feComposite in="finalBlur" in2="finalBlur" operator="over" />
        </filter>
      </defs>
    </svg>
  );
}

const LiquidButton = React.forwardRef(
  ({ className, variant, size, asChild = false, children, type, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    const rawId = React.useId();
    const filterId = `container-glass-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

    return (
      <Comp
        ref={ref}
        data-slot="button"
        type={asChild ? undefined : (type ?? 'button')}
        className={cn(
          'relative isolate overflow-hidden',
          liquidbuttonVariants({ variant, size, className })
        )}
        {...props}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-20 h-full w-full overflow-hidden rounded-[inherit]"
          style={{ backdropFilter: `url("#${filterId}")` }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 h-full w-full rounded-[inherit] backdrop-blur-md
            shadow-[0_0_6px_rgba(0,0,0,0.04),0_2px_6px_rgba(0,0,0,0.08),inset_3px_3px_0.5px_-3px_rgba(0,0,0,0.45),inset_-3px_-3px_0.5px_-3px_rgba(0,0,0,0.35),inset_1px_1px_1px_-0.5px_rgba(255,255,255,0.85),inset_-1px_-1px_1px_-0.5px_rgba(0,0,0,0.18),inset_0_0_6px_6px_rgba(255,255,255,0.22),inset_0_0_2px_2px_rgba(255,255,255,0.12),0_0_12px_rgba(255,255,255,0.28)]
            dark:shadow-[0_0_8px_rgba(0,0,0,0.03),0_2px_6px_rgba(0,0,0,0.08),inset_3px_3px_0.5px_-3.5px_rgba(255,255,255,0.22),inset_-3px_-3px_0.5px_-3.5px_rgba(255,255,255,0.85),inset_1px_1px_1px_-0.5px_rgba(255,255,255,0.55),inset_-1px_-1px_1px_-0.5px_rgba(255,255,255,0.55),inset_0_0_6px_6px_rgba(255,255,255,0.12),inset_0_0_2px_2px_rgba(255,255,255,0.06),0_0_12px_rgba(0,0,0,0.15)]
            transition-all"
        />

        <Slottable>{children}</Slottable>
        <GlassFilter filterId={filterId} />
      </Comp>
    );
  }
);
LiquidButton.displayName = 'LiquidButton';

export { LiquidButton, liquidbuttonVariants };
