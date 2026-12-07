import { STATION_LIST } from '../shared/types';

export function RouteCorridorSection() {
  return (
    <div className="space-y-12 py-10">
      <section
        id="route-corridor"
        className="scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"
      >
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              نقاط الانطلاق والعودة وساعات العمل
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              يعمل النظام عبر ثلاث نقاط تجمع رسمية تغطي الذهاب من الصبورة صباحاً وحتى المساء، والعودة من دمشق عبر نقطة تجمع موحدة تحت جسر الحرية.
            </p>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full text-right text-xs sm:text-sm">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="pb-2.5 font-semibold">الموقف</th>
                    <th className="pb-2.5 font-semibold">المسار</th>
                    <th className="pb-2.5 font-semibold">ساعات العمل</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {STATION_LIST.map((st) => (
                    <tr key={st.id}>
                      <td className="py-3 font-semibold text-slate-900">
                        {st.name}
                      </td>
                      <td className="py-3 text-slate-600">
                        {st.directionLabel}
                      </td>
                      <td className="py-3 font-mono text-xs tabular-nums text-slate-700">
                        {st.hoursLabel}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
              <svg
                viewBox="0 0 680 230"
                className="w-full h-auto"
                role="img"
                aria-label="مخطط مسار الصبورة ودمشق ونقاط التجمع الثلاث"
              >
                <rect x="0" y="0" width="680" height="230" fill="transparent" />

                {/* Corridor connecting paths */}
                <path
                  d="M 520 62 C 420 62, 390 115, 295 115 L 170 115"
                  fill="none"
                  stroke="#047857"
                  strokeWidth="3"
                  strokeDasharray="6 5"
                />
                <path
                  d="M 520 168 C 420 168, 390 115, 295 115"
                  fill="none"
                  stroke="#047857"
                  strokeWidth="3"
                  strokeDasharray="6 5"
                />

                {/* Return path */}
                <path
                  d="M 170 132 L 320 132 C 400 132, 430 168, 520 168"
                  fill="none"
                  stroke="#D97706"
                  strokeWidth="2.5"
                  opacity="0.7"
                />

                {/* Sabboura Stations (Right in RTL visual reading) */}
                <g transform="translate(465, 24)">
                  <rect
                    width="195"
                    height="72"
                    rx="12"
                    fill="#FFFFFF"
                    stroke="#CBD5E1"
                    strokeWidth="1.5"
                  />
                  <circle cx="172" cy="24" r="5" fill="#047857" />
                  <text
                    x="156"
                    y="29"
                    textAnchor="end"
                    fill="#0F172A"
                    fontSize="14"
                    fontWeight="700"
                    fontFamily="Readex Pro, sans-serif"
                  >
                    موقف الصناعة
                  </text>
                  <text
                    x="156"
                    y="52"
                    textAnchor="end"
                    fill="#475569"
                    fontSize="11"
                    fontFamily="IBM Plex Sans Arabic, sans-serif"
                  >
                    الصبورة · طابور مستقل
                  </text>
                </g>

                <g transform="translate(465, 134)">
                  <rect
                    width="195"
                    height="72"
                    rx="12"
                    fill="#FFFFFF"
                    stroke="#CBD5E1"
                    strokeWidth="1.5"
                  />
                  <circle cx="172" cy="24" r="5" fill="#047857" />
                  <text
                    x="156"
                    y="29"
                    textAnchor="end"
                    fill="#0F172A"
                    fontSize="14"
                    fontWeight="700"
                    fontFamily="Readex Pro, sans-serif"
                  >
                    دوار الزيتونة
                  </text>
                  <text
                    x="156"
                    y="52"
                    textAnchor="end"
                    fill="#475569"
                    fontSize="11"
                    fontFamily="IBM Plex Sans Arabic, sans-serif"
                  >
                    الصبورة · طابور مستقل
                  </text>
                </g>

                {/* Mid corridor label */}
                <g transform="translate(270, 74)">
                  <rect
                    width="150"
                    height="32"
                    rx="8"
                    fill="#F1F5F9"
                    stroke="#CBD5E1"
                    strokeWidth="1"
                  />
                  <text
                    x="75"
                    y="20"
                    textAnchor="middle"
                    fill="#334155"
                    fontSize="11"
                    fontWeight="600"
                    fontFamily="IBM Plex Sans Arabic, sans-serif"
                  >
                    طريق الصبورة ⇄ دمشق
                  </text>
                </g>

                {/* Damascus Hurriya Bridge Station (Left) */}
                <g transform="translate(20, 74)">
                  <rect
                    width="195"
                    height="82"
                    rx="12"
                    fill="#0F172A"
                  />
                  <circle cx="172" cy="26" r="5" fill="#F59E0B" />
                  <text
                    x="156"
                    y="31"
                    textAnchor="end"
                    fill="#FFFFFF"
                    fontSize="14"
                    fontWeight="700"
                    fontFamily="Readex Pro, sans-serif"
                  >
                    تحت جسر الحرية
                  </text>
                  <text
                    x="156"
                    y="53"
                    textAnchor="end"
                    fill="#CBD5E1"
                    fontSize="11"
                    fontFamily="IBM Plex Sans Arabic, sans-serif"
                  >
                    دمشق · طابور العودة الموحد
                  </text>
                  <text
                    x="156"
                    y="70"
                    textAnchor="end"
                    fill="#94A3B8"
                    fontSize="10"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    09:00 – 22:00
                  </text>
                </g>
              </svg>
            </div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-20">
        <div className="mb-6">
          <h2 className="font-display text-2xl font-bold text-slate-900">
            حماية كاملة لسلاسة الدور في كل الحالات
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            آليات مرنة تعالج التغييرات الطارئة دون هدر وقت الراكب أو السائق.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="font-mono text-xs font-semibold text-emerald-700">
              01. انطلاق مرن
            </p>
            <h3 className="mt-2 font-display text-base font-bold text-slate-900">
              الانطلاق قبل المقعد الرابع
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              عند حلول الموعد بوجود 3 ركاب فقط، يمكن للسائق الضغط على «انطلق الآن بالعدد الحالي» حتى لا يتأخر الملتزمون.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="font-mono text-xs font-semibold text-emerald-700">
              02. تعويض تلقائي
            </p>
            <h3 className="mt-2 font-display text-base font-bold text-slate-900">
              إلغاء حجز الراكب
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              عند إلغاء أي راكب لحجزه يعود المقعد متاحاً فوراً في نفس التكسي ويستقبل راكباً بديلاً تلقائياً.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="font-mono text-xs font-semibold text-emerald-700">
              03. حفظ الترتيب
            </p>
            <h3 className="mt-2 font-display text-base font-bold text-slate-900">
              انسحاب سائق طارئ
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              إذا انسحب سائق لديه ركاب محجوزون، ينقل النظام الركاب تلقائياً بنفس ترتيبهم إلى السائق التالي (#2).
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="font-mono text-xs font-semibold text-emerald-700">
              04. توازن المواقف
            </p>
            <h3 className="mt-2 font-display text-base font-bold text-slate-900">
              التبديل بين موقفي الصبورة
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              عند خلو دوار الزيتونة أو موقف الصناعة، ينبه النظام الراكب بوجود تكسي متاح في الموقف الآخر مع تبديل بضغطة واحدة.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
