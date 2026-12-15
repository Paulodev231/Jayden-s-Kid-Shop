/**
 * Text stand-in for the logo until the logo file is supplied: blue then
 * pink, like the wordmark. Uses the darker "ink" shades because the raw
 * brand blue fails contrast as text on white.
 */
export function Wordmark() {
  return (
    <span className="text-xl font-bold tracking-tight">
      <span className="text-blue-ink">Jayden&rsquo;s</span>{" "}
      <span className="text-pink-ink">Kids Shop</span>
    </span>
  );
}
