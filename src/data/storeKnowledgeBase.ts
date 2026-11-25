export interface StorePolicy {
  id: string;
  title: string;
  summary: string;
  details: string;
  keywords: string[];
  sampleQuestion: string;
}

export interface StoreOrder {
  orderId: string;
  customerFirstName: string;
  status: string;
  carrier: string;
  estimatedDelivery: string;
  city: string;
  itemsSummary: string;
}

export interface StoreProduct {
  id: string;
  name: string;
  priceSar: number;
  warranty: string;
  availability: string;
  specs: string;
  keywords: string[];
  sampleQuestion: string;
}

export const STORE_POLICIES: StorePolicy[] = [
  {
    id: 'return-policy',
    title: 'سياسة استرجاع الكتب والمقتنيات',
    summary: 'استرجاع خلال 14 يومًا بشرط سلامة الغلاف والفواصل الورقية.',
    details:
      'يمكنك طلب استرجاع أو استبدال أي كتاب أو مقتنى خلال 14 يومًا من تاريخ الاستلام، بشرط أن يكون بحالته الأصلية دون ثني في الصفحات أو تلف في الغلاف المُجلَّد. في حال وجود خطأ مطبعي أو تلف أثناء الشحن يتحمل متجر دار الوَرّاق كامل تكاليف الاستبدال، ويُرد المبلغ خلال 5 إلى 7 أيام عمل.',
    keywords: [
      'استرجاع',
      'ارجاع',
      'استبدال',
      'تبديل',
      'مرجع',
      'مرتجع',
      'استرداد',
      'فلوس',
      'مبلغ',
      'تالف',
      'مطبعي',
      'سياسه',
    ],
    sampleQuestion: 'ما هي سياسة استرجاع الكتب؟',
  },
  {
    id: 'shipping-policy',
    title: 'التغليف الكلاسيكي والشحن',
    summary: 'تغليف ورقي بختم شمعي مجانًا، والتوصيل خلال 2–4 أيام عمل.',
    details:
      'تُغلَّف جميع الكتب بورق الكرافت الدافئ مع ربطة قنب وبطاقة إهداء مجانية وختم شمعي كلاسيكي. يتم الشحن خلال 24 ساعة وتصل الطلبات خلال 2 إلى 4 أيام عمل للمدن الرئيسية، و4 إلى 6 أيام لبقية المناطق. الشحن مجاني للطلبات فوق 199 ريالًا (ورسومه 22 ريالًا للطلبات الأقل).',
    keywords: [
      'شحن',
      'توصيل',
      'تغليف',
      'هديه',
      'هدايا',
      'ختم',
      'متى يوصل',
      'مده التوصيل',
      'رسوم',
      'مجاني',
      'مندوب',
    ],
    sampleQuestion: 'هل يتوفر تغليف هدايا كلاسيكي وكم مدة الشحن؟',
  },
  {
    id: 'payment-support',
    title: 'طرق الدفع وساعات المكتبة',
    summary: 'دعم مدى، البطاقات الائتمانية، Apple Pay، والدفع عند الاستلام.',
    details:
      'نوفر الدفع عبر مدى، فيزا، ماستركارد، Apple Pay، إضافة إلى خيار الدفع عند الاستلام (برسوم 15 ريالًا). فريق أمناء المكتبة وخدمة القراء متاح يوميًا من الساعة 9 صباحًا حتى 10 مساءً بتوقيت السعودية.',
    keywords: [
      'دفع',
      'مدى',
      'فيزا',
      'ابل باي',
      'عند الاستلام',
      'كاش',
      'ساعات العمل',
      'دوام',
      'تواصل',
      'مكتبه',
    ],
    sampleQuestion: 'ما هي طرق الدفع وساعات عمل المكتبة؟',
  },
];

export const STORE_ORDERS: StoreOrder[] = [
  {
    orderId: '1042',
    customerFirstName: 'سارة',
    status: 'في الطريق للتوصيل مع المندوب',
    carrier: 'أرامكس',
    estimatedDelivery: 'اليوم قبل الساعة 8:00 مساءً',
    city: 'الرياض',
    itemsSummary: 'ثلاثية الحكايات الكلاسيكية (طبعة مُذهَّبة)',
  },
  {
    orderId: '1088',
    customerFirstName: 'عبدالله',
    status: 'تم التغليف بالختم الشمعي وبانتظار شركة الشحن',
    carrier: 'سمسا إكسبرس',
    estimatedDelivery: 'خلال يومي عمل',
    city: 'جدة',
    itemsSummary: 'مجلد تاريخ المكتبات والمخطوطات النادرة',
  },
  {
    orderId: '2055',
    customerFirstName: 'نورة',
    status: 'تم التسليم بنجاح',
    carrier: 'ناقل إكسبرس',
    estimatedDelivery: 'تم التسليم في 21 نوفمبر',
    city: 'الدمام',
    itemsSummary: 'طقم قلم الريشة الكلاسيكي والمحبرة',
  },
];

export const STORE_PRODUCTS: StoreProduct[] = [
  {
    id: 'prod-trilogy',
    name: 'ثلاثية الحكايات الكلاسيكية (طبعة مُذهَّبة)',
    priceSar: 185,
    warranty: 'ضمان جودة الطباعة والتجليد',
    availability: 'متوفرة للشحن الفوري',
    specs:
      'ثلاثة مجلدات بغلاف قماشي بني داكن منقوش برقائق الذهب، وورق كريمي مريح للعين بوزن 100 جم، مع شريط قماشي لتحديد الصفحة.',
    keywords: ['ثلاثيه', 'حكايات', 'كلاسيكيه', 'مذهبه', 'روايه', 'كتاب', 'مجموعه'],
    sampleQuestion: 'ما هي تفاصيل ثلاثية الحكايات الكلاسيكية؟',
  },
  {
    id: 'prod-manuscripts',
    name: 'مجلد تاريخ المكتبات والمخطوطات النادرة',
    priceSar: 240,
    warranty: 'طبعة مرقّمة بإصدار محدود',
    availability: 'متوفر (متبقي 5 نسخ)',
    specs:
      'كتاب موسوعي في 540 صفحة يوثّق أشهر المكتبات التاريخية وفنون التجليد والخط العربي، مزوّد برسوم توضيحية كلاسيكية وفهرس شامل.',
    keywords: ['مجلد', 'تاريخ', 'مكتبات', 'مخطوطات', 'نادره', 'موسوعه'],
    sampleQuestion: 'حدثني عن مجلد تاريخ المكتبات والمخطوطات النادرة',
  },
  {
    id: 'prod-quill-set',
    name: 'طقم قلم الريشة الكلاسيكي والمحبرة',
    priceSar: 145,
    warranty: 'صندوق هدايا خشبي مبطن',
    availability: 'متوفر للشحن الفوري',
    specs:
      'ريشة كتابة طبيعية بمقبض نحاسي عتيق مع 3 رؤوس خط مختلفة المقاس، ومحبرة زجاجية بحبر أسود كلاسيكي ثابت، مناسبة للخط واليوميات.',
    keywords: ['ريشه', 'قلم', 'محبره', 'حبر', 'طقم', 'خط', 'ادوات'],
    sampleQuestion: 'ما محتويات طقم قلم الريشة الكلاسيكي والمحبرة؟',
  },
];

export const QUICK_FAQ_SUGGESTIONS: string[] = [
  'أين وصل طلبي رقم 1042؟',
  'ما هي سياسة استرجاع الكتب؟',
  'ما هي تفاصيل ثلاثية الحكايات الكلاسيكية؟',
  'هل يتوفر تغليف هدايا كلاسيكي وكم مدة الشحن؟',
];

export interface ValidationResult {
  valid: boolean;
  errorMessage?: string;
}

export interface ChatbotResponse {
  answer: string;
  sourceTitle: string;
  matchedTopic: string;
  followUps: string[];
  grounded: boolean;
}

/**
 * Normalizes Arabic text for resilient matching (alef variants, taa marbuta, yaa, diacritics).
 */
export function normalizeArabicForSearch(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\u0600-\u06FFa-z0-9\s#-]/g, ' ')
    .replace(/\s+/g, ' ');
}

/**
 * Validates user query before sending it to the chatbot engine.
 */
export function validateCustomerQuery(rawQuery: string): ValidationResult {
  const trimmed = rawQuery.trim();

  if (!trimmed) {
    return {
      valid: false,
      errorMessage: 'حقل الاستفسار فارغ. يرجى كتابة سؤالك أو اختيار أحد الأسئلة الشائعة.',
    };
  }

  const nonSpace = trimmed.replace(/\s+/g, '');
  if (nonSpace.length < 3) {
    return {
      valid: false,
      errorMessage: 'الاستفسار قصير جدًا. يرجى كتابة 3 أحرف على الأقل أو رقم طلب واضح.',
    };
  }

  const hasValidContent = /[\u0600-\u06FFa-zA-Z0-9]/.test(trimmed);
  if (!hasValidContent) {
    return {
      valid: false,
      errorMessage: 'الإدخال غير صالح: يرجى كتابة سؤال نصي مفهوم أو رقم طلب بدلاً من الرموز فقط.',
    };
  }

  const hasArabicOrLatinLetters = /[\u0600-\u06FFa-zA-Z]/.test(trimmed);
  const latinDigitsOnly = trimmed
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[^0-9]/g, '');
  if (!hasArabicOrLatinLetters && latinDigitsOnly.length < 4) {
    return {
      valid: false,
      errorMessage:
        'إذا كنت تبحث برقم الطلب، يرجى إدخال رقم طلب مكوّن من 4 أرقام (مثل 1042) أو كتابة استفسار نصي.',
    };
  }

  return { valid: true };
}

/**
 * Matches customer query against verified bookstore data and returns a grounded response.
 */
export function generateGroundedReply(rawQuery: string): ChatbotResponse {
  const normalized = normalizeArabicForSearch(rawQuery);

  // 1. Explicit order tracking by 4-digit order number
  const orderNumberMatch = normalized.match(/\b(\d{4})\b/);
  if (orderNumberMatch) {
    const orderId = orderNumberMatch[1];
    const foundOrder = STORE_ORDERS.find((o) => o.orderId === orderId);

    if (foundOrder) {
      return {
        grounded: true,
        matchedTopic: `تتبع الطلب #${foundOrder.orderId}`,
        sourceTitle: `سجل طلبات دار الوَرّاق · طلب #${foundOrder.orderId}`,
        answer: `أهلًا ${foundOrder.customerFirstName}، حالة طلبك رقم #${foundOrder.orderId} (${foundOrder.itemsSummary}) هي: «${foundOrder.status}» عبر ${foundOrder.carrier} إلى مدينة ${foundOrder.city}. الموعد المتوقع: ${foundOrder.estimatedDelivery}.`,
        followUps: [
          'ما هي سياسة استرجاع الكتب؟',
          'هل يتوفر تغليف هدايا كلاسيكي وكم مدة الشحن؟',
        ],
      };
    }

    return {
      grounded: true,
      matchedTopic: `الاستعلام عن الطلب #${orderId}`,
      sourceTitle: 'سجل طلبات دار الوَرّاق الموثق',
      answer: `لم نعثر على طلب مطابق للرقم #${orderId} في السجلات التجريبية الحالية. يمكنك تجربة أرقام الطلبات المتوفرة للاختبار: 1042 أو 1088 أو 2055.`,
      followUps: ['أين وصل طلبي رقم 1042؟', 'تتبع الطلب رقم 1088'],
    };
  }

  // 2. General order tracking inquiry without a specific ID
  if (
    normalized.includes('طلب') ||
    normalized.includes('تتبع') ||
    normalized.includes('وين وصل') ||
    normalized.includes('اين وصل')
  ) {
    return {
      grounded: true,
      matchedTopic: 'تتبع الطلبات',
      sourceTitle: 'خدمة تتبع الطلبات · دار الوَرّاق',
      answer:
        'لتتبع طرد كتبك فورًا، يرجى تزويدي برقم الطلب المكوّن من 4 أرقام (يمكنك تجربة الأرقام الموثقة: 1042 أو 1088 أو 2055).',
      followUps: ['أين وصل طلبي رقم 1042؟', 'تتبع الطلب رقم 1088'],
    };
  }

  // 3. Match against Store Products & Policies (including composite inquiries)
  const matchedProducts = STORE_PRODUCTS.filter((product) =>
    product.keywords.some((kw) => normalized.includes(normalizeArabicForSearch(kw)))
  );
  const matchedPolicies = STORE_POLICIES.filter((policy) =>
    policy.keywords.some((kw) => normalized.includes(normalizeArabicForSearch(kw)))
  );

  if (matchedProducts.length > 0 && matchedPolicies.length > 0) {
    const product = matchedProducts[0];
    const policy = matchedPolicies[0];
    return {
      grounded: true,
      matchedTopic: `${product.name} · ${policy.title}`,
      sourceTitle: `فهرس دار الوَرّاق · ${product.name} و${policy.title}`,
      answer: `${product.name} متوفرة بسعر ${product.priceSar} ريالًا سعوديًا (${product.availability}) مع ${product.warranty}. التفاصيل: ${product.specs}\n\nوبخصوص ${policy.title}: ${policy.details}`,
      followUps: [
        'أين وصل طلبي رقم 1042؟',
        'ما هي طرق الدفع وساعات عمل المكتبة؟',
      ],
    };
  }

  if (matchedProducts.length > 0) {
    const product = matchedProducts[0];
    return {
      grounded: true,
      matchedTopic: product.name,
      sourceTitle: `فهرس الكتب والمقتنيات الموثق · ${product.name}`,
      answer: `${product.name} متوفرة بسعر ${product.priceSar} ريالًا سعوديًا (${product.availability}) مع ${product.warranty}. التفاصيل: ${product.specs}`,
      followUps: [
        'هل يتوفر تغليف هدايا كلاسيكي وكم مدة الشحن؟',
        'ما هي سياسة استرجاع الكتب؟',
      ],
    };
  }

  // 4. Match against Store Policies before generic catalog keyword fallback
  if (matchedPolicies.length > 0) {
    const policy = matchedPolicies[0];
    return {
      grounded: true,
      matchedTopic: policy.title,
      sourceTitle: `وثيقة المتجر الموثقة · ${policy.title}`,
      answer: policy.details,
      followUps: [
        'أين وصل طلبي رقم 1042؟',
        'ما هي تفاصيل ثلاثية الحكايات الكلاسيكية؟',
      ],
    };
  }

  // Generic catalog inquiry (only when no specific product or policy matched)
  if (
    normalized.includes('كتب') ||
    normalized.includes('منتج') ||
    normalized.includes('اسعار') ||
    normalized.includes('سعر') ||
    normalized.includes('فهرس')
  ) {
    return {
      grounded: true,
      matchedTopic: 'فهرس الكتب والمقتنيات',
      sourceTitle: 'فهرس دار الوَرّاق الموثق',
      answer:
        'تشمل إصداراتنا الموثقة حاليًا: ثلاثية الحكايات الكلاسيكية المُذهَّبة (185 ريالًا)، مجلد تاريخ المكتبات والمخطوطات النادرة (240 ريالًا)، وطقم قلم الريشة الكلاسيكي والمحبرة (145 ريالًا). اكتب اسم أي إصدار لعرض تفاصيله.',
      followUps: [
        'ما هي تفاصيل ثلاثية الحكايات الكلاسيكية؟',
        'ما محتويات طقم قلم الريشة الكلاسيكي والمحبرة؟',
      ],
    };
  }

  // 5. Greeting
  if (
    normalized.includes('سلام') ||
    normalized.includes('مرحب') ||
    normalized.includes('اهلا') ||
    normalized.includes('هلا')
  ) {
    return {
      grounded: true,
      matchedTopic: 'ترحيب القارئ',
      sourceTitle: 'مساعد رَدّ · دار الوَرّاق',
      answer:
        'أهلًا بك في دار الوَرّاق للكتب الكلاسيكية! أنا «رَدّ»، مساعدك الأدبي الفوري. يسعدني مساعدتك في تتبع شحنة كتبك، توضيح سياسة الاسترجاع والتغليف، أو عرض تفاصيل المجلدات وأقلام الريشة المتوفرة.',
      followUps: QUICK_FAQ_SUGGESTIONS.slice(0, 3),
    };
  }

  // 6. Grounded fallback
  return {
    grounded: false,
    matchedTopic: 'خارج نطاق قاعدة المعرفة',
    sourceTitle: 'تنبيه الدقة · سجلات دار الوَرّاق الموثقة',
    answer:
      'عذرًا، لا تتوفر معلومة موثقة في سجلات دار الوَرّاق للإجابة عن هذا السؤال تحديدًا. حفاظًا على الدقة، يمكنني خدمتك في: تتبع الطلبات (مثل 1042)، سياسة استرجاع الكتب، التغليف والشحن، أو تفاصيل الكتب والمقتنيات المتوفرة.',
    followUps: QUICK_FAQ_SUGGESTIONS.slice(0, 3),
  };
}
