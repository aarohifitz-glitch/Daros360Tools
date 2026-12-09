import Image from "next/image";
import type { CSSProperties } from "react";

type LogoVariant = "full" | "mark";

const logoAssets = {
  full: {
    src: "/branding/daros-360-logo.png",
    alt: "Daros 360 Tools — Every Tool. One Destination.",
    width: 1045,
    height: 426,
  },
  mark: {
    src: "/branding/daros-360-icon.png",
    alt: "Daros 360 Tools",
    width: 429,
    height: 426,
  },
} satisfies Record<
  LogoVariant,
  { src: string; alt: string; width: number; height: number }
>;

export function Logo({
  variant = "full",
  className,
  style,
}: {
  variant?: LogoVariant;
  className?: string;
  style?: CSSProperties;
}) {
  const asset = logoAssets[variant];

  return (
    <Image
      src={asset.src}
      alt={asset.alt}
      width={asset.width}
      height={asset.height}
      sizes={variant === "full" ? "200px" : "48px"}
      className={className}
      style={style}
    />
  );
}
