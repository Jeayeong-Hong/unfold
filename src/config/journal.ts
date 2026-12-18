export const chapters = [
  { href: "/", title: "Home", description: "" },
  {
    href: "/development",
    title: "Development",
    description: "코드, 프로젝트, 기술에 대한 생각",
  },
  {
    href: "/whisky",
    title: "Whisky",
    description: "잔에 담긴 향과 기억의 기록",
  },
  {
    href: "/travel",
    title: "Travel",
    description: "낯선 풍경과 지나온 장소들",
  },
] as const;

export const editorial = {
  whisky: "/images/posts/whisky.webp",
  kyoto: "/images/posts/kyoto.webp",
  flight: "/images/posts/flight.webp",
} as const;
