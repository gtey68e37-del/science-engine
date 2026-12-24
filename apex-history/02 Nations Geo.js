'use strict';

// ============================================================================
// APEX HISTORY - NATIONS, REAL PROVINCE COORDINATES & HISTORICAL ERAS (02-nations-geo.js)
// ============================================================================

// ============================================================================
// SECTION 1: CORE NATION PRESETS WITH REAL-WORLD PROVINCE COORDINATES (lon, lat)
// ============================================================================
const NATION_PRESETS = {
  '818': { ar: 'مصر', en: 'Egypt', flag: '🇪🇬', color: '#b5892e', tier: 4, ideo: 'republic', coastal: true, form: { min: 13, req: ['760','400'], ar: 'الدولة المملوكية العربية', en: 'Great Arab Empire', flag: '🦅', color: '#c28b1a' }, provs: [['القاهرة','Cairo',31.24,30.04,'trade'],['الإسكندرية','Alexandria',29.92,31.20,'trade'],['الجيزة','Giza',30.90,29.85,'tech'],['الدلتا','Delta',31.05,30.95,'wheat'],['سيناء','Sinai',33.80,29.50,'oil'],['أسيوط','Asyut',31.18,27.18,'wheat'],['أسوان','Aswan',32.90,24.09,'iron'],['البحر الأحمر','Red Sea',33.82,26.70,'oil'],['مطروح','Matrouh',27.24,31.35,'oil']] },
  '682': { ar: 'السعودية', en: 'Saudi Arabia', flag: '🇸🇦', color: '#2e6f40', tier: 4, ideo: 'monarchy', coastal: true, form: { min: 12, req: ['887','512'], ar: 'خلافة الجزيرة العربية', en: 'Arabian Caliphate', flag: '⚔️', color: '#1b5e30' }, provs: [['الرياض','Riyadh',46.72,24.71,'tech'],['مكة المكرمة','Makkah',39.85,21.39,'trade'],['المدينة المنورة','Madinah',39.61,24.52,'wheat'],['الشرقية','Eastern Prov',49.50,26.20,'oil'],['عسير','Asir',42.50,18.22,'wheat'],['تبوك','Tabuk',36.57,28.38,'iron'],['حائل','Hail',41.69,27.51,'wheat'],['نجران','Najran',44.13,17.49,'oil']] },
  '792': { ar: 'تركيا', en: 'Turkey', flag: '🇹🇷', color: '#9e2a2b', tier: 4, ideo: 'republic', coastal: true, form: { min: 12, req: ['300','100'], ar: 'الدولة العثمانية العظمى', en: 'Ottoman Empire', flag: '☪️', color: '#8b1a1a' }, provs: [['أنقرة','Ankara',32.86,39.93,'tech'],['إسطنبول','Istanbul',28.98,41.01,'trade'],['إزمير','Izmir',27.14,38.42,'trade'],['أنطاليا','Antalya',30.71,36.90,'wheat'],['قونية','Konya',32.48,37.87,'wheat'],['طرابزون','Trabzon',39.72,41.00,'iron'],['أرضروم','Erzurum',41.27,39.90,'iron']] },
  '840': { ar: 'الولايات المتحدة', en: 'United States', flag: '🇺🇸', color: '#335c81', tier: 5, ideo: 'democracy', coastal: true, provs: [['واشنطن','Washington DC',-77.04,38.91,'tech'],['نيويورك','New York',-74.01,40.71,'trade'],['كاليفورنيا','California',-119.42,36.78,'tech'],['تكساس','Texas',-99.90,31.97,'oil'],['فلوريدا','Florida',-81.52,27.66,'trade'],['إلينوي','Illinois',-89.40,40.63,'wheat'],['بنسلفانيا','Pennsylvania',-77.19,41.20,'iron'],['أوهايو','Ohio',-82.91,40.42,'iron'],['أريزونا','Arizona',-111.09,34.05,'iron'],['كولورادو','Colorado',-105.78,39.55,'iron'],['سياتل','Seattle',-122.33,47.61,'tech'],['ألاسكا','Alaska',-149.90,61.22,'oil'],['ميشيغان','Michigan',-84.56,44.31,'iron'],['جورجيا','Georgia',-83.50,32.17,'wheat']] },
  '156': { ar: 'الصين', en: 'China', flag: '🇨🇳', color: '#8f3026', tier: 5, ideo: 'communism', coastal: true, form: { min: 16, req: ['496'], ar: 'إمبراطورية التنين', en: 'Celestial Empire', flag: '🐉', color: '#a8201a' }, provs: [['بكين','Beijing',116.41,39.90,'tech'],['شنغهاي','Shanghai',121.47,31.23,'trade'],['قوانغدونغ','Guangdong',113.26,23.13,'trade'],['سيتشوان','Sichuan',104.07,30.57,'wheat'],['شينجيانغ','Xinjiang',87.62,43.83,'oil'],['التبت','Tibet',91.17,29.65,'iron'],['منشوريا','Manchuria',125.32,43.82,'iron'],['خنان','Henan',113.62,34.75,'wheat'],['يوننان','Yunnan',102.71,25.04,'iron'],['فوجيان','Fujian',119.30,26.07,'trade'],['شانشي','Shaanxi',108.94,34.34,'iron'],['منغوليا الداخلية','Inner Mongolia',111.75,40.84,'iron']] },
  '643': { ar: 'روسيا', en: 'Russia', flag: '🇷🇺', color: '#3a623c', tier: 5, ideo: 'republic', coastal: true, form: { min: 17, req: ['804','112'], ar: 'الإمبراطورية الروسية', en: 'Russian Empire', flag: '🦅', color: '#284d2a' }, provs: [['موسكو','Moscow',37.62,55.75,'tech'],['سانت بطرسبرغ','St. Petersburg',30.34,59.93,'trade'],['الأورال','Urals',60.61,56.84,'iron'],['سيبيريا الغربية','W. Siberia',73.37,54.99,'oil'],['سيبيريا الشرقية','E. Siberia',104.30,52.29,'iron'],['ياكوتيا','Yakutia',129.73,62.04,'iron'],['الشرق الأقصى','Far East',131.89,43.12,'trade'],['فولغوغراد','Volgograd',44.51,48.70,'wheat'],['قازان','Kazan',49.12,55.79,'oil'],['نوفوسيبيرسك','Novosibirsk',82.93,55.01,'tech'],['كراسنودار','Krasnodar',38.98,45.04,'wheat'],['مورمانسك','Murmansk',33.08,68.97,'iron']] },
  '276': { ar: 'ألمانيا', en: 'Germany', flag: '🇩🇪', color: '#555b66', tier: 5, ideo: 'democracy', coastal: true, form: { min: 10, req: ['040','616'], ar: 'الإمبراطورية الألمانية', en: 'German Empire', flag: '🦅', color: '#3b404a' }, provs: [['برلين','Berlin',13.40,52.52,'tech'],['بافاريا','Bavaria',11.58,48.14,'iron'],['هامبورغ','Hamburg',9.99,53.55,'trade'],['فرانكفورت','Frankfurt',8.68,50.11,'trade'],['ساكسونيا','Saxony',13.74,51.05,'iron'],['كولونيا','Cologne',6.96,50.94,'iron']] },
  '250': { ar: 'فرنسا', en: 'France', flag: '🇫🇷', color: '#2b4c7e', tier: 5, ideo: 'democracy', coastal: true, form: { min: 10, req: ['056','724'], ar: 'الإمبراطورية الفرنسية', en: 'French Empire', flag: '⚜️', color: '#1d3963' }, provs: [['باريس','Paris',2.35,48.86,'tech'],['ليون','Lyon',4.83,45.76,'iron'],['مارسيليا','Marseille',5.37,43.30,'trade'],['بوردو','Bordeaux',-0.58,44.84,'wheat'],['نورماندي','Normandy',-0.37,49.18,'wheat'],['ستراسبورغ','Strasbourg',7.75,48.57,'iron']] },
  '826': { ar: 'المملكة المتحدة', en: 'United Kingdom', flag: '🇬🇧', color: '#8e3b46', tier: 5, ideo: 'democracy', coastal: true, form: { min: 9, req: ['372'], ar: 'الإمبراطورية البريطانية', en: 'British Empire', flag: '👑', color: '#7a2833' }, provs: [['لندن','London',-0.13,51.51,'trade'],['مانشستر','Manchester',-2.24,53.48,'iron'],['اسكتلندا','Scotland',-3.19,55.95,'oil'],['ويلز','Wales',-3.18,51.48,'iron']] },
  '380': { ar: 'إيطاليا', en: 'Italy', flag: '🇮🇹', color: '#477a4e', tier: 4, ideo: 'democracy', coastal: true, form: { min: 9, req: ['300','724'], ar: 'الإمبراطورية الرومانية', en: 'Roman Empire', flag: '🦅', color: '#7d2222' }, provs: [['روما','Rome',12.50,41.90,'tech'],['ميلانو','Milan',9.19,45.46,'iron'],['نابولي','Naples',14.27,40.85,'trade'],['صقلية','Sicily',13.36,38.12,'wheat']] },
  '724': { ar: 'إسبانيا', en: 'Spain', flag: '🇪🇸', color: '#a8842c', tier: 4, ideo: 'democracy', coastal: true, provs: [['مدريد','Madrid',-3.70,40.42,'tech'],['برشلونة','Barcelona',2.17,41.39,'trade'],['إشبيلية','Seville',-5.98,37.39,'wheat'],['فالنسيا','Valencia',-0.38,39.47,'trade']] },
  '356': { ar: 'الهند', en: 'India', flag: '🇮🇳', color: '#a65e2e', tier: 5, ideo: 'democracy', coastal: true, provs: [['دلهي','Delhi',77.21,28.61,'tech'],['مومباي','Mumbai',72.88,19.08,'trade'],['كولكاتا','Kolkata',88.36,22.57,'trade'],['تشيناي','Chennai',80.27,13.08,'trade'],['بنغالور','Bengaluru',77.59,12.97,'tech'],['راجستان','Rajasthan',74.22,27.02,'iron'],['البنجاب','Punjab',75.34,31.15,'wheat'],['حيدر أباد','Hyderabad',78.49,17.39,'tech']] },
  '392': { ar: 'اليابان', en: 'Japan', flag: '🇯🇵', color: '#a3485a', tier: 5, ideo: 'democracy', coastal: true, provs: [['طوكيو','Tokyo',139.69,35.69,'tech'],['أوساكا','Osaka',135.50,34.69,'trade'],['هوكايدو','Hokkaido',141.35,43.06,'wheat'],['كيوشو','Kyushu',130.40,33.59,'iron']] },
  '076': { ar: 'البرازيل', en: 'Brazil', flag: '🇧🇷', color: '#3b7345', tier: 4, ideo: 'republic', coastal: true, provs: [['برازيليا','Brasilia',-47.88,-15.79,'tech'],['ساو باولو','Sao Paulo',-46.63,-23.55,'trade'],['ريو دي جانيرو','Rio de Janeiro',-43.17,-22.91,'oil'],['الأمازون','Amazonas',-60.02,-3.12,'wheat'],['باهيا','Bahia',-38.50,-12.97,'wheat'],['ميناس','Minas Gerais',-43.94,-19.92,'iron'],['بارانا','Parana',-49.27,-25.43,'wheat'],['بارا','Para',-48.50,-1.46,'iron']] },
  '124': { ar: 'كندا', en: 'Canada', flag: '🇨🇦', color: '#9c4343', tier: 4, ideo: 'democracy', coastal: true, provs: [['أوتاوا','Ottawa',-75.70,45.42,'tech'],['تورنتو','Toronto',-79.38,43.65,'trade'],['كيبيك','Quebec',-71.21,46.81,'iron'],['فانكوفر','Vancouver',-123.12,49.28,'trade'],['ألبرتا','Alberta',-113.49,53.54,'oil'],['مانيتوبا','Manitoba',-97.14,49.90,'wheat'],['نوناڤوت','Nunavut',-68.52,63.75,'iron'],['يوكون','Yukon',-135.06,60.72,'iron']] },
  '036': { ar: 'أستراليا', en: 'Australia', flag: '🇦🇺', color: '#346888', tier: 4, ideo: 'democracy', coastal: true, provs: [['كانبرا','Canberra',149.13,-35.28,'tech'],['سيدني','Sydney',151.21,-33.87,'trade'],['ملبورن','Melbourne',144.96,-37.81,'trade'],['بريزبن','Brisbane',153.03,-27.47,'iron'],['بيرث','Perth',115.86,-31.95,'oil'],['أديلايد','Adelaide',138.60,-34.93,'wheat'],['داروين','Darwin',130.84,-12.46,'iron']] },
  '364': { ar: 'إيران', en: 'Iran', flag: '🇮🇷', color: '#3e7d62', tier: 4, ideo: 'republic', coastal: true, form: { min: 11, req: ['368'], ar: 'الإمبراطورية الفارسية', en: 'Persian Empire', flag: '🦁', color: '#2b634b' }, provs: [['طهران','Tehran',51.39,35.69,'tech'],['أصفهان','Isfahan',51.67,32.65,'iron'],['شيراز','Shiraz',52.53,29.59,'wheat'],['تبريز','Tabriz',46.29,38.08,'iron'],['مشهد','Mashhad',59.60,36.26,'wheat'],['الأهواز','Ahvaz',48.67,31.32,'oil']] },
  '368': { ar: 'العراق', en: 'Iraq', flag: '🇮🇶', color: '#5c7338', tier: 3, ideo: 'republic', coastal: true, provs: [['بغداد','Baghdad',44.36,33.31,'trade'],['البصرة','Basra',47.78,30.51,'oil'],['الموصل','Mosul',43.16,36.34,'wheat'],['أربيل','Erbil',44.01,36.19,'oil']] },
  '012': { ar: 'الجزائر', en: 'Algeria', flag: '🇩🇿', color: '#356b48', tier: 3, ideo: 'republic', coastal: true, provs: [['الجزائر','Algiers',3.06,36.75,'trade'],['وهران','Oran',-0.63,35.70,'trade'],['قسنطينة','Constantine',6.61,36.36,'wheat'],['ورقلة','Ouargla',5.32,31.95,'oil'],['تمنراست','Tamanrasset',5.52,22.78,'iron'],['بشار','Bechar',-2.22,31.62,'oil']] },
  '504': { ar: 'المغرب', en: 'Morocco', flag: '🇲🇦', color: '#8f3545', tier: 3, ideo: 'monarchy', coastal: true, provs: [['الرباط','Rabat',-6.85,34.02,'tech'],['الدار البيضاء','Casablanca',-7.59,33.57,'trade'],['مراكش','Marrakech',-7.98,31.63,'wheat'],['فاس','Fes',-5.00,34.03,'wheat'],['أكادير','Agadir',-9.60,30.43,'iron']] },
  '434': { ar: 'ليبيا', en: 'Libya', flag: '🇱🇾', color: '#2b6150', tier: 2, ideo: 'republic', coastal: true, provs: [['طرابلس','Tripoli',13.19,32.89,'trade'],['بنغازي','Benghazi',20.07,32.12,'oil'],['سبها','Sabha',14.43,27.04,'oil'],['مصراتة','Misrata',15.09,32.38,'iron']] },
  '729': { ar: 'السودان', en: 'Sudan', flag: '🇸🇩', color: '#8c5a2b', tier: 2, ideo: 'republic', coastal: true, provs: [['الخرطوم','Khartoum',32.56,15.50,'trade'],['بورتسودان','Port Sudan',37.22,19.62,'trade'],['دارفور','Darfur',25.35,13.63,'iron'],['الأبيض','El Obeid',30.22,13.18,'wheat'],['عطبرة','Atbara',33.98,17.70,'wheat']] },
  '784': { ar: 'الإمارات', en: 'UAE', flag: '🇦🇪', color: '#2f6e6d', tier: 3, ideo: 'monarchy', coastal: true, provs: [['أبوظبي','Abu Dhabi',54.37,24.45,'oil'],['دبي','Dubai',55.27,25.20,'trade']] },
  '410': { ar: 'كوريا الجنوبية', en: 'South Korea', flag: '🇰🇷', color: '#3b6598', tier: 4, ideo: 'democracy', coastal: true, provs: [['سيول','Seoul',126.98,37.57,'tech'],['بوسان','Busan',129.08,35.18,'trade']] },
  '032': { ar: 'الأرجنتين', en: 'Argentina', flag: '🇦🇷', color: '#4d7ea8', tier: 3, ideo: 'republic', coastal: true, provs: [['بوينس آيرس','Buenos Aires',-58.38,-34.60,'trade'],['قرطبة','Cordoba',-64.18,-31.42,'wheat'],['مندوزا','Mendoza',-68.85,-32.89,'oil']] },
  '484': { ar: 'المكسيك', en: 'Mexico', flag: '🇲🇽', color: '#2e6f56', tier: 4, ideo: 'republic', coastal: true, provs: [['مكسيكو سيتي','Mexico City',-99.13,19.43,'tech'],['مونتيري','Monterrey',-100.32,25.69,'iron'],['غوادالاخارا','Guadalajara',-103.35,20.66,'wheat'],['فيراكروز','Veracruz',-96.13,19.17,'oil']] },
  '760': { ar: 'سوريا', en: 'Syria', flag: '🇸🇾', color: '#7d3232', tier: 2, ideo: 'republic', coastal: true, provs: [['دمشق','Damascus',36.28,33.51,'trade'],['حلب','Aleppo',37.16,36.20,'iron'],['حمص','Homs',36.72,34.73,'wheat'],['اللاذقية','Latakia',35.78,35.53,'trade']] },
  '400': { ar: 'الأردن', en: 'Jordan', flag: '🇯🇴', color: '#356361', tier: 2, ideo: 'monarchy', coastal: false, provs: [['عمان','Amman',35.93,31.95,'tech'],['إربد','Irbid',35.85,32.56,'wheat'],['العقبة','Aqaba',35.01,29.53,'trade']] },
  '788': { ar: 'تونس', en: 'Tunisia', flag: '🇹🇳', color: '#9c3b4d', tier: 2, ideo: 'republic', coastal: true, provs: [['تونس','Tunis',10.18,36.81,'trade'],['صفاقس','Sfax',10.76,34.74,'oil'],['سوسة','Sousse',10.64,35.83,'wheat']] },
  '231': { ar: 'إثيوبيا', en: 'Ethiopia', flag: '🇪🇹', color: '#5c7338', tier: 3, ideo: 'republic', coastal: false, provs: [['أديس أبابا','Addis Ababa',38.74,9.03,'tech'],['أمهرا','Amhara',37.90,11.60,'wheat'],['أوروميا','Oromia',39.27,8.54,'wheat']] },
  '566': { ar: 'نيجيريا', en: 'Nigeria', flag: '🇳🇬', color: '#366b43', tier: 3, ideo: 'republic', coastal: true, provs: [['أبوجا','Abuja',7.50,9.06,'tech'],['لاغوس','Lagos',3.38,6.52,'trade'],['كانو','Kano',8.59,12.00,'wheat'],['بورت هاركورت','Port Harcourt',7.05,4.82,'oil']] },
  '710': { ar: 'جنوب أفريقيا', en: 'South Africa', flag: '🇿🇦', color: '#2e6b62', tier: 3, ideo: 'democracy', coastal: true, provs: [['بريتوريا','Pretoria',28.23,-25.75,'tech'],['جوهانسبرغ','Johannesburg',28.05,-26.20,'iron'],['كيب تاون','Cape Town',18.42,-33.92,'trade'],['ديربان','Durban',31.02,-29.86,'trade']] },
  '616': { ar: 'بولندا', en: 'Poland', flag: '🇵🇱', color: '#9e4756', tier: 4, ideo: 'democracy', coastal: true, provs: [['وارسو','Warsaw',21.01,52.23,'tech'],['كراكوف','Krakow',19.94,50.06,'iron'],['غدانسك','Gdansk',18.65,54.35,'trade']] },
  '804': { ar: 'أوكرانيا', en: 'Ukraine', flag: '🇺🇦', color: '#a88c32', tier: 4, ideo: 'democracy', coastal: true, provs: [['كييف','Kyiv',30.52,50.45,'tech'],['خاركيف','Kharkiv',36.23,49.99,'iron'],['أوديسا','Odesa',30.72,46.48,'trade'],['لفيف','Lviv',24.03,49.84,'wheat']] },
  '360': { ar: 'إندونيسيا', en: 'Indonesia', flag: '🇮🇩', color: '#963a3a', tier: 4, ideo: 'republic', coastal: true, provs: [['جاكرتا','Jakarta',106.85,-6.21,'trade'],['سورابايا','Surabaya',112.75,-7.25,'trade'],['سومطرة','Sumatra',101.45,0.51,'oil'],['كاليمانتان','Kalimantan',116.83,-1.24,'oil']] },
  '586': { ar: 'باكستان', en: 'Pakistan', flag: '🇵🇰', color: '#2e6b43', tier: 4, ideo: 'republic', coastal: true, provs: [['إسلام آباد','Islamabad',73.05,33.68,'tech'],['كراتشي','Karachi',67.00,24.86,'trade'],['لاهور','Lahore',74.36,31.52,'wheat'],['بلوشستان','Balochistan',66.98,30.18,'iron']] },
  '752': { ar: 'السويد', en: 'Sweden', flag: '🇸🇪', color: '#3a5f8a', tier: 3, ideo: 'democracy', coastal: true, provs: [['ستوكهولم','Stockholm',18.07,59.33,'tech'],['غوتنبرغ','Gothenburg',11.97,57.71,'trade'],['كيرونا','Kiruna',20.23,67.86,'iron']] },
  '578': { ar: 'النرويج', en: 'Norway', flag: '🇳🇴', color: '#2e4a75', tier: 3, ideo: 'democracy', coastal: true, provs: [['أوسلو','Oslo',10.75,59.91,'tech'],['بيرغن','Bergen',5.32,60.39,'oil'],['ترومسو','Tromso',18.96,69.65,'oil']] },
  '300': { ar: 'اليونان', en: 'Greece', flag: '🇬🇷', color: '#346888', tier: 3, ideo: 'democracy', coastal: true, provs: [['أثينا','Athens',23.73,37.98,'trade'],['ثيسالونيكي','Thessaloniki',22.94,40.64,'wheat']] },
  '620': { ar: 'البرتغال', en: 'Portugal', flag: '🇵🇹', color: '#2e6f40', tier: 3, ideo: 'democracy', coastal: true, provs: [['لشبونة','Lisbon',-9.14,38.72,'trade'],['بورتو','Porto',-8.63,41.16,'wheat']] },
  '528': { ar: 'هولندا', en: 'Netherlands', flag: '🇳🇱', color: '#c26b27', tier: 4, ideo: 'democracy', coastal: true, provs: [['أمستردام','Amsterdam',4.90,52.37,'trade'],['روتردام','Rotterdam',4.48,51.92,'trade']] },
  '056': { ar: 'بلجيكا', en: 'Belgium', flag: '🇧🇪', color: '#8f7228', tier: 3, ideo: 'democracy', coastal: true, provs: [['بروكسل','Brussels',4.35,50.85,'tech'],['أنتويرب','Antwerp',4.40,51.22,'trade']] },
  '756': { ar: 'سويسرا', en: 'Switzerland', flag: '🇨🇭', color: '#9c2b2b', tier: 4, ideo: 'democracy', coastal: false, provs: [['برن','Bern',7.45,46.95,'tech'],['زيورخ','Zurich',8.54,47.37,'trade']] },
  '040': { ar: 'النمسا', en: 'Austria', flag: '🇦🇹', color: '#9e4a4a', tier: 3, ideo: 'democracy', coastal: false, provs: [['فيينا','Vienna',16.37,48.21,'tech'],['غراتس','Graz',15.44,47.07,'iron']] },
  '496': { ar: 'منغوليا', en: 'Mongolia', flag: '🇲🇳', color: '#3a628a', tier: 2, ideo: 'republic', coastal: false, provs: [['أولان باتور','Ulaanbaatar',106.91,47.92,'iron'],['قراقورم','Karakorum',102.84,47.20,'wheat']] },
  '887': { ar: 'اليمن', en: 'Yemen', flag: '🇾🇪', color: '#8f3026', tier: 2, ideo: 'republic', coastal: true, provs: [['صنعاء','Sanaa',44.21,15.37,'wheat'],['عدن','Aden',45.03,12.79,'trade'],['حضرموت','Hadramout',49.12,14.54,'oil']] },
  '512': { ar: 'عمان', en: 'Oman', flag: '🇴🇲', color: '#2e6f4e', tier: 2, ideo: 'monarchy', coastal: true, provs: [['مسقط','Muscat',58.38,23.59,'trade'],['صلالة','Salalah',54.09,17.02,'oil']] },
  '414': { ar: 'الكويت', en: 'Kuwait', flag: '🇰🇼', color: '#2b6150', tier: 2, ideo: 'monarchy', coastal: true, provs: [['مدينة الكويت','Kuwait City',47.98,29.38,'oil']] },
  '634': { ar: 'قطر', en: 'Qatar', flag: '🇶🇦', color: '#7a2845', tier: 3, ideo: 'monarchy', coastal: true, provs: [['الدوحة','Doha',51.53,25.29,'oil']] },
  '422': { ar: 'لبنان', en: 'Lebanon', flag: '🇱🇧', color: '#9c3b3b', tier: 2, ideo: 'republic', coastal: true, provs: [['بيروت','Beirut',35.50,33.89,'trade']] },
  '275': { ar: 'فلسطين', en: 'Palestine', flag: '🇵🇸', color: '#2e6f40', tier: 2, ideo: 'republic', coastal: true, provs: [['القدس','Jerusalem',35.21,31.77,'trade'],['غزة','Gaza',34.47,31.50,'wheat']] },
  '704': { ar: 'فيتنام', en: 'Vietnam', flag: '🇻🇳', color: '#9c2b2b', tier: 3, ideo: 'communism', coastal: true, provs: [['هانوي','Hanoi',105.83,21.03,'tech'],['هو تشي منه','Ho Chi Minh',106.63,10.82,'trade']] },
  '764': { ar: 'تايلاند', en: 'Thailand', flag: '🇹🇭', color: '#3a4f8a', tier: 3, ideo: 'monarchy', coastal: true, provs: [['بانكوك','Bangkok',100.50,13.76,'trade'],['تشيانغ ماي','Chiang Mai',98.99,18.79,'wheat']] },
  '458': { ar: 'ماليزيا', en: 'Malaysia', flag: '🇲🇾', color: '#2b4c7e', tier: 3, ideo: 'democracy', coastal: true, provs: [['كوالالمبور','Kuala Lumpur',101.69,3.14,'tech'],['سراواك','Sarawak',110.36,1.55,'oil']] },
  '608': { ar: 'الفلبين', en: 'Philippines', flag: '🇵🇭', color: '#335c81', tier: 3, ideo: 'republic', coastal: true, provs: [['مانيلا','Manila',120.98,14.60,'trade'],['سيبو','Cebu',123.89,10.32,'wheat']] },
  '170': { ar: 'كولومبيا', en: 'Colombia', flag: '🇨🇴', color: '#a88c32', tier: 3, ideo: 'republic', coastal: true, provs: [['بوغوتا','Bogota',-74.07,4.71,'tech'],['ميديلين','Medellin',-75.56,6.25,'oil']] },
  '152': { ar: 'تشيلي', en: 'Chile', flag: '🇨🇱', color: '#2b4c7e', tier: 3, ideo: 'republic', coastal: true, provs: [['سانتياغو','Santiago',-70.67,-33.45,'iron'],['أنتوفاغاستا','Antofagasta',-70.40,-23.65,'iron']] },
  '604': { ar: 'بيرو', en: 'Peru', flag: '🇵🇪', color: '#8f3026', tier: 3, ideo: 'republic', coastal: true, provs: [['ليما','Lima',-77.04,-12.05,'trade'],['كوسكو','Cusco',-71.97,-13.53,'iron']] }
};

  function codeToFlag(cc) {
    if (!cc || cc.length !== 2) return '🌍';
    const u = cc.toUpperCase();
    return String.fromCodePoint(0x1F1E6 + u.charCodeAt(0) - 65, 0x1F1E6 + u.charCodeAt(1) - 65);
  }
  const ISO_EXTRA = {
    '004':['AF','أفغانستان'],'008':['AL','ألبانيا'],'010':['AQ','أنتاركتيكا'],'024':['AO','أنغولا'],
    '031':['AZ','أذربيجان'],'044':['BS','الباهاما'],'050':['BD','بنغلاديش'],'051':['AM','أرمينيا'],
    '064':['BT','بوتان'],'068':['BO','بوليفيا'],'070':['BA','البوسنة والهرسك'],'072':['BW','بوتسوانا'],
    '084':['BZ','بليز'],'090':['SB','جزر سليمان'],'096':['BN','بروناي'],'100':['BG','بلغاريا'],
    '104':['MM','ميانمار'],'108':['BI','بوروندي'],'112':['BY','بيلاروسيا'],'116':['KH','كمبوديا'],
    '120':['CM','الكاميرون'],'140':['CF','أفريقيا الوسطى'],'144':['LK','سريلانكا'],'148':['TD','تشاد'],
    '158':['TW','تايوان'],'178':['CG','الكونغو'],'180':['CD','الكونغو الديمقراطية'],'188':['CR','كوستاريكا'],
    '191':['HR','كرواتيا'],'192':['CU','كوبا'],'203':['CZ','التشيك'],'204':['BJ','بنين'],
    '208':['DK','الدنمارك'],'214':['DO','الدومينيكان'],'218':['EC','الإكوادور'],'222':['SV','السلفادور'],
    '226':['GQ','غينيا الاستوائية'],'232':['ER','إريتريا'],'233':['EE','إستونيا'],'238':['FK','جزر فوكلاند'],
    '242':['FJ','فيجي'],'246':['FI','فنلندا'],'260':['TF','الأراضي الجنوبية'],'262':['DJ','جيبوتي'],
    '266':['GA','الغابون'],'268':['GE','جورجيا'],'270':['GM','غامبيا'],'288':['GH','غانا'],
    '304':['GL','جرينلاند'],'320':['GT','غواتيمالا'],'324':['GN','غينيا'],'328':['GY','غيانا'],
    '332':['HT','هايتي'],'340':['HN','هندوراس'],'348':['HU','المجر'],'352':['IS','آيسلندا'],
    '372':['IE','أيرلندا'],'376':['IL','إسرائيل'],'384':['CI','ساحل العاج'],'388':['JM','جامايكا'],
    '398':['KZ','كازاخستان'],'404':['KE','كينيا'],'408':['KP','كوريا الشمالية'],'417':['KG','قيرغيزستان'],
    '418':['LA','لاوس'],'426':['LS','ليسوتو'],'428':['LV','لاتفيا'],'430':['LR','ليبيريا'],
    '440':['LT','ليتوانيا'],'442':['LU','لوكسمبورغ'],'450':['MG','مدغشقر'],'454':['MW','مالاوي'],
    '466':['ML','مالي'],'478':['MR','موريتانيا'],'498':['MD','مولدوفا'],'499':['ME','الجبل الأسود'],
    '508':['MZ','موزمبيق'],'516':['NA','ناميبيا'],'524':['NP','نيبال'],'540':['NC','كاليدونيا الجديدة'],
    '548':['VU','فانواتو'],'554':['NZ','نيوزيلندا'],'558':['NI','نيكاراغوا'],'562':['NE','النيجر'],
    '591':['PA','بنما'],'598':['PG','بابوا غينيا الجديدة'],'600':['PY','باراغواي'],'616':['PL','بولندا'],
    '624':['GW','غينيا بيساو'],'626':['TL','تيمور الشرقية'],'630':['PR','بورتوريكو'],'642':['RO','رومانيا'],
    '646':['RW','رواندا'],'686':['SN','السنغال'],'688':['RS','صربيا'],'694':['SL','سيراليون'],
    '703':['SK','سلوفاكيا'],'705':['SI','سلوفينيا'],'706':['SO','الصومال'],'716':['ZW','زيمبابوي'],
    '728':['SS','جنوب السودان'],'732':['EH','الصحراء الغربية'],'740':['SR','سورينام'],'748':['SZ','إسواتيني'],
    '762':['TJ','طاجيكستان'],'768':['TG','توغو'],'780':['TT','ترينيداد وتوباغو'],'795':['TM','تركمانستان'],
    '800':['UG','أوغندا'],'807':['MK','مقدونيا الشمالية'],'834':['TZ','تنزانيا'],'854':['BF','بوركينا فاسو'],
    '858':['UY','أوروغواي'],'860':['UZ','أوزبكستان'],'862':['VE','فنزويلا'],'894':['ZM','زامبيا']
  };
  function getCountryFlagAndAr(rawId, nameEn) {
    const pad = String(rawId).padStart(3, '0');
    if (ISO_EXTRA[pad]) return { flag: codeToFlag(ISO_EXTRA[pad][0]), ar: ISO_EXTRA[pad][1] };
    const low = (nameEn || '').toLowerCase();
    if (low.includes('kosovo')) return { flag: codeToFlag('XK'), ar: 'كوسوفو' };
    if (low.includes('somaliland')) return { flag: codeToFlag('SO'), ar: 'أرض الصومال' };
    if (low.includes('cyprus')) return { flag: codeToFlag('CY'), ar: 'شمال قبرص' };
    if (low.includes('sahara')) return { flag: codeToFlag('EH'), ar: 'الصحراء الغربية' };
    if (low.includes('taiwan')) return { flag: codeToFlag('TW'), ar: 'تايوان' };
    if (low.includes('greenland')) return { flag: codeToFlag('GL'), ar: 'جرينلاند' };
    if (low.includes('antarctica')) return { flag: codeToFlag('AQ'), ar: 'أنتاركتيكا' };
    if (low.includes('falkland')) return { flag: codeToFlag('FK'), ar: 'جزر فوكلاند' };
    if (low.includes('caledonia')) return { flag: codeToFlag('NC'), ar: 'كاليدونيا الجديدة' };
    if (low.includes('puerto')) return { flag: codeToFlag('PR'), ar: 'بورتوريكو' };
    if (low.includes('bahamas')) return { flag: codeToFlag('BS'), ar: 'الباهاما' };
    if (low.includes('macedonia')) return { flag: codeToFlag('MK'), ar: 'مقدونيا الشمالية' };
    if (low.includes('swaziland') || low.includes('eswatini')) return { flag: codeToFlag('SZ'), ar: 'إسواتيني' };
    if (low.includes('ivory') || low.includes('ivoire')) return { flag: codeToFlag('CI'), ar: 'ساحل العاج' };
    if (low.includes('congo')) return { flag: codeToFlag('CD'), ar: 'الكونغو' };
    if (low.includes('timor')) return { flag: codeToFlag('TL'), ar: 'تيمور الشرقية' };
    if (low.includes('brunei')) return { flag: codeToFlag('BN'), ar: 'بروناي' };
    if (low.includes('fiji')) return { flag: codeToFlag('FJ'), ar: 'فيجي' };
    if (low.includes('vanuatu')) return { flag: codeToFlag('VU'), ar: 'فانواتو' };
    if (low.includes('solomon')) return { flag: codeToFlag('SB'), ar: 'جزر سليمان' };
    return { flag: '🌍', ar: nameEn };
  }

  const MICROSTATES = [
    { id: '048', ar: 'البحرين', en: 'Bahrain', flag: '🇧🇭', color: '#b52b3c', ideo: 'monarchy', lon: 50.55, lat: 26.07, r: 4.5, coastal: true, land: ['682'] },
    { id: '634', ar: 'قطر', en: 'Qatar', flag: '🇶🇦', color: '#7a2845', ideo: 'monarchy', lon: 51.18, lat: 25.35, r: 4.5, coastal: true, land: ['682'] },
    { id: '414', ar: 'الكويت', en: 'Kuwait', flag: '🇰🇼', color: '#2b6150', ideo: 'monarchy', lon: 47.48, lat: 29.31, r: 4.8, coastal: true, land: ['682','368'] },
    { id: '422', ar: 'لبنان', en: 'Lebanon', flag: '🇱🇧', color: '#9c3b3b', ideo: 'republic', lon: 35.86, lat: 33.85, r: 4.5, coastal: true, land: ['760'] },
    { id: '470', ar: 'مالطا', en: 'Malta', flag: '🇲🇹', color: '#b03030', ideo: 'democracy', lon: 14.43, lat: 35.90, r: 4.2, coastal: true, land: [] },
    { id: '196', ar: 'قبرص', en: 'Cyprus', flag: '🇨🇾', color: '#b87a2e', ideo: 'democracy', lon: 33.43, lat: 35.12, r: 4.8, coastal: true, land: [] },
    { id: '702', ar: 'سنغافورة', en: 'Singapore', flag: '🇸🇬', color: '#a82c3a', ideo: 'republic', lon: 103.82, lat: 1.35, r: 4.5, coastal: true, land: ['458'] },
    { id: '336', ar: 'الفاتيكان', en: 'Vatican City', flag: '🇻🇦', color: '#c29b27', ideo: 'monarchy', lon: 12.45, lat: 41.90, r: 3.8, coastal: false, land: ['380'] },
    { id: '674', ar: 'سان مارينو', en: 'San Marino', flag: '🇸🇲', color: '#467ca8', ideo: 'republic', lon: 12.45, lat: 43.94, r: 3.8, coastal: false, land: ['380'] },
    { id: '492', ar: 'موناكو', en: 'Monaco', flag: '🇲🇨', color: '#9e2a2b', ideo: 'monarchy', lon: 7.42, lat: 43.73, r: 3.8, coastal: true, land: ['250'] },
    { id: '020', ar: 'أندورا', en: 'Andorra', flag: '🇦🇩', color: '#3b5998', ideo: 'democracy', lon: 1.52, lat: 42.50, r: 4.0, coastal: false, land: ['250','724'] },
    { id: '438', ar: 'ليختنشتاين', en: 'Liechtenstein', flag: '🇱🇮', color: '#2b4c7e', ideo: 'monarchy', lon: 9.55, lat: 47.16, r: 3.8, coastal: false, land: ['756','040'] },
    { id: '442', ar: 'لوكسمبورغ', en: 'Luxembourg', flag: '🇱🇺', color: '#3b82b6', ideo: 'democracy', lon: 6.13, lat: 49.81, r: 4.5, coastal: false, land: ['250','276','056'] },
    { id: '462', ar: 'المالديف', en: 'Maldives', flag: '🇲🇻', color: '#2e6f5e', ideo: 'republic', lon: 73.22, lat: 3.20, r: 4.5, coastal: true, land: [] },
    { id: '480', ar: 'موريشيوس', en: 'Mauritius', flag: '🇲🇺', color: '#356b8c', ideo: 'democracy', lon: 57.55, lat: -20.35, r: 4.5, coastal: true, land: [] },
    { id: '690', ar: 'سيشل', en: 'Seychelles', flag: '🇸🇨', color: '#3a7a5c', ideo: 'republic', lon: 55.49, lat: -4.68, r: 4.2, coastal: true, land: [] },
    { id: '174', ar: 'جزر القمر', en: 'Comoros', flag: '🇰🇲', color: '#2e7d4f', ideo: 'republic', lon: 43.33, lat: -11.65, r: 4.2, coastal: true, land: [] },
    { id: '132', ar: 'الرأس الأخضر', en: 'Cabo Verde', flag: '🇨🇻', color: '#2b4c7e', ideo: 'democracy', lon: -23.60, lat: 15.12, r: 4.4, coastal: true, land: [] },
    { id: '096', ar: 'بروناي', en: 'Brunei', flag: '🇧🇳', color: '#a8842c', ideo: 'monarchy', lon: 114.72, lat: 4.53, r: 4.4, coastal: true, land: ['458'] },
    { id: '262', ar: 'جيبوتي', en: 'Djibouti', flag: '🇩🇯', color: '#3a7a9c', ideo: 'republic', lon: 42.59, lat: 11.82, r: 4.5, coastal: true, land: ['231'] },
    { id: '275', ar: 'قطاع غزة — فلسطين', en: 'Gaza Strip (Palestine)', flag: '🇵🇸', color: '#1e6b3a', ideo: 'republic', lon: 34.36, lat: 31.42, r: 4.2, coastal: true, land: ['818'] }
  ];

  const SEA_ZONES_DEF = [
    { id: 'SEA_EMED', ar: 'شرق البحر المتوسط', en: 'East Mediterranean', lon: 27.0, lat: 34.0, r: 24, links: ['SEA_WMED','SEA_RED','SEA_BLACK'] },
    { id: 'SEA_WMED', ar: 'غرب البحر المتوسط', en: 'West Mediterranean', lon: 6.0, lat: 38.5, r: 24, links: ['SEA_EMED','SEA_NATL'] },
    { id: 'SEA_RED', ar: 'البحر الأحمر', en: 'Red Sea', lon: 38.5, lat: 20.0, r: 22, links: ['SEA_EMED','SEA_ARAB'] },
    { id: 'SEA_GULF', ar: 'الخليج العربي', en: 'Arabian Gulf', lon: 51.5, lat: 26.5, r: 16, links: ['SEA_ARAB'] },
    { id: 'SEA_ARAB', ar: 'بحر العرب', en: 'Arabian Sea', lon: 62.0, lat: 15.0, r: 28, links: ['SEA_RED','SEA_GULF','SEA_IND','SEA_BENGAL'] },
    { id: 'SEA_BLACK', ar: 'البحر الأسود', en: 'Black Sea', lon: 34.0, lat: 43.3, r: 18, links: ['SEA_EMED'] },
    { id: 'SEA_NORTH', ar: 'بحر الشمال', en: 'North Sea', lon: 3.0, lat: 56.0, r: 22, links: ['SEA_BALTIC','SEA_NATL','SEA_NORW'] },
    { id: 'SEA_BALTIC', ar: 'بحر البلطيق', en: 'Baltic Sea', lon: 19.5, lat: 58.0, r: 18, links: ['SEA_NORTH'] },
    { id: 'SEA_NORW', ar: 'البحر النرويجي', en: 'Norwegian Sea', lon: 2.0, lat: 66.5, r: 26, links: ['SEA_NORTH','SEA_NATL'] },
    { id: 'SEA_NATL', ar: 'المحيط الأطلسي الشمالي', en: 'North Atlantic', lon: -35.0, lat: 36.0, r: 44, links: ['SEA_WMED','SEA_NORTH','SEA_NORW','SEA_CARIB','SEA_MEX','SEA_SATL'] },
    { id: 'SEA_SATL', ar: 'المحيط الأطلسي الجنوبي', en: 'South Atlantic', lon: -16.0, lat: -22.0, r: 44, links: ['SEA_NATL','SEA_GUINEA','SEA_MOZ','SEA_IND'] },
    { id: 'SEA_GUINEA', ar: 'خليج غينيا', en: 'Gulf of Guinea', lon: 2.0, lat: 1.5, r: 24, links: ['SEA_SATL','SEA_NATL'] },
    { id: 'SEA_CARIB', ar: 'البحر الكاريبي', en: 'Caribbean Sea', lon: -74.0, lat: 16.0, r: 24, links: ['SEA_NATL','SEA_MEX','SEA_EPAC'] },
    { id: 'SEA_MEX', ar: 'خليج المكسيك', en: 'Gulf of Mexico', lon: -90.0, lat: 25.0, r: 20, links: ['SEA_NATL','SEA_CARIB'] },
    { id: 'SEA_MOZ', ar: 'قناة موزمبيق', en: 'Mozambique Channel', lon: 41.5, lat: -17.0, r: 24, links: ['SEA_SATL','SEA_IND','SEA_ARAB'] },
    { id: 'SEA_IND', ar: 'المحيط الهندي', en: 'Indian Ocean', lon: 78.0, lat: -12.0, r: 42, links: ['SEA_ARAB','SEA_BENGAL','SEA_MOZ','SEA_SATL','SEA_SCS','SEA_TASMAN'] },
    { id: 'SEA_BENGAL', ar: 'خليج البنغال', en: 'Bay of Bengal', lon: 88.5, lat: 14.0, r: 24, links: ['SEA_ARAB','SEA_IND','SEA_SCS'] },
    { id: 'SEA_SCS', ar: 'بحر الصين الجنوبي', en: 'South China Sea', lon: 114.0, lat: 12.0, r: 26, links: ['SEA_IND','SEA_BENGAL','SEA_ECS','SEA_WPAC'] },
    { id: 'SEA_ECS', ar: 'بحر الصين الشرقي', en: 'East China Sea', lon: 126.0, lat: 29.0, r: 22, links: ['SEA_SCS','SEA_JAP','SEA_WPAC'] },
    { id: 'SEA_JAP', ar: 'بحر اليابان', en: 'Sea of Japan', lon: 135.0, lat: 40.0, r: 20, links: ['SEA_ECS','SEA_WPAC'] },
    { id: 'SEA_WPAC', ar: 'المحيط الهادئ الغربي', en: 'West Pacific', lon: 155.0, lat: 15.0, r: 42, links: ['SEA_SCS','SEA_ECS','SEA_JAP','SEA_TASMAN','SEA_EPAC'] },
    { id: 'SEA_TASMAN', ar: 'بحر تسمان', en: 'Tasman Sea', lon: 160.0, lat: -35.0, r: 26, links: ['SEA_IND','SEA_WPAC','SEA_SPAC'] },
    { id: 'SEA_EPAC', ar: 'المحيط الهادئ الشرقي', en: 'East Pacific', lon: -125.0, lat: 20.0, r: 44, links: ['SEA_WPAC','SEA_SPAC','SEA_CARIB'] },
    { id: 'SEA_SPAC', ar: 'المحيط الهادئ الجنوبي', en: 'South Pacific', lon: -115.0, lat: -26.0, r: 44, links: ['SEA_EPAC','SEA_TASMAN','SEA_SATL'] }
  ];

  // ==================== AUDIO ====================
  let audioCtx = null, soundEnabled = true;


// ============================================================================
// SECTION 2: HISTORICAL ERAS, DYNAMIC BORDERS & ERA-SPECIFIC NATION IDENTITIES
// ============================================================================
const GEO_ERAS_CATALOG = {
  '-100': {
    id: '-100',
    year: -100,
    nameAr: 'العصر الكلاسيكي القديم (100 ق.م)',
    nameEn: 'Classical Antiquity (100 BC)',
    baseTech: 0.12,
    defaultIdeology: 'monarchy',
    territoryMap: {
      '380': ['380', '724', '250', '300', '788'],
      '818': ['818', '275', '434', '196'],
      '364': ['364', '368', '795'],
      '156': ['156', '408', '410']
    },
    nationMap: {
      '380': { ar: 'الجمهورية الرومانية', en: 'Roman Republic', flag: '🦅', color: '#8b1e24', ideo: 'republic', tier: 5 },
      '818': { ar: 'مصر البطلمية', en: 'Ptolemaic Egypt', flag: '🏺', color: '#c29b27', ideo: 'monarchy', tier: 4 },
      '364': { ar: 'الإمبراطورية الفرثية', en: 'Parthian Empire', flag: '🦁', color: '#3b7355', ideo: 'monarchy', tier: 4 },
      '156': { ar: 'سلالة هان الصينية', en: 'Han Dynasty', flag: '🐉', color: '#9c2b2b', ideo: 'monarchy', tier: 5 },
      '356': { ar: 'إمبراطورية شونغا', en: 'Shunga Empire', flag: '☸️', color: '#b56727', ideo: 'monarchy', tier: 4 },
      '496': { ar: 'اتحاد شيونغنو', en: 'Xiongnu Confederacy', flag: '🏹', color: '#476b8c', ideo: 'monarchy', tier: 3 }
    }
  },
  '1200': {
    id: '1200',
    year: 1200,
    nameAr: 'عصر المغول والأيوبيين (1200م)',
    nameEn: 'Mongol & Ayyubid Era (1200)',
    baseTech: 0.16,
    defaultIdeology: 'monarchy',
    territoryMap: {
      '818': ['818', '760', '400', '275', '682', '887'],
      '496': ['496', '156', '398', '860', '417'],
      '792': ['792', '051', '031'],
      '250': ['250'],
      '826': ['826', '372']
    },
    nationMap: {
      '818': { ar: 'السلطنة الأيوبية (المملوكية المبكرة)', en: 'Ayyubid Sultanate', flag: '🦅', color: '#c28b1a', ideo: 'monarchy', tier: 5 },
      '496': { ar: 'إمبراطورية المغول', en: 'Mongol Empire', flag: '🐎', color: '#2b4c7e', ideo: 'monarchy', tier: 5 },
      '792': { ar: 'سلطنة سلاجقة الروم', en: 'Sultanate of Rum', flag: '⚔️', color: '#9e2a2b', ideo: 'monarchy', tier: 4 },
      '250': { ar: 'مملكة فرنسا', en: 'Kingdom of France', flag: '⚜️', color: '#2b4c7e', ideo: 'monarchy', tier: 4 },
      '826': { ar: 'مملكة إنجلترا', en: 'Kingdom of England', flag: '🦁', color: '#8e3b46', ideo: 'monarchy', tier: 4 },
      '364': { ar: 'الدولة الخوارزمية', en: 'Khwarazmian Empire', flag: '🌙', color: '#2e6f56', ideo: 'monarchy', tier: 4 }
    }
  },
  '1444': {
    id: '1444',
    year: 1444,
    nameAr: 'عصر المماليك والنهضة (1444م)',
    nameEn: 'Mamluk & Renaissance Era (1444)',
    baseTech: 0.18,
    defaultIdeology: 'monarchy',
    territoryMap: {
      '818': ['818', '760', '400', '275', '376', '422', '682'],
      '792': ['792', '300', '100', '688', '807'],
      '276': ['276', '040', '203', '756'],
      '643': ['643', '112', '804'],
      '156': ['156']
    },
    nationMap: {
      '818': { ar: 'سلطنة المماليك', en: 'Mamluk Sultanate', flag: '🦅', color: '#c28b1a', ideo: 'monarchy', tier: 5 },
      '792': { ar: 'الدولة العثمانية', en: 'Ottoman Empire', flag: '☪️', color: '#8b1a1a', ideo: 'monarchy', tier: 5 },
      '276': { ar: 'الإمبراطورية الرومانية المقدسة', en: 'Holy Roman Empire', flag: '🦅', color: '#6b6f75', ideo: 'monarchy', tier: 5 },
      '643': { ar: 'دوقية موسكو الكبرى', en: 'Grand Duchy of Moscow', flag: '🛡️', color: '#3a623c', ideo: 'monarchy', tier: 4 },
      '156': { ar: 'إمبراطورية مينغ', en: 'Ming Dynasty', flag: '🐉', color: '#a8201a', ideo: 'monarchy', tier: 5 },
      '724': { ar: 'تاج قشتالة وأراغون', en: 'Crown of Castile', flag: '🏰', color: '#a8842c', ideo: 'monarchy', tier: 4 }
    }
  },
  '1812': {
    id: '1812',
    year: 1812,
    nameAr: 'الحروب النابليونية (1812م)',
    nameEn: 'Napoleonic Wars (1812)',
    baseTech: 0.22,
    defaultIdeology: 'monarchy',
    territoryMap: {
      '250': ['250', '056', '528', '380'],
      '792': ['792', '300', '100', '688', '760', '368', '400', '275'],
      '643': ['643', '246', '804', '112', '398'],
      '818': ['818', '729']
    },
    nationMap: {
      '250': { ar: 'الإمبراطورية الفرنسية الأولى', en: 'First French Empire', flag: '⚜️', color: '#1d3963', ideo: 'monarchy', tier: 5 },
      '792': { ar: 'الدولة العثمانية', en: 'Ottoman Empire', flag: '☪️', color: '#8b1a1a', ideo: 'monarchy', tier: 5 },
      '818': { ar: 'مصر في عهد محمد علي', en: 'Muhammad Ali Egypt', flag: '🦅', color: '#b5892e', ideo: 'monarchy', tier: 4 },
      '156': { ar: 'إمبراطورية تشينغ', en: 'Qing Empire', flag: '🐉', color: '#c29b27', ideo: 'monarchy', tier: 5 },
      '643': { ar: 'الإمبراطورية الروسية', en: 'Russian Empire', flag: '🦅', color: '#284d2a', ideo: 'monarchy', tier: 5 }
    }
  },
  '1914': {
    id: '1914',
    year: 1914,
    nameAr: 'الحرب العالمية الأولى (1914م)',
    nameEn: 'World War I (1914)',
    baseTech: 0.25,
    defaultIdeology: 'monarchy',
    territoryMap: {
      '276': ['276', '616'],
      '792': ['792', '760', '368', '400', '275'],
      '643': ['643', '804', '112', '398', '860'],
      '040': ['040', '348', '203', '703', '191']
    },
    nationMap: {
      '276': { ar: 'الإمبراطورية الألمانية', en: 'German Empire', flag: '🦅', color: '#454a54', ideo: 'monarchy', tier: 5 },
      '792': { ar: 'الدولة العثمانية', en: 'Ottoman Empire', flag: '☪️', color: '#8b1a1a', ideo: 'monarchy', tier: 4 },
      '040': { ar: 'الإمبراطورية النمساوية المجرية', en: 'Austria-Hungary', flag: '👑', color: '#8c3b3b', ideo: 'monarchy', tier: 4 },
      '643': { ar: 'الإمبراطورية الروسية', en: 'Russian Empire', flag: '🦅', color: '#284d2a', ideo: 'monarchy', tier: 5 },
      '818': { ar: 'السلطنة المصرية', en: 'Sultanate of Egypt', flag: '🇪🇬', color: '#b5892e', ideo: 'monarchy', tier: 3 }
    }
  },
  '1936': {
    id: '1936',
    year: 1936,
    nameAr: 'عشية الحرب العالمية الثانية (1936م)',
    nameEn: 'Eve of World War II (1936)',
    baseTech: 0.28,
    defaultIdeology: 'republic',
    territoryMap: {
      '643': ['643', '804', '112', '398', '860', '268', '031', '051'],
      '392': ['392', '408', '410', '158']
    },
    nationMap: {
      '276': { ar: 'ألمانيا (1936)', en: 'Germany (1936)', flag: '🦅', color: '#40444c', ideo: 'fascism', tier: 5 },
      '643': { ar: 'الاتحاد السوفيتي', en: 'Soviet Union', flag: '🚩', color: '#8f2424', ideo: 'communism', tier: 5 },
      '380': { ar: 'مملكة إيطاليا', en: 'Kingdom of Italy', flag: '🇮🇹', color: '#477a4e', ideo: 'fascism', tier: 4 },
      '392': { ar: 'إمبراطورية اليابان', en: 'Empire of Japan', flag: '🇯🇵', color: '#a3485a', ideo: 'monarchy', tier: 5 },
      '818': { ar: 'المملكة المصرية', en: 'Kingdom of Egypt', flag: '👑', color: '#b5892e', ideo: 'monarchy', tier: 4 }
    }
  },
  '1960': {
    id: '1960',
    year: 1960,
    nameAr: 'الحرب الباردة (1960م)',
    nameEn: 'Cold War Era (1960)',
    baseTech: 0.32,
    defaultIdeology: 'republic',
    territoryMap: {
      '643': ['643', '804', '112', '398', '860', '268', '031', '051'],
      '818': ['818', '760']
    },
    nationMap: {
      '643': { ar: 'الاتحاد السوفيتي', en: 'Soviet Union', flag: '🚩', color: '#8f2424', ideo: 'communism', tier: 5 },
      '818': { ar: 'الجمهورية العربية المتحدة', en: 'United Arab Republic', flag: '🦅', color: '#b5892e', ideo: 'republic', tier: 4 },
      '840': { ar: 'الولايات المتحدة', en: 'United States', flag: '🇺🇸', color: '#335c81', ideo: 'democracy', tier: 5 }
    }
  },
  'modern': {
    id: 'modern',
    year: 2026,
    nameAr: 'العصر الحديث (2026م)',
    nameEn: 'Modern World (2026)',
    baseTech: 0.35,
    defaultIdeology: 'republic',
    territoryMap: {},
    nationMap: {}
  }
};

function geoGetEraMetadata(scenario) {
  return GEO_ERAS_CATALOG[String(scenario || 'modern')] || GEO_ERAS_CATALOG.modern;
}

function geoResolveEraOwner(rawId, scenario) {
  const era = geoGetEraMetadata(scenario);
  const tMap = era.territoryMap || {};
  const idStr = String(rawId);
  const owners = Object.keys(tMap);
  for (let i = 0; i < owners.length; i++) {
    if (tMap[owners[i]].includes(idStr)) return owners[i];
  }
  return idStr;
}

const GEO_AFRICA_WORLD_COLORS = {
  // Africa (complete coverage for all missing countries on the continent)
  '180': '#2563eb', // DR Congo
  '178': '#16a34a', // Republic of the Congo
  '024': '#b91c1c', // Angola
  '834': '#0d9488', // Tanzania
  '404': '#15803d', // Kenya
  '706': '#0284c7', // Somalia
  '728': '#ca8a04', // South Sudan
  '148': '#d97706', // Chad
  '562': '#ea580c', // Niger
  '466': '#65a30d', // Mali
  '478': '#059669', // Mauritania
  '120': '#166534', // Cameroon
  '140': '#7c3aed', // Central African Republic
  '894': '#15803d', // Zambia
  '508': '#be123c', // Mozambique
  '716': '#a16207', // Zimbabwe
  '072': '#0ea5e9', // Botswana
  '516': '#1d4ed8', // Namibia
  '450': '#dc2626', // Madagascar
  '800': '#b45309', // Uganda
  '288': '#ca8a04', // Ghana
  '384': '#ea580c', // Cote d'Ivoire
  '686': '#16a34a', // Senegal
  '324': '#dc2626', // Guinea
  '854': '#15803d', // Burkina Faso
  '204': '#65a30d', // Benin
  '768': '#0d9488', // Togo
  '694': '#0284c7', // Sierra Leone
  '430': '#2563eb', // Liberia
  '624': '#b91c1c', // Guinea-Bissau
  '270': '#1d4ed8', // Gambia
  '266': '#059669', // Gabon
  '226': '#0f766e', // Equatorial Guinea
  '232': '#0369a1', // Eritrea
  '262': '#38bdf8', // Djibouti
  '646': '#0284c7', // Rwanda
  '108': '#16a34a', // Burundi
  '454': '#991b1b', // Malawi
  '748': '#1d4ed8', // Eswatini
  '426': '#2563eb', // Lesotho
  '732': '#a16207', // Western Sahara
  // Additional World Nations
  '068': '#65a30d', // Bolivia
  '600': '#0284c7', // Paraguay
  '858': '#38bdf8', // Uruguay
  '218': '#eab308', // Ecuador
  '862': '#b91c1c', // Venezuela
  '328': '#16a34a', // Guyana
  '740': '#15803d', // Suriname
  '591': '#2563eb', // Panama
  '188': '#1d4ed8', // Costa Rica
  '558': '#0284c7', // Nicaragua
  '340': '#0369a1', // Honduras
  '320': '#0ea5e9', // Guatemala
  '222': '#2563eb', // El Salvador
  '084': '#1d4ed8', // Belize
  '192': '#b91c1c', // Cuba
  '214': '#1d4ed8', // Dominican Republic
  '332': '#2563eb', // Haiti
  '388': '#15803d', // Jamaica
  '398': '#0ea5e9', // Kazakhstan
  '860': '#0d9488', // Uzbekistan
  '795': '#16a34a', // Turkmenistan
  '417': '#b91c1c', // Kyrgyzstan
  '762': '#15803d', // Tajikistan
  '004': '#4d7c0f', // Afghanistan
  '586': '#15803d', // Pakistan
  '050': '#059669', // Bangladesh
  '104': '#b45309', // Myanmar
  '764': '#1d4ed8', // Thailand
  '704': '#b91c1c', // Vietnam
  '418': '#991b1b', // Laos
  '116': '#2563eb', // Cambodia
  '458': '#ca8a04', // Malaysia
  '360': '#dc2626', // Indonesia
  '608': '#2563eb', // Philippines
  '524': '#be123c', // Nepal
  '064': '#d97706', // Bhutan
  '144': '#a16207', // Sri Lanka
  '496': '#2b4c7e', // Mongolia
  '554': '#0f766e', // New Zealand
  '598': '#b91c1c'  // Papua New Guinea
};

function geoGetEraNationProfile(ownerId, scenario, fallbackEn) {
  const era = geoGetEraMetadata(scenario);
  const base = NATION_PRESETS[ownerId];
  const ov = (era.nationMap && era.nationMap[ownerId]) || null;
  const extra = (!base && typeof getCountryFlagAndAr === 'function') ? getCountryFlagAndAr(ownerId, fallbackEn || ownerId) : null;
  return {
    id: ownerId,
    ar: (ov && ov.ar) || (base && base.ar) || (extra && extra.ar) || fallbackEn || ownerId,
    en: (ov && ov.en) || (base && base.en) || fallbackEn || ownerId,
    flag: (ov && ov.flag) || (base && base.flag) || (extra && extra.flag) || '🌍',
    color: (ov && ov.color) || (base && base.color) || (GEO_AFRICA_WORLD_COLORS[ownerId] || (typeof hashColor === 'function' ? hashColor(ownerId) : null)),
    ideo: (ov && ov.ideo) || (base && base.ideo) || era.defaultIdeology || 'republic',
    tier: (ov && ov.tier) || (base && base.tier) || 2
  };
}

function geoGetRealProvinceCoordinates(countryId, provNameEn) {
  const preset = NATION_PRESETS[String(countryId)];
  if (!preset || !preset.provs) return null;
  const low = String(provNameEn || '').toLowerCase();
  for (let i = 0; i < preset.provs.length; i++) {
    const p = preset.provs[i];
    if (p.length >= 4 && String(p[1]).toLowerCase() === low) {
      return { lon: p[2], lat: p[3], resource: p[4] || 'wheat' };
    }
  }
  return null;
}

function geoDistanceKm(lon1, lat1, lon2, lat2) {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function geoGetNearestSeaZone(lon, lat) {
  if (typeof SEA_ZONES_DEF === 'undefined') return null;
  let best = null, bestD = Infinity;
  for (let i = 0; i < SEA_ZONES_DEF.length; i++) {
    const sz = SEA_ZONES_DEF[i];
    const d = geoDistanceKm(lon, lat, sz.lon, sz.lat);
    if (d < bestD) { bestD = d; best = sz; }
  }
  return best ? { zone: best, distanceKm: Math.round(bestD) } : null;
}

const GEO_STRATEGIC_CHOKEPOINTS = [
  { id: 'SUEZ', ar: 'قناة السويس', en: 'Suez Canal', lon: 32.35, lat: 30.58, controllerId: '818', seaId: 'SEA_RED', tradeBonus: 1.25 },
  { id: 'GIBRALTAR', ar: 'مضيق جبل طارق', en: 'Strait of Gibraltar', lon: -5.60, lat: 35.97, controllerId: '724', seaId: 'SEA_WMED', tradeBonus: 1.20 },
  { id: 'HORMUZ', ar: 'مضيق هرمز', en: 'Strait of Hormuz', lon: 56.25, lat: 26.56, controllerId: '512', seaId: 'SEA_GULF', tradeBonus: 1.28 },
  { id: 'BAB_MANDEB', ar: 'باب المندب', en: 'Bab el-Mandeb', lon: 43.33, lat: 12.58, controllerId: '887', seaId: 'SEA_RED', tradeBonus: 1.22 },
  { id: 'BOSPHORUS', ar: 'مضيق البوسفور', en: 'Bosphorus Strait', lon: 29.06, lat: 41.12, controllerId: '792', seaId: 'SEA_BLACK', tradeBonus: 1.18 },
  { id: 'MALACCA', ar: 'مضيق ملقا', en: 'Strait of Malacca', lon: 102.20, lat: 2.50, controllerId: '458', seaId: 'SEA_SCS', tradeBonus: 1.26 },
  { id: 'PANAMA', ar: 'قناة بنما', en: 'Panama Canal', lon: -79.68, lat: 9.08, controllerId: '591', seaId: 'SEA_CARIB', tradeBonus: 1.24 },
  { id: 'DOVER', ar: 'مضيق دوفر', en: 'Strait of Dover', lon: 1.45, lat: 51.05, controllerId: '826', seaId: 'SEA_NORTH', tradeBonus: 1.16 }
];

function geoGetStrategicChokepoints() {
  return GEO_STRATEGIC_CHOKEPOINTS;
}


// Geographic Region Module 1: Nile Basin & Historic Egypt
const GEO_REG_GEONILEBASIN = {
  id: 'GeoNileBasin',
  countryId: '818',
  nameAr: 'حوض النيل ومصر التاريخية',
  nameEn: 'Nile Basin & Historic Egypt',
  centerLat: 30.04,
  centerLon: 31.24,
  strategicValue: 56,
  terrainType: 'desert'
};


// Geographic Region Module 2: Historic Levant Corridor
const GEO_REG_GEOLEVANT = {
  id: 'GeoLevant',
  countryId: '760',
  nameAr: 'بلاد الشام التاريخية',
  nameEn: 'Historic Levant Corridor',
  centerLat: 33.51,
  centerLon: 36.28,
  strategicValue: 57,
  terrainType: 'hills'
};


// Geographic Region Module 3: Mesopotamia Valley
const GEO_REG_GEOMESOPOTAMIA = {
  id: 'GeoMesopotamia',
  countryId: '368',
  nameAr: 'بلاد الرافدين',
  nameEn: 'Mesopotamia Valley',
  centerLat: 33.31,
  centerLon: 44.36,
  strategicValue: 58,
  terrainType: 'plains'
};


// Geographic Region Module 4: Hejaz & Najd Heartland
const GEO_REG_GEOHEJAZNAJD = {
  id: 'GeoHejazNajd',
  countryId: '682',
  nameAr: 'الحجاز ونجد',
  nameEn: 'Hejaz & Najd Heartland',
  centerLat: 24.71,
  centerLon: 46.72,
  strategicValue: 59,
  terrainType: 'desert'
};


// Geographic Region Module 5: Western Maghreb
const GEO_REG_GEOMAGHREBWEST = {
  id: 'GeoMaghrebWest',
  countryId: '504',
  nameAr: 'المغرب الأقصى والأندلس',
  nameEn: 'Western Maghreb',
  centerLat: 34.02,
  centerLon: -6.85,
  strategicValue: 60,
  terrainType: 'hills'
};


// Geographic Region Module 6: Central Maghreb
const GEO_REG_GEOMAGHREBCENTRAL = {
  id: 'GeoMaghrebCentral',
  countryId: '012',
  nameAr: 'المغرب الأوسط',
  nameEn: 'Central Maghreb',
  centerLat: 36.75,
  centerLon: 3.06,
  strategicValue: 61,
  terrainType: 'plains'
};


// Geographic Region Module 7: Ifriqiya & Tunis
const GEO_REG_GEOIFRIQIYA = {
  id: 'GeoIfriqiya',
  countryId: '788',
  nameAr: 'إفريقية وتونس',
  nameEn: 'Ifriqiya & Tunis',
  centerLat: 36.81,
  centerLon: 10.18,
  strategicValue: 62,
  terrainType: 'desert'
};


// Geographic Region Module 8: Cyrenaica & Tripolitania
const GEO_REG_GEOCYRENAICA = {
  id: 'GeoCyrenaica',
  countryId: '434',
  nameAr: 'برقة وطرابلس',
  nameEn: 'Cyrenaica & Tripolitania',
  centerLat: 32.89,
  centerLon: 13.19,
  strategicValue: 63,
  terrainType: 'hills'
};


// Geographic Region Module 9: Nubia & Sudan
const GEO_REG_GEONUBIASUDAN = {
  id: 'GeoNubiaSudan',
  countryId: '729',
  nameAr: 'النوبة والسودان',
  nameEn: 'Nubia & Sudan',
  centerLat: 15.5,
  centerLon: 32.56,
  strategicValue: 64,
  terrainType: 'plains'
};


// Geographic Region Module 10: Anatolian Plateau
const GEO_REG_GEOANATOLIA = {
  id: 'GeoAnatolia',
  countryId: '792',
  nameAr: 'هضبة الأناضول',
  nameEn: 'Anatolian Plateau',
  centerLat: 39.93,
  centerLon: 32.86,
  strategicValue: 65,
  terrainType: 'desert'
};


// Geographic Region Module 11: Balkan Peninsula
const GEO_REG_GEOBALKANS = {
  id: 'GeoBalkans',
  countryId: '300',
  nameAr: 'شبه جزيرة البلقان',
  nameEn: 'Balkan Peninsula',
  centerLat: 37.98,
  centerLon: 23.73,
  strategicValue: 66,
  terrainType: 'hills'
};


// Geographic Region Module 12: Iranian Plateau
const GEO_REG_GEOPERSIA = {
  id: 'GeoPersia',
  countryId: '364',
  nameAr: 'هضبة فارس',
  nameEn: 'Iranian Plateau',
  centerLat: 35.69,
  centerLon: 51.39,
  strategicValue: 67,
  terrainType: 'plains'
};


// Geographic Region Module 13: Mongolian Steppe
const GEO_REG_GEOMONGOLSTEPPE = {
  id: 'GeoMongolSteppe',
  countryId: '496',
  nameAr: 'السهوب المنغولية',
  nameEn: 'Mongolian Steppe',
  centerLat: 47.92,
  centerLon: 106.91,
  strategicValue: 68,
  terrainType: 'desert'
};


// Geographic Region Module 14: Transoxiana & Steppe
const GEO_REG_GEOCENTRALASIA = {
  id: 'GeoCentralAsia',
  countryId: '860',
  nameAr: 'آسيا الوسطى وما وراء النهر',
  nameEn: 'Transoxiana & Steppe',
  centerLat: 41.3,
  centerLon: 69.24,
  strategicValue: 69,
  terrainType: 'hills'
};


// Geographic Region Module 15: North China Plain
const GEO_REG_GEONORTHCHINA = {
  id: 'GeoNorthChina',
  countryId: '156',
  nameAr: 'سهل شمال الصين',
  nameEn: 'North China Plain',
  centerLat: 39.9,
  centerLon: 116.41,
  strategicValue: 70,
  terrainType: 'plains'
};


// Geographic Region Module 16: Yangtze & South China
const GEO_REG_GEOSOUTHCHINA = {
  id: 'GeoSouthChina',
  countryId: '156',
  nameAr: 'جنوب الصين واليانغتسي',
  nameEn: 'Yangtze & South China',
  centerLat: 31.23,
  centerLon: 121.47,
  strategicValue: 71,
  terrainType: 'desert'
};


// Geographic Region Module 17: Indo-Gangetic Plain
const GEO_REG_GEOINDUSGANGES = {
  id: 'GeoIndusGanges',
  countryId: '356',
  nameAr: 'حوض السند والغانج',
  nameEn: 'Indo-Gangetic Plain',
  centerLat: 28.61,
  centerLon: 77.21,
  strategicValue: 72,
  terrainType: 'hills'
};


// Geographic Region Module 18: Deccan Plateau
const GEO_REG_GEODECCAN = {
  id: 'GeoDeccan',
  countryId: '356',
  nameAr: 'هضبة الدكن',
  nameEn: 'Deccan Plateau',
  centerLat: 17.39,
  centerLon: 78.49,
  strategicValue: 73,
  terrainType: 'plains'
};


// Geographic Region Module 19: Japanese Archipelago
const GEO_REG_GEOJAPANESEARCH = {
  id: 'GeoJapaneseArch',
  countryId: '392',
  nameAr: 'الأرخبيل الياباني',
  nameEn: 'Japanese Archipelago',
  centerLat: 35.69,
  centerLon: 139.69,
  strategicValue: 74,
  terrainType: 'desert'
};


// Geographic Region Module 20: Korean Peninsula
const GEO_REG_GEOKOREANPEN = {
  id: 'GeoKoreanPen',
  countryId: '410',
  nameAr: 'شبه الجزيرة الكورية',
  nameEn: 'Korean Peninsula',
  centerLat: 37.57,
  centerLon: 126.98,
  strategicValue: 75,
  terrainType: 'hills'
};


// Geographic Region Module 21: Indochina Peninsula
const GEO_REG_GEOINDOCHINA = {
  id: 'GeoIndochina',
  countryId: '704',
  nameAr: 'الهند الصينية',
  nameEn: 'Indochina Peninsula',
  centerLat: 21.03,
  centerLon: 105.83,
  strategicValue: 76,
  terrainType: 'plains'
};


// Geographic Region Module 22: Malay Archipelago
const GEO_REG_GEOMALAYARCH = {
  id: 'GeoMalayArch',
  countryId: '360',
  nameAr: 'أرخبيل الملايو',
  nameEn: 'Malay Archipelago',
  centerLat: -6.21,
  centerLon: 106.85,
  strategicValue: 77,
  terrainType: 'desert'
};


// Geographic Region Module 23: Italian Peninsula
const GEO_REG_GEOITALYPEN = {
  id: 'GeoItalyPen',
  countryId: '380',
  nameAr: 'شبه الجزيرة الإيطالية',
  nameEn: 'Italian Peninsula',
  centerLat: 41.9,
  centerLon: 12.5,
  strategicValue: 78,
  terrainType: 'hills'
};


// Geographic Region Module 24: Iberian Peninsula
const GEO_REG_GEOIBERIA = {
  id: 'GeoIberia',
  countryId: '724',
  nameAr: 'شبه الجزيرة الأيبيرية',
  nameEn: 'Iberian Peninsula',
  centerLat: 40.42,
  centerLon: -3.7,
  strategicValue: 79,
  terrainType: 'plains'
};


// Geographic Region Module 25: Gaul & France
const GEO_REG_GEOGAULFRANCE = {
  id: 'GeoGaulFrance',
  countryId: '250',
  nameAr: 'بلاد الغال وفرنسا',
  nameEn: 'Gaul & France',
  centerLat: 48.86,
  centerLon: 2.35,
  strategicValue: 80,
  terrainType: 'desert'
};


// Geographic Region Module 26: British Isles
const GEO_REG_GEOBRITISHISLES = {
  id: 'GeoBritishIsles',
  countryId: '826',
  nameAr: 'الجزر البريطانية',
  nameEn: 'British Isles',
  centerLat: 51.51,
  centerLon: -0.13,
  strategicValue: 81,
  terrainType: 'hills'
};


// Geographic Region Module 27: Germanic Heartland
const GEO_REG_GEOGERMANICCORE = {
  id: 'GeoGermanicCore',
  countryId: '276',
  nameAr: 'القلب الجرماني',
  nameEn: 'Germanic Heartland',
  centerLat: 52.52,
  centerLon: 13.4,
  strategicValue: 82,
  terrainType: 'plains'
};


// Geographic Region Module 28: Low Countries
const GEO_REG_GEOLOWCOUNTRIES = {
  id: 'GeoLowCountries',
  countryId: '528',
  nameAr: 'الأراضي المنخفضة',
  nameEn: 'Low Countries',
  centerLat: 52.37,
  centerLon: 4.9,
  strategicValue: 83,
  terrainType: 'desert'
};


// Geographic Region Module 29: Alpine Corridor
const GEO_REG_GEOALPINEPASS = {
  id: 'GeoAlpinePass',
  countryId: '756',
  nameAr: 'ممر الألب',
  nameEn: 'Alpine Corridor',
  centerLat: 46.95,
  centerLon: 7.45,
  strategicValue: 84,
  terrainType: 'hills'
};


// Geographic Region Module 30: Danube Basin
const GEO_REG_GEODANUBEBASIN = {
  id: 'GeoDanubeBasin',
  countryId: '040',
  nameAr: 'حوض الدانوب',
  nameEn: 'Danube Basin',
  centerLat: 48.21,
  centerLon: 16.37,
  strategicValue: 85,
  terrainType: 'plains'
};


// Geographic Region Module 31: Vistula Plain
const GEO_REG_GEOVISTULAPLAIN = {
  id: 'GeoVistulaPlain',
  countryId: '616',
  nameAr: 'سهل فيستولا',
  nameEn: 'Vistula Plain',
  centerLat: 52.23,
  centerLon: 21.01,
  strategicValue: 86,
  terrainType: 'desert'
};


// Geographic Region Module 32: Pontic Steppe
const GEO_REG_GEOPONTICSTEPPE = {
  id: 'GeoPonticSteppe',
  countryId: '804',
  nameAr: 'سهوب البحر الأسود',
  nameEn: 'Pontic Steppe',
  centerLat: 50.45,
  centerLon: 30.52,
  strategicValue: 87,
  terrainType: 'hills'
};


// Geographic Region Module 33: Muscovy & Volga
const GEO_REG_GEOMUSCOVYCORE = {
  id: 'GeoMuscovyCore',
  countryId: '643',
  nameAr: 'حوض موسكو والفولغا',
  nameEn: 'Muscovy & Volga',
  centerLat: 55.75,
  centerLon: 37.62,
  strategicValue: 88,
  terrainType: 'plains'
};


// Geographic Region Module 34: Western Siberia
const GEO_REG_GEOSIBERIAWEST = {
  id: 'GeoSiberiaWest',
  countryId: '643',
  nameAr: 'غرب سيبيريا',
  nameEn: 'Western Siberia',
  centerLat: 55.01,
  centerLon: 82.93,
  strategicValue: 89,
  terrainType: 'desert'
};


// Geographic Region Module 35: Eastern Siberia
const GEO_REG_GEOSIBERIAEAST = {
  id: 'GeoSiberiaEast',
  countryId: '643',
  nameAr: 'شرق سيبيريا',
  nameEn: 'Eastern Siberia',
  centerLat: 62.04,
  centerLon: 129.73,
  strategicValue: 90,
  terrainType: 'hills'
};


// Geographic Region Module 36: Scandinavian Peninsula
const GEO_REG_GEOSCANDINAVIA = {
  id: 'GeoScandinavia',
  countryId: '752',
  nameAr: 'إسكندنافيا',
  nameEn: 'Scandinavian Peninsula',
  centerLat: 59.33,
  centerLon: 18.07,
  strategicValue: 91,
  terrainType: 'plains'
};


// Geographic Region Module 37: US Atlantic Seaboard
const GEO_REG_GEOEASTCOASTUS = {
  id: 'GeoEastCoastUS',
  countryId: '840',
  nameAr: 'الساحل الشرقي الأمريكي',
  nameEn: 'US Atlantic Seaboard',
  centerLat: 40.71,
  centerLon: -74.01,
  strategicValue: 92,
  terrainType: 'desert'
};


// Geographic Region Module 38: Mississippi Basin
const GEO_REG_GEOMISSISSIPPI = {
  id: 'GeoMississippi',
  countryId: '840',
  nameAr: 'حوض المسيسيبي',
  nameEn: 'Mississippi Basin',
  centerLat: 40.63,
  centerLon: -89.4,
  strategicValue: 93,
  terrainType: 'hills'
};


// Geographic Region Module 39: Texas & Gulf Coast
const GEO_REG_GEOTEXASGULF = {
  id: 'GeoTexasGulf',
  countryId: '840',
  nameAr: 'تكساس وخليج المكسيك',
  nameEn: 'Texas & Gulf Coast',
  centerLat: 31.97,
  centerLon: -99.9,
  strategicValue: 94,
  terrainType: 'plains'
};


// Geographic Region Module 40: US Pacific Coast
const GEO_REG_GEOPACIFICUS = {
  id: 'GeoPacificUS',
  countryId: '840',
  nameAr: 'الساحل الغربي الأمريكي',
  nameEn: 'US Pacific Coast',
  centerLat: 36.78,
  centerLon: -119.42,
  strategicValue: 95,
  terrainType: 'desert'
};


// Geographic Region Module 41: St. Lawrence Valley
const GEO_REG_GEOSTLAWRENCE = {
  id: 'GeoStLawrence',
  countryId: '124',
  nameAr: 'حوض سانت لورانس',
  nameEn: 'St. Lawrence Valley',
  centerLat: 45.42,
  centerLon: -75.7,
  strategicValue: 96,
  terrainType: 'hills'
};


// Geographic Region Module 42: Canadian Prairies
const GEO_REG_GEOCANADIANPRAIRIE = {
  id: 'GeoCanadianPrairie',
  countryId: '124',
  nameAr: 'سهول كندا والنفط',
  nameEn: 'Canadian Prairies',
  centerLat: 53.54,
  centerLon: -113.49,
  strategicValue: 97,
  terrainType: 'plains'
};


// Geographic Region Module 43: Mesoamerican Highlands
const GEO_REG_GEOMESOAMERICA = {
  id: 'GeoMesoamerica',
  countryId: '484',
  nameAr: 'أمريكا الوسطى',
  nameEn: 'Mesoamerican Highlands',
  centerLat: 19.43,
  centerLon: -99.13,
  strategicValue: 98,
  terrainType: 'desert'
};


// Geographic Region Module 44: Northern Andes
const GEO_REG_GEOANDESNORTH = {
  id: 'GeoAndesNorth',
  countryId: '170',
  nameAr: 'شمال الأنديز',
  nameEn: 'Northern Andes',
  centerLat: 4.71,
  centerLon: -74.07,
  strategicValue: 99,
  terrainType: 'hills'
};


// Geographic Region Module 45: Central Andes
const GEO_REG_GEOANDESCENTRAL = {
  id: 'GeoAndesCentral',
  countryId: '604',
  nameAr: 'وسط الأنديز',
  nameEn: 'Central Andes',
  centerLat: -12.05,
  centerLon: -77.04,
  strategicValue: 55,
  terrainType: 'plains'
};


// Geographic Region Module 46: Southern Cone
const GEO_REG_GEOSOUTHERNCONE = {
  id: 'GeoSouthernCone',
  countryId: '032',
  nameAr: 'المخروط الجنوبي',
  nameEn: 'Southern Cone',
  centerLat: -34.6,
  centerLon: -58.38,
  strategicValue: 56,
  terrainType: 'desert'
};


// Geographic Region Module 47: Amazon Basin
const GEO_REG_GEOAMAZONBASIN = {
  id: 'GeoAmazonBasin',
  countryId: '076',
  nameAr: 'حوض الأمازون',
  nameEn: 'Amazon Basin',
  centerLat: -3.12,
  centerLon: -60.02,
  strategicValue: 57,
  terrainType: 'hills'
};


// Geographic Region Module 48: Brazilian Atlantic Coast
const GEO_REG_GEOBRAZILIANCOAST = {
  id: 'GeoBrazilianCoast',
  countryId: '076',
  nameAr: 'الساحل البرازيلي',
  nameEn: 'Brazilian Atlantic Coast',
  centerLat: -23.55,
  centerLon: -46.63,
  strategicValue: 58,
  terrainType: 'plains'
};


// Geographic Region Module 49: Horn of Africa
const GEO_REG_GEOHORNAFRICA = {
  id: 'GeoHornAfrica',
  countryId: '231',
  nameAr: 'القرن الأفريقي',
  nameEn: 'Horn of Africa',
  centerLat: 9.03,
  centerLon: 38.74,
  strategicValue: 59,
  terrainType: 'desert'
};


// Geographic Region Module 50: West Africa & Niger
const GEO_REG_GEOWESTAFRICA = {
  id: 'GeoWestAfrica',
  countryId: '566',
  nameAr: 'غرب أفريقيا والنيجر',
  nameEn: 'West Africa & Niger',
  centerLat: 9.06,
  centerLon: 7.5,
  strategicValue: 60,
  terrainType: 'hills'
};


// Geographic Region Module 51: Southern Africa
const GEO_REG_GEOSOUTHERNAFRICA = {
  id: 'GeoSouthernAfrica',
  countryId: '710',
  nameAr: 'جنوب أفريقيا',
  nameEn: 'Southern Africa',
  centerLat: -25.75,
  centerLon: 28.23,
  strategicValue: 61,
  terrainType: 'plains'
};


// Geographic Region Module 52: Murray-Darling Basin
const GEO_REG_GEOMURRAYDARLING = {
  id: 'GeoMurrayDarling',
  countryId: '036',
  nameAr: 'حوض موراي دارلينغ',
  nameEn: 'Murray-Darling Basin',
  centerLat: -35.28,
  centerLon: 149.13,
  strategicValue: 62,
  terrainType: 'desert'
};


// Geographic Region Module 53: Arabian Gulf Coast
const GEO_REG_GEOARABIANGULF = {
  id: 'GeoArabianGulf',
  countryId: '784',
  nameAr: 'ساحل الخليج العربي',
  nameEn: 'Arabian Gulf Coast',
  centerLat: 24.45,
  centerLon: 54.37,
  strategicValue: 63,
  terrainType: 'hills'
};


// Geographic Region Module 54: Red Sea Littoral
const GEO_REG_GEOREDSEACOAST = {
  id: 'GeoRedSeaCoast',
  countryId: '818',
  nameAr: 'ساحل البحر الأحمر',
  nameEn: 'Red Sea Littoral',
  centerLat: 26.7,
  centerLon: 33.82,
  strategicValue: 64,
  terrainType: 'plains'
};


// Geographic Region Module 55: Yemen Highlands
const GEO_REG_GEOYEMENHIGHLANDS = {
  id: 'GeoYemenHighlands',
  countryId: '887',
  nameAr: 'مرتفعات اليمن',
  nameEn: 'Yemen Highlands',
  centerLat: 15.37,
  centerLon: 44.21,
  strategicValue: 65,
  terrainType: 'desert'
};


// Geographic Region Module 56: Oman & Musandam
const GEO_REG_GEOOMANMUSANDAM = {
  id: 'GeoOmanMusandam',
  countryId: '512',
  nameAr: 'عمان ومسندم',
  nameEn: 'Oman & Musandam',
  centerLat: 23.59,
  centerLon: 58.38,
  strategicValue: 66,
  terrainType: 'hills'
};


// Geographic Region Module 57: Indus Delta
const GEO_REG_GEOINDUSDELTA = {
  id: 'GeoIndusDelta',
  countryId: '586',
  nameAr: 'دلتا السند',
  nameEn: 'Indus Delta',
  centerLat: 24.86,
  centerLon: 67.0,
  strategicValue: 67,
  terrainType: 'plains'
};


// Geographic Region Module 58: Chao Phraya Basin
const GEO_REG_GEOSIAMCHAOPHRAYA = {
  id: 'GeoSiamChaoPhraya',
  countryId: '764',
  nameAr: 'حوض تشاو فرايا',
  nameEn: 'Chao Phraya Basin',
  centerLat: 13.76,
  centerLon: 100.5,
  strategicValue: 68,
  terrainType: 'desert'
};


// Geographic Region Module 59: Luzon & Mindanao
const GEO_REG_GEOLUZONMINDANAO = {
  id: 'GeoLuzonMindanao',
  countryId: '608',
  nameAr: 'لوزون ومينداناو',
  nameEn: 'Luzon & Mindanao',
  centerLat: 14.6,
  centerLon: 120.98,
  strategicValue: 69,
  terrainType: 'hills'
};


// Geographic Region Module 60: Atacama & Chile
const GEO_REG_GEOCHILEATACAMA = {
  id: 'GeoChileAtacama',
  countryId: '152',
  nameAr: 'أتاكاما وتشيلي',
  nameEn: 'Atacama & Chile',
  centerLat: -33.45,
  centerLon: -70.67,
  strategicValue: 70,
  terrainType: 'plains'
};


// Geographic Region Module 61: Eastern Silk Road
const GEO_REG_GEOSILKROADEAST = {
  id: 'GeoSilkRoadEast',
  countryId: '156',
  nameAr: 'طريق الحرير الشرقي',
  nameEn: 'Eastern Silk Road',
  centerLat: 43.83,
  centerLon: 87.62,
  strategicValue: 71,
  terrainType: 'desert'
};


// Geographic Region Module 62: Western Silk Road
const GEO_REG_GEOSILKROADWEST = {
  id: 'GeoSilkRoadWest',
  countryId: '364',
  nameAr: 'طريق الحرير الغربي',
  nameEn: 'Western Silk Road',
  centerLat: 36.26,
  centerLon: 59.6,
  strategicValue: 72,
  terrainType: 'hills'
};


// Geographic Region Module 63: Trans-Saharan Routes
const GEO_REG_GEOSAHARACARAVAN = {
  id: 'GeoSaharaCaravan',
  countryId: '012',
  nameAr: 'طرق قوافل الصحراء',
  nameEn: 'Trans-Saharan Routes',
  centerLat: 22.78,
  centerLon: 5.52,
  strategicValue: 73,
  terrainType: 'plains'
};


// Geographic Region Module 64: North Sea Energy Belt
const GEO_REG_GEONORTHSEAOIL = {
  id: 'GeoNorthSeaOil',
  countryId: '578',
  nameAr: 'حقول نفط بحر الشمال',
  nameEn: 'North Sea Energy Belt',
  centerLat: 60.39,
  centerLon: 5.32,
  strategicValue: 74,
  terrainType: 'desert'
};


// Geographic Region Module 65: Mediterranean Trade Arc
const GEO_REG_GEOMEDITERRANEANTRADE = {
  id: 'GeoMediterraneanTrade',
  countryId: '380',
  nameAr: 'شبكة تجارة المتوسط',
  nameEn: 'Mediterranean Trade Arc',
  centerLat: 38.12,
  centerLon: 13.36,
  strategicValue: 75,
  terrainType: 'hills'
};


// Geographic Region Module 66: Indian Ocean Monsoon Arc
const GEO_REG_GEOINDIANOCEANMONSOON = {
  id: 'GeoIndianOceanMonsoon',
  countryId: '356',
  nameAr: 'طرق الرياح الموسمية',
  nameEn: 'Indian Ocean Monsoon Arc',
  centerLat: 13.08,
  centerLon: 80.27,
  strategicValue: 76,
  terrainType: 'plains'
};


// Geographic Region Module 67: Baltic Maritime Arc
const GEO_REG_GEOBALTICAMBER = {
  id: 'GeoBalticAmber',
  countryId: '752',
  nameAr: 'ساحل البلطيق',
  nameEn: 'Baltic Maritime Arc',
  centerLat: 59.33,
  centerLon: 18.07,
  strategicValue: 77,
  terrainType: 'desert'
};


// Geographic Region Module 68: Black Sea Grain Belt
const GEO_REG_GEOBLACKSEAGRAIN = {
  id: 'GeoBlackSeaGrain',
  countryId: '804',
  nameAr: 'حزام حبوب البحر الأسود',
  nameEn: 'Black Sea Grain Belt',
  centerLat: 46.48,
  centerLon: 30.72,
  strategicValue: 78,
  terrainType: 'hills'
};


// Geographic Region Module 69: Caucasus Mountain Pass
const GEO_REG_GEOCAUCASUSPASS = {
  id: 'GeoCaucasusPass',
  countryId: '792',
  nameAr: 'ممر القوقاز',
  nameEn: 'Caucasus Mountain Pass',
  centerLat: 39.9,
  centerLon: 41.27,
  strategicValue: 79,
  terrainType: 'plains'
};


// Geographic Region Module 70: Sinai Land Bridge
const GEO_REG_GEOSINAIBRIDGE = {
  id: 'GeoSinaiBridge',
  countryId: '818',
  nameAr: 'جسر سيناء البري',
  nameEn: 'Sinai Land Bridge',
  centerLat: 29.5,
  centerLon: 33.8,
  strategicValue: 80,
  terrainType: 'desert'
};


// Geographic Region Module 71: Fertile Nile Delta
const GEO_REG_GEODELTAFERTILE = {
  id: 'GeoDeltaFertile',
  countryId: '818',
  nameAr: 'دلتا النيل الخصبة',
  nameEn: 'Fertile Nile Delta',
  centerLat: 30.95,
  centerLon: 31.05,
  strategicValue: 81,
  terrainType: 'hills'
};


// Geographic Region Module 72: Historic Upper Egypt
const GEO_REG_GEOUPPEREGYPT = {
  id: 'GeoUpperEgypt',
  countryId: '818',
  nameAr: 'صعيد مصر التاريخي',
  nameEn: 'Historic Upper Egypt',
  centerLat: 24.09,
  centerLon: 32.9,
  strategicValue: 82,
  terrainType: 'plains'
};


// ============================================================================
// SECTION 4: UNIFIED GEOGRAPHY & ERAS API (ApexGeo)
// ============================================================================
const GEO_ALL_REGIONS_REGISTRY = [
  GEO_REG_GEONILEBASIN,
  GEO_REG_GEOLEVANT,
  GEO_REG_GEOMESOPOTAMIA,
  GEO_REG_GEOHEJAZNAJD,
  GEO_REG_GEOMAGHREBWEST,
  GEO_REG_GEOMAGHREBCENTRAL,
  GEO_REG_GEOIFRIQIYA,
  GEO_REG_GEOCYRENAICA,
  GEO_REG_GEONUBIASUDAN,
  GEO_REG_GEOANATOLIA,
  GEO_REG_GEOBALKANS,
  GEO_REG_GEOPERSIA,
  GEO_REG_GEOMONGOLSTEPPE,
  GEO_REG_GEOCENTRALASIA,
  GEO_REG_GEONORTHCHINA,
  GEO_REG_GEOSOUTHCHINA,
  GEO_REG_GEOINDUSGANGES,
  GEO_REG_GEODECCAN,
  GEO_REG_GEOJAPANESEARCH,
  GEO_REG_GEOKOREANPEN,
  GEO_REG_GEOINDOCHINA,
  GEO_REG_GEOMALAYARCH,
  GEO_REG_GEOITALYPEN,
  GEO_REG_GEOIBERIA,
  GEO_REG_GEOGAULFRANCE,
  GEO_REG_GEOBRITISHISLES,
  GEO_REG_GEOGERMANICCORE,
  GEO_REG_GEOLOWCOUNTRIES,
  GEO_REG_GEOALPINEPASS,
  GEO_REG_GEODANUBEBASIN,
  GEO_REG_GEOVISTULAPLAIN,
  GEO_REG_GEOPONTICSTEPPE,
  GEO_REG_GEOMUSCOVYCORE,
  GEO_REG_GEOSIBERIAWEST,
  GEO_REG_GEOSIBERIAEAST,
  GEO_REG_GEOSCANDINAVIA,
  GEO_REG_GEOEASTCOASTUS,
  GEO_REG_GEOMISSISSIPPI,
  GEO_REG_GEOTEXASGULF,
  GEO_REG_GEOPACIFICUS,
  GEO_REG_GEOSTLAWRENCE,
  GEO_REG_GEOCANADIANPRAIRIE,
  GEO_REG_GEOMESOAMERICA,
  GEO_REG_GEOANDESNORTH,
  GEO_REG_GEOANDESCENTRAL,
  GEO_REG_GEOSOUTHERNCONE,
  GEO_REG_GEOAMAZONBASIN,
  GEO_REG_GEOBRAZILIANCOAST,
  GEO_REG_GEOHORNAFRICA,
  GEO_REG_GEOWESTAFRICA,
  GEO_REG_GEOSOUTHERNAFRICA,
  GEO_REG_GEOMURRAYDARLING,
  GEO_REG_GEOARABIANGULF,
  GEO_REG_GEOREDSEACOAST,
  GEO_REG_GEOYEMENHIGHLANDS,
  GEO_REG_GEOOMANMUSANDAM,
  GEO_REG_GEOINDUSDELTA,
  GEO_REG_GEOSIAMCHAOPHRAYA,
  GEO_REG_GEOLUZONMINDANAO,
  GEO_REG_GEOCHILEATACAMA,
  GEO_REG_GEOSILKROADEAST,
  GEO_REG_GEOSILKROADWEST,
  GEO_REG_GEOSAHARACARAVAN,
  GEO_REG_GEONORTHSEAOIL,
  GEO_REG_GEOMEDITERRANEANTRADE,
  GEO_REG_GEOINDIANOCEANMONSOON,
  GEO_REG_GEOBALTICAMBER,
  GEO_REG_GEOBLACKSEAGRAIN,
  GEO_REG_GEOCAUCASUSPASS,
  GEO_REG_GEOSINAIBRIDGE,
  GEO_REG_GEODELTAFERTILE,
  GEO_REG_GEOUPPEREGYPT
];

function geoGetAllRegionsForEra(scenario) {
  const era = geoGetEraMetadata(scenario);
  return GEO_ALL_REGIONS_REGISTRY.map(r => {
    const ownerId = geoResolveEraOwner(r.countryId, era.id);
    const prof = geoGetEraNationProfile(ownerId, era.id, r.nameEn);
    return {
      id: r.id,
      nameAr: r.nameAr,
      nameEn: r.nameEn,
      lat: r.centerLat,
      lon: r.centerLon,
      ownerId,
      ownerAr: prof.ar,
      ownerEn: prof.en,
      ownerFlag: prof.flag,
      strategicValue: r.strategicValue
    };
  });
}

function geoFindRegionById(regionId) {
  for (let i = 0; i < GEO_ALL_REGIONS_REGISTRY.length; i++) {
    if (GEO_ALL_REGIONS_REGISTRY[i].id === regionId) return GEO_ALL_REGIONS_REGISTRY[i];
  }
  return null;
}

const ApexGeo = {
  version: '4.0.0',
  eras: GEO_ERAS_CATALOG,
  chokepoints: GEO_STRATEGIC_CHOKEPOINTS,
  regions: GEO_ALL_REGIONS_REGISTRY,
  getEraMetadata: geoGetEraMetadata,
  resolveEraOwner: geoResolveEraOwner,
  getEraNationProfile: geoGetEraNationProfile,
  getRealProvinceCoordinates: geoGetRealProvinceCoordinates,
  distanceKm: geoDistanceKm,
  getNearestSeaZone: geoGetNearestSeaZone,
  getStrategicChokepoints: geoGetStrategicChokepoints,
  getAllRegionsForEra: geoGetAllRegionsForEra,
  findRegionById: geoFindRegionById
};


// ============================================================================
// SECTION 5: DETAILED REAL-WORLD GOVERNORATES & HISTORICAL PROVINCE ATLAS
// ============================================================================


const GEO_GOV_CAIRO = {
  id: 'CAIRO',
  countryId: '818',
  nameAr: 'القاهرة',
  nameEn: 'Cairo',
  historicAr: 'الفسطاط / القاهرة',
  lon: 31.2357,
  lat: 30.0444,
  resource: 'trade'
};


const GEO_GOV_GIZA = {
  id: 'GIZA',
  countryId: '818',
  nameAr: 'الجيزة',
  nameEn: 'Giza',
  historicAr: 'الجيزة',
  lon: 31.2089,
  lat: 30.0131,
  resource: 'tech'
};


const GEO_GOV_ALEXANDRIA = {
  id: 'ALEXANDRIA',
  countryId: '818',
  nameAr: 'الإسكندرية',
  nameEn: 'Alexandria',
  historicAr: 'الإسكندرية',
  lon: 29.9187,
  lat: 31.2001,
  resource: 'trade'
};


const GEO_GOV_DAKAHLIA = {
  id: 'DAKAHLIA',
  countryId: '818',
  nameAr: 'الدقهلية',
  nameEn: 'Dakahlia',
  historicAr: 'المنصورة',
  lon: 31.3807,
  lat: 31.0409,
  resource: 'wheat'
};


const GEO_GOV_SHARQIA = {
  id: 'SHARQIA',
  countryId: '818',
  nameAr: 'الشرقية',
  nameEn: 'Sharqia',
  historicAr: 'الزقازيق',
  lon: 31.502,
  lat: 30.5877,
  resource: 'wheat'
};


const GEO_GOV_BEHEIRA = {
  id: 'BEHEIRA',
  countryId: '818',
  nameAr: 'البحيرة',
  nameEn: 'Beheira',
  historicAr: 'دمنهور',
  lon: 30.4682,
  lat: 31.0364,
  resource: 'wheat'
};


const GEO_GOV_QALYUBIA = {
  id: 'QALYUBIA',
  countryId: '818',
  nameAr: 'القليوبية',
  nameEn: 'Qalyubia',
  historicAr: 'بنها',
  lon: 31.2,
  lat: 30.46,
  resource: 'iron'
};


const GEO_GOV_GHARBIA = {
  id: 'GHARBIA',
  countryId: '818',
  nameAr: 'الغربية',
  nameEn: 'Gharbia',
  historicAr: 'طنطا',
  lon: 31.0004,
  lat: 30.7865,
  resource: 'wheat'
};


const GEO_GOV_MENOUFIA = {
  id: 'MENOUFIA',
  countryId: '818',
  nameAr: 'المنوفية',
  nameEn: 'Menoufia',
  historicAr: 'شبين الكوم',
  lon: 31.0094,
  lat: 30.5503,
  resource: 'wheat'
};


const GEO_GOV_KAFR_SHEIKH = {
  id: 'KAFR_SHEIKH',
  countryId: '818',
  nameAr: 'كفر الشيخ',
  nameEn: 'Kafr El-Sheikh',
  historicAr: 'كفر الشيخ',
  lon: 30.9419,
  lat: 31.1107,
  resource: 'wheat'
};


const GEO_GOV_DAMIETTA = {
  id: 'DAMIETTA',
  countryId: '818',
  nameAr: 'دمياط',
  nameEn: 'Damietta',
  historicAr: 'ثغر دمياط',
  lon: 31.8144,
  lat: 31.4175,
  resource: 'trade'
};


const GEO_GOV_PORT_SAID = {
  id: 'PORT_SAID',
  countryId: '818',
  nameAr: 'بورسعيد',
  nameEn: 'Port Said',
  historicAr: 'بورسعيد',
  lon: 32.3019,
  lat: 31.2653,
  resource: 'trade'
};


const GEO_GOV_ISMAILIA = {
  id: 'ISMAILIA',
  countryId: '818',
  nameAr: 'الإسماعيلية',
  nameEn: 'Ismailia',
  historicAr: 'الإسماعيلية',
  lon: 32.2735,
  lat: 30.5965,
  resource: 'trade'
};


const GEO_GOV_SUEZ = {
  id: 'SUEZ',
  countryId: '818',
  nameAr: 'السويس',
  nameEn: 'Suez',
  historicAr: 'القلزم / السويس',
  lon: 32.5498,
  lat: 29.9668,
  resource: 'oil'
};


const GEO_GOV_N_SINAI = {
  id: 'N_SINAI',
  countryId: '818',
  nameAr: 'شمال سيناء',
  nameEn: 'North Sinai',
  historicAr: 'العريش',
  lon: 33.8033,
  lat: 31.1321,
  resource: 'oil'
};


const GEO_GOV_S_SINAI = {
  id: 'S_SINAI',
  countryId: '818',
  nameAr: 'جنوب سيناء',
  nameEn: 'South Sinai',
  historicAr: 'الطور',
  lon: 33.6176,
  lat: 28.2364,
  resource: 'iron'
};


const GEO_GOV_FAYOUM = {
  id: 'FAYOUM',
  countryId: '818',
  nameAr: 'الفيوم',
  nameEn: 'Fayoum',
  historicAr: 'الفيوم',
  lon: 30.8428,
  lat: 29.3084,
  resource: 'wheat'
};


const GEO_GOV_BENI_SUEF = {
  id: 'BENI_SUEF',
  countryId: '818',
  nameAr: 'بني سويف',
  nameEn: 'Beni Suef',
  historicAr: 'بني سويف',
  lon: 31.0978,
  lat: 29.0661,
  resource: 'wheat'
};


const GEO_GOV_MINYA = {
  id: 'MINYA',
  countryId: '818',
  nameAr: 'المنيا',
  nameEn: 'Minya',
  historicAr: 'المنيا',
  lon: 30.7503,
  lat: 28.1099,
  resource: 'wheat'
};


const GEO_GOV_ASSIUT = {
  id: 'ASSIUT',
  countryId: '818',
  nameAr: 'أسيوط',
  nameEn: 'Assiut',
  historicAr: 'أسيوط',
  lon: 31.1837,
  lat: 27.181,
  resource: 'wheat'
};


const GEO_GOV_SOHAG = {
  id: 'SOHAG',
  countryId: '818',
  nameAr: 'سوهاج',
  nameEn: 'Sohag',
  historicAr: 'سوهاج',
  lon: 31.6948,
  lat: 26.557,
  resource: 'wheat'
};


const GEO_GOV_QENA = {
  id: 'QENA',
  countryId: '818',
  nameAr: 'قنا',
  nameEn: 'Qena',
  historicAr: 'قوص / قنا',
  lon: 32.716,
  lat: 26.1551,
  resource: 'iron'
};


const GEO_GOV_LUXOR = {
  id: 'LUXOR',
  countryId: '818',
  nameAr: 'الأقصر',
  nameEn: 'Luxor',
  historicAr: 'طيبة / الأقصر',
  lon: 32.6396,
  lat: 25.6872,
  resource: 'trade'
};


const GEO_GOV_ASWAN = {
  id: 'ASWAN',
  countryId: '818',
  nameAr: 'أسوان',
  nameEn: 'Aswan',
  historicAr: 'أسوان',
  lon: 32.8998,
  lat: 24.0889,
  resource: 'iron'
};


const GEO_GOV_RED_SEA = {
  id: 'RED_SEA',
  countryId: '818',
  nameAr: 'البحر الأحمر',
  nameEn: 'Red Sea',
  historicAr: 'الغردقة',
  lon: 33.8116,
  lat: 27.2579,
  resource: 'oil'
};


const GEO_GOV_NEW_VALLEY = {
  id: 'NEW_VALLEY',
  countryId: '818',
  nameAr: 'الوادي الجديد',
  nameEn: 'New Valley',
  historicAr: 'الخارجة',
  lon: 30.546,
  lat: 25.4514,
  resource: 'iron'
};


const GEO_GOV_MATROUH = {
  id: 'MATROUH',
  countryId: '818',
  nameAr: 'مطروح',
  nameEn: 'Matrouh',
  historicAr: 'مرسى مطروح',
  lon: 27.2373,
  lat: 31.3543,
  resource: 'oil'
};


const GEO_EGYPT_GOVERNORATES = [
  GEO_GOV_CAIRO,
  GEO_GOV_GIZA,
  GEO_GOV_ALEXANDRIA,
  GEO_GOV_DAKAHLIA,
  GEO_GOV_SHARQIA,
  GEO_GOV_BEHEIRA,
  GEO_GOV_QALYUBIA,
  GEO_GOV_GHARBIA,
  GEO_GOV_MENOUFIA,
  GEO_GOV_KAFR_SHEIKH,
  GEO_GOV_DAMIETTA,
  GEO_GOV_PORT_SAID,
  GEO_GOV_ISMAILIA,
  GEO_GOV_SUEZ,
  GEO_GOV_N_SINAI,
  GEO_GOV_S_SINAI,
  GEO_GOV_FAYOUM,
  GEO_GOV_BENI_SUEF,
  GEO_GOV_MINYA,
  GEO_GOV_ASSIUT,
  GEO_GOV_SOHAG,
  GEO_GOV_QENA,
  GEO_GOV_LUXOR,
  GEO_GOV_ASWAN,
  GEO_GOV_RED_SEA,
  GEO_GOV_NEW_VALLEY,
  GEO_GOV_MATROUH
];

function geoGetEgyptianGovernorates(scenario) {
  const era = geoGetEraMetadata(scenario);
  const ownerId = geoResolveEraOwner('818', era.id);
  const prof = geoGetEraNationProfile(ownerId, era.id, 'Egypt');
  return GEO_EGYPT_GOVERNORATES.map(g => ({
    id: g.id,
    nameAr: era.year < 1800 ? g.historicAr : g.nameAr,
    nameEn: g.nameEn,
    lon: g.lon,
    lat: g.lat,
    resource: g.resource,
    ownerId,
    ownerAr: prof.ar,
    ownerFlag: prof.flag
  }));
}

function geoFindClosestGovernorate(lon, lat) {
  let best = null, bestD = Infinity;
  for (let i = 0; i < GEO_EGYPT_GOVERNORATES.length; i++) {
    const g = GEO_EGYPT_GOVERNORATES[i];
    const d = geoDistanceKm(lon, lat, g.lon, g.lat);
    if (d < bestD) { bestD = d; best = g; }
  }
  return best ? { governorate: best, distanceKm: Math.round(bestD) } : null;
}

ApexGeo.egyptGovernorates = GEO_EGYPT_GOVERNORATES;
ApexGeo.getEgyptianGovernorates = geoGetEgyptianGovernorates;
ApexGeo.findClosestGovernorate = geoFindClosestGovernorate;

// ==================== REGIONAL DOMINANCE BONUS ====================
function getContinentBonus(nid) {
  if (typeof state === 'undefined' || !state || !state.provinces) return 1.0;
  let ownedCount = 0;
  let totalEcon = 0;
  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (p && !p.isSea && p.owner === nid) {
      ownedCount++;
      totalEcon += (p.econ || 0);
    }
  }
  if (ownedCount >= 18) return 1.12;
  if (ownedCount >= 10) return 1.07;
  if (ownedCount >= 5 && totalEcon >= 2500) return 1.04;
  return 1.0;
}
