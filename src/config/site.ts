export const siteConfig = {
  name: "unfold",
  description: "개발, 위스키, 여행에 관한 개인 기록입니다.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  author: {
    name: "Your Name",
  },
} as const;
