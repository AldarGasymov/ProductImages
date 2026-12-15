/** Individual mini-course: original A1→A2 track (grammar-inspired, not a book copy). */

export type Lesson = {
  id: number;
  titlePl: string;
  titleRu: string;
  goalRu: string;
  tipPl: string;
  tipRu: string;
  phrases: Array<{ pl: string; ru: string; keys: string[] }>;
  practiceRu: string;
};

export const LESSONS: readonly Lesson[] = [
  {
    id: 1,
    titlePl: "Witam i przedstawiam się",
    titleRu: "Приветствие и знакомство",
    goalRu: "Представиться и спросить имя",
    tipPl: "Cześć = hi (nieformalnie). Dzień dobry = formalnie.",
    tipRu: "Cześć — неформально. Dzień dobry — вежливо.",
    phrases: [
      { pl: "Cześć!", ru: "Привет!", keys: ["cześć"] },
      { pl: "Nazywam się Anna.", ru: "Меня зовут Анна.", keys: ["nazywać"] },
      { pl: "Jak się nazywasz?", ru: "Как тебя зовут?", keys: ["nazywać"] },
      { pl: "Miło mi.", ru: "Приятно познакомиться.", keys: ["miło"] },
      { pl: "Jestem z Polski.", ru: "Я из Польши.", keys: ["jestem"] },
    ],
    practiceRu: "Напишите по-польски: как вас зовут + откуда вы.",
  },
  {
    id: 2,
    titlePl: "Kim jesteś? Co robisz?",
    titleRu: "Кто ты? Чем занимаешься?",
    goalRu: "Сказать профессию и простой факт о себе",
    tipPl: "Jestem + zawód (lekarzem / nauczycielem — narzędnik później).",
    tipRu: "Пока можно: Jestem lekarzem / studentem (запомните как фразы).",
    phrases: [
      { pl: "Jestem studentem / studentką.", ru: "Я студент / студентка.", keys: ["student"] },
      { pl: "Pracuję w biurze.", ru: "Работаю в офисе.", keys: ["pracować"] },
      { pl: "Uczę się polskiego.", ru: "Учу польский.", keys: ["uczyć"] },
      { pl: "Mieszkam w Warszawie.", ru: "Живу в Варшаве.", keys: ["mieszkać"] },
      { pl: "Lubię kawę.", ru: "Люблю кофе.", keys: ["lubić"] },
    ],
    practiceRu: "Одно предложение: кто вы + что любите.",
  },
  {
    id: 3,
    titlePl: "Liczby i ile to kosztuje",
    titleRu: "Числа и сколько стоит",
    goalRu: "Спросить цену и понять число",
    tipPl: "Ile kosztuje…? — ile = сколько.",
    tipRu: "Ile kosztuje…? — сколько стоит…?",
    phrases: [
      { pl: "Ile to kosztuje?", ru: "Сколько это стоит?", keys: ["ile", "kosztować"] },
      { pl: "Poproszę dwa bilety.", ru: "Два билета, пожалуйста.", keys: ["bilet"] },
      { pl: "To jest dziesięć złotych.", ru: "Это десять злотых.", keys: ["złoty"] },
      { pl: "Za drogo.", ru: "Слишком дорого.", keys: ["drogo"] },
      { pl: "Macie resztę?", ru: "Есть сдача?", keys: ["reszta"] },
    ],
    practiceRu: "Спросите цену чего-нибудь (одно предложение).",
  },
  {
    id: 4,
    titlePl: "Jedzenie i picie",
    titleRu: "Еда и напитки",
    goalRu: "Заказать еду/напиток",
    tipPl: "Poproszę… = вежливо «можно мне…».",
    tipRu: "Poproszę… — универсальная вежливая просьба.",
    phrases: [
      { pl: "Poproszę kawę.", ru: "Кофе, пожалуйста.", keys: ["kawa"] },
      { pl: "Poproszę wodę niegazowaną.", ru: "Воду без газа.", keys: ["woda"] },
      { pl: "Co pan / pani poleca?", ru: "Что посоветуете?", keys: ["polecać"] },
      { pl: "Smacznego!", ru: "Приятного аппетита!", keys: ["smacznego"] },
      { pl: "Rachunek, proszę.", ru: "Счёт, пожалуйста.", keys: ["rachunek"] },
    ],
    practiceRu: "Закажите напиток и спросите счёт.",
  },
  {
    id: 5,
    titlePl: "W sklepie",
    titleRu: "В магазине",
    goalRu: "Купить простую вещь",
    tipPl: "Szukam… = я ищу…",
    tipRu: "Szukam… — ищу…",
    phrases: [
      { pl: "Szukam chleba.", ru: "Ищу хлеб.", keys: ["szukać", "chleb"] },
      { pl: "Czy mogę przymierzyć?", ru: "Можно примерить?", keys: ["przymierzyć"] },
      { pl: "Jaki jest rozmiar?", ru: "Какой размер?", keys: ["rozmiar"] },
      { pl: "Płacę kartą.", ru: "Плачу картой.", keys: ["płacić"] },
      { pl: "Dziękuję, do widzenia.", ru: "Спасибо, до свидания.", keys: ["dziękuję"] },
    ],
    practiceRu: "Скажите, что ищете, и как платите.",
  },
  {
    id: 6,
    titlePl: "Orientacja w mieście",
    titleRu: "Ориентация в городе",
    goalRu: "Спросить дорогу",
    tipPl: "Gdzie jest…? / Jak dojść do…?",
    tipRu: "Gdzie jest…? — где…? Jak dojść do…? — как пройти к…?",
    phrases: [
      { pl: "Gdzie jest przystanek?", ru: "Где остановка?", keys: ["przystanek"] },
      { pl: "Jak dojść do dworca?", ru: "Как пройти к вокзалу?", keys: ["dojść"] },
      { pl: "Proszę iść prosto.", ru: "Идите прямо.", keys: ["prosto"] },
      { pl: "Potem w lewo.", ru: "Потом налево.", keys: ["lewo"] },
      { pl: "Dziękuję za pomoc.", ru: "Спасибо за помощь.", keys: ["pomoc"] },
    ],
    practiceRu: "Спросите дорогу к остановке.",
  },
  {
    id: 7,
    titlePl: "Czas: dziś, jutro, wczoraj",
    titleRu: "Время: сегодня, завтра, вчера",
    goalRu: "Сказать когда",
    tipPl: "Dziś / jutro / wczoraj + czasownik.",
    tipRu: "Базовые маркеры времени + глагол.",
    phrases: [
      { pl: "Dziś mam czas.", ru: "Сегодня у меня есть время.", keys: ["dziś"] },
      { pl: "Jutro pracuję.", ru: "Завтра работаю.", keys: ["jutro"] },
      { pl: "Wczoraj byłem / byłam w domu.", ru: "Вчера был / была дома.", keys: ["wczoraj"] },
      { pl: "O której?", ru: "Во сколько?", keys: ["której"] },
      { pl: "Umówmy się na sobotę.", ru: "Давай на субботу.", keys: ["umówić"] },
    ],
    practiceRu: "Напишите план на завтра одним предложением.",
  },
  {
    id: 8,
    titlePl: "Rodzina i znajomi",
    titleRu: "Семья и знакомые",
    goalRu: "Коротко рассказать о близких",
    tipPl: "Mam… = у меня есть…",
    tipRu: "Mam brata / siostrę / męża / żonę.",
    phrases: [
      { pl: "Mam brata i siostrę.", ru: "У меня есть брат и сестра.", keys: ["brat", "siostra"] },
      { pl: "To jest mój przyjaciel.", ru: "Это мой друг.", keys: ["przyjaciel"] },
      { pl: "Mieszkamy razem.", ru: "Живём вместе.", keys: ["razem"] },
      { pl: "On / ona pracuje w szkole.", ru: "Он / она работает в школе.", keys: ["szkoła"] },
      { pl: "Lubię spędzać czas z rodziną.", ru: "Люблю проводить время с семьёй.", keys: ["rodzina"] },
    ],
    practiceRu: "Одно предложение о вашей семье или друге.",
  },
  {
    id: 9,
    titlePl: "Biernik: widzę kogo / co",
    titleRu: "Винительный: вижу кого/что",
    goalRu: "Простые фразы с объектом",
    tipPl: "Lubię kawę. Widzę dom. Mam bilet.",
    tipRu: "После lubić / mieć / widzieć часто biernik — пока учите целыми фразами.",
    phrases: [
      { pl: "Lubię herbatę.", ru: "Люблю чай.", keys: ["herbata"] },
      { pl: "Mam bilet.", ru: "У меня есть билет.", keys: ["bilet"] },
      { pl: "Widzę autobus.", ru: "Вижу автобус.", keys: ["autobus"] },
      { pl: "Kupuję chleb.", ru: "Покупаю хлеб.", keys: ["kupować"] },
      { pl: "Czytam książkę.", ru: "Читаю книгу.", keys: ["czytać"] },
    ],
    practiceRu: "Напишите: что вы любите / что покупаете.",
  },
  {
    id: 10,
    titlePl: "Dopełniacz: nie mam…",
    titleRu: "Родительный: у меня нет…",
    goalRu: "Сказать «нет / не имею»",
    tipPl: "Nie mam czasu. Nie ma mleka.",
    tipRu: "После nie mam / nie ma часто dopełniacz — учите фразами.",
    phrases: [
      { pl: "Nie mam czasu.", ru: "У меня нет времени.", keys: ["czas"] },
      { pl: "Nie mam biletu.", ru: "Нет билета.", keys: ["bilet"] },
      { pl: "Nie ma problemu.", ru: "Нет проблем.", keys: ["problem"] },
      { pl: "Szklanka wody.", ru: "Стакан воды.", keys: ["woda"] },
      { pl: "Bez cukru, proszę.", ru: "Без сахара, пожалуйста.", keys: ["cukier"] },
    ],
    practiceRu: "Скажите, чего у вас нет (время / билет / …).",
  },
  {
    id: 11,
    titlePl: "Czas teraźniejszy: ja robię",
    titleRu: "Настоящее время",
    goalRu: "Говорить о привычках",
    tipPl: "Ja pracuję / ty pracujesz / on pracuje.",
    tipRu: "Запомните 3 формы одного глагола.",
    phrases: [
      { pl: "Rano wstaję o siódmej.", ru: "Утром встаю в семь.", keys: ["wstawać"] },
      { pl: "Pracuję od poniedziałku do piątku.", ru: "Работаю с пн по пт.", keys: ["pracować"] },
      { pl: "Wieczorem oglądam film.", ru: "Вечером смотрю фильм.", keys: ["oglądać"] },
      { pl: "Uczę się codziennie.", ru: "Учусь каждый день.", keys: ["codziennie"] },
      { pl: "Nie lubię spóźniać się.", ru: "Не люблю опаздывать.", keys: ["spóźniać"] },
    ],
    practiceRu: "Опишите свой обычный день в 2 коротких фразах.",
  },
  {
    id: 12,
    titlePl: "Czas przeszły: byłem / byłam",
    titleRu: "Прошедшее время",
    goalRu: "Сказать, что было вчера",
    tipPl: "Byłem / byłam. Robiłem / robiłam.",
    tipRu: "В прошедшем важны род: -em / -am.",
    phrases: [
      { pl: "Wczoraj byłem / byłam w pracy.", ru: "Вчера был / была на работе.", keys: ["być"] },
      { pl: "Kupiłem / kupiłam chleb.", ru: "Купил / купила хлеб.", keys: ["kupić"] },
      { pl: "Nie zdążyłem / nie zdążyłam.", ru: "Не успел / не успела.", keys: ["zdążyć"] },
      { pl: "Rozmawialiśmy długo.", ru: "Мы долго разговаривали.", keys: ["rozmawiać"] },
      { pl: "Było fajnie.", ru: "Было классно.", keys: ["fajnie"] },
    ],
    practiceRu: "Одно предложение о вчерашнем дне.",
  },
  {
    id: 13,
    titlePl: "Plany: będę / chcę",
    titleRu: "Планы: буду / хочу",
    goalRu: "Говорить о будущем",
    tipPl: "Chcę… / Będę… / Zamierzam…",
    tipRu: "Chcę + infinitive — простой способ про планы.",
    phrases: [
      { pl: "Chcę nauczyć się polskiego.", ru: "Хочу выучить польский.", keys: ["chcieć"] },
      { pl: "Będę w domu.", ru: "Буду дома.", keys: ["będę"] },
      { pl: "Jutro idę do kina.", ru: "Завтра иду в кино.", keys: ["iść"] },
      { pl: "Może pójdziemy na kawę?", ru: "Может, сходим на кофе?", keys: ["pójdziemy"] },
      { pl: "Zobaczymy.", ru: "Посмотрим.", keys: ["zobaczyć"] },
    ],
    practiceRu: "Напишите один план на выходные.",
  },
  {
    id: 14,
    titlePl: "U lekarza",
    titleRu: "У врача",
    goalRu: "Описать простую жалобу",
    tipPl: "Boli mnie… = у меня болит…",
    tipRu: "Boli mnie głowa / gardło / brzuch.",
    phrases: [
      { pl: "Boli mnie głowa.", ru: "Болит голова.", keys: ["boleć"] },
      { pl: "Mam gorączkę.", ru: "У меня температура.", keys: ["gorączka"] },
      { pl: "Od wczoraj źle się czuję.", ru: "Со вчера плохо себя чувствую.", keys: ["czuć"] },
      { pl: "Czy mogę dostać receptę?", ru: "Можно рецепт?", keys: ["recepta"] },
      { pl: "Dziękuję, do widzenia.", ru: "Спасибо, до свидания.", keys: ["dziękuję"] },
    ],
    practiceRu: "Скажите врачу, что у вас болит.",
  },
  {
    id: 15,
    titlePl: "Praca i studia",
    titleRu: "Работа и учёба",
    goalRu: "Короткий разговор о делах",
    tipPl: "Mam spotkanie. Jaki jest termin?",
    tipRu: "Полезные слова офиса/учёбы.",
    phrases: [
      { pl: "Mam dzisiaj spotkanie.", ru: "Сегодня встреча.", keys: ["spotkanie"] },
      { pl: "Jaki jest termin?", ru: "Какой дедлайн?", keys: ["termin"] },
      { pl: "Czy możesz mi pomóc?", ru: "Можешь помочь?", keys: ["pomóc"] },
      { pl: "Przepraszam za spóźnienie.", ru: "Извините за опоздание.", keys: ["spóźnienie"] },
      { pl: "Wyślę Ci wiadomość.", ru: "Отправлю тебе сообщение.", keys: ["wysłać"] },
    ],
    practiceRu: "Напишите коллеге: извинитесь и предложите помощь.",
  },
  {
    id: 16,
    titlePl: "Podróż i hotel",
    titleRu: "Поездка и отель",
    goalRu: "Базовые фразы в пути",
    tipPl: "Chciałbym / chciałabym zarezerwować…",
    tipRu: "Вежливая просьба: chciałbym / chciałabym…",
    phrases: [
      { pl: "Chciałbym / chciałabym pokój.", ru: "Хотел / хотела бы номер.", keys: ["pokój"] },
      { pl: "Na ile nocy?", ru: "На сколько ночей?", keys: ["noc"] },
      { pl: "Gdzie jest dworzec?", ru: "Где вокзал?", keys: ["dworzec"] },
      { pl: "O której odjeżdża pociąg?", ru: "Во сколько поезд?", keys: ["odjeżdżać"] },
      { pl: "Mam rezerwację.", ru: "У меня бронь.", keys: ["rezerwacja"] },
    ],
    practiceRu: "Забронируйте номер на две ночи (1–2 предложения).",
  },
  {
    id: 17,
    titlePl: "Emocje i opinie",
    titleRu: "Эмоции и мнения",
    goalRu: "Сказать, что нравится / не нравится",
    tipPl: "Podoba mi się… / Moim zdaniem…",
    tipRu: "Podoba mi się — мне нравится (про вещи/места).",
    phrases: [
      { pl: "Podoba mi się to miejsce.", ru: "Мне нравится это место.", keys: ["podobać"] },
      { pl: "Moim zdaniem to dobry pomysł.", ru: "По-моему, хорошая идея.", keys: ["zdanie"] },
      { pl: "Nie jestem pewien / pewna.", ru: "Не уверен / уверена.", keys: ["pewny"] },
      { pl: "Cieszę się!", ru: "Рад / рада!", keys: ["cieszyć"] },
      { pl: "To mnie irytuje.", ru: "Меня это раздражает.", keys: ["irytować"] },
    ],
    practiceRu: "Выразите мнение о своём городе (1–2 фразы).",
  },
  {
    id: 18,
    titlePl: "Prośby i przeprosiny",
    titleRu: "Просьбы и извинения",
    goalRu: "Вежливо попросить и извиниться",
    tipPl: "Czy możesz…? / Przepraszam…",
    tipRu: "Czy możesz…? — можешь…? Przepraszam — извините.",
    phrases: [
      { pl: "Czy możesz mi pomóc?", ru: "Можешь помочь?", keys: ["pomóc"] },
      { pl: "Przepraszam za spóźnienie.", ru: "Извините за опоздание.", keys: ["przepraszam"] },
      { pl: "Czy to dobry moment?", ru: "Сейчас удобно?", keys: ["moment"] },
      { pl: "Dziękuję za wszystko.", ru: "Спасибо за всё.", keys: ["wszystko"] },
      { pl: "Nie chciałem / nie chciałam urazić.", ru: "Не хотел / не хотела обидеть.", keys: ["urazić"] },
    ],
    practiceRu: "Вежливо попросите о помощи и поблагодарите.",
  },
  {
    id: 19,
    titlePl: "Aspekt: robić / zrobić",
    titleRu: "Аспект: процесс / результат",
    goalRu: "Почувствовать пару «делать / сделать»",
    tipPl: "Robię = процесс. Zrobiłem = результат.",
    tipRu: "Несовершенный vs совершенный вид — пока на примерах.",
    phrases: [
      { pl: "Piszę wiadomość.", ru: "Пишу сообщение (сейчас).", keys: ["pisać"] },
      { pl: "Napisałem / napisałam wiadomość.", ru: "Написал / написала сообщение.", keys: ["napisać"] },
      { pl: "Czytam książkę.", ru: "Читаю книгу.", keys: ["czytać"] },
      { pl: "Przeczytałem / przeczytałam książkę.", ru: "Прочитал / прочитала книгу.", keys: ["przeczytać"] },
      { pl: "Muszę to zrobić dziś.", ru: "Должен / должна сделать это сегодня.", keys: ["zrobić"] },
    ],
    practiceRu: "Два предложения: что делаете сейчас + что уже сделали.",
  },
  {
    id: 20,
    titlePl: "Powtórka i swoboda",
    titleRu: "Повтор и свобода",
    goalRu: "Собрать короткий рассказ о себе",
    tipPl: "Połącz: kim jesteś + gdzie mieszkasz + co lubisz.",
    tipRu: "Соберите 4–5 простых предложений о себе.",
    phrases: [
      { pl: "Nazywam się…", ru: "Меня зовут…", keys: ["nazywać"] },
      { pl: "Mieszkam w…", ru: "Живу в…", keys: ["mieszkać"] },
      { pl: "Pracuję / studiuję…", ru: "Работаю / учусь…", keys: ["pracować"] },
      { pl: "Lubię…", ru: "Люблю…", keys: ["lubić"] },
      { pl: "Uczę się polskiego, bo…", ru: "Учу польский, потому что…", keys: ["bo"] },
    ],
    practiceRu: "Напишите мини-рассказ о себе (4–5 коротких предложений).",
  },
];

export function getLesson(id: number): Lesson | null {
  return LESSONS.find((l) => l.id === id) ?? null;
}

export function formatLesson(lesson: Lesson): string {
  const phrases = lesson.phrases
    .map((p, i) => {
      let pl = p.pl;
      for (const key of [...p.keys].sort((a, b) => b.length - a.length)) {
        const re = new RegExp(`(${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "ig");
        pl = pl.replace(re, "«$1»");
      }
      return `${i + 1}. ${pl}\n   (${p.ru})\n   🔑 ${p.keys.join(", ")}`;
    })
    .join("\n");

  return [
    `📖 Lekcja ${lesson.id}/20: ${lesson.titlePl}`,
    `   (${lesson.titleRu})`,
    "",
    `🎯 Cel: ${lesson.goalRu}`,
    `💡 ${lesson.tipPl}`,
    `   (${lesson.tipRu})`,
    "",
    "Frazy:",
    phrases,
    "",
    `✍️ Zadanie: ${lesson.practiceRu}`,
    "",
    "Dalej: /cwicz · /pisz · /quiz · /dalej (następna lekcja)",
  ].join("\n");
}

export function formatModeHelp(mode: "solo" | "group"): string {
  if (mode === "solo") {
    return [
      "👤 Tryb INDYWIDUALNY",
      "",
      "/lekcja — twoja lekcja (1–20)",
      "/dalej — następna lekcja",
      "/cwicz — mini-trening do lekcji (quiz + słowo)",
      "/quiz · /pisz · /glos · /frazy <temat>",
      "/slownik · /ranking",
      "",
      "Pisz po rosyjsku — odpowiem po polsku.",
      "Zmiana: /tryb",
    ].join("\n");
  }
  return [
    "👥 Tryb GRUPOWY",
    "",
    "W GRUPIE: /tema · /frazy · wspólne zadania",
    "W DM: /quiz · /pisz · pytania i poprawki",
    "",
    "Przycisk «➡️ w DM» pod zadaniem w grupie.",
    "Po rozmowie w grupie — pytaj bota w DM.",
    "",
    "Zmiana: /tryb",
  ].join("\n");
}

export function lessonContextForCoach(lessonId: number): string {
  const lesson = getLesson(lessonId) ?? getLesson(1);
  if (!lesson) return "";
  return [
    `Learner mode: solo. Current lesson ${lesson.id}/20: ${lesson.titlePl} (${lesson.titleRu}).`,
    `Goal: ${lesson.goalRu}`,
    `Tip: ${lesson.tipPl}`,
    `Phrases: ${lesson.phrases.map((p) => p.pl).join(" | ")}`,
    `Practice prompt: ${lesson.practiceRu}`,
    "Prefer vocabulary and patterns from this lesson when correcting.",
  ].join("\n");
}
