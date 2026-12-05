/* =========================================================
   Stage 2 — map content
   Every coordinate and fact below was checked against a source
   (listed per entry). Photos are the client's own or openly licensed
   Wikimedia Commons images (credited per entry) — nothing here is invented.
   Coordinates: [longitude, latitude]
   ========================================================= */
window.MIZO_MAP = (() => {
  const CATEGORIES = {
    nature:       { label: 'Nature & landscapes',        color: '#004e4e' },
    culture:      { label: 'Culture & heritage',         color: '#bf202a' },
    festivals:    { label: 'Festivals & events',         color: '#d73d96' },
    adventure:    { label: 'Adventure & trekking',       color: '#f9db02' },
    stays:        { label: 'Authentic stays',            color: '#2b2e7e' },
    architecture: { label: 'Architecture & spirituality', color: '#221e1d' },
  };

  const WP = (t) => 'https://en.wikipedia.org/wiki/' + t;
  const II = 'https://www.incredibleindia.gov.in/en/';

  const DESTINATIONS = [
    {
      id: 'phawngpui', name: 'Phawngpui', alt: 'Blue Mountain', district: 'Lawngtlai',
      ll: [93.0388, 22.6315], cats: ['nature', 'adventure'], photo: 'assets/img/web/phawngpui.jpg',
      credit: { by: 'Yathin S Krishnappa', license: 'CC BY-SA 3.0', url: 'https://commons.wikimedia.org/wiki/File:2007-blue-mtn-farpak.jpg' },
      desc: 'The highest peak in Mizoram at 2,157 m, rising in the south-east of the state near the Myanmar border.',
      activities: ['Mountain trekking', 'Ridge-top views over the southern hills', 'Forest and birdlife'],
      sources: [WP('Phawngpui')],
    },
    {
      id: 'reiek', name: 'Reiek', alt: 'Reiek Hills', district: 'Mamit',
      ll: [92.603, 23.678], cats: ['nature', 'adventure', 'stays', 'festivals'], photo: 'assets/img/reiek-hills.jpg',
      desc: 'A 1,465 m hill 29 km from Aizawl. On a clear day the plains of Bangladesh are visible from the top. Reiek also has a heritage village and hosts the annual Anthurium Festival.',
      activities: ['Hike to the summit viewpoint', 'Walk through the heritage village', 'Anthurium Festival — three days of dance, music, crafts and food'],
      bestTime: 'Anthurium Festival: usually September or October',
      sources: [WP('Reiek'), II + 'festivals-and-events/anthurium-festival'],
    },
    {
      id: 'hmuifang', name: 'Hmuifang', district: 'Aizawl',
      ll: [92.7577, 23.4499], cats: ['nature', 'adventure'], photo: 'assets/img/web/hmuifang.jpg',
      credit: { by: 'Coolcolney', license: 'CC BY-SA 3.0', url: 'https://commons.wikimedia.org/wiki/File:Hmuifang_Mountain_Side.jpg' },
      desc: 'A 1,619 m mountain about 50 km from Aizawl, its forest protected since the time of the Mizo chiefs.',
      activities: ['Forest walks', 'Hilltop views', 'Birdwatching'],
      sources: [WP('Hmuifang')],
    },
    {
      id: 'vantawng', name: 'Vantawng Falls', alt: 'Vantawng Khawhthla', district: 'Serchhip',
      ll: [92.7625, 23.2569], cats: ['nature'], photo: 'assets/img/web/vantawng.jpg',
      credit: { by: 'Bodhisattwa', license: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Vantawng_waterfall_in_Mizoram.JPG' },
      desc: 'The highest uninterrupted waterfall in Mizoram, 5 km south of Thenzawl and about 92 km from Aizawl.',
      activities: ['Waterfall viewpoint', 'Combine with the handloom town of Thenzawl'],
      sources: [WP('Vantawng_Falls')],
    },
    {
      id: 'tuirihiau', name: 'Tuirihiau Falls', district: 'Serchhip',
      ll: [92.7491, 23.237], cats: ['nature'], photo: 'assets/img/tuirihiau-waterfall-in-mizoram.jpg',
      desc: 'A waterfall close to Vantawng in Serchhip district.',
      activities: ['Waterfall walks', 'Photography'],
      sources: ['https://www.wikidata.org/wiki/Q60760448'],
    },
    {
      id: 'thenzawl', name: 'Thenzawl', district: 'Serchhip',
      ll: [92.75, 23.32], cats: ['culture'], photo: 'assets/img/web/thenzawl.jpg', caption: 'Log cottages at the Thenzawl golf course',
      credit: { by: 'Joseph Lalrintluanga', license: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Thenzawl_gold_course_log_house.jpg' },
      desc: 'A centre of the traditional Mizo handloom industry, where puans are still woven by hand.',
      activities: ['See traditional weaving', 'Shop for handwoven puans'],
      sources: [WP('Thenzawl')],
    },
    {
      id: 'tamdil', name: 'Tam Dil', alt: 'Ṭam Dil lake', district: 'Saitual',
      ll: [92.9528, 23.7389], cats: ['nature'], photo: 'assets/img/tamdil-lake.jpg',
      desc: 'A natural lake 6 km from Saitual and 110 km from Aizawl, home to rare amphibians and snakes. The Tourism Department runs a holiday resort here.',
      activities: ['Lakeside walks', 'Boating', 'Wildlife spotting'],
      sources: [WP('Tam_Dil')],
    },
    {
      id: 'aizawl', name: 'Aizawl', district: 'Aizawl',
      ll: [92.718, 23.7278], cats: ['culture'], photo: 'assets/img/web/aizawl.jpg', caption: 'Downtown Aizawl',
      credit: { by: 'The Crazy Biker', license: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:DowntownAizawl.png' },
      desc: 'The capital, built along a series of ridges at an average 1,132 m. The starting point for most journeys into Mizoram.',
      activities: ['Ridge-top city views', 'Markets and local food', 'Museums and churches'],
      sources: [WP('Aizawl')],
    },
    {
      id: 'lammual', name: 'Lammual', alt: 'Chapchar Kut grounds', district: 'Aizawl',
      ll: [92.7188, 23.7286], cats: ['festivals', 'culture'], photo: 'assets/img/web/chapchar-kut.jpg', caption: 'Chapchar Kut 2023',
      credit: { by: 'Unknown author', license: 'GODL-India', url: 'https://commons.wikimedia.org/wiki/File:Chapchar_Kut_2023.jpg' },
      desc: 'The central Aizawl ground where the state-level Chapchar Kut spring festival is celebrated.',
      activities: ['Chapchar Kut dances, including Cheraw', 'Traditional music, art and cuisine'],
      bestTime: 'Chapchar Kut: March',
      sources: ['https://www.chinlandguardian.com/18841/', 'https://www.newsonair.gov.in/chapchar-kut-mizorams-spring-festival-celebrates-mizo-culture-featuring-traditional-dances-music-art-cuisine'],
    },
    {
      id: 'museum', name: 'Mizoram State Museum', district: 'Aizawl',
      ll: [92.7158, 23.738], cats: ['culture'], photo: 'assets/img/mizoram-state-musuem.jpeg',
      desc: 'An ethnographic museum in Aizawl spread over four floors, including a dedicated textile gallery.',
      activities: ['Textile, ethnology and history galleries', 'Archaeology terrace'],
      sources: [WP('Mizoram_State_Museum')],
    },
    {
      id: 'solomon', name: "Solomon's Temple", district: 'Aizawl',
      ll: [92.6884, 23.7478], cats: ['architecture'], photo: 'assets/img/solomon-temple-aizawl-2.jpg',
      desc: 'A large non-denominational church in Aizawl, built by the Kohhran Thianghlim (“The Holy Church”), which was founded in 1984.',
      activities: ['Architecture', 'Quiet grounds and gardens'],
      sources: [WP("Solomon's_Temple,_Aizawl")],
    },
    {
      id: 'falkawn', name: 'Falkawn', alt: 'Zokhua — Mizo typical village', district: 'Aizawl',
      ll: [92.7282, 23.6242], cats: ['culture', 'stays'], photo: 'assets/img/falkawn.jpg', caption: 'Zokhua, Falkawn',
      desc: 'A model Mizo village about 18 km from Aizawl, set up as a cultural centre in 1992. It now runs as a living museum with traditional houses and a zawlbuk (bachelors’ dormitory).',
      activities: ['Traditional houses and zawlbuk', 'Living-museum demonstrations', 'Thalfavang Kut celebrations'],
      sources: [II + 'mizoram/aizawl/zokhua-falkawn', 'https://newsonair.gov.in/mizorams-living-museum-attracts-over-9600-visitors-in-first-year/'],
    },
    {
      id: 'sialsuk', name: 'Sialsuk', district: 'Aizawl',
      ll: [92.7528, 23.3974], cats: ['stays'], photo: 'assets/img/web/sialsuk.jpg',
      credit: { by: 'R london', license: 'CC BY-SA 3.0', url: 'https://commons.wikimedia.org/wiki/File:Town_of_Sialsuk_in_Mizoram,_India_-_panoramio.jpg' },
      desc: 'A village in Aizawl district, featured in the brand’s “Stay a Little Longer” campaign.',
      activities: ['Village life', 'Hill views'],
      note: 'Campaign location from the brandbook — stay details to be confirmed.',
      sources: [WP('Sialsuk')],
    },
    {
      id: 'palak', name: 'Palak Dil', alt: 'Pala Tipo', district: 'Siaha',
      ll: [92.9425, 22.3403], cats: ['nature'], photo: 'assets/img/web/palak-dil.jpg',
      credit: { by: 'Unknown author', license: 'GODL-India', url: 'https://commons.wikimedia.org/wiki/File:Palak_Dil.jpg' },
      desc: 'The largest lake in Mizoram, near Phura village. It lies at the heart of Palak Wildlife Sanctuary, inside the Indo-Burma biodiversity hotspot.',
      activities: ['Lake and wetland wildlife', 'Mara villages of the far south'],
      sources: [WP('Palak_Dil')],
    },
    {
      id: 'dampa', name: 'Dampa Tiger Reserve', district: 'Mamit',
      ll: [92.3667, 23.5667], cats: ['nature', 'adventure'], photo: 'assets/img/web/dampa.jpg',
      credit: { by: 'Coolcolney', license: 'CC BY-SA 3.0', url: 'https://commons.wikimedia.org/wiki/File:Dampa_Tiger_Reserve_Forest.jpg' },
      desc: 'The largest wildlife sanctuary in Mizoram, about 500 km² of forest at 800–1,100 m. It was declared a tiger reserve in 1994.',
      activities: ['Wildlife and forest landscapes'],
      sources: [WP('Dampa_Tiger_Reserve')],
    },
    {
      id: 'murlen', name: 'Murlen National Park', district: 'Champhai',
      ll: [93.30, 23.6169], cats: ['nature', 'adventure'], photo: 'assets/img/murlen-leopard.jpg', caption: 'Leopard · representative photo',
      desc: 'A 200 km² national park close to the Chin Hills, about 245 km east of Aizawl.',
      activities: ['Forest trekking', 'Birdwatching'],
      sources: [WP('Murlen_National_Park')],
    },
    {
      id: 'lengteng', name: 'Lengteng Wildlife Sanctuary', district: 'Saitual',
      ll: [93.2167, 23.8333], cats: ['nature', 'adventure'], photo: 'assets/img/web/lengteng.jpg', caption: 'Red-spot Jezebel butterfly, photographed in the sanctuary',
      credit: { by: 'Dr. Raju Kasambe', license: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Red-spot_Jezebel_Delias_descombesi_by_Dr._Raju_Kasambe_DSC_6160_(47).jpg' },
      desc: 'Alpine forest holding the second-highest peak in Mizoram, protected for its rare birds.',
      activities: ['Birdwatching', 'High-forest trekking'],
      sources: [WP('Lengteng_Wildlife_Sanctuary')],
    },
    {
      id: 'champhai', name: 'Champhai', district: 'Champhai',
      ll: [93.329, 23.456], cats: ['culture', 'nature'], photo: 'assets/img/web/champhai.jpg', caption: 'Champhai from the south',
      credit: { by: 'Bogman', license: 'CC BY-SA 3.0', url: 'https://commons.wikimedia.org/wiki/File:Champhai,_Mizoram,_from_south,_with_Zotlang_in_the_foreground.jpg' },
      desc: 'One of the oldest Mizo settlements, at about 1,678 m near the Myanmar border. Unusually for Mizoram, the town sits in a valley.',
      activities: ['Valley landscapes', 'Border-town markets'],
      sources: [WP('Champhai')],
    },
    {
      id: 'lunglei', name: 'Lunglei', district: 'Lunglei',
      ll: [92.73, 22.88], cats: ['culture'], photo: 'assets/img/web/lunglei.jpg', caption: 'Lunglei from Zotlang',
      credit: { by: 'R london', license: 'CC BY-SA 3.0', url: 'https://commons.wikimedia.org/wiki/File:View_of_Lunglei_from_Zotlang_area_in_Mizoram_-_panoramio.jpg' },
      desc: 'The second-largest town in Mizoram, on a ridge at 729 m. It was capital of the British South Lushai Hills from 1889 to 1898.',
      activities: ['Ridge town walks', 'Base for the southern hills'],
      sources: [WP('Lunglei')],
    },
  ];

  /* ---------- Getting here ---------- */
  const STATIONS = [
    { name: 'Guwahati', ll: [91.7507, 26.1821], note: 'Assam' },
    { name: 'Lumding Jn', ll: [93.1766, 25.7502], note: 'Assam' },
    { name: 'New Haflong', ll: [93.0321, 25.148], note: 'Assam' },
    { name: 'Badarpur Jn', ll: [92.5562, 24.8651], note: 'Assam' },
    { name: 'Katakhal Jn', ll: [92.6266, 24.8355], note: 'Assam' },
    { name: 'Bairabi', ll: [92.5413, 24.196], note: 'Mizoram' },
    { name: 'Hortoki', ll: [92.6282, 24.0779], note: 'Mizoram' },
    { name: 'Kawnpui', ll: [92.6454, 23.9952], note: 'Mizoram' },
    { name: 'Mualkhang', ll: [92.6641, 23.9013], note: 'Mizoram' },
    { name: 'Sairang', ll: [92.6512, 23.7982], note: 'Mizoram · for Aizawl' },
  ];

  const AIRPORTS = {
    AJL: { name: 'Lengpui Airport', code: 'AJL', ll: [92.6204, 23.8384] },
    CCU: { name: 'Kolkata', code: 'CCU', ll: [88.4467, 22.6547], freq: 'Main connection — several flights a day' },
    GAU: { name: 'Guwahati', code: 'GAU', ll: [91.5858, 26.1061], freq: 'Periodic / seasonal' },
    IMF: { name: 'Imphal', code: 'IMF', ll: [93.8928, 24.7576], freq: 'Periodic / seasonal' },
  };

  const ROUTES = {
    train: {
      title: 'By rail to Sairang',
      kicker: 'Train',
      photo: 'assets/img/sairang-station.jpg', caption: 'Sairang railway station',
      text: [
        'The Bairabi–Sairang line opened on 13 September 2025, giving Aizawl its first railway connection to the rest of India.',
        'Trains run from Guwahati through the Barak Valley junctions of Badarpur and Katakhal. From Bairabi they climb through 45 tunnels and over 55 major bridges to Sairang, about 20 km from central Aizawl.',
      ],
      facts: [
        ['Services at launch', 'Sairang–Delhi (Anand Vihar) Rajdhani Express · Sairang–Guwahati Express · Sairang–Kolkata Express'],
        ['Last mile', 'Sairang → Aizawl ≈ 21 km by road (NH108)'],
      ],
      caveat: 'Route drawn schematically through verified station locations. For timings, check Indian Railways / IRCTC.',
      sources: [WP('Bairabi–Sairang_line'), 'https://morungexpress.com/aizawl-gets-direct-rail-links-to-delhi-guwahati-kolkata'],
    },
    flight: {
      title: 'By air to Lengpui',
      kicker: 'Flight',
      photo: 'assets/img/lengpui-airport.jpg', caption: 'Lengpui Airport',
      text: [
        'Lengpui Airport (AJL) is in Mamit district, about 30 km by road from Aizawl. It was the first airport in India built by a state government.',
        'Kolkata is the main air link. Guwahati and Imphal flights run periodically, and other cities usually connect through Kolkata or Guwahati.',
      ],
      facts: [
        ['Airlines (2026)', 'IndiGo · Air India'],
        ['Into Aizawl', 'Lengpui → Aizawl ≈ 30 km by road (NH108)'],
        ['Good to know', 'Low cloud and mist can delay or divert flights'],
      ],
      caveat: 'Flight paths are indicative. Routes change seasonally, so check with the airlines.',
      sources: [WP('Lengpui_Airport'), 'https://happyfares.in/blog/aizawl-lengpui-airport-guide-2026/'],
    },
    road: {
      title: 'By road into the hills',
      kicker: 'Road',
      photo: 'assets/img/misty-hills.jpg', caption: 'Morning mist over the hills',
      text: [
        'The main road gateway is from Silchar in Assam along NH306. It crosses into Mizoram at Vairengte and passes Kolasib on the way to Aizawl.',
        'From Tripura, roads from Agartala enter western Mizoram and climb through Mamit district to the capital.',
      ],
      facts: [
        ['Silchar → Aizawl', '≈ 171 km · via Vairengte & Kolasib (NH306)'],
        ['Agartala → Aizawl', '≈ 319 km'],
      ],
      caveat: 'Road lines follow OpenStreetMap routing. Hill roads are slow, so allow extra time.',
      sources: [WP('Vairengte'), WP('Kolasib'), 'https://www.openstreetmap.org'],
    },
  };

  return { CATEGORIES, DESTINATIONS, STATIONS, AIRPORTS, ROUTES };
})();
