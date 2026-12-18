# unfold

개발 과정에서 배운 내용과 경험을 기록하기 위한 개인 기술 블로그입니다. 현재는 기능보다 오래 유지할 수 있는 작고 명확한 개발 기반을 만드는 데 집중합니다.

## 기술 스택

- Next.js 16 (App Router)
- React 19
- TypeScript
- Tailwind CSS 4
- Biome
- React Compiler
- MDX (도입 예정)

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
  lib/                # 도메인에 종속되지 않는 유틸리티
```

`src/app`에는 라우팅과 페이지 조합만 둡니다. 게시글 해석과 조회 로직은 `src/domains/post`에 두고, 범용 UI와 유틸리티는 각각 `src/components`, `src/lib`로 분리합니다.

## 환경 변수

`.env.example`을 `.env.local`로 복사한 뒤 실제 값으로 변경합니다. 클라이언트에 노출되는 `NEXT_PUBLIC_` 변수에는 비밀값을 넣지 않습니다.

| 변수 | 용도 |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | metadata, canonical URL, sitemap, RSS의 기준 URL |

## 콘텐츠 확장 방향

MDX 게시글 도입 시 `content/posts`를 원본 저장소로 사용합니다. 검색, 태그, RSS, sitemap은 실제 요구가 생길 때 `post` 도메인의 정규화된 게시글 데이터 위에 추가합니다. 초기 환경에서는 사용하지 않는 MDX 패키지나 콘텐츠 프레임워크를 미리 설치하지 않습니다.

## 코드 품질과 CI

VS Code에서는 Biome 포맷과 import 정리가 저장 시 실행됩니다. GitHub Actions는 pull request와 `main` 브랜치 push에서 Biome 검사, 타입 검사, 프로덕션 빌드를 수행합니다.

Husky와 lint-staged는 현재 추가하지 않았습니다. 개인 블로그 초기 단계에서는 CI와 `npm run check`로 충분하며, 협업 인원이 늘거나 커밋 전 검사가 반복적으로 누락될 때 도입하는 편이 설정 비용을 줄입니다.

## AI 협업

저장소의 `AGENTS.md`를 Codex와 ChatGPT를 포함한 AI 도구의 공통 작업 지침으로 사용합니다. AI가 코드를 변경할 때도 기존 구조와 명명 규칙을 따르고, 관련 없는 파일 변경과 불필요한 의존성 추가를 피합니다.
