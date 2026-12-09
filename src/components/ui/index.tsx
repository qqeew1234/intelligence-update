import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
} from "react";
import type { LucideIcon } from "lucide-react";
import { X } from "lucide-react";

/** Component layer helper — never use raw colors in components. */
export function cn(
  ...parts: Array<string | false | null | undefined>
): string {
  return parts.filter(Boolean).join(" ");
}

export type Tone =
  | "info"
  | "caution"
  | "positive"
  | "negative"
  | "neutral"
  | "violet"
  | "indigo"
  | "sky";

export const TONE_CLASS: Record<Tone, string> = {
  info: "bg-tone-info-bg text-tone-info-fg ring-1 ring-tone-info-ring",
  caution: "bg-tone-caution-bg text-tone-caution-fg ring-1 ring-tone-caution-ring",
  positive: "bg-tone-positive-bg text-tone-positive-fg ring-1 ring-tone-positive-ring",
  negative: "bg-tone-negative-bg text-tone-negative-fg ring-1 ring-tone-negative-ring",
  neutral: "bg-tone-neutral-bg text-tone-neutral-fg ring-1 ring-tone-neutral-ring",
  violet: "bg-tone-violet-bg text-tone-violet-fg ring-1 ring-tone-violet-ring",
  indigo: "bg-tone-indigo-bg text-tone-indigo-fg ring-1 ring-tone-indigo-ring",
  sky: "bg-tone-sky-bg text-tone-sky-fg ring-1 ring-tone-sky-ring",
};

export function toneClass(tone: Tone): string {
  return TONE_CLASS[tone];
}

export function Badge({
  tone = "neutral",
  wrap = false,
  className,
  children,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: Tone; wrap?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-[11px] font-semibold leading-4",
        !wrap && "whitespace-nowrap",
        TONE_CLASS[tone],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

type ButtonVariant = "primary" | "secondary" | "ghost" | "accent" | "signal";

const BUTTON_VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-accent text-on-accent hover:bg-accent-strong",
  secondary: "bg-surface-subtle text-ink ring-1 ring-line hover:bg-line/50",
  ghost: "text-ink-muted hover:bg-surface-subtle hover:text-ink",
  accent: "bg-tone-info-bg text-tone-info-fg ring-1 ring-tone-info-ring hover:bg-accent/20",
  signal: "bg-tone-caution-bg text-tone-caution-fg ring-1 ring-tone-caution-ring hover:bg-signal/20",
};

export function Button({
  variant = "secondary",
  className,
  type = "button",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ease-out disabled:pointer-events-none disabled:opacity-50 sm:min-h-9",
        BUTTON_VARIANT[variant],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function IconButton({
  className,
  type = "button",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-ink-muted transition-colors duration-150 hover:bg-surface-subtle hover:text-ink sm:h-9 sm:w-9",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

type SurfaceVariant = "card" | "dock" | "inset" | "modal" | "bar";

const SURFACE_CLASS: Record<SurfaceVariant, string> = {
  card: "surface-card",
  dock: "surface-dock",
  inset: "inset-panel",
  modal: "surface-modal",
  bar: "command-bar",
};

export function Surface({
  variant = "card",
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement> & { variant?: SurfaceVariant }) {
  return (
    <div className={cn(SURFACE_CLASS[variant], className)} {...props}>
      {children}
    </div>
  );
}

/** Shared wrapper classes for a selectable chip (label button + optional action). */
export function chipClasses(
  selected: boolean,
  tone: "accent" | "signal" = "accent"
): string {
  return cn(
    "inline-flex min-h-10 items-center rounded-md text-xs font-medium transition-colors duration-150 sm:min-h-8",
    selected
      ? tone === "accent"
        ? "bg-tone-info-bg text-tone-info-fg ring-1 ring-tone-info-ring"
        : "bg-tone-caution-bg text-tone-caution-fg ring-1 ring-tone-caution-ring"
      : "bg-surface-subtle text-ink-muted ring-1 ring-line hover:bg-line/40 hover:text-ink"
  );
}

/** Segmented control item — used by both links (domain) and buttons (theme). */
export function segmentClass(
  active: boolean,
  tone: "accent" | "signal" = "accent"
): string {
  return cn(
    "inline-flex min-h-11 items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors duration-150 sm:min-h-8",
    active
      ? tone === "accent"
        ? "bg-surface text-ink shadow-card"
        : "bg-tone-caution-bg text-tone-caution-fg"
      : "text-ink-muted hover:text-ink"
  );
}

export function SearchField({
  icon: Icon,
  className,
  value,
  onClear,
  clearLabel = "Clear search",
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "className"> & {
  icon: LucideIcon;
  className?: string;
  onClear?: () => void;
  clearLabel?: string;
}) {
  return (
    <div className={cn("relative min-w-0 flex-1", className)}>
      <Icon
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-subtle"
      />
      <input
        className="inset-panel h-11 w-full rounded-md pl-9 pr-11 text-xs text-ink placeholder:text-ink-subtle sm:h-9"
        {...props}
        value={value}
      />
      {onClear && value ? (
        <IconButton
          onClick={onClear}
          aria-label={clearLabel}
          className="absolute right-0.5 top-1/2 h-10 w-10 -translate-y-1/2 sm:h-8 sm:w-8"
        >
          <X aria-hidden="true" className="h-3.5 w-3.5" />
        </IconButton>
      ) : null}
    </div>
  );
}

export function SectionLabel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "text-[11px] font-semibold uppercase tracking-wider text-ink-subtle",
        className
      )}
    >
      {children}
    </p>
  );
}
