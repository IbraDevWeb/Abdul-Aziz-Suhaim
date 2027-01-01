import { TRACKS as SUHAIM_TRACKS } from './tracks.js';

// MP3Quran publishes the complete Hafs recitation of Maher Al-Mu‘aiqly.
// https://apiquran.mp3quran.net/fr/maher · https://apiquran.mp3quran.net/fr/api
// Local cache keys are deliberately separate from the remote stream URLs.
// File sizes published in the MP3Quran CDN directory, 28 September 2026.
const maherBytes = [619015,103674793,57914945,62043128,49424526,48250893,56347180,20954815,41482882,29451083,31675042,28794887,13594969,13034904,10490787,32299061,24986865,22298969,16982828,22874913,19499067,21450930,17675095,24491163,15210804,23467175,19402930,24538815,15130977,13434891,8411020,6090934,21338919,14203096,12843057,11162863,14922830,12010896,17994828,19418811,13786815,13898830,15242989,6363026,8826897,10619102,9450906,8986969,5947158,6123105,6154884,5466915,5770774,5835141,7050987,7754832,9595102,8074993,8523037,6187073,4027048,2906923,3387162,4715017,4811141,4427039,5227009,5290958,4875091,4027054,3803016,4523165,3451110,4266970,2827093,7202996,3379521,3451102,3130949,2730954,1834856,1434871,3067008,1851160,1882919,1098828,1291087,1594953,2491048,1498815,1019000,1355035,794969,507000,667072,1210841,539178,1563186,746912,779093,731028,570951,346917,698845,506994,427165,539180,315158,555067,410865,522880,282973,410867,491111];
const names = `Al-Fatiha|الفاتحة
Al-Baqara|البقرة
Âl ‘Imrân|آل عمران
An-Nisâ|النساء
Al-Mâ’ida|المائدة
Al-An‘âm|الأنعام
Al-A‘râf|الأعراف
Al-Anfâl|الأنفال
At-Tawba|التوبة
Yûnus|يونس
Hûd|هود
Yûsuf|يوسف
Ar-Ra‘d|الرعد
Ibrâhîm|إبراهيم
Al-Hijr|الحجر
An-Nahl|النحل
Al-Isrâ|الإسراء
Al-Kahf|الكهف
Maryam|مريم
Tâ-Hâ|طه
Al-Anbiyâ|الأنبياء
Al-Hajj|الحج
Al-Mu’minûn|المؤمنون
An-Nûr|النور
Al-Furqân|الفرقان
Ash-Shu‘arâ|الشعراء
An-Naml|النمل
Al-Qasas|القصص
Al-‘Ankabût|العنكبوت
Ar-Rûm|الروم
Luqmân|لقمان
As-Sajda|السجدة
Al-Ahzâb|الأحزاب
Saba|سبأ
Fâtir|فاطر
Yâ-Sîn|يس
As-Sâffât|الصافات
Sâd|ص
Az-Zumar|الزمر
Ghâfir|غافر
Fussilat|فصلت
Ash-Shûrâ|الشورى
Az-Zukhruf|الزخرف
Ad-Dukhân|الدخان
Al-Jâthiya|الجاثية
Al-Ahqâf|الأحقاف
Muhammad|محمد
Al-Fath|الفتح
Al-Hujurât|الحجرات
Qâf|ق
Adh-Dhâriyât|الذاريات
At-Tûr|الطور
An-Najm|النجم
Al-Qamar|القمر
Ar-Rahmân|الرحمن
Al-Wâqi‘a|الواقعة
Al-Hadîd|الحديد
Al-Mujâdala|المجادلة
Al-Hashr|الحشر
Al-Mumtahana|الممتحنة
As-Saff|الصف
Al-Jumu‘a|الجمعة
Al-Munâfiqûn|المنافقون
At-Taghâbun|التغابن
At-Talâq|الطلاق
At-Tahrîm|التحريم
Al-Mulk|الملك
Al-Qalam|القلم
Al-Hâqqa|الحاقة
Al-Ma‘ârij|المعارج
Nûh|نوح
Al-Jinn|الجن
Al-Muzzammil|المزمل
Al-Muddaththir|المدثر
Al-Qiyâma|القيامة
Al-Insân|الإنسان
Al-Mursalât|المرسلات
An-Naba|النبأ
An-Nâzi‘ât|النازعات
‘Abasa|عبس
At-Takwîr|التكوير
Al-Infitâr|الانفطار
Al-Mutaffifîn|المطففين
Al-Inshiqâq|الانشقاق
Al-Burûj|البروج
At-Târiq|الطارق
Al-A‘lâ|الأعلى
Al-Ghâshiya|الغاشية
Al-Fajr|الفجر
Al-Balad|البلد
Ash-Shams|الشمس
Al-Layl|الليل
Ad-Duhâ|الضحى
Ash-Sharh|الشرح
At-Tîn|التين
Al-‘Alaq|العلق
Al-Qadr|القدر
Al-Bayyina|البينة
Az-Zalzala|الزلزلة
Al-‘Âdiyât|العاديات
Al-Qâri‘a|القارعة
At-Takâthur|التكاثر
Al-‘Asr|العصر
Al-Humaza|الهمزة
Al-Fîl|الفيل
Quraysh|قريش
Al-Mâ‘ûn|الماعون
Al-Kawthar|الكوثر
Al-Kâfirûn|الكافرون
An-Nasr|النصر
Al-Masad|المسد
Al-Ikhlâs|الإخلاص
Al-Falaq|الفلق
An-Nâs|الناس`;

export const RECITERS = {
  suhaim: { name: 'Abdul Aziz Suhaim', arabic: 'عبد العزيز سحيم', short: 'Suhaim', description: 'Sélection originale' },
  maher: { name: 'Maher Al-Mu‘aiqly', arabic: 'ماهر المعيقلي', short: 'Al-Mu‘aiqly', description: 'Coran complet · Hafs' }
};
export const CATALOG = [
  ...SUHAIM_TRACKS.map(t => ({ ...t, number: t.id, reciter: 'suhaim' })),
  ...names.split('\n').map((line, i) => {
    const number = i + 1, code = String(number).padStart(3, '0');
    const [title, arabic] = line.split('|');
    return { id: `maher-${code}`, number, title, arabic, meaning: SUHAIM_TRACKS.find(t => t.id === number)?.meaning || 'Sourate ' + number,
      reciter: 'maher', file: `audio/maher/${code}.mp3`, stream: `https://cdn.mp3quran.net/audio/legacy/server12.mp3quran.net/maher/128/${code}.mp3`, duration: null, bytes: maherBytes[i] };
  })
];
export const tracksFor = reciter => CATALOG.filter(t => t.reciter === reciter);
export const trackById = id => CATALOG.find(t => String(t.id) === String(id));
