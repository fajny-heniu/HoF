// Name pools for a fully fictional Polish football world. Towns are invented,
// so no generated club can collide with a real one.

export const POLISH_FIRST_NAMES = [
  'Jakub', 'Kacper', 'Szymon', 'Filip', 'Jan', 'Antoni', 'Mateusz', 'Bartosz', 'Michał', 'Wojciech',
  'Piotr', 'Kamil', 'Dawid', 'Adrian', 'Patryk', 'Tomasz', 'Krzysztof', 'Paweł', 'Łukasz', 'Marcin',
  'Damian', 'Sebastian', 'Mikołaj', 'Oskar', 'Igor', 'Hubert', 'Dominik', 'Maciej', 'Karol', 'Rafał',
  'Grzegorz', 'Adam', 'Marek', 'Daniel', 'Konrad', 'Przemysław', 'Arkadiusz', 'Mariusz', 'Robert', 'Artur',
  'Norbert', 'Wiktor', 'Aleksander', 'Franciszek', 'Stanisław', 'Ignacy', 'Tymon', 'Olaf', 'Nikodem', 'Natan',
  'Fabian', 'Krystian', 'Radosław', 'Sylwester', 'Jacek', 'Wiesław', 'Zbigniew', 'Bogdan', 'Leszek', 'Janusz',
  'Eryk', 'Borys', 'Gabriel', 'Julian', 'Kajetan', 'Ksawery', 'Leon', 'Maksymilian', 'Marcel', 'Miłosz',
  'Oliwer', 'Remigiusz', 'Seweryn', 'Tadeusz', 'Tobiasz', 'Wincenty', 'Witold', 'Zenon', 'Emil', 'Cezary',
  'Dariusz', 'Henryk', 'Jarosław', 'Kornel', 'Lucjan', 'Mirosław', 'Paulin', 'Roman', 'Ryszard', 'Waldemar',
];

export const POLISH_LAST_NAMES = [
  'Nowak', 'Kowalski', 'Wiśniewski', 'Wójcik', 'Kowalczyk', 'Kamiński', 'Lewandowicz', 'Zieliński', 'Szymański', 'Woźniak',
  'Dąbrowski', 'Kozłowski', 'Jankowski', 'Mazur', 'Kwiatkowski', 'Krawczyk', 'Piotrowski', 'Grabowski', 'Nowakowski', 'Pawłowski',
  'Michalski', 'Nowicki', 'Adamczyk', 'Dudek', 'Zając', 'Wieczorek', 'Jabłoński', 'Król', 'Majewski', 'Olszewski',
  'Jaworski', 'Wróbel', 'Malinowski', 'Pawlak', 'Witkowski', 'Walczak', 'Stępień', 'Górski', 'Rutkowski', 'Michalak',
  'Sikora', 'Ostrowski', 'Baran', 'Duda', 'Szewczyk', 'Tomaszewski', 'Pietrzak', 'Marciniak', 'Wróblewski', 'Zalewski',
  'Jakubowski', 'Jasiński', 'Zawadzki', 'Sadowski', 'Bąk', 'Chmielewski', 'Włodarczyk', 'Borkowski', 'Czarnecki', 'Sawicki',
  'Sokołowski', 'Urbański', 'Kubiak', 'Maciejewski', 'Szczepański', 'Kucharski', 'Wilk', 'Kalinowski', 'Lis', 'Mazurek',
  'Wysocki', 'Adamski', 'Kaźmierczak', 'Wasilewski', 'Sobczak', 'Czerwiński', 'Andrzejewski', 'Cieślak', 'Głowacki', 'Zakrzewski',
  'Kołodziej', 'Sikorski', 'Krajewski', 'Gajewski', 'Szymczak', 'Szulc', 'Baranowski', 'Laskowski', 'Brzeziński', 'Makowski',
  'Ziółkowski', 'Przybylski', 'Domański', 'Nowacki', 'Borowski', 'Błaszczyk', 'Chojnacki', 'Ciesielski', 'Mróz', 'Szczepaniak',
  'Wesołowski', 'Górecki', 'Krupa', 'Kaczmarczyk', 'Leszczyński', 'Lipiński', 'Kowalewski', 'Urbaniak', 'Kozak', 'Kania',
  'Mikołajczyk', 'Czajkowski', 'Mucha', 'Tomczak', 'Kozieł', 'Markowski', 'Kowalik', 'Nawrocki', 'Brzozowski', 'Janik',
  'Musiał', 'Wawrzyniak', 'Markiewicz', 'Orłowski', 'Tomczyk', 'Jarosz', 'Kołodziejski', 'Kurek', 'Kopeć', 'Żak',
  'Wolski', 'Łuczak', 'Dziedzic', 'Kot', 'Stasiak', 'Stankiewicz', 'Piątek', 'Jóźwiak', 'Urban', 'Dobrowolski',
  'Pawlik', 'Kruk', 'Domagała', 'Piasecki', 'Wierzbicki', 'Karpiński', 'Jastrzębski', 'Polak', 'Zięba', 'Janicki',
  'Wójtowicz', 'Stefański', 'Sosnowski', 'Bednarek', 'Majchrzak', 'Bielecki', 'Małecki', 'Maj', 'Sowa', 'Milczarek',
  'Gołębiowski', 'Grzelak', 'Kaczor', 'Pająk', 'Bielski', 'Rogalski', 'Skiba', 'Matuszewski', 'Bednarski', 'Kuczyński',
  'Grzybowski', 'Rybak', 'Bogusz', 'Hajduk', 'Ptak', 'Kasprzak', 'Siwiec', 'Rakowski', 'Fijałkowski', 'Kalisz',
  'Wrona', 'Sroka', 'Grzegorczyk', 'Pietrzyk', 'Drozd', 'Kurowski', 'Florczak', 'Radomski', 'Sadecki', 'Żurek',
];

export interface ForeignPool {
  nationality: string;
  first: string[];
  last: string[];
}

export const FOREIGN_POOLS: ForeignPool[] = [
  {
    nationality: 'Czechy',
    first: ['Tomáš', 'Jakub', 'Ondřej', 'Lukáš', 'Matěj', 'Petr', 'Vojtěch', 'Adam'],
    last: ['Novotný', 'Dvořák', 'Černý', 'Procházka', 'Kučera', 'Veselý', 'Horák', 'Marek', 'Pokorný', 'Hájek'],
  },
  {
    nationality: 'Słowacja',
    first: ['Martin', 'Peter', 'Marek', 'Juraj', 'Michal', 'Samuel', 'Dominik'],
    last: ['Kováč', 'Horváth', 'Baláž', 'Tóth', 'Varga', 'Szabó', 'Lukáč', 'Mráz'],
  },
  {
    nationality: 'Ukraina',
    first: ['Ołeksandr', 'Andrij', 'Dmytro', 'Wołodymyr', 'Serhij', 'Maksym', 'Bohdan', 'Taras'],
    last: ['Szewczenko', 'Kowalenko', 'Bondarenko', 'Tkaczenko', 'Kraweć', 'Melnyk', 'Łysenko', 'Moroz', 'Hnatiuk'],
  },
  {
    nationality: 'Portugalia',
    first: ['João', 'Tiago', 'Rui', 'Diogo', 'Pedro', 'Nuno', 'Rafael', 'Gonçalo'],
    last: ['Silva', 'Ferreira', 'Costa', 'Pereira', 'Almeida', 'Carvalho', 'Moreira', 'Teixeira', 'Lopes'],
  },
  {
    nationality: 'Hiszpania',
    first: ['Álvaro', 'Iván', 'Sergio', 'Javier', 'Pablo', 'Adrián', 'Raúl', 'Íñigo'],
    last: ['García', 'Martínez', 'López', 'Sánchez', 'Romero', 'Navarro', 'Torres', 'Domínguez', 'Gil'],
  },
  {
    nationality: 'Brazylia',
    first: ['Lucas', 'Gabriel', 'Matheus', 'Vinícius', 'Thiago', 'Felipe', 'Caio', 'Wellington'],
    last: ['Santos', 'Oliveira', 'Souza', 'Rodrigues', 'Lima', 'Gomes', 'Ribeiro', 'Barbosa', 'Araújo'],
  },
  {
    nationality: 'Szwecja',
    first: ['Erik', 'Oscar', 'Viktor', 'Gustav', 'Albin', 'Linus', 'Emil'],
    last: ['Lindqvist', 'Bergström', 'Holm', 'Sandberg', 'Nyström', 'Ekdahl', 'Wikström'],
  },
  {
    nationality: 'Serbia',
    first: ['Nikola', 'Marko', 'Stefan', 'Luka', 'Filip', 'Miloš', 'Uroš'],
    last: ['Jovanović', 'Petrović', 'Nikolić', 'Marković', 'Đorđević', 'Stojanović', 'Ilić', 'Pavlović'],
  },
];

export const TOWNS = [
  'Wierzbno', 'Zalesie', 'Rudnica', 'Brzezno', 'Mostki', 'Borowiec', 'Krzemienica', 'Jarosławiec Górny',
  'Dębogóra', 'Lipowiec', 'Sosnówka', 'Grabownica', 'Modrzewie', 'Olszyny', 'Kamionka Wielka', 'Złotopole',
  'Białogród', 'Czarnolesie', 'Wysokie Brzegi', 'Jeziorany Nowe', 'Kozielin', 'Radzimin', 'Starogrodzisk',
  'Nowa Ostrowa', 'Gródek nad Wisłą', 'Puszczykowo Małe', 'Hutniki', 'Kopalnie', 'Pszczelin', 'Zawierzyn',
  'Biskupice Morskie', 'Bystrzyca Dolna', 'Kruszwiec', 'Łomnica', 'Mielno Górne', 'Nadodrze', 'Przybrzeże',
  'Skalnik', 'Turów Nowy', 'Węglin',
];

export const CLUB_PREFIXES = ['KS', 'MKS', 'GKS', 'RKS', 'LKS', 'OKS', '', '', '', ''];

export const CLUB_CORES = [
  'Orzeł', 'Hutnik', 'Stal', 'Warta', 'Gwardia', 'Unia', 'Sokół', 'Górnik', 'Olimpia', 'Polonia',
  'Sparta', 'Victoria', 'Czarni', 'Błękitni', 'Granit', 'Kolejarz', 'Włókniarz', 'Start', 'Iskra', 'Promień',
  'Rozwój', 'Zryw', 'Concordia', 'Avia', 'Huragan', 'Grom', 'Piast', 'Znicz', 'Bałtyk', 'Energetyk',
];

export const CLUB_COLORS: [string, string][] = [
  ['#dc2626', '#ffffff'], ['#2563eb', '#ffffff'], ['#16a34a', '#ffffff'], ['#facc15', '#1e3a8a'],
  ['#0f172a', '#ffffff'], ['#7c3aed', '#ffffff'], ['#ea580c', '#0f172a'], ['#0891b2', '#ffffff'],
  ['#be123c', '#facc15'], ['#15803d', '#facc15'], ['#1e40af', '#dc2626'], ['#ffffff', '#dc2626'],
  ['#854d0e', '#ffffff'], ['#0d9488', '#0f172a'], ['#db2777', '#0f172a'], ['#475569', '#facc15'],
];
