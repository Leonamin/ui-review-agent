# 작업공간 저장소 전환과 복구

## 읽기 전용 검증 실행

합성 데이터가 담긴 격리된 `runs` 복제본으로 실행합니다. 복제본에는 `.review-service/state.json`과 참조된 보고서·캡처가 있어야 합니다.

```sh
pnpm run workspace:migration:dry-run --runs /path/to/isolated-copy
```

출력의 `hasPassed`는 변환·파일 검증 결과입니다. `cutoverBlockers`는 실행 중인 시도처럼 전환 전에 확인할 조건을 별도로 표시합니다. 기본 실행은 후보 상태를 파일에 저장하지 않습니다. 저장된 절대 캡처 경로를 복제본 안으로 대응시켜야 하는 경우 `--original-runs-root`를 함께 지정할 수 있습니다.

## 오프라인 전환과 복구

아래 예시는 서비스가 정지된 복제본에서 실행합니다. 전체 데이터 디렉터리와 기존 릴리스의 백업을 먼저 보관합니다. 출력 파일은 새 경로에만 작성되며, 검사 실패 또는 전환 차단 항목이 있으면 생성되지 않습니다.

```sh
pnpm exec tsx src/workspace-state-migration-cli.ts --runs /path/to/offline-copy --to 2 --output /path/to/offline-copy/.review-service/state.v2.json
pnpm exec tsx src/workspace-state-migration-cli.ts --runs /path/to/offline-copy --to 1 --output /path/to/offline-copy/.review-service/state.v1.json
```

첫 번째 명령은 v1 상태를, 두 번째 명령은 현재 v2 상태를 입력으로 사용합니다. `hasWritten`, `cutoverBlockers`, 입력·출력 해시를 확인한 뒤 서비스가 정지된 상태에서 해당 후보를 `state.json`으로 원자적으로 교체합니다. v2로 시작할 때 뷰어에 `--workspace-state-version 2`를 전달합니다. v1으로 돌아갈 때는 현재 v2의 신규 요청·시도까지 포함한 v1 후보를 설치한 뒤 기본 옵션으로 실행합니다. 보고서, 캡처, 설정은 같은 데이터 디렉터리에 유지합니다.

```sh
pnpm exec tsx --test --test-name-pattern='offline cutover and rollback' tests/workspace-state-runtime.test.ts
```

## v2 격리 실행 재현

```sh
pnpm exec tsx --test tests/workspace-state-converter.test.ts tests/workspace-state-audit.test.ts tests/workspace-state-runtime.test.ts
```

## 남은 검증과 제약

- v2는 명시적 실행 옵션으로 사용합니다. 저장마다 변환기를 호출하므로 대규모 상태의 성능은 별도 확인이 필요합니다.
- 상태 파일 쓰기 도중 중단·쓰기 실패, 로그인 정보를 사용 중인 시도의 재시작, 만료된 휴지통 정리는 v2에서 별도 검증이 필요합니다.
- 합성 로그인 입력의 전달까지 확인했습니다. 실제 로그인·브라우저 캡처·평가자 호출·운영 환경은 검증 범위 밖입니다.
- 운영 전환에서는 실제 복제본의 검사와 백업을 별도로 확인해야 합니다.
