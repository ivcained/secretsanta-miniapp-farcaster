import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

const ORIGIN = (process.env.NEXT_PUBLIC_URL ?? "https://secretsanta.ivc.lol").replace(/\/+$/, "");

export const METADATA = {
  name: "Secret Santa Chain",
  description: "Anonymous gifting network for the Farcaster community",
  bannerImageUrl: `${ORIGIN}/banner.png`,
  iconImageUrl: `${ORIGIN}/icon.png`,
  homeUrl: ORIGIN,
  splashImageUrl: `${ORIGIN}/splash.png`,
  splashBackgroundColor: "#FFFFFF",
  primaryCategory: "entertainment",
  screenshotUrls: [
    `${ORIGIN}/screen1.png`,
    `${ORIGIN}/screen2.png`,
    `${ORIGIN}/screen3.png`,
  ],
  tags: ["secretsanta, christmas, santa, xmas, holidays"],
  webhookUrl:
    "https://api.neynar.com/f/app/239d30cd-d7eb-48f5-982c-370a27c4e6ac/event",
};

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
