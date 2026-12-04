import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  EyeOff,
  Loader2,
  Moon,
  Sun,
} from 'lucide-react';
import { Modal } from '../components/Modal';
import { useAppData } from '../context/AppDataContext';

const WORKFLOW_PREVIEW = [
  { step: '01', label: 'Tự đánh giá theo thang điểm 95', state: 'Hoàn tất' },
  { step: '02', label: 'Chỉ huy đơn vị thẩm định & cộng trừ', state: 'Đang thực hiện' },
  { step: '03', label: 'Tổng hợp xếp hạng & xuất báo cáo', state: 'Sẵn sàng' },
];

export function LoginPage() {
  const { login, theme, toggleTheme } = useAppData();
  const [username, setUsername] = useState('hoang.nam');
  const [password, setPassword] = useState('123456');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
      return;
    }
    setIsSubmitting(true);
    window.setTimeout(() => {
      const res = login(username, password);
      if (!res.ok) {
        setIsSubmitting(false);
        setError(res.error || 'Tên đăng nhập hoặc mật khẩu không chính xác. Vui lòng thử lại.');
      }
    }, 220);
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-surface text-on-surface font-body antialiased">
      {/* Left Brand & Product Overview Panel */}
      <aside className="lg:col-span-5 bg-surface-container-low/70 border-b lg:border-b-0 lg:border-r border-outline-variant p-6 sm:p-10 flex flex-col justify-between relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.04] dark:opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />

        {/* Brand Header */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary text-on-primary flex items-center justify-center">
            <ClipboardCheck className="w-5 h-5" />
          </div>
          <span className="font-title text-[16px] font-bold tracking-tight text-on-surface">
            Thi đua Tháng
          </span>
        </div>

        {/* Hero Copy & Structured SaaS Preview */}
        <div className="relative z-10 my-10 flex flex-col gap-6 max-w-md">
          <div className="space-y-3">
            <p className="font-label text-[13px] font-medium text-primary">
              Cổng thông tin đánh giá nội bộ
            </p>
            <h1 className="font-headline text-[26px] sm:text-[32px] leading-[1.2] font-bold tracking-tight text-on-surface text-balance">
              Quản lý chấm điểm và xếp loại thi đua hàng tháng
            </h1>
            <p className="font-body text-[15px] leading-relaxed text-on-surface-variant text-pretty">
              Theo dõi tiến độ đánh giá theo từng cấp tổ chức, chuẩn hóa tiêu chí chấm điểm và tổng hợp báo cáo minh bạch trên một không gian làm việc thống nhất.
            </p>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-outline-variant">
              <span className="font-title text-[13.5px] font-semibold text-on-surface">
                Quy trình đánh giá chu kỳ tháng
              </span>
              <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                Thang 100 điểm
              </span>
            </div>

            <ul className="divide-y divide-outline-variant">
              {WORKFLOW_PREVIEW.map((item) => (
                <li
                  key={item.step}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-[12px] font-semibold text-primary tabular-nums shrink-0">
                      {item.step}.
                    </span>
                    <span className="font-body text-[13.5px] text-on-surface truncate">
                      {item.label}
                    </span>
                  </div>
                  <span className="font-label text-[12px] font-medium text-on-surface-variant shrink-0">
                    {item.state}
                  </span>
                </li>
              ))}
            </ul>

            <div className="pt-3 border-t border-outline-variant flex items-center justify-between text-[12px] text-on-surface-variant">
              <span>4 cấp tổ chức</span>
              <span className="font-mono tabular-nums">95đ cơ sở · +5đ thưởng</span>
            </div>
          </div>
        </div>

        {/* Bottom Note */}
        <div className="relative z-10">
          <p className="font-body text-[13px] text-on-surface-variant">
            Dữ liệu chấm điểm được lưu vết kiểm toán đầy đủ theo từng kỳ đánh giá.
          </p>
        </div>
      </aside>

      {/* Right Authentication Form */}
      <main className="lg:col-span-7 bg-surface-container-lowest flex flex-col justify-between p-6 sm:p-10">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-[13px] text-on-surface-variant">
            <span className="font-medium text-on-surface">Kỳ hiện tại: Tháng 11/2026</span>
            <span aria-hidden="true">·</span>
            <span>Đang mở chấm điểm</span>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
            title={theme === 'dark' ? 'Chế độ sáng' : 'Chế độ tối'}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-outline-variant bg-surface-container-low/60 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors shrink-0"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <div className="w-full max-w-[400px] mx-auto my-auto py-8">
          <header className="mb-7">
            <h2 className="font-headline text-[24px] leading-8 font-bold tracking-tight text-on-surface mb-1.5">
              Đăng nhập hệ thống
            </h2>
            <p className="font-body text-[14px] leading-5 text-on-surface-variant">
              Nhập tài khoản nội bộ được cấp để truy cập bảng điều khiển.
            </p>
          </header>

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-lg bg-error-container/70 border border-error/25 p-3.5 flex items-start gap-2.5"
            >
              <AlertCircle className="w-[18px] h-[18px] text-error shrink-0 mt-0.5" />
              <p className="font-body text-[13px] leading-[18px] text-on-error-container">
                {error}
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            <div>
              <label
                htmlFor="username"
                className="block font-label text-[13px] font-medium text-on-surface mb-1.5"
              >
                Tên đăng nhập
              </label>
              <input
                type="text"
                id="username"
                name="username"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Nhập tên đăng nhập..."
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/50 font-body text-[14px] text-on-surface py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="password"
                  className="block font-label text-[13px] font-medium text-on-surface"
                >
                  Mật khẩu
                </label>
                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="font-label text-[12.5px] font-medium text-primary hover:underline"
                >
                  Quên mật khẩu?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu..."
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low/50 font-body text-[14px] text-on-surface py-2.5 pl-3.5 pr-10 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-on-surface-variant hover:text-on-surface"
                >
                  {showPassword ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-outline text-primary accent-primary"
                />
                <span className="font-body text-[13.5px] text-on-surface-variant">
                  Ghi nhớ đăng nhập
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-1 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary font-label text-[14px] font-semibold hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60 transition-opacity"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-[18px] h-[18px] animate-spin" />
                  <span>Đang xác thực...</span>
                </>
              ) : (
                <>
                  <span>Đăng nhập</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-outline-variant flex items-center gap-2 text-[12.5px] text-on-surface-variant">
            <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
            <span>Tài khoản mẫu: <span className="font-mono text-on-surface">hoang.nam</span> · Mật khẩu: <span className="font-mono text-on-surface">123456</span></span>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-outline-variant text-on-surface-variant text-[12.5px]">
          <p>© 2026 Hệ thống Quản lý Thi đua</p>
          <p className="font-mono tabular-nums">Phiên bản 2.4.0</p>
        </footer>
      </main>

      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Khôi phục mật khẩu"
        subtitle="Liên hệ quản trị viên đơn vị để cấp lại mật khẩu"
        maxWidthClass="max-w-md"
        footer={
          <button
            type="button"
            onClick={() => setForgotOpen(false)}
            className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13.5px] font-medium hover:opacity-90 transition-opacity"
          >
            Đã hiểu
          </button>
        }
      >
        <p className="font-body text-[14px] leading-relaxed text-on-surface-variant">
          Vì lý do bảo mật nội bộ, yêu cầu đặt lại mật khẩu được xử lý qua quản trị viên hệ thống (Vũ Đức Thắng) hoặc phòng điều hành thi đua.
        </p>
      </Modal>
    </div>
  );
}
