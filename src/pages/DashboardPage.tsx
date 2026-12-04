import React, { useMemo } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  FileEdit,
  TrendingUp,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { SubjectSearchBox } from '../components/SubjectSearchBox';
import { useAppData } from '../context/AppDataContext';
import { AVAILABLE_MONTHS } from '../data/initialData';

export function DashboardPage() {
  const {
    subjects,
    scores,
    auditLogs,
    orgUnits,
    selectedMonth,
    setSelectedMonth,
    selectedMonthShort,
    globalSearch,
    classifyScore,
    navigate,
  } = useAppData();

  const activeSubjects = useMemo(
    () =>
      subjects.filter(
        (s) => s.status === 'Đang hoạt động' || s.status === 'Mới tiếp nhận',
      ),
    [subjects],
  );

  const filteredSubjects = useMemo(() => {
    const q = globalSearch.toLowerCase().trim();
    return activeSubjects.filter((s) => {
      return (
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.group.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q)
      );
    });
  }, [activeSubjects, globalSearch]);

  const monthStats = useMemo(() => {
    const monthScores = scores.filter((sc) => sc.period === selectedMonth);
    const scoreMap = new Map(monthScores.map((sc) => [sc.subjectId, sc]));

    let savedIndiv = 0;
    let savedOrg = 0;
    let draftCount = 0;

    const scoredScores: number[] = [];
    const tierCounts = { xs: 0, tot: 0, kha: 0, ht: 0, kht: 0 };

    filteredSubjects.forEach((subj) => {
      const entry = scoreMap.get(subj.id);
      if (entry && entry.status === 'Đã lưu') {
        if (subj.type === 'Cá nhân') savedIndiv += 1;
        else savedOrg += 1;
        scoredScores.push(entry.finalScore);
        const cls = classifyScore(entry.finalScore, subj.type, entry.article14Violation);
        tierCounts[cls.key] += 1;
      } else {
        draftCount += 1;
      }
    });

    const total = filteredSubjects.length;
    const savedTotal = savedIndiv + savedOrg;
    const progressNum = total > 0 ? (savedTotal / total) * 100 : 0;
    const progressPct = progressNum.toFixed(1);
    const avgScore =
      scoredScores.length > 0
        ? (scoredScores.reduce((acc, s) => acc + s, 0) / scoredScores.length).toFixed(1)
        : '0.0';

    const monthLogsCount = auditLogs.filter((l) => l.month === selectedMonthShort).length;

    const unitBreakdown = orgUnits.map((unit) => {
      const unitSubjs = filteredSubjects.filter((s) => s.group === unit || s.name === unit);
      let unitSaved = 0;
      let unitScoreSum = 0;
      unitSubjs.forEach((s) => {
        const entry = scoreMap.get(s.id);
        if (entry && entry.status === 'Đã lưu') {
          unitSaved += 1;
          unitScoreSum += entry.finalScore;
        }
      });
      const unitPct = unitSubjs.length > 0 ? Math.round((unitSaved / unitSubjs.length) * 100) : 0;
      const unitAvg = unitSaved > 0 ? (unitScoreSum / unitSaved).toFixed(1) : '—';
      return {
        unit,
        total: unitSubjs.length,
        saved: unitSaved,
        pct: unitPct,
        avg: unitAvg,
      };
    });

    return {
      total,
      progressNum,
      progressPct,
      savedTotal,
      savedIndiv,
      savedOrg,
      draftCount,
      avgScore,
      totalScoringTurns: savedTotal + monthLogsCount,
      tierCounts,
      unitBreakdown,
    };
  }, [filteredSubjects, scores, auditLogs, selectedMonth, selectedMonthShort, classifyScore]);

  const recentActivities = useMemo(() => auditLogs.slice(0, 6), [auditLogs]);

  const tierRows = [
    { key: 'xs', label: 'Hoàn thành xuất sắc', count: monthStats.tierCounts.xs, colorCls: 'bg-success', textCls: 'text-success' },
    { key: 'tot', label: 'Hoàn thành tốt', count: monthStats.tierCounts.tot, colorCls: 'bg-primary', textCls: 'text-primary' },
    { key: 'kha', label: 'Hoàn thành khá', count: monthStats.tierCounts.kha, colorCls: 'bg-info', textCls: 'text-info' },
    { key: 'ht', label: 'Hoàn thành nhiệm vụ', count: monthStats.tierCounts.ht, colorCls: 'bg-warning', textCls: 'text-warning' },
    { key: 'kht', label: 'Không hoàn thành', count: monthStats.tierCounts.kht, colorCls: 'bg-error', textCls: 'text-error' },
  ];

  return (
    <Layout title="Tổng quan thi đua" subtitle={`Kỳ tháng ${selectedMonthShort}`}>
      {/* Workspace Filter & Action Bar */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex flex-1 flex-wrap items-end gap-3.5 min-w-0">
          <div className="w-full sm:w-52 shrink-0">
            <label
              htmlFor="dashboard-month"
              className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
            >
              Tháng thi đua
            </label>
            <select
              id="dashboard-month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 text-on-surface font-body text-[13.5px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors"
            >
              {AVAILABLE_MONTHS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div className="w-full sm:w-auto sm:flex-1 sm:min-w-[240px]">
            <label
              htmlFor="dashboard-subject-search"
              className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
            >
              Tra cứu nhanh đối tượng
            </label>
            <SubjectSearchBox
              id="dashboard-subject-search"
              placeholder="Tìm đối tượng, mã số, tổ, đơn vị..."
            />
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('classification')}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13.5px] font-medium hover:bg-surface-container-low transition-colors whitespace-nowrap"
          >
            <Award className="w-4 h-4 text-on-surface-variant" />
            <span>Xếp loại</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('scoring')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13.5px] font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <FileEdit className="w-4 h-4" />
            <span>Chấm điểm</span>
          </button>
        </div>
      </section>

      {/* 4-Column SaaS KPI Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
        <article className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-[12.5px] font-medium text-on-surface-variant">
              Tiến độ hoàn thành
            </span>
            <BarChart3 className="w-4 h-4 text-primary shrink-0" />
          </div>
          <div>
            <p className="font-display text-[30px] leading-9 font-bold text-on-surface tabular-nums">
              {monthStats.progressPct}%
            </p>
            <div className="mt-2.5 h-1.5 w-full rounded-full bg-surface-container overflow-hidden">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${monthStats.progressNum}%` }}
              />
            </div>
          </div>
          <p className="font-body text-[12.5px] text-on-surface-variant tabular-nums">
            {monthStats.savedTotal} / {monthStats.total} đối tượng đã chốt
          </p>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-[12.5px] font-medium text-on-surface-variant">
              Đối tượng đã chấm
            </span>
            <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
          </div>
          <p className="font-display text-[30px] leading-9 font-bold text-success tabular-nums">
            {monthStats.savedTotal}
          </p>
          <p className="font-body text-[12.5px] text-on-surface-variant tabular-nums">
            {monthStats.savedIndiv} cá nhân · {monthStats.savedOrg} đơn vị
          </p>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-[12.5px] font-medium text-on-surface-variant">
              Chưa chấm / Bản nháp
            </span>
            <Clock className="w-4 h-4 text-warning shrink-0" />
          </div>
          <p className="font-display text-[30px] leading-9 font-bold text-warning tabular-nums">
            {monthStats.draftCount}
          </p>
          <div className="flex items-center justify-between gap-2">
            <span className="font-body text-[12.5px] text-on-surface-variant">
              Cần hoàn tất kỳ {selectedMonthShort}
            </span>
            {monthStats.draftCount > 0 && (
              <button
                type="button"
                onClick={() => navigate('scoring')}
                className="font-label text-[12px] font-semibold text-primary hover:underline whitespace-nowrap"
              >
                Chấm ngay
              </button>
            )}
          </div>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-[12.5px] font-medium text-on-surface-variant">
              Điểm trung bình kỳ
            </span>
            <TrendingUp className="w-4 h-4 text-info shrink-0" />
          </div>
          <p className="font-display text-[30px] leading-9 font-bold text-on-surface tabular-nums">
            {monthStats.avgScore}
          </p>
          <p className="font-body text-[12.5px] text-on-surface-variant tabular-nums">
            {monthStats.totalScoringTurns} lượt ghi nhận trong kỳ
          </p>
        </article>
      </section>

      {/* Main Analytics & Recent Activity Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Classification Distribution & Unit Progress */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <article className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6 flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-title text-[15.5px] leading-6 font-semibold text-on-surface">
                  Phân bổ xếp loại kỳ {selectedMonthShort}
                </h2>
                <p className="font-body text-[13px] text-on-surface-variant">
                  Tính trên {monthStats.savedTotal} hồ sơ đã lưu kết quả chính thức
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('report')}
                className="inline-flex items-center gap-1 font-label text-[12.5px] font-medium text-primary hover:underline whitespace-nowrap"
              >
                <span>Báo cáo chi tiết</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="w-full h-2.5 rounded-full bg-surface-container overflow-hidden flex">
              {monthStats.savedTotal > 0 &&
                tierRows.map((row) => {
                  const widthPct = (row.count / monthStats.savedTotal) * 100;
                  if (widthPct <= 0) return null;
                  return (
                    <div
                      key={row.key}
                      className={`${row.colorCls} h-full transition-all duration-300`}
                      style={{ width: `${widthPct}%` }}
                      title={`${row.label}: ${row.count}`}
                    />
                  );
                })}
            </div>

            <div className="divide-y divide-outline-variant">
              {tierRows.map((row) => {
                const pct =
                  monthStats.savedTotal > 0
                    ? ((row.count / monthStats.savedTotal) * 100).toFixed(1)
                    : '0.0';
                return (
                  <div
                    key={row.key}
                    className="py-2.5 flex items-center justify-between gap-4 text-[13.5px]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`w-2.5 h-2.5 rounded-xs shrink-0 ${row.colorCls}`} />
                      <span className="font-body text-on-surface truncate">{row.label}</span>
                    </div>
                    <div className="flex items-center gap-4 shrink-0 font-mono tabular-nums">
                      <span className={`font-semibold ${row.textCls}`}>{row.count}</span>
                      <span className="text-[12.5px] text-on-surface-variant w-14 text-right">
                        {pct}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </article>

          <article className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
            <header className="px-5 sm:px-6 py-4 border-b border-outline-variant flex items-center justify-between gap-3">
              <h2 className="font-title text-[15.5px] leading-6 font-semibold text-on-surface">
                Tiến độ theo đơn vị
              </h2>
              <button
                type="button"
                onClick={() => navigate('subjects')}
                className="font-label text-[12.5px] font-medium text-primary hover:underline whitespace-nowrap"
              >
                Xem đối tượng
              </button>
            </header>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px] text-left border-collapse">
                <thead className="bg-surface-container-low/50 border-b border-outline-variant">
                  <tr>
                    <th className="px-5 py-2.5 font-label text-[12px] font-semibold text-on-surface-variant">
                      Đơn vị
                    </th>
                    <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-on-surface-variant text-right">
                      Đã chấm
                    </th>
                    <th className="px-4 py-2.5 font-label text-[12px] font-semibold text-on-surface-variant text-right">
                      Điểm TB
                    </th>
                    <th className="px-5 py-2.5 font-label text-[12px] font-semibold text-on-surface-variant text-right w-36">
                      Hoàn thành
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {monthStats.unitBreakdown.map((u) => (
                    <tr key={u.unit} className="hover:bg-surface-container-low/40 transition-colors">
                      <td className="px-5 py-3 font-body text-[13.5px] font-medium text-on-surface">
                        {u.unit}
                      </td>
                      <td className="px-4 py-3 font-mono text-[13px] text-on-surface-variant text-right tabular-nums">
                        {u.saved}/{u.total}
                      </td>
                      <td className="px-4 py-3 font-mono text-[13px] font-semibold text-on-surface text-right tabular-nums">
                        {u.avg}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-2.5 w-full">
                          <div className="w-16 h-1.5 rounded-full bg-surface-container overflow-hidden shrink-0">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{ width: `${u.pct}%` }}
                            />
                          </div>
                          <span className="font-mono text-[12.5px] font-medium text-on-surface tabular-nums w-9 text-right">
                            {u.pct}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        </div>

        {/* Right Column: Recent Activity Feed */}
        <article className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
            <h2 className="font-title text-[15.5px] leading-6 font-semibold text-on-surface">
              Hoạt động chấm điểm gần đây
            </h2>
            <button
              type="button"
              onClick={() => navigate('history')}
              className="font-label text-[12.5px] font-medium text-primary hover:underline whitespace-nowrap"
            >
              Xem lịch sử
            </button>
          </div>

          {recentActivities.length === 0 ? (
            <div className="py-8 text-center font-body text-[13.5px] text-on-surface-variant">
              Chưa có hoạt động chấm điểm nào được ghi nhận.
            </div>
          ) : (
            <ul className="divide-y divide-outline-variant">
              {recentActivities.map((act) => {
                const diff = act.next - act.prev;
                return (
                  <li key={act.id} className="py-3.5 first:pt-1 last:pb-1 flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-body text-[13.5px] leading-snug text-on-surface">
                        <span className="font-semibold">{act.user}</span>{' '}
                        {act.status === 'Đã cập nhật' ? 'cập nhật điểm' : 'lưu kết quả'}{' '}
                        <span className="font-semibold">{act.subjectName}</span>
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 font-body text-[12.5px] text-on-surface-variant">
                        <span className="font-mono font-semibold text-on-surface tabular-nums">
                          {act.next.toFixed(1)}đ
                        </span>
                        {act.status === 'Đã cập nhật' && diff !== 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`font-mono font-medium tabular-nums ${
                                diff > 0 ? 'text-success' : 'text-error'
                              }`}
                            >
                              {diff > 0 ? '+' : ''}
                              {diff.toFixed(1)}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{act.reason}</span>
                      </div>
                    </div>
                    <span className="font-mono text-[12px] text-outline shrink-0 tabular-nums pt-0.5">
                      {act.time.split(' ')[1] || act.time}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </article>
      </section>
    </Layout>
  );
}
