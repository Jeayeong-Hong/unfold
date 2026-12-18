# unfold

개발, 위스키, 여행을 기록하는 개인 저널입니다. [프로덕션](https://unfold-jet-two.vercel.app)

## 기술 스택

- Next.js 16 (App Router)
- React 19
- TypeScript
- Tailwind CSS 4
- Biome
- React Compiler
- MDX
- Three.js

## 시작하기

Node.js 22와 npm을 권장합니다.

```bash
npm ci
Copy-Item .env.example .env.local
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000)을 엽니다.

## 명령어

| 명령어 | 설명 |
| --- | --- |
| `npm run dev` | 개발 서버 실행 |
| `npm run build` | 프로덕션 빌드 |
| `npm run start` | 프로덕션 서버 실행 |
| `npm run lint` | Biome 린트 검사 |
| `npm run format` | Biome 포맷 적용 |
| `npm run check` | Biome 포맷·린트·import 검사 |
| `npm run check:write` | Biome 검사 후 안전한 수정 적용 |
| `npm run typecheck` | TypeScript 타입 검사 |
| `npm run ci` | CI와 동일한 전체 검증 |

## 프로젝트 구조

```text
content/
  posts/            # MDX 게시글 원본
public/              # 정적 이미지와 파일
src/
  app/               # 라우팅, 레이아웃, 페이지 조합
  components/        # 여러 도메인에서 재사용하는 UI
  config/            # 사이트 전역 설정
  domains/
    post/            # 게시글 모델, 조회, 변환, 게시글 UI
    journal/         # 카테고리 화면과 테이스팅 데이터
    motion/          # 타임라인, GPU 파티클, 책과 항공기
  lib/                # 도메인에 종속되지 않는 유틸리티
```

`src/app`에는 라우팅과 페이지 조합만 둡니다. 게시글 해석과 조회 로직은 `src/domains/post`에 두고, 범용 UI와 유틸리티는 각각 `src/components`, `src/lib`로 분리합니다.

## 환경 변수

`.env.example`을 `.env.local`로 복사한 뒤 실제 값으로 변경합니다. 클라이언트에 노출되는 `NEXT_PUBLIC_` 변수에는 비밀값을 넣지 않습니다.

| 변수 | 용도 |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | metadata, canonical URL, sitemap, RSS의 기준 URL |

## 콘텐츠와 전환

원문은 `content/posts`의 MDX 파일, 목록과 주소는 `src/domains/post/posts.ts`에서 관리합니다. 테이스팅 노트는 `src/domains/journal/whisky-data.ts`에서 관리합니다. 개발과 여행 게시글은 프로토타입의 샘플을 옮겼고, 위스키 사진은 세 노트에서 공유합니다.

Home, Development, Whisky, Travel, Archive와 글 상세는 각각 독립적인 Next.js 경로입니다. 공통 레이아웃의 전환 관리자가 모션과 URL 변경을 연결합니다. Development에는 GPU 포인트 셰이더와 입자 위치에 따른 마스크를 사용합니다. Whisky는 하드커버, 제본, 종이 스택과 휘어지는 종이를 렌더링합니다. Travel은 GLB 기체의 실제 가림 영역을 샘플링합니다. 모바일 Whisky, WebGL 미지원, 모션 감소 환경에서는 HTML 본문과 기본 탐색을 제공합니다.

## 디자인 및 에셋

- [ChatGPT Sites 프로토타입](https://jaeyeong-interactive-journal.x-gnoey.chatgpt.site)의 다섯 화면을 Playwright로 확인했습니다. 사진 아틀라스 `assets/editorial.webp`를 위스키, 교토, 항공기 창밖 사진으로 분리하고 WebP로 재인코딩했습니다.
- `public/models/b737.glb`는 [amvlab의 로고 없는 B737 모델](https://github.com/amvlab/aircraft-models/blob/91d835e8e851b2317fe79af291c9fed6153fd525/models/B737_nologo.glb)입니다. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)에 따라 사용하며 GLB 파일은 복사 후 이름만 변경했습니다.

## 코드 품질과 CI

VS Code에서는 Biome 포맷과 import 정리가 저장 시 실행됩니다. GitHub Actions는 pull request와 `main` 브랜치 push에서 Biome 검사, 타입 검사, 프로덕션 빌드를 수행합니다.

Husky와 lint-staged는 현재 추가하지 않았습니다. 개인 블로그 초기 단계에서는 CI와 `npm run check`로 충분하며, 협업 인원이 늘거나 커밋 전 검사가 반복적으로 누락될 때 도입하는 편이 설정 비용을 줄입니다.

## AI 협업

저장소의 `AGENTS.md`를 Codex와 ChatGPT를 포함한 AI 도구의 공통 작업 지침으로 사용합니다. AI가 코드를 변경할 때도 기존 구조와 명명 규칙을 따르고, 관련 없는 파일 변경과 불필요한 의존성 추가를 피합니다.
