import Image from "next/image";
import { editorial } from "@/config/journal";

const descriptions = {
  whisky: "어두운 테이블 위의 위스키 테이스팅 잔",
  kyoto: "안개 속 탑이 내려다보이는 교토 골목",
  flight: "구름 위를 나는 항공기의 창밖 날개",
};

export const Photo = ({
  name,
  sizes,
  preload,
}: {
  name: keyof typeof editorial;
  sizes: string;
  preload?: boolean;
}) => (
  <Image
    src={editorial[name]}
    alt={descriptions[name]}
    fill
    sizes={sizes}
    preload={preload}
    data-scene-image={preload ? "" : undefined}
    className="object-cover"
  />
);
