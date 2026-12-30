const hour = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", hour: "numeric" });

/** Home's headline, with the time in Chennai now, to the nearest hour. Always two lines, and the time never splits. */
export function homeHeadline(now: Date = new Date()): string {
  const nearest = new Date(now.getTime() + 30 * 60_000);
  return `Turn your ${hour.format(nearest).replace(/\s/, "\u00a0")}\ninto a game`;
}
