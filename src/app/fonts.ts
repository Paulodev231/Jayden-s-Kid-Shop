import { Nunito } from "next/font/google";

// Self-hosted at build time by next/font: no request to Google from the
// customer's phone. Only the weights we use, latin subset only.
export const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  display: "swap",
  variable: "--font-nunito",
});
