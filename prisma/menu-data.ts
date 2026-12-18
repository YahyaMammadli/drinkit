export type MenuSlug = "coffee" | "not-coffee" | "cold" | "food" | "desserts";
export type Serving = "cup" | "glass" | "shot" | "pour" | "kids" | "juice" | "piece";

export type MenuItem = {
  slug: MenuSlug;
  name: string;
  nameEn: string;
  nameAz: string;
  description: string;
  descriptionEn: string;
  descriptionAz: string;
  price: number;
  serving: Serving;
  milk?: boolean;
  winter?: boolean;
};

type Row = [MenuSlug, string, string, string, string, string, string, number, Serving, ("milk" | "winter")[]?];

const ROWS: Row[] = [
  ["coffee", "Американо", "Americano", "Amerikano", "Эспрессо и горячая вода", "Espresso and hot water", "Espresso və isti su", 235, "cup"],
  ["coffee", "Американо декаф", "Decaf americano", "Kofeinsiz amerikano", "Американо на кофе без кофеина", "Americano made with decaf", "Kofeinsiz qəhvə ilə amerikano", 265, "cup"],
  ["coffee", "Эспрессо двойной", "Double espresso", "İkiqat espresso", "Двойная порция эспрессо", "A double shot of espresso", "İkiqat espresso porsiyası", 195, "shot"],
  ["coffee", "Латте", "Latte", "Latte", "Эспрессо и много молока", "Espresso with lots of steamed milk", "Espresso və bol süd", 285, "cup", ["milk"]],
  ["coffee", "Латте декаф", "Decaf latte", "Kofeinsiz latte", "Латте на кофе без кофеина", "Latte made with decaf", "Kofeinsiz qəhvə ilə latte", 285, "cup", ["milk"]],
  ["coffee", "Капучино декаф", "Decaf cappuccino", "Kofeinsiz kapuçino", "Капучино на кофе без кофеина", "Cappuccino made with decaf", "Kofeinsiz qəhvə ilə kapuçino", 285, "cup", ["milk"]],
  ["coffee", "Капучино лоукаф", "Low-caf cappuccino", "Az kofeinli kapuçino", "Капучино с пониженным содержанием кофеина", "Cappuccino with less caffeine", "Az kofeinli kapuçino", 285, "cup", ["milk"]],
  ["coffee", "Латте с сырной пенкой", "Latte with cheese foam", "Pendir köpüklü latte", "Латте под солёно-сливочной сырной пенкой", "Latte topped with salty-creamy cheese foam", "Duzlu-qaymaqlı pendir köpüyü ilə latte", 380, "cup", ["milk"]],
  ["coffee", "Капучино с сырной пенкой", "Cappuccino with cheese foam", "Pendir köpüklü kapuçino", "Капучино под сырной пенкой", "Cappuccino topped with cheese foam", "Pendir köpüyü ilə kapuçino", 380, "cup", ["milk"]],
  ["coffee", "Латте Малина с сырной пенкой", "Raspberry latte with cheese foam", "Moruqlu latte, pendir köpüyü ilə", "Латте с малиной под сырной пенкой", "Raspberry latte topped with cheese foam", "Moruqlu latte, üstü pendir köpüyü", 395, "cup", ["milk"]],
  ["coffee", "Мокко", "Mocha", "Mokko", "Эспрессо, шоколад и молоко", "Espresso, chocolate and milk", "Espresso, şokolad və süd", 365, "cup", ["milk"]],
  ["coffee", "Мокко малиновый", "Raspberry mocha", "Moruqlu mokko", "Мокко с малиной", "Mocha with raspberry", "Moruqlu mokko", 375, "cup", ["milk"]],
  ["coffee", "Мокко на фундучном", "Hazelnut milk mocha", "Fındıq südü ilə mokko", "Мокко на фундучном молоке", "Mocha made with hazelnut milk", "Fındıq südü ilə mokko", 375, "cup"],
  ["coffee", "Раф ванильный", "Vanilla raf", "Vanilli raf", "Эспрессо, сливки и ваниль", "Espresso, cream and vanilla", "Espresso, qaymaq və vanil", 365, "cup", ["milk"]],
  ["coffee", "Латте Солёная карамель", "Salted caramel latte", "Duzlu karamelli latte", "Латте с солёной карамелью", "Latte with salted caramel", "Duzlu karamelli latte", 325, "cup", ["milk"]],
  ["coffee", "Латте Солёная карамель с коко-боллами", "Salted caramel latte with coco balls", "Kokos topları ilə duzlu karamelli latte", "Латте с солёной карамелью и хрустящими кокосовыми шариками", "Salted caramel latte with crunchy coco balls", "Xırtıldayan kokos topları ilə duzlu karamelli latte", 365, "cup", ["milk"]],
  ["coffee", "Латте Протеин Ваниль", "Vanilla protein latte", "Vanilli proteinli latte", "Латте с ванильным протеином", "Latte with vanilla protein", "Vanil proteinli latte", 405, "cup", ["milk"]],
  ["coffee", "Латте Двойной протеин Ваниль", "Double vanilla protein latte", "İkiqat vanilli proteinli latte", "Латте с двойной порцией ванильного протеина", "Latte with a double scoop of vanilla protein", "İkiqat vanil proteinli latte", 470, "cup", ["milk"]],
  ["coffee", "Латте Двойной протеин Ваниль декаф", "Decaf double vanilla protein latte", "Kofeinsiz ikiqat vanilli proteinli latte", "Декаф-латте с двойной порцией ванильного протеина", "Decaf latte with a double scoop of vanilla protein", "İkiqat vanil proteinli kofeinsiz latte", 465, "cup", ["milk"]],
  ["coffee", "Капучино Энергия Протеин", "Energy protein cappuccino", "Enerji proteinli kapuçino", "Капучино с протеином и энергетическим комплексом", "Cappuccino with protein and an energy boost", "Protein və enerji kompleksi ilə kapuçino", 470, "cup", ["milk"]],
  ["coffee", "Фильтр Суматра Гайо Беланги", "Sumatra Gayo filter", "Sumatra Qayo filtr qəhvəsi", "Фильтр-кофе из Суматры, регион Гайо", "Batch-brew filter coffee from Gayo, Sumatra", "Sumatranın Qayo bölgəsindən filtr qəhvə", 235, "cup"],
  ["coffee", "Фильтр пряный Суматра Гайо Беланги", "Spiced Sumatra Gayo filter", "Ədviyyatlı Sumatra Qayo filtri", "Фильтр-кофе из Суматры с пряностями", "Sumatra filter coffee with spices", "Ədviyyatlı Sumatra filtr qəhvəsi", 295, "cup"],
  ["coffee", "Воронка Суматра Гайо Беланги", "Sumatra Gayo V60", "Sumatra Qayo V60", "Ручное заваривание в воронке V60", "Hand-brewed in a V60", "V60-da əl ilə dəmlənib", 355, "pour"],
  ["coffee", "Фильтр Бархатный бленд", "Velvet blend filter", "Məxməri blend filtri", "Фильтр-кофе на мягком бархатном бленде", "Batch-brew filter of our smooth velvet blend", "Yumşaq məxməri blenddən filtr qəhvə", 285, "cup"],
  ["coffee", "Фильтр пряный Бархатный бленд", "Spiced velvet blend filter", "Ədviyyatlı məxməri blend filtri", "Бархатный бленд с пряностями", "Velvet blend filter with spices", "Ədviyyatlı məxməri blend", 355, "cup"],
  ["coffee", "Воронка Бархатный бленд", "Velvet blend V60", "Məxməri blend V60", "Бархатный бленд, заваренный в воронке V60", "Velvet blend hand-brewed in a V60", "V60-da dəmlənmiş məxməri blend", 355, "pour"],
  ["coffee", "Горячий бамбл", "Hot bumble", "İsti bambl", "Эспрессо, апельсиновый сок и карамель — горячая версия", "Espresso, orange juice and caramel, served hot", "Espresso, portağal şirəsi və karamel, isti", 465, "cup"],
  ["coffee", "Латте Мандарин-османтус и розовый перец", "Tangerine osmanthus pink pepper latte", "Mandarin-osmantus və çəhrayı istiotlu latte", "Латте с мандарином, цветами османтуса и розовым перцем", "Latte with tangerine, osmanthus and pink pepper", "Mandarin, osmantus və çəhrayı istiotlu latte", 395, "cup", ["milk", "winter"]],
  ["coffee", "Раф Мандарин-османтус и розовый перец", "Tangerine osmanthus pink pepper raf", "Mandarin-osmantus və çəhrayı istiotlu raf", "Сливочный раф с мандарином, османтусом и розовым перцем", "Creamy raf with tangerine, osmanthus and pink pepper", "Mandarin, osmantus və çəhrayı istiotlu qaymaqlı raf", 475, "cup", ["winter"]],
  ["coffee", "Латте Имбирное печенье с муссом", "Gingerbread latte with mousse", "Mussla zəncəfilli peçenye latte", "Латте со вкусом имбирного печенья и пряным муссом", "Gingerbread latte with spiced mousse", "Ədviyyatlı mussla zəncəfilli peçenye dadlı latte", 415, "cup", ["milk", "winter"]],
  ["coffee", "Раф Имбирное печенье", "Gingerbread raf", "Zəncəfilli peçenye raf", "Сливочный раф со вкусом имбирного печенья", "Creamy raf with a gingerbread flavour", "Zəncəfilli peçenye dadlı qaymaqlı raf", 415, "cup", ["winter"]],
  ["coffee", "Латте Имбирное печенье с сырной пенкой", "Gingerbread latte with cheese foam", "Pendir köpüklü zəncəfilli peçenye latte", "Латте с имбирным печеньем под сырной пенкой", "Gingerbread latte topped with cheese foam", "Pendir köpüyü ilə zəncəfilli peçenye latte", 435, "cup", ["milk", "winter"]],

  ["cold", "Айс Латте", "Iced latte", "Buzlu latte", "Эспрессо, молоко и лёд", "Espresso and milk over ice", "Espresso, süd və buz", 385, "glass", ["milk"]],
  ["cold", "Айс Латте с сырной пенкой", "Iced latte with cheese foam", "Pendir köpüklü buzlu latte", "Айс латте под сырной пенкой", "Iced latte topped with cheese foam", "Pendir köpüyü ilə buzlu latte", 480, "glass", ["milk"]],
  ["cold", "Айс Латте декаф", "Iced decaf latte", "Kofeinsiz buzlu latte", "Айс латте на кофе без кофеина", "Iced latte made with decaf", "Kofeinsiz qəhvə ilə buzlu latte", 335, "glass", ["milk"]],
  ["cold", "Айс Американо", "Iced americano", "Buzlu amerikano", "Эспрессо, холодная вода и лёд", "Espresso, cold water and ice", "Espresso, soyuq su və buz", 315, "glass"],
  ["cold", "Айс Американо декаф", "Iced decaf americano", "Kofeinsiz buzlu amerikano", "Айс американо на кофе без кофеина", "Iced americano made with decaf", "Kofeinsiz qəhvə ilə buzlu amerikano", 275, "glass"],
  ["cold", "Айс Латте Протеин Ваниль", "Iced vanilla protein latte", "Buzlu vanilli proteinli latte", "Айс латте с ванильным протеином", "Iced latte with vanilla protein", "Vanil proteinli buzlu latte", 405, "glass", ["milk"]],
  ["cold", "Айс Латте Двойной протеин Ваниль декаф", "Iced decaf double vanilla protein latte", "Kofeinsiz ikiqat proteinli buzlu latte", "Декаф айс латте с двойной порцией протеина", "Iced decaf latte with a double scoop of protein", "İkiqat proteinli kofeinsiz buzlu latte", 515, "glass", ["milk"]],
  ["cold", "Айс Латте Энергия на кокосовом", "Iced energy latte with coconut milk", "Kokos südü ilə buzlu enerji latte", "Айс латте на кокосовом молоке с энергетическим комплексом", "Iced coconut milk latte with an energy boost", "Enerji kompleksi ilə kokos südlü buzlu latte", 475, "glass"],
  ["cold", "Айс Мокко", "Iced mocha", "Buzlu mokko", "Эспрессо, шоколад, молоко и лёд", "Espresso, chocolate and milk over ice", "Espresso, şokolad, süd və buz", 445, "glass", ["milk"]],
  ["cold", "Айс Мокко малиновый", "Iced raspberry mocha", "Buzlu moruqlu mokko", "Айс мокко с малиной", "Iced mocha with raspberry", "Moruqlu buzlu mokko", 465, "glass", ["milk"]],
  ["cold", "Айс Мокко на фундучном", "Iced hazelnut milk mocha", "Fındıq südü ilə buzlu mokko", "Айс мокко на фундучном молоке", "Iced mocha made with hazelnut milk", "Fındıq südü ilə buzlu mokko", 430, "glass"],
  ["cold", "Айс Латте Солёная карамель с коко-боллами", "Iced salted caramel latte with coco balls", "Kokos topları ilə buzlu duzlu karamelli latte", "Айс латте с солёной карамелью и кокосовыми шариками", "Iced salted caramel latte with coco balls", "Kokos topları ilə buzlu duzlu karamelli latte", 375, "glass", ["milk"]],
  ["cold", "Айс Матча-латте", "Iced matcha latte", "Buzlu matça latte", "Матча, молоко и лёд", "Matcha and milk over ice", "Matça, süd və buz", 385, "glass", ["milk"]],
  ["cold", "Айс Матча-латте на кокосовом", "Iced coconut matcha latte", "Kokos südü ilə buzlu matça latte", "Матча на кокосовом молоке со льдом", "Matcha with coconut milk over ice", "Kokos südü ilə buzlu matça", 385, "glass"],
  ["cold", "Айс Матча-латте с сырной пенкой", "Iced matcha latte with cheese foam", "Pendir köpüklü buzlu matça latte", "Айс матча-латте под сырной пенкой", "Iced matcha latte topped with cheese foam", "Pendir köpüyü ilə buzlu matça latte", 430, "glass", ["milk"]],
  ["cold", "Айс Матча-латте Двойной протеин", "Iced double protein matcha latte", "İkiqat proteinli buzlu matça latte", "Айс матча-латте с двойной порцией протеина", "Iced matcha latte with a double scoop of protein", "İkiqat proteinli buzlu matça latte", 515, "glass", ["milk"]],
  ["cold", "Айс Ходзича-латте", "Iced hojicha latte", "Buzlu xodzica latte", "Обжаренный японский чай ходзича с молоком и льдом", "Roasted Japanese hojicha with milk over ice", "Qovrulmuş yapon xodzica çayı, süd və buz", 395, "glass", ["milk"]],
  ["cold", "Айс Ходзича-латте Солёная карамель", "Iced salted caramel hojicha latte", "Buzlu duzlu karamelli xodzica latte", "Айс ходзича-латте с солёной карамелью", "Iced hojicha latte with salted caramel", "Duzlu karamelli buzlu xodzica latte", 395, "glass", ["milk"]],
  ["cold", "Айс Какао", "Iced cocoa", "Buzlu kakao", "Какао с молоком и льдом", "Cocoa and milk over ice", "Süd və buzla kakao", 410, "glass", ["milk"]],
  ["cold", "Айс Какао с сырной пенкой", "Iced cocoa with cheese foam", "Pendir köpüklü buzlu kakao", "Айс какао под сырной пенкой", "Iced cocoa topped with cheese foam", "Pendir köpüyü ilə buzlu kakao", 460, "glass", ["milk"]],
  ["cold", "Айс Цикорий-латте Карамель", "Iced caramel chicory latte", "Buzlu karamelli sikori latte", "Цикорий с молоком и карамелью, без кофеина", "Chicory with milk and caramel, caffeine-free", "Südlü və karamelli sikori, kofeinsiz", 265, "glass", ["milk"]],
  ["cold", "Айс Цикорий Латте Протеин", "Iced protein chicory latte", "Buzlu proteinli sikori latte", "Цикорий-латте с протеином и льдом", "Chicory latte with protein over ice", "Proteinli buzlu sikori latte", 465, "glass", ["milk"]],
  ["cold", "Бамбл-матча", "Bumble matcha", "Bambl matça", "Матча, апельсиновый сок и карамель со льдом", "Matcha, orange juice and caramel over ice", "Buzlu matça, portağal şirəsi və karamel", 475, "glass"],
  ["cold", "Апельсиновый сок", "Orange juice", "Portağal şirəsi", "Свежевыжатый апельсиновый сок", "Freshly squeezed orange juice", "Təzə sıxılmış portağal şirəsi", 425, "juice"],

  ["not-coffee", "Матча-капучино", "Matcha cappuccino", "Matça kapuçino", "Матча с густой молочной пеной", "Matcha with thick milk foam", "Qatı süd köpüyü ilə matça", 295, "cup", ["milk"]],
  ["not-coffee", "Матча-латте на кокосовом", "Coconut matcha latte", "Kokos südü ilə matça latte", "Матча на кокосовом молоке", "Matcha with coconut milk", "Kokos südü ilə matça", 295, "cup"],
  ["not-coffee", "Матча-латте с сырной пенкой", "Matcha latte with cheese foam", "Pendir köpüklü matça latte", "Матча-латте под сырной пенкой", "Matcha latte topped with cheese foam", "Pendir köpüyü ilə matça latte", 390, "cup", ["milk"]],
  ["not-coffee", "Матча-латте Двойной протеин", "Double protein matcha latte", "İkiqat proteinli matça latte", "Матча-латте с двойной порцией протеина", "Matcha latte with a double scoop of protein", "İkiqat proteinli matça latte", 475, "cup", ["milk"]],
  ["not-coffee", "Матча-латте Коллаген на кокосовом", "Collagen coconut matcha latte", "Kollagenli kokos matça latte", "Матча на кокосовом молоке с коллагеном", "Matcha with coconut milk and collagen", "Kollagenli kokos südlü matça", 425, "cup"],
  ["not-coffee", "Ходзича-капучино", "Hojicha cappuccino", "Xodzica kapuçino", "Обжаренный японский чай ходзича с молочной пеной", "Roasted Japanese hojicha with milk foam", "Süd köpüyü ilə qovrulmuş yapon xodzica çayı", 295, "cup", ["milk"]],
  ["not-coffee", "Ходзича-латте Солёная карамель", "Salted caramel hojicha latte", "Duzlu karamelli xodzica latte", "Ходзича-латте с солёной карамелью", "Hojicha latte with salted caramel", "Duzlu karamelli xodzica latte", 395, "cup", ["milk"]],
  ["not-coffee", "Какао", "Cocoa", "Kakao", "Горячее какао на молоке", "Hot cocoa made with milk", "Südlü isti kakao", 325, "cup", ["milk"]],
  ["not-coffee", "Какао с сырной пенкой", "Cocoa with cheese foam", "Pendir köpüklü kakao", "Какао под сырной пенкой", "Cocoa topped with cheese foam", "Pendir köpüyü ilə kakao", 405, "cup", ["milk"]],
  ["not-coffee", "Бэйбичино-какао", "Babyccino cocoa", "Bebiçino kakao", "Небольшое какао для детей", "A small cocoa for kids", "Uşaqlar üçün kiçik kakao", 255, "kids"],
  ["not-coffee", "Цикорий-латте Карамель", "Caramel chicory latte", "Karamelli sikori latte", "Цикорий с молоком и карамелью, без кофеина", "Chicory with milk and caramel, caffeine-free", "Südlü və karamelli sikori, kofeinsiz", 265, "cup", ["milk"]],
  ["not-coffee", "Цикорий Латте Протеин", "Protein chicory latte", "Proteinli sikori latte", "Цикорий-латте с протеином", "Chicory latte with protein", "Proteinli sikori latte", 460, "cup", ["milk"]],
  ["not-coffee", "Чай Эрл Грей", "Earl Grey tea", "Erl Qrey çayı", "Чёрный чай с бергамотом", "Black tea with bergamot", "Berqamotlu qara çay", 175, "cup"],
  ["not-coffee", "Гун Тин Пуэр", "Gong Ting pu-erh", "Qun Tin puer", "Выдержанный китайский пуэр", "Aged Chinese pu-erh tea", "Yaşlandırılmış Çin puer çayı", 195, "cup"],
  ["not-coffee", "Зелёный чай Японская липа", "Japanese linden green tea", "Yapon cökəli yaşıl çay", "Зелёный чай с японской липой", "Green tea with Japanese linden", "Yapon cökəsi ilə yaşıl çay", 225, "cup"],
  ["not-coffee", "Чай Чабрец-ходзича", "Thyme hojicha tea", "Kəklikotulu xodzica çayı", "Обжаренная ходзича с чабрецом", "Roasted hojicha with thyme", "Kəklikotu ilə qovrulmuş xodzica", 175, "cup"],
  ["not-coffee", "Чай Улун с манго", "Mango oolong tea", "Manqolu ulun çayı", "Улун с кусочками манго", "Oolong tea with mango", "Manqo ilə ulun çayı", 175, "cup"],
  ["not-coffee", "Иван-чай с облепихой", "Fireweed tea with sea buckthorn", "Çaytikanlı İvan-çay", "Травяной иван-чай с облепихой", "Herbal fireweed tea with sea buckthorn", "Çaytikanı ilə bitki İvan-çayı", 155, "cup"],
  ["not-coffee", "Чай с ягодами и травами", "Berry and herb tea", "Giləmeyvə və otlar çayı", "Травяной чай с ягодами", "Herbal tea with berries", "Giləmeyvəli bitki çayı", 225, "cup"],
  ["not-coffee", "Чай-латте Мандарин-османтус и розовый перец", "Tangerine osmanthus pink pepper chai latte", "Mandarin-osmantus və çəhrayı istiotlu çay-latte", "Чай-латте с мандарином, османтусом и розовым перцем", "Chai latte with tangerine, osmanthus and pink pepper", "Mandarin, osmantus və çəhrayı istiotlu çay-latte", 395, "cup", ["milk", "winter"]],
  ["not-coffee", "Матча-латте Мандарин-османтус и розовый перец", "Tangerine osmanthus pink pepper matcha latte", "Mandarin-osmantus və çəhrayı istiotlu matça latte", "Матча-латте с мандарином, османтусом и розовым перцем", "Matcha latte with tangerine, osmanthus and pink pepper", "Mandarin, osmantus və çəhrayı istiotlu matça latte", 395, "cup", ["milk", "winter"]],
  ["not-coffee", "Ходзича Мандарин-османтус и розовый перец", "Tangerine osmanthus pink pepper hojicha", "Mandarin-osmantus və çəhrayı istiotlu xodzica", "Ходзича с мандарином, османтусом и розовым перцем", "Hojicha with tangerine, osmanthus and pink pepper", "Mandarin, osmantus və çəhrayı istiotlu xodzica", 495, "cup", ["milk", "winter"]],
  ["not-coffee", "Ходзича Имбирное печенье с муссом", "Gingerbread hojicha with mousse", "Mussla zəncəfilli peçenye xodzica", "Ходзича со вкусом имбирного печенья и пряным муссом", "Gingerbread hojicha with spiced mousse", "Ədviyyatlı mussla zəncəfilli peçenye dadlı xodzica", 435, "cup", ["milk", "winter"]],
  ["not-coffee", "Матча-латте Имбирное печенье с муссом", "Gingerbread matcha latte with mousse", "Mussla zəncəfilli peçenye matça latte", "Матча-латте со вкусом имбирного печенья и муссом", "Gingerbread matcha latte with mousse", "Mussla zəncəfilli peçenye dadlı matça latte", 415, "cup", ["milk", "winter"]],
  ["not-coffee", "Какао Имбирное печенье с муссом", "Gingerbread cocoa with mousse", "Mussla zəncəfilli peçenye kakao", "Какао со вкусом имбирного печенья и муссом", "Gingerbread cocoa with mousse", "Mussla zəncəfilli peçenye dadlı kakao", 415, "cup", ["milk", "winter"]],
  ["not-coffee", "Какао Имбирное печенье с сырной пенкой", "Gingerbread cocoa with cheese foam", "Pendir köpüklü zəncəfilli peçenye kakao", "Какао с имбирным печеньем под сырной пенкой", "Gingerbread cocoa topped with cheese foam", "Pendir köpüyü ilə zəncəfilli peçenye kakao", 435, "cup", ["milk", "winter"]],
  ["not-coffee", "Брусничный Глинтвейн", "Lingonberry mulled drink", "Mərcanlı qlintvein", "Безалкогольный глинтвейн из брусники с пряностями", "Non-alcoholic lingonberry mulled drink with spices", "Ədviyyatlı mərcanlı alkoqolsuz qlintvein", 295, "cup", ["winter"]],
  ["not-coffee", "Пунш Облепиха-имбирь", "Sea buckthorn ginger punch", "Çaytikanı-zəncəfil punşu", "Горячий пунш из облепихи и имбиря", "Hot sea buckthorn and ginger punch", "Çaytikanı və zəncəfildən isti punş", 295, "cup", ["winter"]],

  ["food", "Сырники", "Syrniki", "Sırniki", "Творожные сырники", "Cottage cheese pancakes", "Kəsmik sırnikləri", 265, "piece"],
  ["food", "Панини с цыплёнком и вялеными томатами", "Chicken and sun-dried tomato panini", "Toyuq və qurudulmuş pomidorlu panini", "Горячий панини с цыплёнком и вялеными томатами", "Hot panini with chicken and sun-dried tomatoes", "Toyuq və qurudulmuş pomidorlu isti panini", 265, "piece"],
  ["food", "Панини с омлетом и беконом", "Omelette and bacon panini", "Omlet və bekonlu panini", "Горячий панини с омлетом и беконом", "Hot panini with omelette and bacon", "Omlet və bekonlu isti panini", 335, "piece"],
  ["food", "Панини с пастрами из говядины", "Beef pastrami panini", "Mal əti pastramili panini", "Горячий панини с говяжьей пастрами", "Hot panini with beef pastrami", "Mal əti pastramili isti panini", 325, "piece"],
  ["food", "Скрэмбл-боул с индейкой", "Turkey scramble bowl", "Hinduşkalı skrembl-boul", "Скрэмбл с индейкой в боуле", "Scrambled eggs with turkey in a bowl", "Hinduşkalı skrembl, boulda", 445, "piece"],
  ["food", "Гриль-ролл с цыплёнком барбекю", "BBQ chicken grill roll", "Barbekü toyuqlu qril-roll", "Ролл на гриле с цыплёнком в соусе барбекю", "Grilled roll with BBQ chicken", "Barbekü sousunda toyuqlu qril-roll", 375, "piece"],
  ["food", "Белковый омлет с цыплёнком", "Egg white omelette with chicken", "Toyuqlu ağ omlet", "Омлет из белков с цыплёнком", "Egg white omelette with chicken", "Toyuq ilə yumurta ağından omlet", 290, "piece"],
  ["food", "Боул с киноа и тунцом", "Quinoa and tuna bowl", "Kinoa və tunlu boul", "Киноа, тунец и свежие овощи", "Quinoa, tuna and fresh vegetables", "Kinoa, tun balığı və təzə tərəvəz", 425, "piece"],
  ["food", "Гриль-маффин с беконом и омлетом", "Bacon and omelette grill muffin", "Bekon və omletli qril-maffin", "Английский маффин с беконом и омлетом", "English muffin with bacon and omelette", "Bekon və omletli ingilis maffini", 295, "piece"],
  ["food", "Двойной гриль-чиз с чеддером и ветчиной", "Double grilled cheese with cheddar and ham", "Çeddar və vetçinalı ikiqat qril-çiz", "Сэндвич на гриле с чеддером и ветчиной", "Grilled sandwich with cheddar and ham", "Çeddar və vetçinalı qril sendviç", 300, "piece"],
  ["food", "Творог с персиком", "Cottage cheese with peach", "Şaftalılı kəsmik", "Нежный творог с персиком", "Soft cottage cheese with peach", "Şaftalı ilə zərif kəsmik", 180, "piece"],
  ["food", "Фокачча с индейкой и брусникой", "Turkey and lingonberry focaccia", "Hinduşka və mərcanlı fokaçça", "Фокачча с индейкой и брусничным соусом", "Focaccia with turkey and lingonberry sauce", "Hinduşka və mərcan sousu ilə fokaçça", 495, "piece", ["winter"]],
  ["food", "Пита с рваной индейкой и брусникой", "Pulled turkey and lingonberry pita", "Didilmiş hinduşka və mərcanlı pita", "Пита с рваной индейкой и брусникой", "Pita with pulled turkey and lingonberry", "Didilmiş hinduşka və mərcanlı pita", 455, "piece", ["winter"]],

  ["desserts", "Печенье мисо и белый шоколад", "Miso white chocolate cookie", "Miso və ağ şokoladlı peçenye", "Печенье с мисо и белым шоколадом", "Cookie with miso and white chocolate", "Miso və ağ şokoladlı peçenye", 125, "piece"],
  ["desserts", "Кекс лимонный", "Lemon loaf", "Limonlu keks", "Лимонный кекс с глазурью", "Glazed lemon loaf cake", "Şirəli limonlu keks", 115, "piece"],
  ["desserts", "Чизкейк Эрл Грей", "Earl Grey cheesecake", "Erl Qrey çizkeyki", "Чизкейк с чаем Эрл Грей", "Cheesecake infused with Earl Grey", "Erl Qrey çaylı çizkeyk", 335, "piece"],
  ["desserts", "Чизкейк Мандариновый", "Tangerine cheesecake", "Mandarinli çizkeyk", "Чизкейк с мандарином", "Cheesecake with tangerine", "Mandarinli çizkeyk", 355, "piece", ["winter"]],
  ["desserts", "Батончик с кокосом, вишней и малиной", "Coconut, cherry and raspberry bar", "Kokos, albalı və moruqlu batonçik", "Батончик без сахара с кокосом, вишней и малиной", "No-added-sugar bar with coconut, cherry and raspberry", "Şəkərsiz kokos, albalı və moruqlu batonçik", 175, "piece"],
  ["desserts", "Батончик с кешью и апельсином", "Cashew and orange bar", "Keşyu və portağallı batonçik", "Батончик с кешью и апельсином", "Bar with cashews and orange", "Keşyu və portağallı batonçik", 175, "piece"],
  ["desserts", "Батончик с фиником и ириской", "Date and toffee bar", "Xurma və iriskalı batonçik", "Батончик с финиками и ириской", "Bar with dates and toffee", "Xurma və iriskalı batonçik", 175, "piece"],
  ["desserts", "Ириска с фисташкой и кардамоном", "Pistachio cardamom toffee", "Püstə və hilli iriska", "Сливочная ириска с фисташкой и кардамоном", "Creamy toffee with pistachio and cardamom", "Püstə və hil ilə qaymaqlı iriska", 70, "piece"],
  ["desserts", "Ириска с попкорном", "Popcorn toffee", "Popkornlu iriska", "Сливочная ириска с попкорном", "Creamy toffee with popcorn", "Popkorn ilə qaymaqlı iriska", 70, "piece"],
  ["desserts", "Ириска с морской солью", "Sea salt toffee", "Dəniz duzlu iriska", "Сливочная ириска с морской солью", "Creamy toffee with sea salt", "Dəniz duzu ilə qaymaqlı iriska", 70, "piece"],
];

export const DRINKIT_MENU: MenuItem[] = ROWS.map(([slug, name, nameEn, nameAz, description, descriptionEn, descriptionAz, price, serving, flags = []]) => ({
  slug, name, nameEn, nameAz, description, descriptionEn, descriptionAz, price, serving,
  milk: flags.includes("milk"),
  winter: flags.includes("winter"),
}));

export type ShopSeed = {
  name: string;
  nameEn: string;
  nameAz: string;
  address: string;
  addressEn: string;
  addressAz: string;
  openingHours: string;
  openingHoursEn: string;
  openingHoursAz: string;
};

const DAILY = { openingHours: "07:30–23:00, вс с 09:00", openingHoursEn: "07:30–23:00, Sun from 09:00", openingHoursAz: "07:30–23:00, bazar 09:00-dan" };

export const BAKU_SHOPS: ShopSeed[] = [
  {
    name: "drinkit Xaqani", nameEn: "drinkit Xaqani", nameAz: "drinkit Xaqani",
    address: "Баку, ул. Хагани, 66G", addressEn: "Baku, 66G Khagani St", addressAz: "Bakı, Xaqani küç., 66G",
    ...DAILY,
  },
  {
    name: "drinkit Univerium", nameEn: "drinkit Univerium", nameAz: "drinkit Univerium",
    address: "Баку, ул. Джейхунбека Гаджибейли, 132b, Univerium", addressEn: "Baku, 132b Jeyhunbey Hajibeyli St, Univerium", addressAz: "Bakı, Ceyhunbəy Hacıbəyli küç., 132b, Univerium",
    ...DAILY,
  },
  {
    name: "drinkit SABAH.city", nameEn: "drinkit SABAH.city", nameAz: "drinkit SABAH.city",
    address: "Баку, ул. Казымага Керимова, SABAH.city, 1 этаж", addressEn: "Baku, Kazimaga Kerimov St, SABAH.city, 1st floor", addressAz: "Bakı, Kazımağa Kərimov küç., SABAH.city, 1-ci mərtəbə",
    openingHours: "пн–пт 08:30–19:30", openingHoursEn: "Mon–Fri 08:30–19:30", openingHoursAz: "B.e.–C. 08:30–19:30",
  },
];

export const DEMO_SHOP: ShopSeed = {
  name: "drinkit на Тверской", nameEn: "drinkit Tverskaya", nameAz: "drinkit Tverskaya",
  address: "Москва, ул. Тверская, 7", addressEn: "Moscow, 7 Tverskaya St", addressAz: "Moskva, Tverskaya küç., 7",
  openingHours: "08:00–22:00", openingHoursEn: "08:00–22:00", openingHoursAz: "08:00–22:00",
};

export const OPTION_TRANSLATIONS: Record<string, { nameEn: string; nameAz: string }> = {
  "Молоко": { nameEn: "Milk", nameAz: "Süd" },
  "Добавки": { nameEn: "Extras", nameAz: "Əlavələr" },
  "Обычное": { nameEn: "Regular", nameAz: "Adi" },
  "Овсяное": { nameEn: "Oat", nameAz: "Yulaf" },
  "Кокосовое": { nameEn: "Coconut", nameAz: "Kokos" },
  "Безлактозное": { nameEn: "Lactose-free", nameAz: "Laktozasız" },
  "Сироп ваниль": { nameEn: "Vanilla syrup", nameAz: "Vanil siropu" },
  "Сироп карамель": { nameEn: "Caramel syrup", nameAz: "Karamel siropu" },
  "Доп. шот эспрессо": { nameEn: "Extra espresso shot", nameAz: "Əlavə espresso şotu" },
};
