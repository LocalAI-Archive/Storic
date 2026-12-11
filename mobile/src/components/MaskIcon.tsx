// Renders a Figma icon asset as a CSS mask so its colour follows `color`.
interface Props {
  src: string;
  size: number;
  color?: string;
  className?: string;
}

export function MaskIcon({ src, size, color = "currentColor", className = "" }: Props) {
  return (
    <span
      aria-hidden
      className={`inline-block shrink-0 ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: color,
        maskImage: `url("${src}")`,
        WebkitMaskImage: `url("${src}")`,
        maskSize: "100% 100%",
        WebkitMaskSize: "100% 100%",
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
      }}
    />
  );
}
