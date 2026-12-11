import { cn } from "./ui";

/**
 * Link to the Yunyun service hub (https://yunyun.page), current-tab navigation.
 * Dark headers use the transparent logo-mark; light headers use favicon.svg
 * (dark rounded tile) so the mark stays legible on light surfaces.
 */
export function YunyunHubLink({
  size = 22,
  className,
}: {
  size?: 22 | 28;
  className?: string;
}) {
  const imgClass =
    size === 28 ? "h-7 w-7 rounded-[6px]" : "h-[22px] w-[22px] rounded-[6px]";
  return (
    <a
      href="https://yunyun.page"
      aria-label="윤윤 서비스 허브로 이동"
      className={cn(
        "flex shrink-0 items-center justify-center opacity-[0.78] transition-opacity duration-150 hover:opacity-100",
        className
      )}
    >
      <img
        src="https://yunyun.page/favicon.svg"
        alt=""
        width={size}
        height={size}
        className={cn("dark:hidden", imgClass)}
      />
      <img
        src="https://yunyun.page/logo-mark.svg"
        alt=""
        width={size}
        height={size}
        className={cn("hidden dark:block", imgClass)}
      />
    </a>
  );
}
