import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  FileBarChart2,
  MinusCircle,
  SlidersHorizontal,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { Pagination } from '../components/Pagination';
import { useAppData } from '../context/AppDataContext';
import { AVAILABLE_MONTHS } from '../data/initialData';
import type { ThresholdTone } from '../types/emulation';
import {
  formatTierRangeCompact,
  getNormalizedTiers,
  getToneTextClasses,
} from '../utils/thresholdUtils';

function getToneIcon(tone: ThresholdTone) {
  if (tone === 'success') return Award;
  if (tone === 'primary') return CheckCircle2;
  if (tone === 'info') return TrendingUp;
  if (tone === 'warning') return MinusCircle;
  return XCircle;
}

export function ClassificationPage() {
  const { isAdmin, subjects, scores, orgUnits, thresholds, classifyScore, navigate } =
    useAppData();

  const [activeScope, setActiveScope] = useState<'all' | 'individual' | 'collective'>('all');
  const [month, setMonth] = useState('2026-11');
  const [levelFilter, setLevelFilter] = useState('all');
  const [orgFilter, setOrgFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const monthShort =
    AVAILABLE_MONTHS.find((m) => m.value === month)?.short ?? '11/2026';

  const records = useMemo(() => {
    const monthScores = scores.filter((s) => s.period === month);
    const sortedSaved = monthScores
      .filter((s) => s.status === 'Đã lưu')
      .sort((a, b) => b.finalScore - a.finalScore);
    const rankMap = new Map(sortedSaved.map((s, idx) => [s.subjectId, idx + 1]));

    return monthScores
      .map((sc) => {
        const subj = subjects.find((s) => s.id === sc.subjectId);
        if (!subj) return null;
        const scope = subj.type === 'Tập thể' ? 'collective' : 'individual';
        const level = subj.type === 'Cá nhân' ? 'Cá nhân' : subj.orgLevel || 'Cấp đơn vị';
        return {
          subjectId: subj.id,
          name: subj.name,
          subjectType: subj.type,
          scope,
          level,
          org: subj.group,
          score: sc.finalScore,
          article14Violation: Boolean(sc.article14Violation),
          status: sc.status,
          rank: sc.status === 'Đã lưu' ? rankMap.get(subj.id) ?? null : null,
          period: monthShort,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null)
      .sort((a, b) => b.score - a.score);
  }, [subjects, scores, month, monthShort]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return records.filter(
      (r) =>
        (activeScope === 'all' || r.scope === activeScope) &&
        (levelFilter === 'all' ||
          r.level === levelFilter ||
          (levelFilter === 'Cấp đơn vị' &&
            (r.level === 'Cấp 1' || r.level === 'Cấp 2' || r.level === 'Cấp 3'))) &&
        (orgFilter === 'all' || r.org === orgFilter || r.name === orgFilter) &&
        (!q || r.name.toLowerCase().includes(q)),
    );
  }, [records, activeScope, levelFilter, orgFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageSlice = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const stats = useMemo(() => {
    const saved = filtered.filter((r) => r.status === 'Đã lưu');
    const drafts = filtered.length - saved.length;
    const counts = { xs: 0, tot: 0, kha: 0, ht: 0, kht: 0 };
    saved.forEach((r) => {
      const cls = classifyScore(r.score, r.subjectType, r.article14Violation);
      counts[cls.key] += 1;
    });
    const total = saved.length;
    const pct = (n: number) => (total ? `${((n / total) * 100).toFixed(1)}%` : '0.0%');
    const widthPct = (n: number) => (total ? (n / total) * 100 : 0);

    return { savedCount: total, drafts, counts, pct, widthPct };
  }, [filtered, classifyScore]);

  const activeThreshold =
    activeScope === 'collective' ? thresholds.collective : thresholds.individual;
  const activeTiersDesc = getNormalizedTiers(activeThreshold);
  const compactThresholdSummary = [...activeTiersDesc]
    .reverse()
    .map((tier) => {
      const idx = activeTiersDesc.findIndex((t) => t.id === tier.id);
      return formatTierRangeCompact(activeTiersDesc, idx);
    })
    .join(' · ');

  return (
    <Layout title="Xếp loại hoàn thành nhiệm vụ" subtitle={`Tháng ${monthShort}`}>
      {/* 6 Summary KPI Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3.5 items-stretch">
        <article className="col-span-2 sm:col-span-1 h-full bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col justify-between gap-2">
          <span className="font-label text-[12px] font-medium text-on-surface-variant">
            Tổng xếp loại
          </span>
          <p className="font-display text-[30px] leading-9 font-bold text-on-surface tabular-nums">
            {stats.savedCount}
          </p>
          <span className="font-body text-[12px] text-outline">
            {stats.drafts ? `${stats.drafts} bản nháp` : 'Đã cập nhật đủ'}
          </span>
        </article>

        <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col justify-between gap-2">
          <span className="font-label text-[12px] font-medium text-success">
            Hoàn thành xuất sắc
          </span>
          <p className="font-display text-[30px] leading-9 font-bold text-success tabular-nums">
            {stats.counts.xs}
          </p>
          <span className="font-mono text-[12.5px] text-on-surface-variant tabular-nums">
            {stats.pct(stats.counts.xs)}
          </span>
        </article>

        <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col justify-between gap-2">
          <span className="font-label text-[12px] font-medium text-primary">
            Hoàn thành tốt
          </span>
          <p className="font-display text-[30px] leading-9 font-bold text-primary tabular-nums">
            {stats.counts.tot}
          </p>
          <span className="font-mono text-[12.5px] text-on-surface-variant tabular-nums">
            {stats.pct(stats.counts.tot)}
          </span>
        </article>

        <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col justify-between gap-2">
          <span className="font-label text-[12px] font-medium text-info">
            Hoàn thành khá
          </span>
          <p className="font-display text-[30px] leading-9 font-bold text-info tabular-nums">
            {stats.counts.kha}
          </p>
          <span className="font-mono text-[12.5px] text-on-surface-variant tabular-nums">
            {stats.pct(stats.counts.kha)}
          </span>
        </article>

        <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col justify-between gap-2">
          <span className="font-label text-[12px] font-medium text-warning">
            Hoàn thành nhiệm vụ
          </span>
          <p className="font-display text-[30px] leading-9 font-bold text-warning tabular-nums">
            {stats.counts.ht}
          </p>
          <span className="font-mono text-[12.5px] text-on-surface-variant tabular-nums">
            {stats.pct(stats.counts.ht)}
          </span>
        </article>

        <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col justify-between gap-2">
          <span className="font-label text-[12px] font-medium text-error">
            Không hoàn thành
          </span>
          <p className="font-display text-[30px] leading-9 font-bold text-error tabular-nums">
            {stats.counts.kht}
          </p>
          <span className="font-mono text-[12.5px] text-on-surface-variant tabular-nums">
            {stats.pct(stats.counts.kht)}
          </span>
        </article>
      </section>

      {/* Distribution Chart */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6 flex flex-col gap-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-title text-[15.5px] font-semibold text-on-surface">
            Phân bổ tỷ lệ xếp loại
          </h2>
          <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
            Ngưỡng ({activeScope === 'collective' ? 'Tập thể' : 'Cá nhân'}):{' '}
            {compactThresholdSummary}
          </span>
        </div>

        <div className="w-full h-3 rounded-full bg-surface-container overflow-hidden flex">
          {stats.savedCount > 0 && (
            <>
              <div
                className="bg-success h-full transition-all duration-300"
                style={{ width: `${stats.widthPct(stats.counts.xs)}%` }}
              />
              <div
                className="bg-primary h-full transition-all duration-300"
                style={{ width: `${stats.widthPct(stats.counts.tot)}%` }}
              />
              <div
                className="bg-info h-full transition-all duration-300"
                style={{ width: `${stats.widthPct(stats.counts.kha)}%` }}
              />
              <div
                className="bg-warning h-full transition-all duration-300"
                style={{ width: `${stats.widthPct(stats.counts.ht)}%` }}
              />
              <div
                className="bg-error h-full transition-all duration-300"
                style={{ width: `${stats.widthPct(stats.counts.kht)}%` }}
              />
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-body text-[12.5px] text-on-surface-variant">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-success" />
            Hoàn thành xuất sắc nhiệm vụ
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-primary" />
            Hoàn thành tốt nhiệm vụ
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-info" />
            Hoàn thành khá nhiệm vụ
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-warning" />
            Hoàn thành nhiệm vụ
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-error" />
            Không hoàn thành
          </span>
        </div>
      </section>

      {/* Scope Tabs + Filter Bar */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-outline-variant">
          <div
            className="inline-flex flex-wrap max-w-full rounded-lg bg-surface-container p-1 gap-1"
            role="tablist"
          >
            {[
              { id: 'all', label: 'Tất cả đối tượng' },
              { id: 'individual', label: 'Cá nhân' },
              { id: 'collective', label: 'Tập thể / Đơn vị' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveScope(tab.id as 'all' | 'individual' | 'collective');
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-md font-label text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                  activeScope === tab.id
                    ? 'bg-surface-container-lowest text-on-surface shadow-xs font-semibold'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('report')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-medium hover:bg-surface-container-low transition-colors whitespace-nowrap"
            >
              <FileBarChart2 className="w-4 h-4 text-on-surface-variant" />
              <span>Báo cáo xếp loại</span>
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() =>
                  navigate('settings', {
                    scrollToId: 'thiet-lap-nguong',
                    navSection: 'thresholds',
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Thiết lập ngưỡng</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label
              htmlFor="cls-month"
              className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
            >
              Tháng thi đua
            </label>
            <select
              id="cls-month"
              value={month}
              onChange={(e) => {
                setMonth(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            >
              {AVAILABLE_MONTHS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="cls-level"
              className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
            >
              Cấp tổ chức
            </label>
            <select
              id="cls-level"
              value={levelFilter}
              onChange={(e) => {
                setLevelFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            >
              <option value="all">Tất cả cấp</option>
              <option value="Cá nhân">Cá nhân</option>
              <option value="Cấp 1">Cấp 1 – Các Ban</option>
              <option value="Cấp 2">Cấp 2 – Đơn vị trực thuộc</option>
              <option value="Cấp 3">Cấp 3 – Đơn vị độc lập</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="cls-org"
              className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
            >
              Đơn vị
            </label>
            <select
              id="cls-org"
              value={orgFilter}
              onChange={(e) => {
                setOrgFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            >
              <option value="all">Tất cả đơn vị</option>
              {orgUnits.map((unit) => (
                <option key={unit} value={unit}>
                  {unit}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="cls-search"
              className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
            >
              Tìm đối tượng
            </label>
            <input
              type="search"
              id="cls-search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Nhập họ và tên..."
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Classification Table */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left border-collapse">
            <thead className="bg-surface-container-low/50 border-b border-outline-variant">
              <tr>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Hạng
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Đối tượng
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Cấp / Đơn vị
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant text-right">
                  Điểm tổng kết
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Xếp loại hoàn thành
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Trạng thái
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Kỳ đánh giá
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant text-right">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-12 text-center font-body text-[14px] text-on-surface-variant"
                  >
                    Không có kết quả xếp loại phù hợp trong kỳ này.
                  </td>
                </tr>
              ) : (
                pageSlice.map((r) => {
                  const isSaved = r.status === 'Đã lưu';
                  const clsInfo = isSaved
                    ? classifyScore(r.score, r.subjectType, r.article14Violation)
                    : null;
                  const ToneIcon = clsInfo ? getToneIcon(clsInfo.tone) : null;

                  return (
                    <tr key={r.subjectId} className="hover:bg-surface-container-low/50 transition-colors">
                      <td className="px-4 py-3 font-mono text-[13.5px] font-medium text-on-surface-variant tabular-nums">
                        {r.rank ? `#${r.rank}` : '—'}
                      </td>
                      <td className="px-4 py-3 font-body text-[13.5px] text-on-surface font-medium whitespace-nowrap">
                        {r.name}
                      </td>
                      <td className="px-4 py-3 font-body text-[13px] text-on-surface-variant whitespace-nowrap">
                        {r.level} · {r.org}
                      </td>
                      <td className="px-4 py-3 font-mono text-[13.5px] text-on-surface font-semibold text-right tabular-nums">
                        {r.score.toFixed(1)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {isSaved && clsInfo && ToneIcon ? (
                          <span
                            className={`inline-flex items-center gap-1.5 font-label text-[12.5px] font-semibold ${getToneTextClasses(clsInfo.tone)}`}
                          >
                            <ToneIcon className="w-3.5 h-3.5 shrink-0" />
                            <span>{clsInfo.label}</span>
                          </span>
                        ) : (
                          <span className="font-body text-[13px] text-outline italic">
                            Chưa lưu kết quả
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 font-label text-[12.5px] font-medium ${
                            isSaved ? 'text-success' : 'text-on-surface-variant'
                          }`}
                        >
                          {isSaved ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{r.status}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-[13px] text-outline tabular-nums">
                        {r.period}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              !isSaved
                                ? 'scoring'
                                : r.subjectType === 'Cá nhân'
                                  ? 'personnel-detail'
                                  : 'subject-detail',
                              { subjectId: r.subjectId },
                            )
                          }
                          className="font-label text-[12.5px] font-medium text-primary hover:underline"
                        >
                          {isSaved ? 'Chi tiết' : 'Chấm điểm'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={filtered.length}
          pageSize={pageSize}
          onPageChange={setPage}
          itemLabel="đối tượng"
        />
      </section>
    </Layout>
  );
}
