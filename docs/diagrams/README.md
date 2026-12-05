# UI Review 엔진 동작 구조

[오프라인 HTML](engine-flow.html) · [라이트 PNG](engine-flow.png) · [다크 PNG](engine-flow-dark.png)

## 재현

`engine-flow.source.html`은 stack-diagram 템플릿을 바탕으로 만든 편집용 HTML이다. `engine-flow.html`에는 폰트와 SVG가 포함되어 있어 열 때 네트워크가 필요 없다. 아이콘 원본은 저장소에 복제하지 않고 출처만 `icon-sources.json`에 남겼다.

```sh
DIAGRAM_SKILL=/absolute/path/to/stack-diagram
python3 "$DIAGRAM_SKILL/scripts/fetch_icons.py" /tmp/ui-review-diagram-icons \
  input:lucide/terminal evidence:lucide/scan-eye strategy:lucide/git-branch \
  openai validator:lucide/shield-check report:lucide/panels-top-left policy:lucide/scroll-text
python3 "$DIAGRAM_SKILL/scripts/build.py" docs/diagrams/engine-flow.source.html \
  /tmp/ui-review-diagram-icons docs/diagrams/engine-flow.html --fonts "$DIAGRAM_SKILL/assets/fonts"
```

위 명령의 `DIAGRAM_SKILL`은 stack-diagram 도구의 실제 설치 경로로 바꿉니다. 동봉된 HTML에서 PNG만 다시 만들려면 Python Playwright와 Chromium을 설치한 뒤 `python3 docs/diagrams/render.py`를 실행합니다.

아이콘 출처는 svgl(OpenAI)과 Lucide이며 브랜드 로고를 재색칠하지 않았다. stack-diagram 템플릿은 동봉 MIT 고지, 포함한 Geist·JetBrains Mono 폰트는 동봉 SIL OFL 고지를 따른다. 브랜드 로고의 권리는 각 소유자에게 있다.
