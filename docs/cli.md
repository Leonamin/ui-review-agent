# CLI 검사와 개발

[설치 안내](self-hosting.md#서버-설치)에 따라 의존성과 Chromium을 설치합니다. 단일 화면 검사 명령은 대시보드 서버 없이 실행할 수 있습니다.

## 단일 화면 검사

URL은 CLI를 실행하는 컴퓨터에서 접근 가능한 주소로 바꿉니다. 아래 규칙 검사는 Chromium으로 화면을 열고 결과를 저장하며 AI 평가자 인증 없이 실행됩니다.

```sh
pnpm run inspect --url http://127.0.0.1:3000 --evaluator rules-only
pnpm run inspect --url http://127.0.0.1:3000 --theme both --evaluator rules-only
```

AI 평가에는 서비스 계정에서 인증한 Codex 또는 Claude CLI가 필요합니다. 사용 가능한 옵션은 `--help`에서 확인하세요.

```sh
pnpm run inspect --url http://127.0.0.1:3000 --purpose "상품 목록의 정보 계층 검토"
pnpm run inspect --image viewer/public/storybook-screen.png --purpose "예약 화면의 가독성과 배치 검토"
pnpm run inspect --help
```

한 실행에서 URL과 이미지는 하나만 지정합니다. 기본 결과 경로는 `runs/<runId>/report.md`와 `runs/<runId>/report.json`입니다. 대시보드와 같은 출력 디렉터리를 사용하면 **리뷰 프로젝트 → 관리 → 미연결 보고서**에서 저장된 결과를 열 수 있습니다.

## 여러 화면의 스타일 비교

같은 출처의 기준 URL과 비교할 URL을 지정합니다. 대시보드에서는 **화면 스타일 비교**, MCP에서는 `review_compare_styles`를 사용합니다.

```sh
pnpm run inspect --url 'http://127.0.0.1:4317/?view=projects' \
  --compare-url 'http://127.0.0.1:4317/?view=report-search' \
  --compare-url 'http://127.0.0.1:4317/?view=trash'
```

보고서에서 실제 측정값과 짝을 찾지 못한 범위를 확인하세요. 차이가 제품 기준 위반인지는 디자인 요구사항과 대조해야 합니다.

### 로그인 후 비교

뷰어가 실행 중인 기기의 로컬 대시보드에서는 기준·비교 URL을 넣고 **로그인 후 비교**를 선택합니다. 새 Chromium 창에 직접 로그인하고 기준 화면으로 이동하면 검사가 시작됩니다. CLI에서는 같은 비교 명령에 `--headed --login`을 추가하고, 열린 창에서 로그인 후 터미널에서 Enter를 누릅니다.

로그인할 때는 HTTPS 또는 로컬 테스트 주소를 사용하세요.

### 요소를 지정해 다시 비교

승인된 기준값이나 특정 요소를 검사할 때는 각 화면에서 보이는 요소 하나를 선택합니다. 아래 명령은 로컬 뷰어의 두 검색 필드를 비교합니다. [실행 설정](examples/style-comparison.json)

```sh
pnpm run inspect --url 'http://127.0.0.1:4317/?view=projects' \
  --viewport 1440x900 --evaluator rules-only --style-comparison docs/examples/style-comparison.json
```

속성별 기준은 각 화면의 `expected`에 브라우저 계산값으로 지정하세요. 의도적으로 다른 요소에는 각자의 기준값을 지정합니다. 보고서는 주소의 쿼리와 해시를 생략하므로 화면을 구분할 이름을 붙이세요.

## 모델 벤치마크

서로 다른 평가자가 같은 화면을 얼마나 잘 검토하는지 비교하려면, 검토할 상태를 PNG로 한 번 캡처하세요. 5 MiB, 20 MP 이하의 정지 이미지 한 장을 사용합니다. 벤치마크 명령은 실행 중인 UI Review Agent에 벤치마크 프로젝트를 만들고, 모델별 작업공간에서 같은 스크린샷과 목적의 표준 이미지 리뷰를 한 번씩 접수합니다. 일반 리뷰와 같은 평가기, 큐, 보고서 저장 경로를 사용합니다. 화면 밖 콘텐츠와 실제 조작은 이 캡처로 확인할 수 없습니다.

1. [설정 예시](examples/benchmark.json)를 `docs/examples/benchmark.local.json`으로 복사하세요. `screenshot`을 교체하고 `models`에서 비교할 평가기와 모델 ID를 지정합니다. 스크린샷의 상대경로는 설정 파일 위치를 기준으로 합니다.
2. 필요하면 `name`과 중립적인 `purpose`를 화면에 맞게 수정하세요. 놓친 결함도 세려면 `knownDefects`에 `id`와 `description`을 넣으세요. 예를 들어 `{"id":"G01","description":"확인 버튼이 최초 화면에 표시되지 않음"}`을 등록할 수 있습니다. 알려진 결함은 채점 시트에만 쓰입니다.
3. [평가자 설정](self-hosting.md#대시보드-열기와-평가자-설정)을 마친 서버를 지정하고 아래 명령을 실행하세요. 예시 모델 목록에서는 이미지 입력을 지원하는 모델을 골랐습니다. 서버 계정에서 실제로 사용할 수 있는 모델 ID인지 확인하세요.

```sh
cp docs/examples/benchmark.json docs/examples/benchmark.local.json
# benchmark.local.json에서 스크린샷과 평가기·모델 목록을 수정
pnpm run benchmark --manifest docs/examples/benchmark.local.json \
  --output runs/benchmarks/modal-01 \
  --service http://127.0.0.1:4317 \
  --runs-root /absolute/path/to/review-data
```

`--runs-root`는 서버 프로세스의 `--runs`와 같은 경로입니다. 원본 실행 기록에 접근할 수 있으면 보고서에 보존된 토큰과 비용도 가져옵니다. 다른 컴퓨터에서는 [SSH 포트 포워딩](self-hosting.md#대시보드-열기와-평가자-설정)을 열고 `--service`에 포워딩한 주소를 지정하세요. 원본 접근에는 같은 서버의 SSH 별칭을 `--ssh-host`로, 원격 데이터 경로를 `--runs-root`로 지정합니다. 포워딩 포트가 서버 포트와 다르면 `--forwarded-origin`으로 서버 쪽 주소를 지정하세요. 시트에서 별도 대시보드 주소로 열려면 `--dashboard-origin`을 지정합니다.

원본 파일에 접근할 수 없으면 `--runs-root`를 생략하세요. 서비스가 반환하는 보고서로 채점 시트를 만들고, 얻지 못한 사용량과 비용은 비워 둡니다. 접수 전에 설정과 스크린샷만 확인하려면 명령에 `--dry-run`을 추가하세요.

원격 서비스의 루프백 4317을 내 컴퓨터 14317로 전달하는 예시입니다. 서버의 실제 저장 경로로 `--runs-root`를 바꾸세요.

```sh
# 별도 터미널에서 SSH 포워딩 유지
ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:14317:127.0.0.1:4317 review-server

pnpm run benchmark --manifest docs/examples/benchmark.local.json \
  --output runs/benchmarks/modal-01 \
  --service http://127.0.0.1:14317 --forwarded-origin http://127.0.0.1:4317 \
  --dashboard-origin http://127.0.0.1:14317 \
  --ssh-host review-server --runs-root /absolute/path/to/review-data
```

같은 설정과 출력 경로로 실행하면 이전 비교를 이어가고 기존 채점 시트를 보존합니다. 새 비교에는 별도 출력 경로를 지정하세요.

채점 시트의 **탐지 채점** 탭에서 모델명을 가린 지적별로 유효·오탐·중복·보류와 알려진 결함 일치 여부를 표시합니다. 한 지적에 알려진 결함이 여러 개 들어 있으면 각각 표시할 수 있습니다. **요약**에서 탐지 건수와 채점 결과를 보고, **실행 기록**에서 입력 이미지 해시, 실행 상태, 원본 보고서, 사용량과 비용의 근거를 확인할 수 있습니다. 실패는 모델의 미탐으로 집계하지 않습니다.

비용을 환산할 때는 모델별 `rates`에 단위, 입력·캐시 입력·출력 단가와 출처를 지정합니다. 채점 시트에서 실제 청구액과 환산 추정치를 구분하세요.

## 개발 확인

```sh
pnpm run check
pnpm run build
pnpm run viewer:build
```

대시보드 개발 모드는 `pnpm run dev:viewer --host 127.0.0.1`, Storybook은 `pnpm run storybook`으로 시작합니다. 운영 중인 서버와 같은 컴퓨터에서 개발할 때는 개발 서버에 별도 포트와 `--runs` 디렉터리를 지정합니다.
