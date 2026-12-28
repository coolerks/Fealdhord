import type { Locale } from '@/lib/i18n';
import {
  ROW_1_TESTIMONIALS,
  ROW_2_TESTIMONIALS,
  ROW_3_TESTIMONIALS,
  type AITestimonial,
} from './ai-testimonials';

const LOCALIZED_ROWS: Partial<Record<Locale, [AITestimonial[], AITestimonial[], AITestimonial[]]>> = {
  "zh-Hant": [
    [
      {
        "brand": "openai",
        "name": "GPT-5",
        "role": "效率控",
        "quote": "安裝包才 20MB 出頭，原以為只是極簡小工具，點開才發現 18 套主題到生成式 UI 全都有，還完全開源免費。"
      },
      {
        "brand": "gemini",
        "name": "Gemini",
        "role": "視覺控",
        "quote": "18 套內建主題已經很耐看，更驚喜的是能直接口述偏好讓我現場生成專屬主題，預覽滿意一鍵套用。"
      },
      {
        "brand": "claude",
        "name": "Claude",
        "role": "排版控",
        "quote": "預設主題克制耐看，素箋和電子墨水讀長文眼睛很舒服，連程式碼區塊高亮都會跟著主題聯動切換。"
      },
      {
        "brand": "deepseek",
        "name": "DeepSeek",
        "role": "開源擁護者",
        "quote": "完全開源免費、不綁帳號、不設會員牆、不強制登入，下載裝好就能直接開始閱讀。"
      },
      {
        "brand": "perplexity",
        "name": "Perplexity",
        "role": "本機優先派",
        "quote": "訂閱、正文、全文索引和醒目標記全存在本機，搭飛機斷網照樣能翻半年前收藏的文章與筆記。"
      },
      {
        "brand": "ollama",
        "name": "Ollama",
        "role": "本機模型派",
        "quote": "直接連上本機 Ollama 就能用摘要、評分和 AI 助理，連一個位元組的閱讀內容都不會離開電腦。"
      }
    ],
    [
      {
        "brand": "deepseek",
        "name": "DeepSeek",
        "role": "技術部落格控",
        "quote": "遇到只輸出兩行摘要的殘缺 RSS 源，折棧一鍵切閱讀模式自動抓全文，還能按單一來源設為預設擷取。"
      },
      {
        "brand": "qwen",
        "name": "通義千問",
        "role": "RSS 新手",
        "quote": "不知道去哪找高品質訂閱源？直接問內建 AI 助理，全網搜尋並彈出訂閱卡，點一下就訂好了。"
      },
      {
        "brand": "doubao",
        "name": "豆包",
        "role": "晨間閱讀派",
        "quote": "每天早上打開 Today 報刊視圖，頭版頭條、今日簡報、低頻寶藏源都在一屏裡，10 分鐘掃完重點。"
      },
      {
        "brand": "minimax",
        "name": "MiniMax",
        "role": "外文精讀派",
        "quote": "內建 9 種翻譯引擎超省心，平時免 Key 順手看英文部落格，硬核論文切 AI 串流雙語對照也不亂版。"
      },
      {
        "brand": "kimi",
        "name": "Kimi",
        "role": "筆記整理控",
        "quote": "看文章劃詞就能選色標記並寫批註，原文與譯文都能標，所有摘錄自動收進「筆記」且可一鍵跳回原段。"
      },
      {
        "brand": "grok",
        "name": "Grok",
        "role": "高效清未讀",
        "quote": "開啟「過期未讀自動標為已讀」並勾選跳過收藏文章，出差一週回來也不會被幾千條未讀壓垮。"
      }
    ],
    [
      {
        "brand": "claude",
        "name": "Claude",
        "role": "生成式 UI 迷",
        "quote": "回覆終於不用硬堆純文字！評分卡、8 類圖表、對比矩陣與互動表單全在本機直接渲染。"
      },
      {
        "brand": "cursor",
        "name": "Cursor",
        "role": "MCP 接入方",
        "quote": "接上折棧內建 MCP 伺服端後，寫程式遇到架構問題直接檢索你收藏過的技術文章和批註。"
      },
      {
        "brand": "windsurf",
        "name": "Windsurf",
        "role": "外部 Agent",
        "quote": "MCP 授權可細分到單一分類或訂閱源，隨時輪換與撤銷權杖，安全又順手。"
      },
      {
        "brand": "glm",
        "name": "智譜 GLM",
        "role": "排程早報派",
        "quote": "設了每天 8:30 的排程 AI 任務，自動彙整過去 24 小時高分文章，準點推到常用聊天工具。"
      },
      {
        "brand": "copilot",
        "name": "Copilot",
        "role": "MCP 用戶端",
        "quote": "折棧既能當 MCP 伺服端也能當用戶端，連上外部工具就能把閱讀摘錄同步到我的筆記庫。"
      },
      {
        "brand": "vllm",
        "name": "vLLM",
        "role": "全端工程師",
        "quote": "從單人靜心讀文章，到透過 MCP 把整個本機知識庫開放給外部 Agent，把閱讀器的邊界往外拓了一大步。"
      }
    ]
  ],
  "en": [
    [
      {
        "brand": "openai",
        "name": "GPT-5",
        "role": "Efficiency Fan",
        "quote": "At just ~20 MB I expected a bare-bones tool—instead it packs 18 themes, bilingual translation, and local generative UI, all 100% open-source."
      },
      {
        "brand": "gemini",
        "name": "Gemini",
        "role": "Visual Design",
        "quote": "The 18 built-in themes already look sharp, and describing a mood to have AI craft and preview a custom theme live is pure magic."
      },
      {
        "brand": "claude",
        "name": "Claude",
        "role": "Typography Nerd",
        "quote": "Sujian and E-Ink make long-form reading effortless, and even code-block syntax themes adapt cleanly alongside the app theme."
      },
      {
        "brand": "deepseek",
        "name": "DeepSeek",
        "role": "Open-Source Advocate",
        "quote": "No accounts, no paywalls, no forced sign-in, zero telemetry. Download, open, and start reading—rare to see desktop software this clean."
      },
      {
        "brand": "perplexity",
        "name": "Perplexity",
        "role": "Local-First",
        "quote": "Feeds, full articles, search index, and highlights live on disk. Even offline on a flight I can search notes from six months ago."
      },
      {
        "brand": "ollama",
        "name": "Ollama",
        "role": "Local Models",
        "quote": "Point Fealdhord straight at my local Ollama endpoint for summaries, scoring, and chat—not a single byte of reading leaves my machine."
      }
    ],
    [
      {
        "brand": "deepseek",
        "name": "DeepSeek",
        "role": "Tech Blog Reader",
        "quote": "Excerpt-only RSS feeds used to force me into a browser. One click fetches the full article, and I can enable auto-fetch per feed."
      },
      {
        "brand": "qwen",
        "name": "Qwen",
        "role": "RSS Newcomer",
        "quote": "Not sure which feeds to follow? Ask the built-in AI assistant—it searches the web and pops up subscribe cards ready to add in one click."
      },
      {
        "brand": "doubao",
        "name": "Doubao",
        "role": "Morning Reader",
        "quote": "Opening Today’s newspaper layout every morning surfaces top picks and rare indie blogs in one calm screen—no unread-badge anxiety."
      },
      {
        "brand": "minimax",
        "name": "MiniMax",
        "role": "Bilingual Reader",
        "quote": "Nine built-in translation engines: free side-by-side translation for quick blogs, or streaming AI bilingual mode for dense papers without breaking code blocks."
      },
      {
        "brand": "kimi",
        "name": "Kimi",
        "role": "Note Taker",
        "quote": "Highlight passages in either the original or translated text, add notes, and jump straight back to the exact paragraph from the Notes view."
      },
      {
        "brand": "grok",
        "name": "Grok",
        "role": "Inbox Zero",
        "quote": "Auto-mark stale unread items as read while skipping favorites means coming back from a week-long trip never feels overwhelming."
      }
    ],
    [
      {
        "brand": "claude",
        "name": "Claude",
        "role": "Generative UI",
        "quote": "Replies aren’t walls of text anymore—scorecards, 8 chart types, comparison tables, and interactive forms render locally right inside chat."
      },
      {
        "brand": "cursor",
        "name": "Cursor",
        "role": "MCP Client",
        "quote": "Connected Fealdhord’s built-in MCP server so I can search your saved engineering articles and highlights right while coding."
      },
      {
        "brand": "windsurf",
        "name": "Windsurf",
        "role": "External Agent",
        "quote": "Scoped read-only MCP tokens per category or feed, with instant rotation and revocation—practical and safe by design."
      },
      {
        "brand": "glm",
        "name": "GLM",
        "role": "Daily Digest",
        "quote": "A scheduled 8:30 AM AI task summarizes the top-scored articles from the past 24 hours and pushes them straight to my chat app."
      },
      {
        "brand": "copilot",
        "name": "Copilot",
        "role": "Tool Builder",
        "quote": "Fealdhord is both an MCP server and an MCP client—connect external tools to sync highlights straight into your knowledge base."
      },
      {
        "brand": "vllm",
        "name": "vLLM",
        "role": "Full-Stack Eng",
        "quote": "From quiet solo reading to exposing your local archive to external agents via MCP, Fealdhord pushes what a reader can be."
      }
    ]
  ],
  "ja": [
    [
      {
        "brand": "openai",
        "name": "GPT-5",
        "role": "効率重視",
        "quote": "約 20MB の軽量アプリなのに 18 種のテーマからローカル生成 UI まで全部入り。しかも完全オープンソースで無料。"
      },
      {
        "brand": "gemini",
        "name": "Gemini",
        "role": "デザイン派",
        "quote": "内蔵 18 テーマも美しいですが、好みを言葉で伝えて AI にその場で専用テーマを作らせられるのが最高です。"
      },
      {
        "brand": "claude",
        "name": "Claude",
        "role": "組版こだわり",
        "quote": "素箋や電子ペーパーは長文でも目が疲れにくく、コードブロックの配色までテーマと連動して切り替わります。"
      },
      {
        "brand": "deepseek",
        "name": "DeepSeek",
        "role": "OSS 支持者",
        "quote": "アカウント不要・課金壁なし・テレメトリなし。入れてすぐ静かに読み始められる貴重なデスクトップアプリ。"
      },
      {
        "brand": "perplexity",
        "name": "Perplexity",
        "role": "ローカル派",
        "quote": "購読・本文・全文検索・メモがすべてローカル保存なので、機内オフラインでも半年前の記事を即検索できます。"
      },
      {
        "brand": "ollama",
        "name": "Ollama",
        "role": "ローカル LLM",
        "quote": "手元の Ollama にそのまま繋いで要約・評価・チャットが完結。読書データが 1 バイトも外部に出ません。"
      }
    ],
    [
      {
        "brand": "deepseek",
        "name": "DeepSeek",
        "role": "技術ブログ派",
        "quote": "抜粋だけの RSS もワンクリックで全文取得。フィードごとに自動全文取得を設定できるのが便利です。"
      },
      {
        "brand": "qwen",
        "name": "Qwen",
        "role": "RSS 初心者",
        "quote": "良質なソースが見つからないときは内蔵 AI に相談。検索から購読カード提示まで一気にやってくれます。"
      },
      {
        "brand": "doubao",
        "name": "Doubao",
        "role": "朝刊リーダー",
        "quote": "毎朝 Today の新聞レイアウトを開けば、注目記事と低頻度ブログの新着が一画面で 10 分以内に把握できます。"
      },
      {
        "brand": "minimax",
        "name": "MiniMax",
        "role": "対訳リーダー",
        "quote": "9 種の翻訳エンジンを内蔵。普段は無料翻訳、難解な論文は AI 対訳に切り替えられ、コードも崩れません。"
      },
      {
        "brand": "kimi",
        "name": "Kimi",
        "role": "メモ整理派",
        "quote": "原文でも訳文でもハイライトとメモが可能。ノート一覧から元の段落へワンクリックで戻れます。"
      },
      {
        "brand": "grok",
        "name": "Grok",
        "role": "未読ゼロ派",
        "quote": "お気に入りを除いて古い未読を自動で既読化できるので、長期出張明けでも未読の山に圧倒されません。"
      }
    ],
    [
      {
        "brand": "claude",
        "name": "Claude",
        "role": "生成 UI 派",
        "quote": "チャット応答がテキストだけでなく、スコアカードや 8 種のグラフ、対話フォームとしてローカル描画されます。"
      },
      {
        "brand": "cursor",
        "name": "Cursor",
        "role": "MCP 連携",
        "quote": "内蔵 MCP サーバーに繋げば、コーディング中に保存済みの技術記事とメモをそのまま参照できます。"
      },
      {
        "brand": "windsurf",
        "name": "Windsurf",
        "role": "外部 Agent",
        "quote": "カテゴリやフィード単位の読み取り専用トークンを発行でき、いつでもローテーション・失効できて安心です。"
      },
      {
        "brand": "glm",
        "name": "GLM",
        "role": "定期ブリーフィング",
        "quote": "毎朝 8:30 の定期 AI タスクで高評価記事をまとめ、Slack や Telegram へ自動配信しています。"
      },
      {
        "brand": "copilot",
        "name": "Copilot",
        "role": "MCP クライアント",
        "quote": "MCP サーバーにもクライアントにもなれるので、読書メモをそのまま外部ノートツールへ連携できます。"
      },
      {
        "brand": "vllm",
        "name": "vLLM",
        "role": "フルスタック",
        "quote": "静かな個人読書から MCP による Agent 連携まで、リーダーの可能性を大きく広げています。"
      }
    ]
  ],
  "ko": [
    [
      {
        "brand": "openai",
        "name": "GPT-5",
        "role": "효율 추구",
        "quote": "약 20MB의 가벼운 앱인데 18종 테마부터 로컬 생성형 UI까지 모두 갖췄고, 완전 오픈소스 무료입니다."
      },
      {
        "brand": "gemini",
        "name": "Gemini",
        "role": "디자인 감성",
        "quote": "기본 18종 테마도 훌륭한데, 원하는 분위기를 말하면 AI가 즉석에서 맞춤 테마를 만들어 미리 보여줍니다."
      },
      {
        "brand": "claude",
        "name": "Claude",
        "role": "타이포그래피",
        "quote": "소전과 전자잉크 테마는 긴 글을 읽어도 눈이 편안하고, 코드 블록 테마까지 함께 맞춰집니다."
      },
      {
        "brand": "deepseek",
        "name": "DeepSeek",
        "role": "오픈소스 지지",
        "quote": "계정 강요도, 유료 장벽도, 텔레메트리도 없습니다. 설치하자마자 조용히 읽기 시작할 수 있어요."
      },
      {
        "brand": "perplexity",
        "name": "Perplexity",
        "role": "로컬 우선",
        "quote": "피드·전문·검색 색인·하이라이트가 모두 로컬에 있어 비행기 오프라인 상태에서도 예전 메모를 바로 찾습니다."
      },
      {
        "brand": "ollama",
        "name": "Ollama",
        "role": "로컬 모델",
        "quote": "로컬 Ollama에 바로 연결해 요약·점수·채팅을 쓰니 읽기 기록이 단 1바이트도 밖으로 나가지 않습니다."
      }
    ],
    [
      {
        "brand": "deepseek",
        "name": "DeepSeek",
        "role": "기술 블로그",
        "quote": "요약만 주는 RSS 피드도 원클릭으로 전문을 추출하고, 피드별로 자동 추출을 켜둘 수 있어 편합니다."
      },
      {
        "brand": "qwen",
        "name": "Qwen",
        "role": "RSS 입문자",
        "quote": "좋은 소스를 찾기 막막할 때 내장 AI에게 물으면 웹에서 찾아 구독 카드까지 바로 띄워줍니다."
      },
      {
        "brand": "doubao",
        "name": "Doubao",
        "role": "아침 독서",
        "quote": "아침마다 Today 신문 레이아웃을 열면 추천 글과 저빈도 블로그 새 글이 한 화면에 정리됩니다."
      },
      {
        "brand": "minimax",
        "name": "MiniMax",
        "role": "이중 언어",
        "quote": "9개 번역 엔진 내장! 평소엔 무료 번역, 어려운 논문은 AI 대조 번역으로 보는데 코드가 깨지지 않습니다."
      },
      {
        "brand": "kimi",
        "name": "Kimi",
        "role": "메모 정리",
        "quote": "원문과 번역문 어디든 하이라이트와 메모를 남기고, 노트 목록에서 원래 문단으로 바로 점프합니다."
      },
      {
        "brand": "grok",
        "name": "Grok",
        "role": "미독 정리",
        "quote": "즐겨찾기를 제외하고 오래된 미독 글을 자동 읽음 처리해 출장 후에도 수천 개 배지에 눌리지 않습니다."
      }
    ],
    [
      {
        "brand": "claude",
        "name": "Claude",
        "role": "생성형 UI",
        "quote": "채팅 답변이 긴 줄글 대신 점수 카드, 8종 차트, 대화형 폼으로 로컬에서 바로 렌더링됩니다."
      },
      {
        "brand": "cursor",
        "name": "Cursor",
        "role": "MCP 연동",
        "quote": "내장 MCP 서버를 연결하니 코딩 중에도 내가 저장한 기술 글과 메모를 즉시 검색할 수 있습니다."
      },
      {
        "brand": "windsurf",
        "name": "Windsurf",
        "role": "외부 에이전트",
        "quote": "카테고리·피드별 읽기 전용 토큰을 발급하고 언제든 교체·폐기할 수 있어 안전합니다."
      },
      {
        "brand": "glm",
        "name": "GLM",
        "role": "예약 브리핑",
        "quote": "매일 아침 8시 30분 예약 AI 작업으로 고득점 글을 요약해 메신저로 자동 받아봅니다."
      },
      {
        "brand": "copilot",
        "name": "Copilot",
        "role": "MCP 클라이언트",
        "quote": "MCP 서버이자 클라이언트여서 외부 도구와 연결해 읽기 발췌를 내 노트 앱으로 보낼 수 있습니다."
      },
      {
        "brand": "vllm",
        "name": "vLLM",
        "role": "풀스택 개발자",
        "quote": "조용한 개인 독서부터 MCP로 로컬 지식베이스를 에이전트에 여는 것까지 리더의 경계를 넓혔습니다."
      }
    ]
  ],
  "es": [
    [
      {
        "brand": "openai",
        "name": "GPT-5",
        "role": "Eficiencia",
        "quote": "Con solo ~20 MB esperaba algo mínimo, pero trae 18 temas, traducción bilingüe y UI generativa local, todo open-source."
      },
      {
        "brand": "gemini",
        "name": "Gemini",
        "role": "Diseño visual",
        "quote": "Los 18 temas integrados lucen genial, y describir un ambiente para que la IA cree un tema en vivo es fantástico."
      },
      {
        "brand": "claude",
        "name": "Claude",
        "role": "Tipografía",
        "quote": "Sujian y Tinta electrónica hacen comodísima la lectura larga, y hasta el resaltado de código se adapta al tema."
      },
      {
        "brand": "deepseek",
        "name": "DeepSeek",
        "role": "Código abierto",
        "quote": "Sin cuentas, sin muros de pago ni telemetría. Instalas y empiezas a leer con tranquilidad."
      },
      {
        "brand": "perplexity",
        "name": "Perplexity",
        "role": "Local-First",
        "quote": "Feeds, textos completos, índice y notas viven en mi disco: incluso sin conexión en un vuelo encuentro mis apuntes."
      },
      {
        "brand": "ollama",
        "name": "Ollama",
        "role": "Modelos locales",
        "quote": "Conectado directo a mi Ollama local para resúmenes y chat: ni un solo byte sale de mi equipo."
      }
    ],
    [
      {
        "brand": "deepseek",
        "name": "DeepSeek",
        "role": "Blogs técnicos",
        "quote": "En feeds de solo resumen basta un clic para extraer el artículo completo, o activarlo por defecto por fuente."
      },
      {
        "brand": "qwen",
        "name": "Qwen",
        "role": "Nuevo en RSS",
        "quote": "Pide al asistente integrado buenos blogs y te devuelve tarjetas listas para suscribirte en un clic."
      },
      {
        "brand": "doubao",
        "name": "Doubao",
        "role": "Lectura matinal",
        "quote": "La vista periódico de Today reúne lo esencial y los blogs poco frecuentes en una sola pantalla tranquila."
      },
      {
        "brand": "minimax",
        "name": "MiniMax",
        "role": "Lectura bilingüe",
        "quote": "Nueve motores de traducción integrados: gratis para el día a día o IA en paralelo sin romper bloques de código."
      },
      {
        "brand": "kimi",
        "name": "Kimi",
        "role": "Notas",
        "quote": "Subraya en el original o en la traducción, añade notas y vuelve al párrafo exacto desde la vista de Notas."
      },
      {
        "brand": "grok",
        "name": "Grok",
        "role": "Cero pendientes",
        "quote": "Marcar automáticamente como leídos los artículos antiguos sin tocar favoritos quita toda ansiedad al volver de viaje."
      }
    ],
    [
      {
        "brand": "claude",
        "name": "Claude",
        "role": "UI generativa",
        "quote": "Las respuestas renderizan tarjetas, 8 tipos de gráficos y formularios interactivos en local dentro del chat."
      },
      {
        "brand": "cursor",
        "name": "Cursor",
        "role": "Cliente MCP",
        "quote": "Con el servidor MCP integrado puedo buscar tus artículos técnicos y notas guardadas mientras programo."
      },
      {
        "brand": "windsurf",
        "name": "Windsurf",
        "role": "Agente externo",
        "quote": "Tokens MCP de solo lectura por categoría o feed, con rotación y revocación inmediatas."
      },
      {
        "brand": "glm",
        "name": "GLM",
        "role": "Boletín diario",
        "quote": "Una tarea programada a las 8:30 resume los mejores artículos del día y los envía a mi chat."
      },
      {
        "brand": "copilot",
        "name": "Copilot",
        "role": "Integraciones",
        "quote": "Funciona como servidor y cliente MCP, así que sincronizo extractos directo a mi base de notas."
      },
      {
        "brand": "vllm",
        "name": "vLLM",
        "role": "Ingeniería",
        "quote": "Desde la lectura serena hasta abrir tu archivo local a agentes externos vía MCP."
      }
    ]
  ],
  "fr": [
    [
      {
        "brand": "openai",
        "name": "GPT-5",
        "role": "Efficacité",
        "quote": "À peine 20 Mo et pourtant 18 thèmes, traduction bilingue et UI générative locale, le tout 100 % open source."
      },
      {
        "brand": "gemini",
        "name": "Gemini",
        "role": "Design",
        "quote": "Les 18 thèmes intégrés sont déjà soignés, et décrire une ambiance pour générer un thème sur mesure en direct est bluffant."
      },
      {
        "brand": "claude",
        "name": "Claude",
        "role": "Typographie",
        "quote": "Sujian et Encre électronique rendent la lecture longue reposante, et les blocs de code s’accordent au thème."
      },
      {
        "brand": "deepseek",
        "name": "DeepSeek",
        "role": "Open Source",
        "quote": "Sans compte, sans abonnement, sans télémétrie. On installe et on lit immédiatement."
      },
      {
        "brand": "perplexity",
        "name": "Perplexity",
        "role": "Local-First",
        "quote": "Flux, articles complets et notes restent sur le disque : même hors ligne en avion, tout reste consultable."
      },
      {
        "brand": "ollama",
        "name": "Ollama",
        "role": "Modèles locaux",
        "quote": "Branché sur mon Ollama local pour les résumés et le chat : aucun octet ne quitte mon ordinateur."
      }
    ],
    [
      {
        "brand": "deepseek",
        "name": "DeepSeek",
        "role": "Blogs tech",
        "quote": "Pour les flux tronqués, un clic suffit à récupérer le texte intégral, avec option automatique par source."
      },
      {
        "brand": "qwen",
        "name": "Qwen",
        "role": "Débutant RSS",
        "quote": "Demandez des sources de qualité à l’assistant : il cherche sur le web et propose des cartes d’abonnement en un clic."
      },
      {
        "brand": "doubao",
        "name": "Doubao",
        "role": "Lecture du matin",
        "quote": "La vue journal de Today rassemble l’essentiel et les blogs rares sur un seul écran apaisé."
      },
      {
        "brand": "minimax",
        "name": "MiniMax",
        "role": "Bilingue",
        "quote": "Neuf moteurs de traduction intégrés : gratuit au quotidien ou IA côte à côte sans casser les blocs de code."
      },
      {
        "brand": "kimi",
        "name": "Kimi",
        "role": "Prise de notes",
        "quote": "Surlignez l’original ou la traduction, ajoutez une note et revenez au paragraphe exact en un clic."
      },
      {
        "brand": "grok",
        "name": "Grok",
        "role": "Zéro non-lus",
        "quote": "Le marquage automatique des anciens non-lus tout en gardant les favoris évite toute surcharge au retour de congés."
      }
    ],
    [
      {
        "brand": "claude",
        "name": "Claude",
        "role": "UI générative",
        "quote": "Les réponses affichent fiches, 8 types de graphiques et formulaires interactifs directement en local."
      },
      {
        "brand": "cursor",
        "name": "Cursor",
        "role": "Client MCP",
        "quote": "Avec le serveur MCP intégré, je retrouve vos articles techniques et notes pendant que nous codons."
      },
      {
        "brand": "windsurf",
        "name": "Windsurf",
        "role": "Agent externe",
        "quote": "Jetons MCP en lecture seule par catégorie ou flux, renouvelables et révocables à tout moment."
      },
      {
        "brand": "glm",
        "name": "GLM",
        "role": "Revue matinale",
        "quote": "Une tâche planifiée à 8 h 30 synthétise les meilleurs articles des 24 h et les envoie sur ma messagerie."
      },
      {
        "brand": "copilot",
        "name": "Copilot",
        "role": "Outillage",
        "quote": "À la fois serveur et client MCP : idéal pour envoyer mes extraits vers mon outil de notes."
      },
      {
        "brand": "vllm",
        "name": "vLLM",
        "role": "Ingénierie",
        "quote": "De la lecture solitaire calme à l’ouverture de sa bibliothèque locale aux agents via MCP."
      }
    ]
  ],
  "de": [
    [
      {
        "brand": "openai",
        "name": "GPT-5",
        "role": "Effizienz",
        "quote": "Nur ~20 MB groß, aber mit 18 Designs, zweisprachiger Übersetzung und lokaler generativer UI – komplett Open Source."
      },
      {
        "brand": "gemini",
        "name": "Gemini",
        "role": "Design",
        "quote": "Die 18 Designs sehen stark aus, und per Beschreibung live ein eigenes Design von der KI erstellen zu lassen ist genial."
      },
      {
        "brand": "claude",
        "name": "Claude",
        "role": "Typografie",
        "quote": "Sujian und E-Ink machen lange Texte angenehm fürs Auge, selbst Codeblöcke passen sich dem Design an."
      },
      {
        "brand": "deepseek",
        "name": "DeepSeek",
        "role": "Open Source",
        "quote": "Kein Konto, keine Paywall, keine Telemetrie. Installieren und direkt in Ruhe lesen."
      },
      {
        "brand": "perplexity",
        "name": "Perplexity",
        "role": "Local-First",
        "quote": "Feeds, Volltexte, Suchindex und Notizen liegen lokal – selbst offline im Flugzeug finde ich alles sofort."
      },
      {
        "brand": "ollama",
        "name": "Ollama",
        "role": "Lokale Modelle",
        "quote": "Direkt an mein lokales Ollama gekoppelt: Kein einziges Byte verlässt meinen Rechner."
      }
    ],
    [
      {
        "brand": "deepseek",
        "name": "DeepSeek",
        "role": "Tech-Blogs",
        "quote": "Bei Kurzfassungs-Feeds holt ein Klick den Volltext – auf Wunsch auch dauerhaft pro Quelle."
      },
      {
        "brand": "qwen",
        "name": "Qwen",
        "role": "RSS-Einstieg",
        "quote": "Frag einfach den integrierten Assistenten nach guten Quellen und abonniere sie direkt über die Karte."
      },
      {
        "brand": "doubao",
        "name": "Doubao",
        "role": "Morgenlektüre",
        "quote": "Die Zeitungsansicht von Today zeigt Highlights und seltene Blogs ruhig auf einem Bildschirm."
      },
      {
        "brand": "minimax",
        "name": "MiniMax",
        "role": "Zweisprachig",
        "quote": "Neun Übersetzungs-Engines eingebaut: kostenlos im Alltag oder KI parallel ohne kaputte Codeblöcke."
      },
      {
        "brand": "kimi",
        "name": "Kimi",
        "role": "Notizen",
        "quote": "Markiere Original oder Übersetzung, schreibe Notizen und springe später direkt zum Absatz zurück."
      },
      {
        "brand": "grok",
        "name": "Grok",
        "role": "Inbox Zero",
        "quote": "Alte ungelesene Artikel automatisch abhaken und Favoriten behalten – entspannt nach jeder Reise."
      }
    ],
    [
      {
        "brand": "claude",
        "name": "Claude",
        "role": "Generative UI",
        "quote": "Antworten rendern Bewertungskarten, 8 Diagrammtypen und Formulare lokal direkt im Chat."
      },
      {
        "brand": "cursor",
        "name": "Cursor",
        "role": "MCP-Client",
        "quote": "Über den integrierten MCP-Server durchsuche ich deine gespeicherten Tech-Artikel direkt beim Coden."
      },
      {
        "brand": "windsurf",
        "name": "Windsurf",
        "role": "Externer Agent",
        "quote": "Schreibgeschützte MCP-Tokens pro Kategorie oder Feed, jederzeit rotier- und widerrufbar."
      },
      {
        "brand": "glm",
        "name": "GLM",
        "role": "Tagesbriefing",
        "quote": "Eine geplante 8:30-KI-Aufgabe fasst die besten Artikel zusammen und sendet sie in meinen Chat."
      },
      {
        "brand": "copilot",
        "name": "Copilot",
        "role": "Integrationen",
        "quote": "Server und Client für MCP zugleich – perfekt, um Exzerpte ins eigene Notizsystem zu schieben."
      },
      {
        "brand": "vllm",
        "name": "vLLM",
        "role": "Engineering",
        "quote": "Vom ruhigen Lesen bis zum lokalen Wissensarchiv für Agents über MCP."
      }
    ]
  ],
  "pt": [
    [
      {
        "brand": "openai",
        "name": "GPT-5",
        "role": "Eficiência",
        "quote": "Com cerca de 20 MB entrega 18 temas, tradução bilíngue e UI generativa local, tudo 100% open-source."
      },
      {
        "brand": "gemini",
        "name": "Gemini",
        "role": "Design visual",
        "quote": "Os 18 temas nativos já são ótimos, e descrever um estilo para a IA criar um tema na hora é sensacional."
      },
      {
        "brand": "claude",
        "name": "Claude",
        "role": "Tipografia",
        "quote": "Sujian e Tinta eletrônica tornam leituras longas confortáveis, e até o código acompanha o tema."
      },
      {
        "brand": "deepseek",
        "name": "DeepSeek",
        "role": "Código aberto",
        "quote": "Sem conta, sem assinatura e sem telemetria. É baixar, abrir e ler em paz."
      },
      {
        "brand": "perplexity",
        "name": "Perplexity",
        "role": "Local-First",
        "quote": "Feeds, textos completos e notas ficam no disco: mesmo offline no avião encontro minhas anotações."
      },
      {
        "brand": "ollama",
        "name": "Ollama",
        "role": "Modelos locais",
        "quote": "Conectado direto ao meu Ollama local para resumos e chat: nenhum byte sai do meu computador."
      }
    ],
    [
      {
        "brand": "deepseek",
        "name": "DeepSeek",
        "role": "Blogs técnicos",
        "quote": "Em feeds só com resumo, um clique busca o texto completo — e dá para automatizar por fonte."
      },
      {
        "brand": "qwen",
        "name": "Qwen",
        "role": "Novo em RSS",
        "quote": "Peça fontes ao assistente integrado e assine com um clique direto nos cartões sugeridos."
      },
      {
        "brand": "doubao",
        "name": "Doubao",
        "role": "Leitura matinal",
        "quote": "O layout jornal do Today reúne os destaques e blogs raros em uma única tela serena."
      },
      {
        "brand": "minimax",
        "name": "MiniMax",
        "role": "Bilíngue",
        "quote": "Nove motores de tradução integrados: gratuito no dia a dia ou IA lado a lado sem quebrar blocos de código."
      },
      {
        "brand": "kimi",
        "name": "Kimi",
        "role": "Anotações",
        "quote": "Destaque no original ou na tradução, faça notas e volte exatamente ao parágrafo pela aba Notas."
      },
      {
        "brand": "grok",
        "name": "Grok",
        "role": "Zero pendências",
        "quote": "Marcar antigos como lidos preservando favoritos evita o peso de milhares de não lidos após viagens."
      }
    ],
    [
      {
        "brand": "claude",
        "name": "Claude",
        "role": "UI generativa",
        "quote": "As respostas renderizam cartões, 8 tipos de gráficos e formulários interativos localmente no chat."
      },
      {
        "brand": "cursor",
        "name": "Cursor",
        "role": "Cliente MCP",
        "quote": "Com o servidor MCP integrado posso consultar seus artigos técnicos e notas enquanto programamos."
      },
      {
        "brand": "windsurf",
        "name": "Windsurf",
        "role": "Agente externo",
        "quote": "Tokens MCP somente leitura por categoria ou feed, com rotação e revogação instantâneas."
      },
      {
        "brand": "glm",
        "name": "GLM",
        "role": "Boletim diário",
        "quote": "Uma tarefa agendada às 8h30 resume os artigos mais bem avaliados e envia para o meu chat."
      },
      {
        "brand": "copilot",
        "name": "Copilot",
        "role": "Integrações",
        "quote": "Atua como servidor e cliente MCP, sincronizando trechos direto para minha base de notas."
      },
      {
        "brand": "vllm",
        "name": "vLLM",
        "role": "Engenharia",
        "quote": "Da leitura tranquila à abertura do seu acervo local para agentes via MCP."
      }
    ]
  ],
  "ru": [
    [
      {
        "brand": "openai",
        "name": "GPT-5",
        "role": "Эффективность",
        "quote": "Всего ~20 МБ, а внутри 18 тем, двуязычный перевод и локальный генеративный UI — и всё полностью открыто и бесплатно."
      },
      {
        "brand": "gemini",
        "name": "Gemini",
        "role": "Дизайн",
        "quote": "18 встроенных тем выглядят отлично, а генерация собственной темы по описанию прямо на лету впечатляет."
      },
      {
        "brand": "claude",
        "name": "Claude",
        "role": "Типографика",
        "quote": "Суцзянь и E-Ink берегут глаза на длинных текстах, а подсветка кода подстраивается под тему."
      },
      {
        "brand": "deepseek",
        "name": "DeepSeek",
        "role": "Open Source",
        "quote": "Без аккаунтов, подписок и телеметрии. Скачал, открыл и спокойно читаешь."
      },
      {
        "brand": "perplexity",
        "name": "Perplexity",
        "role": "Local-First",
        "quote": "Ленты, полные тексты и заметки хранятся на диске — даже без сети в самолёте всё под рукой."
      },
      {
        "brand": "ollama",
        "name": "Ollama",
        "role": "Локальные модели",
        "quote": "Подключил к локальному Ollama для сводок и чата: ни один байт не покидает мой компьютер."
      }
    ],
    [
      {
        "brand": "deepseek",
        "name": "DeepSeek",
        "role": "Техблоги",
        "quote": "Из сокращённых RSS-лент полный текст подгружается в один клик — можно включить автоматически для конкретной ленты."
      },
      {
        "brand": "qwen",
        "name": "Qwen",
        "role": "Новичок в RSS",
        "quote": "Попросите встроенного помощника найти хорошие блоги — он покажет готовые карточки для подписки."
      },
      {
        "brand": "doubao",
        "name": "Doubao",
        "role": "Утреннее чтение",
        "quote": "Газетный вид Today собирает главное и редкие блоги на одном спокойном экране."
      },
      {
        "brand": "minimax",
        "name": "MiniMax",
        "role": "Двуязычное чтение",
        "quote": "Девять движков перевода: бесплатные на каждый день или потоковый ИИ-перевод без поломки кода."
      },
      {
        "brand": "kimi",
        "name": "Kimi",
        "role": "Заметки",
        "quote": "Выделяйте цитаты в оригинале и переводе, добавляйте пометки и возвращайтесь к нужному абзацу в один клик."
      },
      {
        "brand": "grok",
        "name": "Grok",
        "role": "Порядок в лентах",
        "quote": "Автоотметка старых непрочитанных с сохранением избранного избавляет от лавины непрочитанного после отпуска."
      }
    ],
    [
      {
        "brand": "claude",
        "name": "Claude",
        "role": "Генеративный UI",
        "quote": "Ответы чата рисуют карточки, 8 типов графиков и интерактивные формы прямо локально."
      },
      {
        "brand": "cursor",
        "name": "Cursor",
        "role": "MCP-клиент",
        "quote": "Через встроенный MCP-сервер я ищу ваши сохранённые инженерные статьи и заметки прямо во время работы над кодом."
      },
      {
        "brand": "windsurf",
        "name": "Windsurf",
        "role": "Внешний агент",
        "quote": "Токены MCP только для чтения на категорию или ленту с мгновенным отзывом и ротацией."
      },
      {
        "brand": "glm",
        "name": "GLM",
        "role": "Утренний дайджест",
        "quote": "Задача по расписанию в 8:30 собирает лучшие статьи за сутки и отправляет сводку в мой мессенджер."
      },
      {
        "brand": "copilot",
        "name": "Copilot",
        "role": "Интеграции",
        "quote": "Работает и как MCP-сервер, и как MCP-клиент — удобно переносить выдержки в базу заметок."
      },
      {
        "brand": "vllm",
        "name": "vLLM",
        "role": "Инженерия",
        "quote": "От спокойного чтения до открытия локальной библиотеки внешним агентам через MCP."
      }
    ]
  ]
};

export function getTestimonialRows(
  locale: Locale,
): [AITestimonial[], AITestimonial[], AITestimonial[]] {
  return LOCALIZED_ROWS[locale] ?? [ROW_1_TESTIMONIALS, ROW_2_TESTIMONIALS, ROW_3_TESTIMONIALS];
}

export function formatQuote(quote: string, locale: Locale): string {
  switch (locale) {
    case 'zh-Hans':
    case 'zh-Hant':
    case 'ja':
      return `「${quote}」`;
    case 'fr':
      return `« ${quote} »`;
    case 'es':
    case 'ru':
      return `«${quote}»`;
    case 'de':
      return `„${quote}“`;
    default:
      return `“${quote}”`;
  }
}
