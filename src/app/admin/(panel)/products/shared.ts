/** Girls / Boys / Both / Not set buttons in the product forms. */
export const AUDIENCE_CHOICES = [
  { value: "girls", label: "Girls", active: "bg-pink-600 text-white ring-pink-600" },
  { value: "boys", label: "Boys", active: "bg-blue-600 text-white ring-blue-600" },
  { value: "both", label: "Both", active: "bg-ink text-white ring-ink" },
  { value: "", label: "Not set", active: "bg-ink/10 text-ink ring-ink/20" },
] as const;

/** The editor saves the open product's id here; the Products list highlights it. */
export const LAST_EDITED_KEY = "jks:last-edited";
