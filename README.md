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
    writer/          # 작성자 인증, 편집기, 저장소와 발행 처리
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
| `UNFOLD_WRITER_KEY` | 작성자 전용 비밀 키. 공백을 제외하고 최소 32자 |
| `UNFOLD_LOCAL_JOURNAL` | 로컬 전용 저장 디렉터리. Vercel에서는 무시 |
| `BLOB_READ_WRITE_TOKEN` | 비공개 Vercel Blob 저장소 연결 시 설정되는 서버 토큰 |

## 글 관리

로컬에서는 `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`로 로컬 전용 키를 생성하고 `.env.local`에 키와 `UNFOLD_LOCAL_JOURNAL=.local/journal`을 설정합니다. 운영 환경에서는 별도로 생성한 키와 비공개 Blob 저장소를 Production에만 연결합니다. 키와 저장소가 모두 설정되면 푸터에 **글 관리**가 나타납니다. `/write`에서 키로 로그인하면 7일간 유지됩니다. 키를 교체하고 재배포하면 기존 세션이 만료됩니다.

- **새 글 쓰기**에서 카테고리, 제목과 Markdown 본문을 입력합니다. 본문 이미지는 URL로 삽입합니다. 글 주소는 비워 두면 발행 시 자동 생성됩니다.
- 입력을 멈추고 2.5초 후에 비공개 초안을 저장합니다. Ctrl 또는 ⌘와 S를 눌러 즉시 저장할 수도 있습니다. 공개 중인 글은 **수정 발행**까지 이전 공개본을 유지합니다.
- Development 글은 **개발 주제**를 선택하면 개발 페이지의 주제별 목록에 표시됩니다. 공개 중인 글의 주제를 바꿀 때도 **수정 발행**으로 반영합니다.
- 글 관리에서 상태, 카테고리, 개발 주제와 검색어로 목록을 좁힐 수 있습니다. **전체 선택**은 현재 보이는 글에만 적용됩니다. Shift를 누르고 다른 체크박스를 클릭하면 그 사이의 글도 함께 선택됩니다. 필터를 바꾸면 선택이 해제됩니다.
- 선택한 글은 함께 삭제하거나 휴지통에서 복원·영구 삭제할 수 있습니다. 다른 창에서 선택한 글이 변경되면 일괄 작업을 중단합니다.
- **비공개로 전환**하면 글을 초안으로 돌립니다. **삭제**하면 휴지통에 보관하며 복원 시 삭제 전 공개 상태로 돌아갑니다. **영구 삭제**는 되돌릴 수 없습니다.
- 관리 화면에서 변경한 글은 `journal/entries-v1.json`에 저장됩니다. 공개본과 초안, 삭제 상태를 분리하고 저장 시 글 버전과 저장소의 ETag를 확인합니다. 기존 MDX 원문과 Git 이력은 변경하지 않습니다. 원래 포함된 글을 영구 삭제하면 사이트에 다시 나타나지 않도록 삭제 표시만 남깁니다.

## 콘텐츠와 전환

원문은 `content/posts`의 MDX 파일, 목록과 주소는 `src/domains/post/posts.ts`에서 관리합니다. 테이스팅 노트는 `src/domains/journal/whisky-data.ts`에서 관리합니다. 개발과 여행 게시글은 프로토타입의 샘플을 옮겼고, 위스키 사진은 세 노트에서 공유합니다.

Home, Development, Whisky, Travel, Archive와 글 상세는 각각 독립적인 Next.js 경로입니다. 공통 레이아웃의 전환 관리자가 모션과 URL 변경을 연결합니다. Development에는 GPU 포인트 셰이더와 입자 위치에 따른 마스크를 사용합니다. Whisky는 하드커버, 제본, 종이 스택과 휘어지는 종이를 렌더링합니다. Travel은 3D 날개와 레이 마칭으로 렌더링한 구름을 합성합니다. 화면이 구름으로 완전히 가려지면 경로를 바꾸고, 대표 이미지가 준비되면 구름 사이로 본문을 드러냅니다. 모바일에서는 구름 해상도와 샘플 수를 줄입니다. 모바일 Whisky, WebGL 미지원, 모션 감소 환경에서는 HTML 본문과 기본 탐색을 제공합니다.


## 코드 품질과 CI

VS Code에서는 Biome 포맷과 import 정리가 저장 시 실행됩니다. GitHub Actions는 pull request와 `main` 브랜치 push에서 Biome 검사, 타입 검사, 프로덕션 빌드를 수행합니다.

Husky와 lint-staged는 현재 추가하지 않았습니다. 개인 블로그 초기 단계에서는 CI와 `npm run check`로 충분하며, 협업 인원이 늘거나 커밋 전 검사가 반복적으로 누락될 때 도입하는 편이 설정 비용을 줄입니다.

## AI 협업

저장소의 `AGENTS.md`를 Codex와 ChatGPT를 포함한 AI 도구의 공통 작업 지침으로 사용합니다. AI가 코드를 변경할 때도 기존 구조와 명명 규칙을 따르고, 관련 없는 파일 변경과 불필요한 의존성 추가를 피합니다.
