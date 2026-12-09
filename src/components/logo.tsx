import Image from "next/image";

type LogoVariant = "full" | "mark";

const logoAssets = {
  full: {
    src: "/brand/daros-360-tools.png",
    alt: "Daros 360 Tools — Every Tool. One Destination.",
    width: 1045,
    height: 426,
  },
  mark: {
    src: "/brand/daros-360-mark.png",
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
}: {
  variant?: LogoVariant;
  className?: string;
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
    />
  );
}
