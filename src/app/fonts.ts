import { Fraunces, Nunito } from "next/font/google";

// Self-hosted at build time by next/font: no request to Google from the
// customer's phone. Only the weights we use, latin subset only.
export const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  display: "swap",
  variable: "--font-nunito",
});

// Display serif for headings: soft, rounded terminals that suit a children's
// boutique and read as premium next to Nunito. Two static files (600 normal
// and italic, latin) keep the download small on mobile data.
export const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["600"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-fraunces",
});
