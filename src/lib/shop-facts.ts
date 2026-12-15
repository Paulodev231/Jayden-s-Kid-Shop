/**
 * Confirmed business facts, used only until `store_settings` is wired up
 * (phase 2+). After that the database is the single source, editable from
 * the admin, and this file goes away. Do not add anything here that the
 * client has not confirmed.
 */
export const SHOP_FACTS = {
  name: "Jayden's Kids Shop",
  address: "Carrefour Jouvence",
  city: "Yaoundé",
  phones: ["671250447", "652792974"],
} as const;
