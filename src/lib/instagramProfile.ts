export function instagramHandle(input: string): string | null {
  const handle = input.trim().replace(/^@/, "");
  return /^[a-z0-9_][a-z0-9_.]{0,29}$/i.test(handle) && !handle.endsWith(".") && !handle.includes("..")
    ? handle
    : null;
}

export function instagramProfileUrl(input: string): string | null {
  const handle = instagramHandle(input);
  return handle ? `https://www.instagram.com/${encodeURIComponent(handle)}/` : null;
}
