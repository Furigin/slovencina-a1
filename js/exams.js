// =====================================================================
//  ТЕСТЫ С КУРСА (как настоящая контрольная на курсах).
//  Виды заданий:
//    tf     — правда / неправда (P / N) по тексту
//    choice — выбор из вариантов (a — номер правильного, с 0)
//    fill   — вписать пропуски; несколько пропусков в строке — через | в ответе
//    answer — ответ своими словами: засчитывается, если есть все ключевые слова
//             (keys: каждое — строка, варианты через «/», можно начало слова)
//    match  — подобрать к слову форму из общего списка
//  pts — сколько баллов за пункт (по умолчанию 1).
// =====================================================================
const L = (ru, en) => ({ ru, en });

export const EXAMS = [
  {
    id: "1",
    title: L("Тест курса · вариант 1", "Course test · variant 1"),
    sk: "Slovenčina – test, variant 1",
    level: "A1",
    pass: 0.95, // на курсе тест считается сданным от 95 %
    sections: [
      {
        kind: "tf", sk: "Čítanie s porozumením",
        hint: L("Прочитай текст. Правда (P) или неправда (N)?", "Read the text. True (P) or false (N)?"),
        example: "Musíme kúpiť ryby. → N",
        text: [
          "Ja som Tomáš. Ja a brat Martin chceme ísť na trh. Sestra Eva nepôjde s nami, lebo musí písať domácu úlohu. Musíme kúpiť chlieb, syr, paradajky a mlieko. Martin chce aj nový batoh. Ja nerád chodím do obchodov, ale mám rád trh. Mama má rada čaj a čokoládu, ale nemá rada kávu. Eva má rada čokoládu aj banány.",
          "Obliekame sa a ideme von.",
        ],
        dialog: [
          ["Martin", "Nemám peňaženku. Nebudem môcť platiť. Musím sa po ňu vrátiť."],
          ["Tomáš", "A ja som si zabudol mobil."],
          ["Martin", "Sadni si a čakaj! Idem po peňaženku a po mobil. O chvíľu som tu."],
        ],
        items: [
          { q: "Dvaja bratia idú na trh.", a: "P" },
          { q: "Eva nepôjde na trh, lebo nerada nakupuje.", a: "N" },
          { q: "Mama má rada čaj.", a: "P" },
          { q: "Mama má rada čokoládu a kávu.", a: "N" },
          { q: "Potrebujú aj nový batoh.", a: "N" },
          { q: "Martin nemá peňaženku.", a: "P" },
          { q: "Tomáš sa vráti po peňaženku a mobil.", a: "N" },
          { q: "Tomáš nerád chodí do obchodov.", a: "P" },
        ],
      },
      {
        kind: "fill", sk: "Napíšte opozitá",
        hint: L("Напиши противоположность", "Write the opposite"),
        example: "vysoký človek – nízky človek",
        items: [
          { q: "horúci čaj – ___ čaj", a: "studený" },
          { q: "čistá podlaha – ___ podlaha", a: "špinavá" },
          { q: "pomalý vlak – ___ vlak", a: "rýchly" },
          { q: "mladý lektor – ___ lektor", a: "starý" },
        ],
      },
      {
        kind: "fill", sk: "Nominatív plurálu a číslovka",
        hint: L("Множественное число + числительное. Напиши всю фразу (2 балла; 1 балл, если верно только числительное)",
          "Plural + numeral. Write the whole phrase (2 points; 1 point if only the numeral is right)"),
        example: "dobrý priateľ (3) – traja dobrí priatelia",
        wide: true,
        items: [
          { q: "nová kniha (2) – ___", a: "dve nové knihy", pts: 2 },
          { q: "malý chlapec (2) – ___", a: "dvaja malí chlapci", pts: 2 },
          { q: "veľký obchod (3) – ___", a: "tri veľké obchody", pts: 2 },
          { q: "pekné mesto (4) – ___", a: "štyri pekné mestá", pts: 2 },
          { q: "moje dieťa (2) – ___", a: "dve moje deti", pts: 2 },
        ],
      },
      {
        kind: "choice", sk: "Správny imperatív",
        hint: L("Выбери правильную форму повелительного наклонения", "Choose the correct imperative"),
        example: "Čítaj knihu!",
        items: [
          { q: "___ rýchlo do školy, Peter!", options: ["Idú", "Idem", "Choď", "Išla"], a: 2 },
          { q: "Deti, ___ mlieko!", options: ["pijú", "pite", "piješ", "pijem"], a: 1 },
          { q: "Katka, ___ pomaly!", options: ["hovoríš", "hovor", "hovorím", "hovoria"], a: 1 },
          { q: "Peter, ___ jabĺčko!", options: ["jem", "jedia", "jedz", "ješ"], a: 2 },
        ],
      },
      {
        kind: "answer", sk: "Prečítajte text a odpovedzte",
        hint: L("Прочитай текст и ответь полным предложением в 3-м лице (ona)", "Read the text and answer in a full sentence, 3rd person (ona)"),
        text: ["Dobrý deň. Volám sa Mária Kováčová. Mám 32 rokov. Som vydatá. Manžel sa volá Juraj. Máme jedno dieťa, dcéra sa volá Anna. Som z Košíc. Moja adresa je Hlavná ulica číslo 12, Košice. Môj mobilný telefón má číslo 0905 123 456. Vyštudovala som medicínu. Pracujem v nemocnici. Som lekárka."],
        items: [
          { q: "Aké má meno a priezvisko?", keys: ["Mária", "Kováčov"], model: "Jej meno je Mária Kováčová." },
          { q: "Odkiaľ je?", keys: ["z Košíc"], model: "Je z Košíc." },
          { q: "Aká je jej adresa?", keys: ["Hlavná", "12"], model: "Jej adresa je Hlavná ulica číslo 12, Košice." },
          { q: "Aký je jej vek?", keys: ["32"], model: "Má 32 rokov." },
          { q: "Aký je jej rodinný stav?", keys: ["vydat"], model: "Je vydatá." },
          { q: "Aké je jej vzdelanie?", keys: ["medicín"], model: "Vyštudovala medicínu." },
          { q: "Aké má zamestnanie?", keys: ["nemocnic/lekárk"], model: "Pracuje v nemocnici. Je lekárka." },
        ],
      },
      {
        kind: "choice", sk: "Byť / nebyť",
        hint: L("Выбери правильную форму byť (настоящее, прошедшее, будущее, отрицание)", "Choose the correct form of byť"),
        example: "Som študent zo Slovenska.",
        items: [
          { q: "Martin a ja ___ doma.", options: ["je", "sú", "sme", "si"], a: 2 },
          { q: "Dnes ___ sobota.", options: ["nie som", "nie sú", "nie ste", "nie je"], a: 3 },
          { q: "Zajtra ___ zlé počasie.", options: ["budú", "budeš", "bude", "budete"], a: 2 },
          { q: "Včera mama ___ doma.", options: ["nebolo", "nie bola", "nebola", "neboli"], a: 2 },
        ],
      },
      {
        kind: "fill", sk: "Čo radi robia?",
        hint: L("Что они любят делать? Поставь глагол в нужную форму", "What do they like doing? Put the verb in the right form"),
        example: "Otec rád číta (čítať) noviny.",
        items: [
          { q: "Dedko rád ___ (pozerať) filmy.", a: "pozerá" },
          { q: "Tomáš a Martin ___ radi ___ (kúpať sa) v rieke.", a: "sa|kúpajú" },
          { q: "Radi ___ (korčuľovať sa), lebo máme radi zimu.", a: "sa korčuľujeme" },
          { q: "Moja sestra rada ___ (spievať) po slovensky.", a: "spieva" },
        ],
      },
      {
        kind: "choice", sk: "Správne pronomen",
        hint: L("Выбери местоимение", "Choose the pronoun"),
        example: "Jana má sesternicu Máriu. Jej sesternica sa volá Mária.",
        items: [
          { q: "Peter má sestru Evu. ___ sestra sa volá Eva.", options: ["jeho", "jej", "môj", "ich"], a: 0 },
          { q: "Mama a otec majú psa. ___ pes je veľký.", options: ["jeho", "jej", "môj", "ich"], a: 3 },
          { q: "Peter hovorí: „Zabudol som mobil. ___ mobil zostal doma.“", options: ["tvoj", "môj", "jeho", "ich"], a: 1 },
          { q: "Eva hovorí: „Nemám zošit. Musím sa po ___ vrátiť.“", options: ["ne", "ňu", "ich", "neho"], a: 3 },
        ],
      },
      {
        kind: "fill", sk: "Minulý čas",
        hint: L("Прошедшее время: вставь čítal, čítala, čítalo или čítali", "Past tense: insert čítal, čítala, čítalo or čítali"),
        items: [
          { q: "Dievča ___ komiks.", a: "čítalo" },
          { q: "Mama a Peter ___ dlhý text.", a: "čítali" },
          { q: "Otec ___ noviny.", a: "čítal" },
          { q: "Jana ___ časopis.", a: "čítala" },
        ],
      },
      {
        kind: "fill", sk: "Budúci čas",
        hint: L("Будущее время: поставь глагол в нужную форму", "Future tense: put the verb in the right form"),
        example: "Ja budem jesť (jesť) večeru.",
        items: [
          { q: "Otec hovorí: Moja sestra ___ (variť) večeru.", a: "bude variť" },
          { q: "Jana hovorí: V lete ___ (cestovať – my) do Talianska.", a: "budeme cestovať" },
          { q: "Peter hovorí: Ja ___ (chcieť) kúpiť nový telefón.", a: "budem chcieť" },
          { q: "Dedko hovorí: Cez víkend ___ (byť) pekne.", a: "bude" },
          { q: "Katarína hovorí: Zajtra ___ (ísť – ja) do školy.", a: "pôjdem" },
        ],
      },
      {
        kind: "match", sk: "Substantívum + adjektívum",
        hint: L("Подбери к существительному правильную форму прилагательного", "Match each noun with the right adjective form"),
        options: ["dlhý", "nová", "mladý", "šťastné", "drahé", "malí"],
        items: [
          { q: "film", a: "dlhý" },
          { q: "kniha", a: "nová" },
          { q: "turista", a: "mladý" },
          { q: "dieťa", a: "šťastné" },
          { q: "hotely", a: "drahé" },
          { q: "bratia", a: "malí" },
        ],
      },
      {
        kind: "tf", sk: "Počúvanie",
        hint: L("Послушай (или прочитай) текст. Правда (P) или неправда (N)?", "Listen to (or read) the text. True (P) or false (N)?"),
        example: "Lucia má brata. → P",
        listen: true, // текст можно прослушать и спрятать
        text: ["Volám sa Lucia. Moja babka Helena je učiteľka. Nevarí rada, ale dobre vie piecť koláče. Dedko Ivan pracuje v záhrade a rád číta noviny. Mama sa volá Zuzana a otec Michal. Otec je lekár a mama je študentka. Môj brat Adam nerád cestuje, ale ja a sestra Nina cestujeme rady. Všetci radi jedia palacinky. V nedeľu musíme zavolať babke, lebo tam budeme obedovať."],
        items: [
          { q: "Lucia má brata a sestru.", a: "P" },
          { q: "Babka Helena je učiteľka.", a: "P" },
          { q: "Babka rada varí.", a: "N" },
          { q: "Dedko rád číta noviny.", a: "P" },
          { q: "Otec sa volá Ivan.", a: "N" },
          { q: "Mama je lekárka.", a: "N" },
          { q: "Adam rád cestuje.", a: "N" },
          { q: "Lucia a Nina rady cestujú.", a: "P" },
          { q: "Všetci radi jedia pizzu.", a: "N" },
          { q: "Rodina musí zavolať babke.", a: "P" },
        ],
      },
    ],
  },
];

// текст для озвучки: делим на предложения (каждое — отдельный mp3)
export const sentencesOf = (text) => text.join(" ").match(/[^.!?]+[.!?]+/g).map((s) => s.trim());
