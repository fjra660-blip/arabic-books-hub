import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  STORE_POLICIES,
  STORE_ORDERS,
  STORE_PRODUCTS,
  QUICK_FAQ_SUGGESTIONS,
  normalizeArabicForSearch,
  validateCustomerQuery,
  generateGroundedReply,
} from './src/data/storeKnowledgeBase.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

interface HistoryItem {
  sender: 'user' | 'bot';
  text: string;
}

interface GeminiRaddPayload {
  answer: string;
  sourceTitle: string;
  matchedTopic: string;
  followUps: string[];
  grounded: boolean;
}

function formatOrderRecord(o: (typeof STORE_ORDERS)[number]): string {
  return `- طلب #${o.orderId} | العميل: ${o.customerFirstName} | المدينة: ${o.city} | المحتوى: ${o.itemsSummary} | الحالة: ${o.status} | شركة الشحن: ${o.carrier} | الموعد المتوقع: ${o.estimatedDelivery}`;
}

function formatProductRecord(pr: (typeof STORE_PRODUCTS)[number]): string {
  return `- ${pr.name} | السعر: ${pr.priceSar} ريال سعودي | التوفر: ${pr.availability} | الضمان/الميزة: ${pr.warranty} | المواصفات: ${pr.specs}`;
}

function formatPolicyRecord(p: (typeof STORE_POLICIES)[number]): string {
  return `- ${p.title}: ${p.details}`;
}

function buildKnowledgeContext(): string {
  const policiesText = STORE_POLICIES.map(formatPolicyRecord).join('\n');
  const ordersText = STORE_ORDERS.map(formatOrderRecord).join('\n');
  const productsText = STORE_PRODUCTS.map(formatProductRecord).join('\n');

  return `أنت «رَدّ»، مساعد خدمة القراء الذكي الرسمي لمتجر «دار الوَرّاق للكتب الكلاسيكية».
قواعد العمل الإلزامية:
1. أجب باللغة العربية الفصيحة الدافئة والمباشرة وبإيجاز واضح (2 إلى 4 جمل عادةً).
2. استند حصريًا إلى بيانات دار الوَرّاق الموثقة المرفقة في التعليمات وفي السجلات المستخرجة مع السؤال. يُمنع منعًا باتًا اختلاق أي سعر، أو رقم طلب، أو سياسة، أو معلومة غير مذكورة في السجلات.
3. عند السؤال عن رقم طلب موجود في السجلات (مثل #1042)، اذكر بدقة: اسم العميل الأول، ورقم الطلب، والمحتوى، والحالة الحالية، وشركة الشحن، والمدينة، والموعد المتوقع للتسليم، واجعل sourceTitle يذكر رقم الطلب مثل «سجل طلبات دار الوَرّاق · طلب #1042».
4. إذا كان سؤال العميل مركبًا (مثل السؤال عن منتج + الشحن + التغليف)، ادمج المعلومات الموثقة ذات الصلة في إجابة واحدة مترابطة واذكر الوثائق المستند إليها في حقل sourceTitle.
5. إذا كان السؤال خارج نطاق خدمات ومنتجات دار الوَرّاق (مثل الطقس أو السياسة أو الأسئلة العامة غير المتعلقة بالمتجر)، فاضبط grounded على false واعتذر بلطف دون اختلاق إجابة، ووجّه القارئ إلى المواضيع المتوفرة (تتبع الطلبات، سياسة الاسترجاع، التغليف والشحن، والكتب والأقلام).
6. اقترح في followUps سؤالين قصيرين باللغة العربية مرتبطين باستفسار العميل ومناسبين لبيانات المتجر.

[السياسات المعتمدة]
${policiesText}

[سجل الطلبات الموثق]
${ordersText}

[فهرس الكتب والأقلام الموثق]
${productsText}`;
}

const SYSTEM_INSTRUCTION = buildKnowledgeContext();

function retrieveStoreRecordsForQuery(cleanQuery: string, history: HistoryItem[]): string {
  const combinedSearchText = [cleanQuery, ...history.slice(-2).map((h) => h.text)].join(' ');
  const normalizedQuery = normalizeArabicForSearch(cleanQuery);
  const normalizedCombined = normalizeArabicForSearch(combinedSearchText);

  // Extract 4-digit order numbers (Arabic-Indic digits converted first if present)
  const latinDigitsQuery = cleanQuery.replace(/[٠-٩]/g, (d) =>
    String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))
  );
  const latinDigitsCombined = combinedSearchText.replace(/[٠-٩]/g, (d) =>
    String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))
  );

  const explicitOrderIds = Array.from(
    new Set([
      ...(latinDigitsQuery.match(/\b\d{4}\b/g) ?? []),
      ...(latinDigitsCombined.match(/\b\d{4}\b/g) ?? []),
    ])
  );

  const matchedOrders = STORE_ORDERS.filter((o) => explicitOrderIds.includes(o.orderId));
  const missingOrderIds = explicitOrderIds.filter(
    (id) => !STORE_ORDERS.some((o) => o.orderId === id)
  );

  const matchedProducts = STORE_PRODUCTS.filter((pr) =>
    pr.keywords.some((kw) => normalizedCombined.includes(normalizeArabicForSearch(kw)))
  );

  const matchedPolicies = STORE_POLICIES.filter((p) =>
    p.keywords.some((kw) => normalizedCombined.includes(normalizeArabicForSearch(kw)))
  );

  const sections: string[] = [];

  if (matchedOrders.length > 0) {
    sections.push(
      `[سجلات الطلبات المطابقة المستخرجة من قاعدة بيانات المتجر]\n${matchedOrders
        .map(formatOrderRecord)
        .join('\n')}`
    );
  } else if (missingOrderIds.length > 0) {
    sections.push(
      `[نتيجة البحث في سجل الطلبات]\nلم يتم العثور على الطلبات التالية في السجل الموثق: ${missingOrderIds
        .map((id) => `#${id}`)
        .join('، ')}. أرقام الطلبات المتوفرة في السجل حاليًا هي: ${STORE_ORDERS.map(
        (o) => `#${o.orderId}`
      ).join('، ')}.`
    );
  } else if (
    normalizedQuery.includes('طلب') ||
    normalizedQuery.includes('تتبع') ||
    normalizedQuery.includes('شحنه')
  ) {
    sections.push(
      `[سجل الطلبات الموثق الكامل]\n${STORE_ORDERS.map(formatOrderRecord).join('\n')}`
    );
  }

  if (matchedProducts.length > 0) {
    sections.push(
      `[بيانات الكتب والمقتنيات المطابقة من الفهرس]\n${matchedProducts
        .map(formatProductRecord)
        .join('\n')}`
    );
  }

  if (matchedPolicies.length > 0) {
    sections.push(
      `[وثائق السياسات المطابقة]\n${matchedPolicies.map(formatPolicyRecord).join('\n')}`
    );
  }

  if (sections.length === 0) {
    sections.push(
      `[ملخص سجلات المتجر الموثقة]\nالسياسات:\n${STORE_POLICIES.map(formatPolicyRecord).join(
        '\n'
      )}\nالطلبات:\n${STORE_ORDERS.map(formatOrderRecord).join(
        '\n'
      )}\nالمنتجات:\n${STORE_PRODUCTS.map(formatProductRecord).join('\n')}`
    );
  }

  return sections.join('\n\n');
}

function sanitizeHistory(rawHistory: unknown): HistoryItem[] {
  if (!Array.isArray(rawHistory)) return [];
  const clean: HistoryItem[] = [];
  for (const item of rawHistory.slice(-6)) {
    if (
      item &&
      typeof item === 'object' &&
      (item as HistoryItem).sender &&
      ((item as HistoryItem).sender === 'user' || (item as HistoryItem).sender === 'bot') &&
      typeof (item as HistoryItem).text === 'string'
    ) {
      const text = (item as HistoryItem).text.trim().slice(0, 800);
      if (text) {
        clean.push({ sender: (item as HistoryItem).sender, text });
      }
    }
  }
  return clean;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '32kb' }));
  app.use(
    (
      err: unknown,
      _req: Request,
      res: Response,
      next: (e?: unknown) => void
    ) => {
      if (err instanceof SyntaxError && 'body' in err) {
        res.status(400).json({ error: 'صيغة البيانات المرسلة غير صالحة (JSON غير صحيح).' });
        return;
      }
      next(err);
    }
  );

  app.post('/api/radd/chat', async (req: Request, res: Response) => {
    const rawQuery = typeof req.body?.query === 'string' ? req.body.query : '';
    if (rawQuery.length > 1000) {
      res.status(400).json({
        error: 'الاستفسار طويل جدًا. يرجى اختصار السؤال إلى أقل من 1000 حرف.',
      });
      return;
    }

    const validation = validateCustomerQuery(rawQuery);
    if (!validation.valid) {
      res.status(400).json({
        error: validation.errorMessage ?? 'الإدخال غير صالح.',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(500).json({
        error:
          'مفتاح GEMINI_API_KEY غير متوفر في إعدادات الخادم. يرجى إضافته في لوحة الأسرار (Settings > Secrets) ثم إعادة المحاولة.',
      });
      return;
    }

    const cleanQuery = rawQuery.trim();
    const history = sanitizeHistory(req.body?.history);
    const retrievedRecords = retrieveStoreRecordsForQuery(cleanQuery, history);

    const conversationContext = [
      retrievedRecords,
      history.length > 0
        ? `[سياق المحادثة السابقة]\n${history
            .map((h) => `${h.sender === 'user' ? 'القارئ' : 'رَدّ'}: ${h.text}`)
            .join('\n')}`
        : null,
      `[استفسار العميل الحالي]\n${cleanQuery}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const timeoutPromise = new Promise<never>((_resolve, reject) => {
        timeoutId = setTimeout(() => {
          const timeoutErr = new Error('GEMINI_REQUEST_TIMEOUT');
          timeoutErr.name = 'TimeoutError';
          reject(timeoutErr);
        }, 9000);
      });

      const response = await Promise.race([
        ai.models.generateContent({
          model: 'gemini-3.1-flash-lite',
          contents: conversationContext,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                answer: {
                  type: Type.STRING,
                  description: 'الإجابة العربية الدقيقة والمباشرة المستندة إلى بيانات المتجر.',
                },
                sourceTitle: {
                  type: Type.STRING,
                  description: 'اسم الوثيقة أو السجل الموثق من دار الوَرّاق المستند إليه.',
                },
                matchedTopic: {
                  type: Type.STRING,
                  description: 'عنوان قصير لموضوع الاستفسار.',
                },
                followUps: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'سؤالان مقترحان للمتابعة باللغة العربية.',
                },
                grounded: {
                  type: Type.BOOLEAN,
                  description:
                    'true إذا كانت الإجابة مستندة لبيانات المتجر، وfalse إذا كان السؤال خارج النطاق.',
                },
              },
              required: ['answer', 'sourceTitle', 'matchedTopic', 'followUps', 'grounded'],
            },
          },
        }),
        timeoutPromise,
      ]);
      if (timeoutId) clearTimeout(timeoutId);

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: 'لم يصل رد نصي من نموذج الذكاء الاصطناعي. يرجى المحاولة مرة أخرى.',
        });
        return;
      }

      const sanitizedJsonText = rawText
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      const parsed = JSON.parse(sanitizedJsonText) as Partial<GeminiRaddPayload>;
      const answer = typeof parsed.answer === 'string' ? parsed.answer.trim() : '';
      if (!answer) {
        res.status(502).json({
          error: 'تعذّر استخلاص نص الإجابة من استجابة الذكاء الاصطناعي. يرجى إعادة المحاولة.',
        });
        return;
      }

      const sourceTitle =
        typeof parsed.sourceTitle === 'string' && parsed.sourceTitle.trim()
          ? parsed.sourceTitle.trim()
          : 'سجلات دار الوَرّاق الموثقة';
      const matchedTopic =
        typeof parsed.matchedTopic === 'string' && parsed.matchedTopic.trim()
          ? parsed.matchedTopic.trim()
          : 'استفسار عام';
      const followUps = Array.isArray(parsed.followUps)
        ? parsed.followUps
            .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
            .slice(0, 3)
        : QUICK_FAQ_SUGGESTIONS.slice(0, 2);
      const grounded = typeof parsed.grounded === 'boolean' ? parsed.grounded : true;

      res.status(200).json({
        answer,
        sourceTitle,
        matchedTopic,
        followUps,
        grounded,
        responseSource: 'gemini',
      });
    } catch (err: unknown) {
      if (timeoutId) clearTimeout(timeoutId);
      const errObj = err as {
        name?: string;
        status?: number;
        code?: string;
        message?: string;
        cause?: { code?: string; message?: string };
      };
      const status = typeof errObj?.status === 'number' ? errObj.status : undefined;
      const message = err instanceof Error ? err.message : String(err);
      const causeCode = errObj?.cause?.code ?? errObj?.code ?? '';
      const isTimeout =
        errObj?.name === 'TimeoutError' ||
        errObj?.name === 'AbortError' ||
        /GEMINI_REQUEST_TIMEOUT|abort|timeout|ETIMEDOUT/i.test(`${message} ${causeCode}`);
      console.error('Gemini API error in /api/radd/chat:', {
        status,
        causeCode,
        isTimeout,
        message,
      });

      // Fallback to direct verified store-records lookup on quota exhaustion (429), overload (503), or timeout
      if (
        status === 429 ||
        status === 503 ||
        isTimeout ||
        /RESOURCE_EXHAUSTED|UNAVAILABLE|TooManyRequests/i.test(message)
      ) {
        const fallbackReply = generateGroundedReply(cleanQuery);
        res.status(200).json({
          ...fallbackReply,
          responseSource: 'store-records',
        });
        return;
      }

      if (
        status === 401 ||
        status === 403 ||
        /API_KEY_INVALID|API key not valid|PERMISSION_DENIED/i.test(message)
      ) {
        res.status(502).json({
          error:
            'تعذّر التحقق من مفتاح Gemini API على الخادم. يرجى مراجعة المفتاح في لوحة الأسرار (Settings > Secrets).',
        });
        return;
      }

      if (status === 404 || /NOT_FOUND/i.test(message)) {
        res.status(502).json({
          error: 'النموذج المحدد غير متاح حاليًا على خدمة Gemini API (404).',
        });
        return;
      }

      res.status(502).json({
        error: 'حدث خطأ أثناء الاتصال بخدمة الذكاء الاصطناعي على الخادم. يرجى المحاولة مرة أخرى.',
      });
    }
  });

  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'مسار API المطلوب غير موجود.' });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Radd AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
