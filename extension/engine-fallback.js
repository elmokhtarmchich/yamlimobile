(function(global) {
  'use strict';

  var FRANCO_DICT = {
    'marhaban': 'مرحباً',
    'marhaba': 'مرحبا',
    'bikum': 'بكم',
    'fi': 'في',
    'yamli': 'يملي',
    'mobile': 'موبايل',
    'al': 'ال',
    'el': 'ال',
    'jaded': 'جديد',
    'jadeed': 'جديد',
    'shukran': 'شكراً',
    'shokran': 'شكراً',
    '4okran': 'شكراً',
    'jazilan': 'جزيلاً',
    'jazeelan': 'جزيلاً',
    'salam': 'سلام',
    'salaam': 'سلام',
    'sabah': 'صباح',
    'sba7': 'صباح',
    '9aba7': 'صباح',
    'kheir': 'خير',
    '5er': 'خير',
    'ya': 'يا',
    'sadiqi': 'صديقي',
    '9a7eb': 'صاحب',
    'inshallah': 'إن شاء الله',
    'isa': 'إن شاء الله',
    'mashallah': 'ما شاء الله',
    'alhamdulillah': 'الحمد لله',
    'habibi': 'حبيبي',
    '7abibi': 'حبيبي',
    '7alwa': 'حلوة',
    '7elw': 'حلو',
    'ghali': 'غالي',
    'alghali': 'الغالي',
    '8aly': 'غالي',
    'kayfa': 'كيف',
    'kef': 'كيف',
    'kifak': 'كيفك',
    'kifek': 'كيفك',
    '3amel': 'عامل',
    'eh': 'إيه',
    'hal': 'حال',
    'halak': 'حالك',
    'haluka': 'حالك',
    'ahlan': 'أهلاً',
    'wa': 'و',
    'w': 'و',
    'sahlan': 'سهلاً',
    'na3am': 'نعم',
    'la': 'لا',
    'ta2keed': 'تأكيد',
    '3arab': 'عرب',
    '3arabi': 'عربي',
    '3arabiya': 'عربية',
    '3alam': 'عالم',
    '3elm': 'علم',
    '2ahwa': 'قهوة',
    '2albi': 'قلبي',
    '5obz': 'خبز',
    "7'obz": 'خبز',
    '5alas': 'خلاص',
    'khalas': 'خلاص',
    '6ayeb': 'طيب',
    'tayeb': 'طيب',
    '6aleb': 'طالب',
    '4ams': 'شمس',
    'shams': 'شمس',
    '8aym': 'غيم',
    '8orob': 'غروب',
    'ghoroob': 'غروب',
    'mabrouk': 'مبروك',
    'mabrook': 'مبروك',
    'teslam': 'تسلم',
    'tesslam': 'تسلم',
    'wallah': 'والله',
    'wallahi': 'واللهِ',
    'yalla': 'يلا',
    'bina': 'بينا',
    'kitab': 'كتاب',
    'ktab': 'كتاب',
    'ketab': 'كتاب',
    'mustaqbal': 'مستقبل',
    'mosta2bal': 'مستقبل',
    '7ekma': 'حكمة',
    'ibtikar': 'ابتكار',
    'noor': 'نور',
    'kabeer': 'كبير',
    'dhahab': 'ذهب',
    'kol': 'كل',
    'sana': 'سنة',
    'enta': 'أنت',
    'ana': 'أنا',
    'hona': 'هنا',
    'oktob': 'اكتب',
    'ma3loomat': 'معلومات',
    'ta3leem': 'تعليم',
    'masaa': 'مساء',
    'masa2': 'مساء',
    '7ob': 'حب',
    '3ezz': 'عز',
    'watan': 'وطن',
    'mamlaka': 'مملكة',
    'emarat': 'إمارات',
    'abudhabi': 'أبوظبي',
    'dubai': 'دبي',
    'riyadh': 'الرياض',
    'doha': 'الدوحة',
    'kuwait': 'الكويت',
    'manama': 'المنامة',
    'cairo': 'القاهرة',
    'rabat': 'الرباط',
    'casablanca': 'الدار البيضاء',
    'tunis': 'تونس',
    'alger': 'الجزائر',
    'amman': 'عمّان',
    'beirut': 'بيروت',
    'allaho': 'الله',
    'allah': 'الله',
    'bismillah': 'بسم الله',
    'ramadan': 'رمضان',
    'eid': 'عيد',
    'kareem': 'كريم',
    'mubarak': 'مبارك'
  };

  function transliterateWord(word) {
    if (!word) return '';
    if (/^[\u0600-\u06FF\s.,!?؟،؛:]+$/.test(word)) return word;

    var clean = String(word).toLowerCase().trim();
    if (!clean) return '';
    if (FRANCO_DICT[clean]) return FRANCO_DICT[clean];

    var match = clean.match(/^([a-z0-9']+)([^a-z0-9']*)$/);
    var core = match ? match[1] : clean;
    var tail = match ? match[2] : '';

    if (FRANCO_DICT[core]) {
      return FRANCO_DICT[core] + tail;
    }

    var res = '';
    for (var i = 0; i < core.length; i++) {
      var two = core.substr(i, 2);
      if (two === "3'") { res += 'غ'; i++; continue; }
      if (two === "6'") { res += 'ظ'; i++; continue; }
      if (two === "7'") { res += 'خ'; i++; continue; }
      if (two === "9'") { res += 'ض'; i++; continue; }
      if (two === 'kh') { res += 'خ'; i++; continue; }
      if (two === 'sh') { res += 'ش'; i++; continue; }
      if (two === 'th') { res += 'ث'; i++; continue; }
      if (two === 'gh') { res += 'غ'; i++; continue; }
      if (two === 'dh') { res += 'ذ'; i++; continue; }
      if (two === 'ch') { res += 'ش'; i++; continue; }
      if (two === 'ee' || two === 'ii') { res += 'ي'; i++; continue; }
      if (two === 'oo' || two === 'ou') { res += 'و'; i++; continue; }
      if (two === 'aa') { res += 'ا'; i++; continue; }

      var ch = core[i];
      var map = {
        '2': 'ء', '3': 'ع', '4': 'ش', '5': 'خ', '6': 'ط', '7': 'ح', '8': 'غ', '9': 'ص',
        'a': 'ا', 'b': 'ب', 'c': 'ك', 'd': 'د', 'e': i === 0 ? 'ا' : 'ي', 'f': 'ف',
        'g': 'ج', 'h': 'ه', 'i': 'ي', 'j': 'ج', 'k': 'ك', 'l': 'ل',
        'm': 'م', 'n': 'ن', 'o': 'و', 'p': 'ب', 'q': 'ق', 'r': 'ر',
        's': 'س', 't': 'ت', 'u': 'و', 'v': 'ف', 'w': 'و', 'x': 'كس',
        'y': 'ي', 'z': 'ز'
      };
      res += map[ch] || ch;
    }
    return res + tail;
  }

  function getSuggestionsForWord(word) {
    var clean = String(word || '').toLowerCase().trim();
    if (!clean || !/[a-z]/.test(clean)) return [];

    var results = [];
    if (FRANCO_DICT[clean]) {
      results.push(FRANCO_DICT[clean]);
    }

    var heuristic = transliterateWord(clean);
    if (heuristic && results.indexOf(heuristic) === -1) {
      results.push(heuristic);
    }

    var keys = Object.keys(FRANCO_DICT);
    for (var i = 0; i < keys.length && results.length < 5; i++) {
      var k = keys[i];
      if (k.indexOf(clean) === 0 && k !== clean) {
        var ar = FRANCO_DICT[k];
        if (results.indexOf(ar) === -1) {
          results.push(ar);
        }
      }
    }

    return results;
  }

  global.__YamliMobileFallback = {
    transliterateWord: transliterateWord,
    getSuggestionsForWord: getSuggestionsForWord
  };
})(window);
