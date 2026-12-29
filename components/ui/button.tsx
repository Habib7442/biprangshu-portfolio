import Link from "next/link";
import type { ComponentProps } from "react";

const variants = {
  /** Red always means "book". */
  book: "border-floor bg-floor text-paper hover:border-floor-deep hover:bg-floor-deep",
  /** Green always means WhatsApp. */
  whatsapp:
    "border-shutter bg-shutter text-paper hover:border-shutter-deep hover:bg-shutter-deep",
  outline: "border-neel text-neel hover:bg-wall-soft active:bg-wall",
  /** The two below are for dark sections. */
  outlineOnDark: "border-paper text-paper hover:bg-neel-deep",
  fillOnDark:
    "border-paper bg-paper text-neel hover:border-wall-soft hover:bg-wall-soft active:border-wall active:bg-wall",
} as const;

const sizes = {
  regular: "min-h-button px-4",
  main: "min-h-button-main px-4 sm:px-6",
} as const;

type Style = {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
};

function buttonClass({ variant = "outline", size = "regular" }: Style) {
  return [
    "type-label inline-flex items-center justify-center gap-2 rounded-control border-strong py-2 text-center transition-colors",
    "disabled:cursor-not-allowed disabled:opacity-60",
    variants[variant],
    sizes[size],
  ].join(" ");
}

type ButtonProps = Style &
  Omit<ComponentProps<"button">, "className"> & {
    /** Shown in place of the label while working, such as "Booking…". */
    loadingLabel?: string;
  };

export function Button({
  variant,
  size,
  loadingLabel,
  disabled,
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClass({ variant, size })}
      disabled={disabled || Boolean(loadingLabel)}
      {...props}
    >
      {loadingLabel ?? children}
    </button>
  );
}

type ButtonLinkProps = Style & Omit<ComponentProps<typeof Link>, "className">;

export function ButtonLink({ variant, size, ...props }: ButtonLinkProps) {
  return <Link className={buttonClass({ variant, size })} {...props} />;
}
