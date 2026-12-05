export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row" dir="rtl">
      {/* الجانب الأيسر — صورة + Gradient + دوائر Blur + فقاعات ماء */}
      <div className="relative w-full lg:w-1/2 min-h-[40vh] lg:min-h-screen overflow-hidden">
        {/* الصورة الخلفية */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: "url('/images/laundry.webp')" }}
        />

        {/* Gradient Overlay */}
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(135deg, rgba(37,99,235,0.92) 0%, rgba(59,130,246,0.88) 35%, rgba(99,102,241,0.85) 70%, rgba(139,92,246,0.82) 100%)',
          }}
        />

        {/* شبكة زخرفية خفيفة */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.8) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />

        {/* دوائر Blur زخرفية */}
        <div
          className="absolute -top-32 -right-32 w-[28rem] h-[28rem] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(147,197,253,0.4) 0%, transparent 70%)',
            filter: 'blur(80px)',
          }}
        />
        <div
          className="absolute -bottom-40 -left-40 w-[32rem] h-[32rem] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(196,181,253,0.35) 0%, transparent 70%)',
            filter: 'blur(100px)',
          }}
        />
        <div
          className="absolute top-1/3 left-1/4 w-48 h-48 rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(255,255,255,0.25) 0%, transparent 70%)',
            filter: 'blur(50px)',
          }}
        />

        {/* فقاعات ماء متحركة */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div
            className="absolute w-4 h-4 rounded-full"
            style={{
              background: 'rgba(255,255,255,0.6)',
              top: '60%',
              right: '15%',
              animation: 'floatBubble 8s ease-in-out infinite',
            }}
          />
          <div
            className="absolute w-6 h-6 rounded-full"
            style={{
              background: 'rgba(255,255,255,0.5)',
              top: '40%',
              right: '25%',
              animation: 'floatBubble 10s ease-in-out infinite 1s',
            }}
          />
          <div
            className="absolute w-3 h-3 rounded-full"
            style={{
              background: 'rgba(255,255,255,0.7)',
              top: '75%',
              right: '35%',
              animation: 'floatBubble 7s ease-in-out infinite 2s',
            }}
          />
          <div
            className="absolute w-5 h-5 rounded-full"
            style={{
              background: 'rgba(255,255,255,0.4)',
              top: '30%',
              right: '45%',
              animation: 'floatBubble 12s ease-in-out infinite 0.5s',
            }}
          />
          <div
            className="absolute w-4 h-4 rounded-full"
            style={{
              background: 'rgba(255,255,255,0.6)',
              top: '55%',
              right: '55%',
              animation: 'floatBubble 9s ease-in-out infinite 3s',
            }}
          />
          <div
            className="absolute w-7 h-7 rounded-full"
            style={{
              background: 'rgba(255,255,255,0.35)',
              top: '20%',
              right: '65%',
              animation: 'floatBubble 11s ease-in-out infinite 1.5s',
            }}
          />
          <div
            className="absolute w-3 h-3 rounded-full"
            style={{
              background: 'rgba(255,255,255,0.5)',
              top: '80%',
              right: '70%',
              animation: 'floatBubble 6s ease-in-out infinite 2.5s',
            }}
          />
          <div
            className="absolute w-5 h-5 rounded-full"
            style={{
              background: 'rgba(255,255,255,0.45)',
              top: '45%',
              right: '80%',
              animation: 'floatBubble 8.5s ease-in-out infinite 0.8s',
            }}
          />
        </div>

        {/* المحتوى */}
        <div className="relative z-10 flex flex-col justify-center h-full px-8 sm:px-12 lg:px-16 py-12 lg:py-0">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-8 lg:mb-12">
            <div
              className="w-11 h-11 lg:w-12 lg:h-12 rounded-2xl flex items-center justify-center text-xl lg:text-2xl font-bold shadow-lg transition-transform duration-300 hover:scale-105"
              style={{
                background: 'rgba(255,255,255,0.15)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
                border: '1px solid rgba(255,255,255,0.2)',
              }}
            >
              ت
            </div>
            <span className="text-xl lg:text-2xl font-bold text-white tracking-tight">KhayatPro</span>
          </div>

          {/* العنوان */}
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-3 lg:mb-4 leading-tight text-white">
            إدارة محلك بشكل احترافي
            <br />
            <span className="text-blue-100">بشكل احترافي</span>
          </h1>
          <p className="text-base lg:text-lg mb-8 lg:mb-12 text-blue-50/80 font-light max-w-sm">
            النظام الأول للخياط المغربي 🇲🇦
          </p>

          {/* الميزات */}
          <div className="space-y-4 lg:space-y-5 hidden sm:block">
            {[
              { icon: '📋', title: 'تتبع الطلبات', desc: 'من الاستلام حتى التسليم' },
              { icon: '🧾', title: 'فاتورة ديجيتال', desc: 'أرسلها مباشرة للواتساب' },
              { icon: '💰', title: 'تتبع الكريديت', desc: 'لا تنسى درهم واحد' },
              { icon: '👕', title: 'إدارة الخدمات', desc: 'تصبين، مصلوح، أو بجوج' },
            ].map((feature) => (
              <div
                key={feature.title}
                className="flex items-center gap-4 group cursor-default transition-all duration-300 hover:translate-x-1"
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0 transition-all duration-300 group-hover:scale-110 group-hover:bg-white/20"
                  style={{
                    background: 'rgba(255,255,255,0.12)',
                    backdropFilter: 'blur(12px)',
                    WebkitBackdropFilter: 'blur(12px)',
                    border: '1px solid rgba(255,255,255,0.15)',
                  }}
                >
                  {feature.icon}
                </div>
                <div>
                  <p className="font-semibold text-sm text-white">{feature.title}</p>
                  <p className="text-xs text-blue-100/70">{feature.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="mt-8 lg:mt-12 pt-6 lg:pt-8 hidden sm:block" style={{ borderTop: '1px solid rgba(255,255,255,0.15)' }}>
            <p className="text-xs text-blue-100/50">
              © 2025 KhayatPro — جميع الحقوق محفوظة
            </p>
          </div>
        </div>
      </div>

      {/* الجانب الأيمن — فورم الدخول */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-8 lg:p-12 min-h-screen" style={{ background: '#f8fafc' }}>
        <div className="w-full max-w-md">
          {/* Logo للموبايل فقط */}
          <div className="lg:hidden text-center mb-8">
            <div
              className="inline-flex items-center justify-center w-16 h-16 rounded-2xl text-white text-2xl font-bold mb-4 shadow-xl transition-transform duration-300 hover:scale-105"
              style={{
                background: 'linear-gradient(135deg, #2563eb, #8b5cf6)',
              }}
            >
              ت
            </div>
            <h1 className="text-2xl font-bold text-gray-900">KhayatPro</h1>
            <p className="text-sm text-gray-500 mt-1">نظام إدارة محلات الخياطة المغربية</p>
          </div>

          {children}
        </div>
      </div>
    </div>
  )
}