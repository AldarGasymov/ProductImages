/** Curated A2 themes that rotate by UTC day-of-year. */

export type DailyTheme = {
  id: string;
  titlePl: string;
  titleRu: string;
  phrases: Array<{ pl: string; ru: string }>;
  discussion: string[];
  quizHints: string[];
};

export const THEMES: readonly DailyTheme[] = [
  {
    id: "restauracja",
    titlePl: "W restauracji",
    titleRu: "В ресторане",
    phrases: [
      { pl: "Poproszę stolik dla dwóch osób.", ru: "Столик на двоих, пожалуйста." },
      { pl: "Co pan / pani poleca?", ru: "Что вы порекомендуете?" },
      { pl: "Czy mogę prosić rachunek?", ru: "Можно счёт?" },
      { pl: "Jestem wegetarianinem / wegetarianką.", ru: "Я вегетарианец / вегетарианка." },
      { pl: "To było pyszne!", ru: "Было вкусно!" },
    ],
    discussion: [
      "Opisz swoją ulubioną restaurację.",
      "Co zwykle zamawiasz na lunch?",
      "Jak zamawiasz jedzenie na wynos?",
    ],
    quizHints: ["zamówić", "rachunek", "menu", "napiwek", "rezerwacja"],
  },
  {
    id: "lekarz",
    titlePl: "U lekarza",
    titleRu: "У врача",
    phrases: [
      { pl: "Boli mnie głowa / gardło.", ru: "У меня болит голова / горло." },
      { pl: "Od kiedy pan / pani choruje?", ru: "С какого времени вы болеете?" },
      { pl: "Mam skierowanie do specjalisty.", ru: "У меня направление к специалисту." },
      { pl: "Czy mogę dostać receptę?", ru: "Можно рецепт?" },
      { pl: "Czuję się lepiej / gorzej.", ru: "Чувствую себя лучше / хуже." },
    ],
    discussion: [
      "Opisz wizytę u lekarza krok po kroku.",
      "Co mówisz, gdy masz przeziębienie?",
      "Jak umawiasz się na wizytę?",
    ],
    quizHints: ["objawy", "recepta", "apteka", "gorączka", "wizyta"],
  },
  {
    id: "weekend",
    titlePl: "Plan weekendu",
    titleRu: "План на выходные",
    phrases: [
      { pl: "Co robisz w weekend?", ru: "Что делаешь на выходных?" },
      { pl: "Mam ochotę na spacer.", ru: "Хочется прогуляться." },
      { pl: "Może pójdziemy do kina?", ru: "Может, сходим в кино?" },
      { pl: "Wolę zostać w domu.", ru: "Предпочитаю остаться дома." },
      { pl: "Umówmy się na sobotę o 16:00.", ru: "Давай на субботу в 16:00." },
    ],
    discussion: [
      "Opisz swój idealny weekend.",
      "Co zrobiłeś / zrobiłaś w ostatni weekend?",
      "Jak planujesz wolny czas z przyjaciółmi?",
    ],
    quizHints: ["wyjście", "relaks", "spotkanie", "hobby", "pogoda"],
  },
  {
    id: "praca",
    titlePl: "W pracy / na studiach",
    titleRu: "На работе / учёбе",
    phrases: [
      { pl: "Mam dzisiaj dużo spotkań.", ru: "Сегодня много встреч." },
      { pl: "Czy możesz mi pomóc z tym zadaniem?", ru: "Можешь помочь с этим заданием?" },
      { pl: "Przepraszam za spóźnienie.", ru: "Извините за опоздание." },
      { pl: "Jaki jest termin oddania?", ru: "Какой дедлайн?" },
      { pl: "Pracuję zdalnie / hybrydowo.", ru: "Работаю удалённо / гибридно." },
    ],
    discussion: [
      "Opisz typowy dzień w pracy lub na uczelni.",
      "Jak prosisz o pomoc kolegę?",
      "Co Cię motywuje w nauce polskiego?",
    ],
    quizHints: ["termin", "spotkanie", "zespół", "projekt", "przerwa"],
  },
  {
    id: "miasto",
    titlePl: "Po mieście",
    titleRu: "По городу",
    phrases: [
      { pl: "Jak dojść do dworca?", ru: "Как пройти к вокзалу?" },
      { pl: "Gdzie jest najbliższy przystanek?", ru: "Где ближайшая остановка?" },
      { pl: "Jedź prosto, a potem w lewo.", ru: "Езжайте прямо, потом налево." },
      { pl: "Ile kosztuje bilet?", ru: "Сколько стоит билет?" },
      { pl: "Zgubiłem / zgubiłam drogę.", ru: "Я заблудился / заблудилась." },
    ],
    discussion: [
      "Opisz drogę z domu do pracy / szkoły.",
      "Jak poruszasz się po mieście?",
      "Co warto zobaczyć w Twoim mieście?",
    ],
    quizHints: ["przystanek", "bilet", "mapa", "kierunek", "centrum"],
  },
  {
    id: "zakupy",
    titlePl: "Na zakupach",
    titleRu: "На покупках",
    phrases: [
      { pl: "Szukam koszuli w rozmiarze M.", ru: "Ищу рубашку размера M." },
      { pl: "Czy mogę przymierzyć?", ru: "Можно примерить?" },
      { pl: "Jest jakaś promocja?", ru: "Есть какая-нибудь акция?" },
      { pl: "Płacę kartą / gotówką.", ru: "Плачу картой / наличными." },
      { pl: "Czy mogę zwrócić towar?", ru: "Можно вернуть товар?" },
    ],
    discussion: [
      "Opisz ostatnie zakupy.",
      "Co kupujesz online, a co w sklepie?",
      "Jak prosisz o inną wielkość lub kolor?",
    ],
    quizHints: ["cena", "rabat", "rozmiar", "paragon", "zwrot"],
  },
  {
    id: "podroz",
    titlePl: "Podróż",
    titleRu: "Путешествие",
    phrases: [
      { pl: "Chciałbym / chciałabym zarezerwować pokój.", ru: "Хотел / хотела бы забронировать номер." },
      { pl: "O której odjeżdża pociąg?", ru: "Во сколько отправляется поезд?" },
      { pl: "Gdzie jest bramka bezpieczeństwa?", ru: "Где пункт досмотра?" },
      { pl: "Mam bilet w obie strony.", ru: "У меня билет туда-обратно." },
      { pl: "Czy śniadanie jest w cenie?", ru: "Завтрак включён в цену?" },
    ],
    discussion: [
      "Opisz swoją ostatnią podróż.",
      "Co zabierasz w bagaż podręczny?",
      "Jak rezerwujesz nocleg?",
    ],
    quizHints: ["bilet", "bagaż", "rezerwacja", "odjazd", "hotel"],
  },
  {
    id: "dom",
    titlePl: "W domu",
    titleRu: "Дома",
    phrases: [
      { pl: "Sprzątam kuchnię.", ru: "Убираю кухню." },
      { pl: "Czy możesz wynieść śmieci?", ru: "Можешь вынести мусор?" },
      { pl: "Gotuję obiad na cztery osoby.", ru: "Готовлю обед на четверых." },
      { pl: "Zepsuła się pralka.", ru: "Сломалась стиральная машина." },
      { pl: "Czuję się jak w domu.", ru: "Чувствую себя как дома." },
    ],
    discussion: [
      "Opisz swój typowy wieczór w domu.",
      "Jak dzielisz obowiązki domowe?",
      "Co lubisz robić w wolnej chwili?",
    ],
    quizHints: ["sprzątanie", "gotowanie", "remont", "sąsiad", "meble"],
  },
  {
    id: "pogoda",
    titlePl: "Pogoda i pory roku",
    titleRu: "Погода и времена года",
    phrases: [
      { pl: "Dziś jest pochmurno i wietrznie.", ru: "Сегодня пасмурно и ветрено." },
      { pl: "Zabrałem / zabrałam parasol na wszelki wypadek.", ru: "Взял / взяла зонт на всякий случай." },
      { pl: "Lubię złotą polską jesień.", ru: "Люблю золотую польскую осень." },
      { pl: "Jest strasznie ślisko.", ru: "Ужасно скользко." },
      { pl: "Jaka będzie pogoda jutro?", ru: "Какая завтра будет погода?" },
    ],
    discussion: [
      "Jaka pogoda Ci najbardziej przeszkadza?",
      "Opisz pogodę dziś w Twoim mieście.",
      "Co robisz, gdy jest upał albo mróz?",
    ],
    quizHints: ["deszcz", "śnieg", "temperatura", "parasol", "prognoza"],
  },
  {
    id: "hobby",
    titlePl: "Hobby i wolny czas",
    titleRu: "Хобби и свободное время",
    phrases: [
      { pl: "W wolnym czasie czytam kryminały.", ru: "В свободное время читаю детективы." },
      { pl: "Gram w tenisa od trzech lat.", ru: "Играю в теннис уже три года." },
      { pl: "Chodzę na siłownię dwa razy w tygodniu.", ru: "Хожу в зал два раза в неделю." },
      { pl: "Oglądam seriale po polsku.", ru: "Смотрю сериалы по-польски." },
      { pl: "Spróbujmy czegoś nowego.", ru: "Давай попробуем что-то новое." },
    ],
    discussion: [
      "Opisz swoje hobby bez podawania nazwy — niech grupa zgadnie.",
      "Jakie hobby chciałbyś / chciałabyś zacząć?",
      "Czego nauczyłeś / nauczyłaś się dzięki hobby?",
    ],
    quizHints: ["zainteresowanie", "trening", "książka", "muzyka", "czas wolny"],
  },
  {
    id: "jedzenie",
    titlePl: "Jedzenie i gotowanie",
    titleRu: "Еда и готовка",
    phrases: [
      { pl: "Lubię polskie pierogi z mięsem.", ru: "Люблю польские пельмени с мясом." },
      { pl: "Co dodajesz do zupy?", ru: "Что добавляешь в суп?" },
      { pl: "To danie jest za słone / za słodkie.", ru: "Это блюдо слишком солёное / сладкое." },
      { pl: "Mam alergię na orzechy.", ru: "У меня аллергия на орехи." },
      { pl: "Zróbmy listę zakupów.", ru: "Составим список покупок." },
    ],
    discussion: [
      "Opisz przepis na proste danie.",
      "Jakie polskie jedzenie lubisz najbardziej?",
      "Gotujesz sam / sama, czy jesz na mieście?",
    ],
    quizHints: ["składniki", "przepis", "śniadanie", "kolacja", "smak"],
  },
  {
    id: "rodzina",
    titlePl: "Rodzina i znajomi",
    titleRu: "Семья и друзья",
    phrases: [
      { pl: "Mam dwójkę rodzeństwa.", ru: "У меня двое братьев/сестёр." },
      { pl: "Świętujemy urodziny u babci.", ru: "Празднуем день рождения у бабушки." },
      { pl: "Znamy się od liceum.", ru: "Знаем друг друга со школы." },
      { pl: "Trzymaj się, napisz jak dojedziesz.", ru: "Держись, напиши как доедешь." },
      { pl: "To dla mnie ważne.", ru: "Это для меня важно." },
    ],
    discussion: [
      "Opisz bliską Ci osobę.",
      "Jak spędzacie święta w Twojej rodzinie?",
      "Jak utrzymujesz kontakt ze znajomymi?",
    ],
    quizHints: ["urodziny", "gość", "prezent", "relacja", "spotkanie"],
  },
  {
    id: "technologia",
    titlePl: "Technologia na co dzień",
    titleRu: "Технологии каждый день",
    phrases: [
      { pl: "Nie mam zasięgu.", ru: "Нет связи." },
      { pl: "Zrestartuj aplikację.", ru: "Перезапусти приложение." },
      { pl: "Wysłałem / wysłałam Ci link.", ru: "Я отправил / отправила тебе ссылку." },
      { pl: "Hasło jest nieprawidłowe.", ru: "Пароль неверный." },
      { pl: "Zrób zrzut ekranu.", ru: "Сделай скриншот." },
    ],
    discussion: [
      "Jakie aplikacje pomagają Ci w nauce polskiego?",
      "Opisz problem z telefonem i poproś o pomoc.",
      "Co robisz, gdy nie działa internet?",
    ],
    quizHints: ["aplikacja", "hasło", "aktualizacja", "powiadomienie", "konto"],
  },
  {
    id: "uczucia",
    titlePl: "Emocje i opinie",
    titleRu: "Эмоции и мнения",
    phrases: [
      { pl: "Jestem zadowolony / zadowolona z postępów.", ru: "Я доволен / довольна прогрессом." },
      { pl: "To mnie irytuje.", ru: "Меня это раздражает." },
      { pl: "Moim zdaniem to dobry pomysł.", ru: "По-моему, это хорошая идея." },
      { pl: "Nie jestem pewien / pewna.", ru: "Я не уверен / уверена." },
      { pl: "Brawo, dałeś / dałaś radę!", ru: "Браво, ты справился / справилась!" },
    ],
    discussion: [
      "Co Cię ostatnio ucieszyło?",
      "Jak grzecznie nie zgadzasz się z kimś?",
      "Opisz dzień, który był dla Ciebie trudny.",
    ],
    quizHints: ["zdanie", "zgoda", "stres", "radość", "wsparcie"],
  },
];

export type ThemeBundle = {
  date: string;
  theme: DailyTheme;
  tomorrow: DailyTheme;
};

export function themeForDate(date = new Date()): ThemeBundle {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const now = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const dayOfYear = Math.floor((now - start) / 86_400_000);
  const index = dayOfYear % THEMES.length;
  const tomorrowIndex = (index + 1) % THEMES.length;
  const iso = new Date(now).toISOString().slice(0, 10);
  return {
    date: iso,
    theme: THEMES[index]!,
    tomorrow: THEMES[tomorrowIndex]!,
  };
}
