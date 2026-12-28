import type { Locale } from '@/lib/i18n';

const THEMES_I18N: Record<string, Record<Locale, [string, string]>> = {
  "default": {
    "zh-Hans": [
      "默认",
      "折栈原生极简界面与三端系统材质，克制通透。"
    ],
    "zh-Hant": [
      "預設",
      "折棧原生極簡介面與三端系統材質，克制通透。"
    ],
    "en": [
      "Default",
      "Fealdhord’s minimal native interface with calm, translucent system materials."
    ],
    "ja": [
      "デフォルト",
      "抑制された透明感のある、Fealdhord 純正ミニマル UI とネイティブ質感。"
    ],
    "ko": [
      "기본",
      "절제되고 투명한 Fealdhord 기본 미니멀 인터페이스와 시스템 재질."
    ],
    "es": [
      "Predeterminado",
      "Interfaz minimalista nativa de Fealdhord con materiales translúcidos y sobrios."
    ],
    "fr": [
      "Par défaut",
      "Interface minimaliste native de Fealdhord aux matériaux système sobres et translucides."
    ],
    "de": [
      "Standard",
      "Minimalistische native Fealdhord-Oberfläche mit ruhigen Systemmaterialien."
    ],
    "pt": [
      "Padrão",
      "Interface minimalista nativa do Fealdhord com materiais de sistema sutis e translúcidos."
    ],
    "ru": [
      "По умолчанию",
      "Минималистичный нативный интерфейс Fealdhord со сдержанными системными материалами."
    ]
  },
  "builtin:sujian": {
    "zh-Hans": [
      "素笺",
      "东方宣纸花笺手记：淡雅宣纸落叶水印、居中白纸浮页、朱砂微线与首字下沉。"
    ],
    "zh-Hant": [
      "素箋",
      "東方宣紙花箋手記：淡雅宣紙落葉浮水印、置中白紙浮頁、硃砂微線與首字下沉。"
    ],
    "en": [
      "Sujian",
      "East Asian stationery on xuan paper: subtle watermark, floating white page, vermilion hairlines, and drop caps."
    ],
    "ja": [
      "素箋",
      "東洋の宣紙レターペーパー風：淡い透かし、中央の白い浮遊ページ、朱の細線とドロップキャップ。"
    ],
    "ko": [
      "소전",
      "동양 선지 편지지 감성: 은은한 워터마크, 중앙 흰 종이 페이지, 주홍 세선과 첫 글자 장식."
    ],
    "es": [
      "Sujian",
      "Papel de cartas oriental sobre papel xuan: marca de agua sutil, hoja blanca flotante, líneas bermellón y capitulares."
    ],
    "fr": [
      "Sujian",
      "Papier à lettres oriental sur papier xuan : filigrane discret, page blanche flottante, filets vermillon et lettrines."
    ],
    "de": [
      "Sujian",
      "Ostasiatisches Briefpapier auf Xuan-Papier: dezentes Wasserzeichen, weiße Seite, Zinnoberlinien und Initialen."
    ],
    "pt": [
      "Sujian",
      "Papel de carta oriental em papel xuan: marca d’água suave, folha branca flutuante, linhas vermelhas e capitulares."
    ],
    "ru": [
      "Суцзянь",
      "Восточная бумага сюань: лёгкий водяной знак, белая страница, киноварные линии и буквицы."
    ]
  },
  "builtin:neumorphism": {
    "zh-Hans": [
      "新拟态",
      "柔和同色浮雕美学：控件从表面自然凸起，配备细腻双侧高光阴影与内凹按压反馈。"
    ],
    "zh-Hant": [
      "新擬態",
      "柔和同色浮雕美學：控制項從表面自然凸起，配備細膩雙側高光陰影與內凹按壓回饋。"
    ],
    "en": [
      "Neumorphism",
      "Soft monochromatic relief: controls extrude smoothly with dual highlights and recessed press feedback."
    ],
    "ja": [
      "ニューモーフィズム",
      "柔らかな単色レリーフ美学：表面から自然に浮かぶコントロールと繊細な凹凸フィードバック。"
    ],
    "ko": [
      "뉴모피즘",
      "부드러운 단색 부조 미학: 표면에서 자연스럽게 솟아오른 컨트롤과 오목한 클릭 피드백."
    ],
    "es": [
      "Neomorfismo",
      "Relieve monocromático suave: controles que emergen de la superficie con luces y sombras sutiles."
    ],
    "fr": [
      "Neumorphisme",
      "Relief monochrome doux : contrôles en saillie naturelle avec doubles ombres et retour enfoncé."
    ],
    "de": [
      "Neumorphismus",
      "Sanftes monochromes Relief: Bedienelemente heben sich weich ab mit feinem Druck-Feedback."
    ],
    "pt": [
      "Neumorfismo",
      "Relevo monocromático suave: controles que se elevam da superfície com sombras duplas delicadas."
    ],
    "ru": [
      "Неоморфизм",
      "Мягкий монохромный рельеф: элементы плавно выступают над поверхностью с тактильным откликом."
    ]
  },
  "builtin:claymorphism": {
    "zh-Hans": [
      "粘土拟态",
      "蓬松 3D 粘土小玩具质感：大圆角糖果色块、饱满内外双层阴影与可按压立体手感。"
    ],
    "zh-Hant": [
      "黏土擬態",
      "蓬鬆 3D 黏土小玩具質感：大圓角糖果色塊、飽滿內外雙層陰影與可按壓立體手感。"
    ],
    "en": [
      "Claymorphism",
      "Plump 3D clay-toy feel: generous rounded corners, pastel blocks, dual inner/outer shadows, and tactile depth."
    ],
    "ja": [
      "クレイモーフィズム",
      "ふっくらした 3D 粘土トイ質感：大きな角丸、パステルカラー、豊かな内外シャドウ。"
    ],
    "ko": [
      "클레이모피즘",
      "폭신한 3D 클레이 질감: 둥근 파스텔 블록, 입체 이중 그림자와 말랑한 눌림 감각."
    ],
    "es": [
      "Claymorfismo",
      "Textura 3D de arcilla esponjosa: esquinas muy redondeadas, tonos pastel y sombras dobles con volumen."
    ],
    "fr": [
      "Claymorphisme",
      "Texture d’argile 3D moelleuse : grands arrondis pastel, ombres internes/externes et relief tactile."
    ],
    "de": [
      "Claymorphismus",
      "Weiche 3D-Knet-Optik: große Radien, Pastelltöne, doppelte Schatten und plastisches Druckgefühl."
    ],
    "pt": [
      "Claymorfismo",
      "Textura 3D de argila macia: cantos bem arredondados, blocos pastel e sombras duplas táteis."
    ],
    "ru": [
      "Клейморфизм",
      "Объёмная 3D-глина: мягкие скругления, пастельные блоки, двойные тени и тактильный объём."
    ]
  },
  "builtin:brutalist": {
    "zh-Hans": [
      "新粗野主义",
      "直白高冲击波普设计：2px 纯黑粗描边、实体硬阴影、蜜桃/青柠/薰衣草高饱和撞色与胶囊按键。"
    ],
    "zh-Hant": [
      "新粗野主義",
      "直白高衝擊普普設計：2px 純黑粗描邊、實體硬陰影、蜜桃/青檸/薰衣草高飽和撞色與膠囊按鍵。"
    ],
    "en": [
      "Neobrutalism",
      "Bold high-impact pop style: 2px solid black borders, hard offset shadows, peach/lime/lavender accents, and pill buttons."
    ],
    "ja": [
      "ネオブルータリズム",
      "力強いポップデザイン：2px の黒枠、硬質な影、ピーチ／ライム／ラベンダーの鮮やかな配色。"
    ],
    "ko": [
      "네오브루탈리즘",
      "강렬한 팝 디자인: 2px 검은 외곽선, 선명한 하드 그림자, 피치·라임·라벤더 대비색과 캡슐 버튼."
    ],
    "es": [
      "Neobrutalismo",
      "Pop directo y contundente: bordes negros de 2 px, sombras duras, acentos melocotón/lima/lavanda y botones píldora."
    ],
    "fr": [
      "Néobrutalisme",
      "Pop franc et percutant : bordures noires 2 px, ombres franches, teintes pêche/citron/lavande et boutons pilules."
    ],
    "de": [
      "Neobrutalismus",
      "Plakativer Pop-Stil: 2px schwarze Konturen, harte Schatten, Pfirsich/Limette/Lavendel und Pillen-Buttons."
    ],
    "pt": [
      "Neobrutalismo",
      "Pop direto e vibrante: bordas pretas de 2px, sombras duras, tons pêssego/lima/lavanda e botões pílula."
    ],
    "ru": [
      "Необрутализм",
      "Яркий поп-стиль: чёрные контуры 2px, жёсткие тени, сочные акценты и кнопки-капсулы."
    ]
  },
  "builtin:sketch": {
    "zh-Hans": [
      "手绘风格",
      "笔记本草图与铅笔手绘：方格纸底纹、不规则手绘边框、铅笔排线阴影与手写书卷气。"
    ],
    "zh-Hant": [
      "手繪風格",
      "筆記本草圖與鉛筆手繪：方格紙底紋、不規則手繪邊框、鉛筆排線陰影與手寫書卷氣。"
    ],
    "en": [
      "Sketchbook",
      "Notebook pencil sketch: graph-paper texture, hand-drawn borders, crosshatched shadows, and literary charm."
    ],
    "ja": [
      "スケッチ",
      "ノートブックの鉛筆スケッチ：方眼紙の下地、手描き風の枠線、ハッチングの影。"
    ],
    "ko": [
      "스케치",
      "노트 연필 스케치: 모눈종이 질감, 손그림 테두리, 연필 빗금 그림자와 손글씨 감성."
    ],
    "es": [
      "Boceto",
      "Cuaderno a lápiz: fondo cuadriculado, bordes dibujados a mano, sombreado rayado y aire literario."
    ],
    "fr": [
      "Carnet croquis",
      "Croquis au crayon : papier quadrillé, bordures dessinées à main levée et hachures."
    ],
    "de": [
      "Skizzenbuch",
      "Bleistiftskizze im Notizbuch: Karopapier, handgezeichnete Rahmen und schraffierte Schatten."
    ],
    "pt": [
      "Esboço",
      "Caderno a lápis: papel quadriculado, bordas desenhadas à mão, sombras hachuradas e ar literário."
    ],
    "ru": [
      "Скетчбук",
      "Карандашный блокнот: бумага в клетку, рукописные рамки и штриховые тени."
    ]
  },
  "builtin:tactile": {
    "zh-Hans": [
      "工业设计",
      "精密电子设备与 Teenage Engineering 硬件美学：磨砂水泥铝面板、立体键帽按键、机械滑轨与橙色状态灯。"
    ],
    "zh-Hant": [
      "工業設計",
      "精密電子裝置與 Teenage Engineering 硬體美學：霧面鋁面板、立體鍵帽按鍵、機械滑軌與橘色狀態燈。"
    ],
    "en": [
      "Industrial",
      "Precision hardware inspired by Teenage Engineering: matte anodized panels, sculpted keycaps, mechanical sliders, and orange LEDs."
    ],
    "ja": [
      "インダストリアル",
      "精密機器と Teenage Engineering 着想のハードウェア美学：マットなアルミ質感、立体キーキャップ、オレンジ LED。"
    ],
    "ko": [
      "인더스트리얼",
      "정밀 하드웨어와 Teenage Engineering 미학: 무광 알루미늄 패널, 입체 키캡, 기계식 슬라이더와 주황 LED."
    ],
    "es": [
      "Industrial",
      "Hardware de precisión inspirado en Teenage Engineering: paneles mate, teclas esculpidas y LED naranja."
    ],
    "fr": [
      "Industriel",
      "Matériel de précision inspiré de Teenage Engineering : panneaux mats, touches sculptées et voyants orange."
    ],
    "de": [
      "Industriedesign",
      "Präzisions-Hardware im Stil von Teenage Engineering: matte Paneele, Tastenkappen, Schieberegler und orange LEDs."
    ],
    "pt": [
      "Industrial",
      "Hardware de precisão inspirado na Teenage Engineering: painéis foscos, teclas esculpidas e LEDs laranja."
    ],
    "ru": [
      "Индастриал",
      "Точная электроника в духе Teenage Engineering: матовый алюминий, клавиши, ползунки и оранжевые индикаторы."
    ]
  },
  "builtin:swiss": {
    "zh-Hans": [
      "瑞士主义",
      "严格国际主义网格与极致黑白排版：零圆角、锐利黑线、斜线装饰与强烈无衬线字号反差。"
    ],
    "zh-Hant": [
      "瑞士主義",
      "嚴格國際主義網格與極致黑白排版：零圓角、銳利黑線、斜線裝飾與強烈無襯線字號反差。"
    ],
    "en": [
      "Swiss Grid",
      "Strict International Typographic Style: zero radius, crisp black rules, diagonal accents, and bold sans-serif contrast."
    ],
    "ja": [
      "スイスグリッド",
      "厳格な国際タイポグラフィ様式：角丸ゼロ、鋭い黒線、斜線アクセント、大胆なサンセリフ対比。"
    ],
    "ko": [
      "스위스 그리드",
      "엄격한 국제 타이포그래피 양식: 직각 모서리, 선명한 검은 선, 사선 장식과 강렬한 산세리프 대비."
    ],
    "es": [
      "Estilo suizo",
      "Retícula tipográfica internacional: esquinas rectas, líneas negras nítidas y fuerte contraste sans-serif."
    ],
    "fr": [
      "Style suisse",
      "Grille typographique internationale : angles droits, filets noirs nets et fort contraste sans-serif."
    ],
    "de": [
      "Schweizer Stil",
      "Strenges internationales Raster: null Radius, scharfe schwarze Linien und starke Sans-Serif-Kontraste."
    ],
    "pt": [
      "Estilo suíço",
      "Grade tipográfica internacional: cantos retos, linhas pretas nítidas e forte contraste sem serifa."
    ],
    "ru": [
      "Швейцарский стиль",
      "Строгая модульная сетка: нулевые радиусы, чёткие чёрные линии и контрастная гротескная типографика."
    ]
  },
  "builtin:eink": {
    "zh-Hans": [
      "电子墨水",
      "纯粹 E-Ink 电子纸体验：纸白底、纯黑字、全局灰阶图标、零阴影零渐变，极度专注护眼。"
    ],
    "zh-Hant": [
      "電子墨水",
      "純粹 E-Ink 電子紙體驗：紙白底、純黑字、全域灰階圖示、零陰影零漸層，極度專注護眼。"
    ],
    "en": [
      "E-Ink",
      "Pure electronic paper: paper-white canvas, crisp black ink, grayscale icons, zero shadows or gradients."
    ],
    "ja": [
      "電子ペーパー",
      "純粋な E-Ink 体験：紙白の背景、くっきりした黒文字、グレースケールアイコン、影・グラデーションなし。"
    ],
    "ko": [
      "전자잉크",
      "순수 E-Ink 전자종이 경험: 종이 흰 배경, 선명한 검은 글씨, 회색조 아이콘, 그림자·그라데이션 없음."
    ],
    "es": [
      "Tinta electrónica",
      "Papel electrónico puro: fondo blanco papel, tinta negra, iconos en escala de grises y cero sombras."
    ],
    "fr": [
      "Encre électronique",
      "Papier électronique pur : fond blanc papier, encre noire, icônes en niveaux de gris, sans ombres ni dégradés."
    ],
    "de": [
      "E-Ink",
      "Pures E-Paper-Gefühl: papierweißer Grund, tiefschwarze Schrift, Graustufen-Icons, ohne Schatten."
    ],
    "pt": [
      "Tinta eletrônica",
      "Papel eletrônico puro: fundo branco papel, texto preto nítido, ícones em tons de cinza e zero sombras."
    ],
    "ru": [
      "Электронные чернила",
      "Чистый E-Ink: бумажный фон, контрастный чёрный текст, монохромные иконки, без теней и градиентов."
    ]
  },
  "builtin:editorial": {
    "zh-Hans": [
      "刊物",
      "瑞士印刷网格与杂志社论排版：利落直角、细线分栏、衬线刊头与朱砂印记。"
    ],
    "zh-Hant": [
      "刊物",
      "瑞士印刷網格與雜誌社論排版：俐落直角、細線分欄、襯線刊頭與硃砂印記。"
    ],
    "en": [
      "Editorial",
      "Print-magazine typography: crisp square corners, hairline columns, serif mastheads, and vermilion accents."
    ],
    "ja": [
      "エディトリアル",
      "印刷雑誌のような組版：端正な直角、細線の段組み、セリフ見出しと朱のアクセント。"
    ],
    "ko": [
      "에디토리얼",
      "인쇄 잡지 편집 디자인: 깔끔한 직각, 가는 구분선, 세리프 제호와 주홍 포인트."
    ],
    "es": [
      "Editorial",
      "Maquetación de revista impresa: esquinas rectas, columnas con filetes finos, titulares serif y acentos bermellón."
    ],
    "fr": [
      "Éditorial",
      "Mise en page de revue imprimée : angles nets, colonnes à filets fins, titres serif et touches vermillon."
    ],
    "de": [
      "Editorial",
      "Gedruckte Magazin-Typografie: klare Kanten, feine Spaltenlinien, Serif-Kopfzeilen und Zinnoberakzente."
    ],
    "pt": [
      "Editorial",
      "Diagramação de revista impressa: cantos retos, colunas com linhas finas, títulos serifados e toques vermelhos."
    ],
    "ru": [
      "Журнал",
      "Журнальная вёрстка: чёткие углы, тонкие разделители колонок, антиквенные заголовки и киноварные акценты."
    ]
  },
  "builtin:porcelain": {
    "zh-Hans": [
      "瓷韵",
      "精工骨瓷微雕质感：1px 顶部高光描边、双层微距柔影与温润青瓷色阶。"
    ],
    "zh-Hant": [
      "瓷韻",
      "精工骨瓷微雕質感：1px 頂部高光描邊、雙層微距柔影與溫潤青瓷色階。"
    ],
    "en": [
      "Porcelain",
      "Fine celadon porcelain finish: 1px top specular highlights, micro-layered soft shadows, and calm glaze tones."
    ],
    "ja": [
      "青磁",
      "繊細な磁器の質感：1px の上面ハイライト、微細な二層シャドウ、穏やかな青磁トーン。"
    ],
    "ko": [
      "청자",
      "정교한 도자기 질감: 1px 상단 하이라이트, 이중 미세 그림자와 온화한 청자 색감."
    ],
    "es": [
      "Porcelana",
      "Acabado de porcelana celadón: brillo superior de 1 px, sombras suaves en doble capa y tonos serenos."
    ],
    "fr": [
      "Porcelaine",
      "Finition porcelaine céladon : reflet supérieur 1 px, ombres douces à double couche et teintes apaisantes."
    ],
    "de": [
      "Porzellan",
      "Feine Seladon-Porzellanoptik: 1px Glanzkante oben, zweischichtige weiche Schatten und ruhige Glasuren."
    ],
    "pt": [
      "Porcelana",
      "Acabamento de porcelana celadon: brilho superior de 1px, sombras suaves em camada dupla e tons serenos."
    ],
    "ru": [
      "Фарфор",
      "Тонкий селадоновый фарфор: верхний блик 1px, мягкие двухслойные тени и спокойные глазурные тона."
    ]
  },
  "builtin:paper-craft": {
    "zh-Hans": [
      "纸境",
      "棉质再生纸与物理叠层工艺：离线纸张肌理、书脊装订侧栏与裁切卡纸叠影。"
    ],
    "zh-Hant": [
      "紙境",
      "棉質再生紙與實體疊層工藝：離線紙張肌理、書脊裝訂側欄與裁切卡紙疊影。"
    ],
    "en": [
      "Paper Craft",
      "Recycled cotton paper & physical layers: tactile paper grain, book-spine sidebar, and cut-card elevation."
    ],
    "ja": [
      "ペーパークラフト",
      "再生コットン紙と物理レイヤー：紙の質感、背表紙風のサイドバー、切り紙の重なり。"
    ],
    "ko": [
      "페이퍼 크래프트",
      "재생 면지와 물리적 레이어: 종이 질감, 책등 스타일 사이드바, 겹쳐진 카드 그림자."
    ],
    "es": [
      "Papel artesanal",
      "Papel de algodón reciclado y capas físicas: textura de papel, barra lateral tipo lomo y tarjetas recortadas."
    ],
    "fr": [
      "Papier d’art",
      "Papier coton recyclé et couches physiques : grain tactile, barre latérale façon dos relié et cartes superposées."
    ],
    "de": [
      "Papierkunst",
      "Recyceltes Baumwollpapier mit physischen Ebenen: Papierstruktur, Buchrücken-Seitenleiste und Karten-Schichten."
    ],
    "pt": [
      "Papel artesanal",
      "Papel de algodão reciclado e camadas físicas: textura tátil, barra lateral de lombada e cartões sobrepostos."
    ],
    "ru": [
      "Бумажное ремесло",
      "Хлопковая бумага и физические слои: фактура бумаги, боковая панель-корешок и многослойные карточки."
    ]
  },
  "builtin:fresh-breeze": {
    "zh-Hans": [
      "晴岚",
      "日系空气感小清新：海盐薄荷白与晴空蓝绿，圆润轻盈的低焦虑阅读界面。"
    ],
    "zh-Hant": [
      "晴嵐",
      "日系空氣感小清新：海鹽薄荷白與晴空藍綠，圓潤輕盈的低焦慮閱讀介面。"
    ],
    "en": [
      "Fresh Breeze",
      "Airy Japanese minimalism: sea-salt mint white and clear sky teal for a light, low-anxiety reading space."
    ],
    "ja": [
      "晴嵐",
      "透明感のある爽やかな配色：シーソルトミントと晴れ渡る青緑の、軽やかで心地よい読書空間。"
    ],
    "ko": [
      "청람",
      "산뜻한 에어리 미니멀리즘: 씨솔트 민트 화이트와 맑은 청록빛의 편안한 읽기 공간."
    ],
    "es": [
      "Brisa clara",
      "Minimalismo aéreo japonés: blanco menta salina y azul cielo verdoso para leer sin fatiga."
    ],
    "fr": [
      "Brise claire",
      "Minimalisme aérien japonais : blanc menthe et bleu-vert limpide pour une lecture apaisée."
    ],
    "de": [
      "Frische Brise",
      "Luftiger japanischer Minimalismus: Meersalz-Mintweiß und klares Himmelstürkis für entspanntes Lesen."
    ],
    "pt": [
      "Brisa fresca",
      "Minimalismo aéreo japonês: branco menta e azul-esverdeado claro para leitura leve e tranquila."
    ],
    "ru": [
      "Свежий бриз",
      "Воздушный японский минимализм: мятно-белый и небесно-бирюзовый для лёгкого, спокойного чтения."
    ]
  },
  "builtin:bauhaus": {
    "zh-Hans": [
      "包豪斯",
      "包豪斯现代主义构成：克制暖白底面与红黄蓝原色点线面，干脆几何网格秩序。"
    ],
    "zh-Hant": [
      "包浩斯",
      "包浩斯現代主義構成：克制暖白底面與紅黃藍原色點線面，乾脆幾何網格秩序。"
    ],
    "en": [
      "Bauhaus",
      "Modernist composition: warm-white canvas with red, yellow, and blue primary accents in crisp geometric order."
    ],
    "ja": [
      "バウハウス",
      "モダニズム構成：落ち着いた温白の下地に赤・黄・青の原色と明快な幾何学グリッド。"
    ],
    "ko": [
      "바우하우스",
      "모더니즘 조형 구성: 차분한 웜화이트 바탕에 빨강·노랑·파랑 원색과 명쾌한 기하학 그리드."
    ],
    "es": [
      "Bauhaus",
      "Composición modernista: lienzo blanco cálido con acentos primarios rojo, amarillo y azul en orden geométrico."
    ],
    "fr": [
      "Bauhaus",
      "Composition moderniste : fond blanc chaud ponctué de rouge, jaune et bleu primaires dans une grille géométrique."
    ],
    "de": [
      "Bauhaus",
      "Modernistische Komposition: warmweißer Grund mit Rot, Gelb und Blau in klarer geometrischer Ordnung."
    ],
    "pt": [
      "Bauhaus",
      "Composição modernista: fundo branco quente com acentos primários vermelho, amarelo e azul em grade geométrica."
    ],
    "ru": [
      "Баухаус",
      "Модернистская композиция: тёпло-белый фон с основными цветами (красный, жёлтый, синий) и геометрической сеткой."
    ]
  },
  "builtin:retro-os": {
    "zh-Hans": [
      "复古风",
      "90 年代经典图形工作站美学：灰阶面板、立体 3D 凹凸斜角、海军蓝渐变顶栏与机械按压反馈。"
    ],
    "zh-Hant": [
      "復古風",
      "90 年代經典圖形工作站美學：灰階面板、立體 3D 凹凸斜角、海軍藍漸層頂欄與機械按壓回饋。"
    ],
    "en": [
      "Retro OS",
      "Classic ’90s desktop workstation: neutral gray chrome, beveled 3D borders, navy title bars, and crisp click feedback."
    ],
    "ja": [
      "レトロ OS",
      "90 年代クラシックデスクトップ美学：グレーパネル、3D ベベル枠、ネイビーのタイトルバー。"
    ],
    "ko": [
      "레트로 OS",
      "90년대 클래식 워크스테이션 감성: 회색 패널, 3D 입체 베벨, 네이비 타이틀바와 기계식 클릭감."
    ],
    "es": [
      "Retro OS",
      "Estación gráfica clásica de los 90: paneles grises, biseles 3D, barra azul marino y pulsación mecánica."
    ],
    "fr": [
      "Rétro OS",
      "Station de travail classique des années 90 : panneaux gris, biseaux 3D, barre bleu marine et clic franc."
    ],
    "de": [
      "Retro OS",
      "Klassische 90er-Workstation: graue Flächen, 3D-Fasen, marineblaue Titelleiste und mechanisches Klickgefühl."
    ],
    "pt": [
      "Retro OS",
      "Estação clássica dos anos 90: painéis cinza, bordas 3D chanfradas, barra azul-marinho e clique firme."
    ],
    "ru": [
      "Ретро ОС",
      "Классическая рабочая станция 90-х: серые панели, объёмные фаски, тёмно-синий заголовок и чёткий отклик."
    ]
  },
  "builtin:millennium-blue": {
    "zh-Hans": [
      "千禧蓝",
      "千禧年初的明朗蓝调桌面风格：蓝紫渐变侧栏卡片、暖米黄工具条、绿宝石主按键与金橙悬停微光。"
    ],
    "zh-Hant": [
      "千禧藍",
      "千禧年初的明朗藍調桌面風格：藍紫漸層側欄卡片、暖米黃工具列、綠寶石主按鍵與金橙懸停微光。"
    ],
    "en": [
      "Millennium Blue",
      "Early-2000s bright blue desktop: periwinkle gradient panels, warm cream toolbars, emerald primary buttons, and amber hover glow."
    ],
    "ja": [
      "ミレニアムブルー",
      "2000 年代初頭の明るいブルーデスクトップ：青紫グラデーション、暖かなクリーム色ツールバー、エメラルドボタン。"
    ],
    "ko": [
      "밀레니엄 블루",
      "2000년대 초반의 화사한 블루 데스크톱: 청보라 그라데이션, 따뜻한 크림 툴바, 에메랄드 버튼과 호박빛 호버."
    ],
    "es": [
      "Azul Milenio",
      "Escritorio azul luminoso de los 2000: degradados azul-violeta, barras crema cálido y botones esmeralda."
    ],
    "fr": [
      "Bleu Millénaire",
      "Bureau bleu lumineux des années 2000 : dégradés bleu-violet, barres crème chaude et boutons émeraude."
    ],
    "de": [
      "Millennium-Blau",
      "Heller 2000er-Desktop in Blau: blauviolette Verläufe, warme Creme-Leisten und smaragdgrüne Primärtasten."
    ],
    "pt": [
      "Azul Milênio",
      "Desktop azul vibrante dos anos 2000: gradientes azul-violeta, barras creme quente e botões esmeralda."
    ],
    "ru": [
      "Миллениум-синий",
      "Яркий синий рабочий стол начала 2000-х: градиентные панели, кремовые тулбары и изумрудные кнопки."
    ]
  },
  "builtin:aero-glass": {
    "zh-Hans": [
      "Aero",
      "通透的天光毛玻璃美学：斜纹高光玻璃顶栏、双段镜面反射按钮、天蓝外光晕与液态翠绿进度条。"
    ],
    "zh-Hant": [
      "Aero",
      "通透的天光毛玻璃美學：斜紋高光玻璃頂欄、雙段鏡面反射按鈕、天藍外光暈與液態翠綠進度列。"
    ],
    "en": [
      "Aero Glass",
      "Luminous frosted glass: diagonal glossy title bars, split-specular buttons, sky-blue glow, and liquid emerald bars."
    ],
    "ja": [
      "Aero グラス",
      "透き通るフロストガラス美学：斜めハイライトのガラスバー、光沢ボタン、空色の外光彩。"
    ],
    "ko": [
      "Aero 글래스",
      "투명한 반투명 유리 미학: 사선 광택 유리 상단바, 입체 반사 버튼, 하늘빛 글로우와 에메랄드 진행바."
    ],
    "es": [
      "Aero Glass",
      "Vidrio esmerilado luminoso: barra brillante diagonal, botones especulares, halo azul cielo y barra esmeralda."
    ],
    "fr": [
      "Aero Glass",
      "Verre dépoli lumineux : barre brillante diagonale, boutons miroir, halo bleu ciel et barre émeraude liquide."
    ],
    "de": [
      "Aero Glass",
      "Leuchtendes Milchglas: diagonale Glanzleiste, gespiegelte Buttons, himmelblauer Schein und smaragdgrüne Balken."
    ],
    "pt": [
      "Aero Glass",
      "Vidro fosco luminoso: barra brilhante diagonal, botões espelhados, brilho azul-celeste e barra esmeralda."
    ],
    "ru": [
      "Aero Glass",
      "Светлое матовое стекло: глянцевая верхняя панель, зеркальные кнопки, небесное свечение и изумрудные полосы."
    ]
  },
  "builtin:terminal": {
    "zh-Hans": [
      "终端",
      "极客 CLI 与工程仪表盘：全等宽排版、虚线分栏、LED 状态灯与磷光焦点边框。"
    ],
    "zh-Hant": [
      "終端機",
      "極客 CLI 與工程儀表板：全等寬排版、虛線分欄、LED 狀態燈與磷光焦點邊框。"
    ],
    "en": [
      "Terminal",
      "Engineering CLI dashboard: full monospace typography, dashed dividers, status LEDs, and phosphor focus borders."
    ],
    "ja": [
      "ターミナル",
      "エンジニア向け CLI ダッシュボード：等幅フォント、破線区切り、LED インジケーター、蛍光フォーカス枠。"
    ],
    "ko": [
      "터미널",
      "엔지니어링 CLI 대시보드: 고정폭 타이포그래피, 점선 구분선, LED 상태등과 형광 포커스 테두리."
    ],
    "es": [
      "Terminal",
      "Panel CLI de ingeniería: tipografía monoespaciada, divisores discontinuos, LEDs de estado y foco fosforescente."
    ],
    "fr": [
      "Terminal",
      "Tableau de bord CLI : typographie à chasse fixe, séparateurs pointillés, voyants LED et bordure phosphorescente."
    ],
    "de": [
      "Terminal",
      "Engineering-CLI-Dashboard: Monospace-Typografie, gestrichelte Trenner, Status-LEDs und Phosphor-Fokusrahmen."
    ],
    "pt": [
      "Terminal",
      "Painel CLI de engenharia: tipografia monoespaçada, divisores tracejados, LEDs de status e foco fosforescente."
    ],
    "ru": [
      "Терминал",
      "Инженерный CLI-интерфейс: моноширинный шрифт, пунктирные разделители, светодиоды и фосфорная подсветка фокуса."
    ]
  }
};

export function localizeTheme<T extends { id: string; name: string; description: string }>(
  theme: T,
  locale: Locale,
): T {
  const entry = THEMES_I18N[theme.id]?.[locale];
  if (!entry) return theme;
  return { ...theme, name: entry[0], description: entry[1] };
}
