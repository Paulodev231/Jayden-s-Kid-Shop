import Image from "next/image";
import mark from "@/assets/brand/mark.png";

/**
 * The logo, rebuilt for the web: the illustration as an image, the wordmark
 * as live text (sharp at every size, unlike the JPEG lettering), stacked like
 * the original: "Jayden's" in blue over "Kids Shop" in pink.
 *
 * Contrast: the brand blue passes only as *large bold* text (3:1). Keep the
 * "Jayden's" line at 19px+ and extrabold.
 */
export function BrandLockup({
  size = "md",
  preload = false,
}: {
  size?: "md" | "lg";
  preload?: boolean;
}) {
  const md = size === "md";
  return (
    <span className="inline-flex items-center gap-2.5">
      <Image
        src={mark}
        alt=""
        className={md ? "h-11 w-auto" : "h-14 w-auto"}
        sizes={md ? "66px" : "84px"}
        preload={preload}
      />
      <span className="flex flex-col leading-none">
        <span
          className={`font-extrabold tracking-tight text-blue-500 ${md ? "text-[21px]" : "text-[26px]"}`}
        >
          Jayden&rsquo;s
        </span>
        <span
          className={`font-extrabold tracking-tight text-pink-500 ${md ? "text-[15px]" : "text-[19px]"}`}
        >
          Kids Shop
        </span>
      </span>
    </span>
  );
}
