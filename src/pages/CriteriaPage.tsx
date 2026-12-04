import React, { useMemo, useState } from 'react';
import { Eye, EyeOff, Lock, Pencil, Plus, RotateCcw, Search } from 'lucide-react';
import { ClassificationReferenceSection } from '../components/ClassificationReferenceSection';
import { Layout } from '../components/Layout';
import { Modal } from '../components/Modal';
import { Pagination } from '../components/Pagination';
import { useAppData } from '../context/AppDataContext';
import { INITIAL_CRITERIA } from '../data/initialData';
import type { CriterionCategory, CriterionItem } from '../types/emulation';

const CATEGORIES: Array<'all' | CriterionCategory> = [
  'all',
  'Tiêu chí chính',
  'Tiêu chí phụ',
  'Điểm cộng',
  'Điểm trừ',
];

export function CriteriaPage() {
  const {
    isAdmin,
    criteria,
    addCriterion,
    updateCriterion,
    toggleCriterion,
    resetDefaultCriteria,
    showToast,
  } = useAppData();

  const [activeCat, setActiveCat] = useState<'all' | CriterionCategory>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCriterionId, setEditingCriterionId] = useState<string | null>(null);

  const [critCode, setCritCode] = useState('');
  const [critParent, setCritParent] = useState('');
  const [critName, setCritName] = useState('');
  const [critDesc, setCritDesc] = useState('');
  const [critCat, setCritCat] = useState<CriterionCategory>('Tiêu chí phụ');
  const [critMax, setCritMax] = useState('2');
  const [critRangeLabel, setCritRangeLabel] = useState('');

  const mainGroups = useMemo(
    () => criteria.filter((c) => c.cat === 'Tiêu chí chính' && c.id !== editingCriterionId),
    [criteria, editingCriterionId],
  );

  const isCriteriaModified = useMemo(() => {
    if (criteria.length !== INITIAL_CRITERIA.length) return true;
    return criteria.some((item, idx) => {
      const def = INITIAL_CRITERIA[idx];
      return (
        !def ||
        item.id !== def.id ||
        item.code !== def.code ||
        item.parentCode !== def.parentCode ||
        item.name !== def.name ||
        item.desc !== def.desc ||
        item.cat !== def.cat ||
        item.max !== def.max ||
        item.def !== def.def ||
        item.rangeLabel !== def.rangeLabel ||
        item.levels !== def.levels ||
        item.active !== def.active
      );
    });
  }, [criteria]);

  const summaryStats = useMemo(() => {
    const activeMainSum = criteria
      .filter((c) => c.cat === 'Tiêu chí chính' && c.active)
      .reduce((acc, c) => acc + c.max, 0);
    const mainCount = criteria.filter((c) => c.cat === 'Tiêu chí chính' && c.active).length;
    const bonusSum = criteria
      .filter((c) => c.cat === 'Điểm cộng' && c.active)
      .reduce((acc, c) => acc + c.max, 0);
    const penaltyCount = criteria.filter((c) => c.cat === 'Điểm trừ' && c.active).length;
    const activeCount = criteria.filter((c) => c.active).length;
    return {
      activeMainSum,
      mainCount,
      bonusSum: Math.min(5, bonusSum),
      penaltyCount,
      activeCount,
      totalCount: criteria.length,
    };
  }, [criteria]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return criteria.filter((c) => {
      const matchCat = activeCat === 'all' || c.cat === activeCat;
      const matchQ =
        !q ||
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.desc.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [criteria, activeCat, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageSlice = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const closeModal = () => {
    setModalOpen(false);
    setEditingCriterionId(null);
  };

  const openAddModal = () => {
    if (!isAdmin) {
      showToast('Chỉ Admin (Quản lý hệ thống) mới có quyền thêm tiêu chí.', 'error');
      return;
    }
    setEditingCriterionId(null);
    setCritCode('');
    setCritParent('');
    setCritName('');
    setCritDesc('');
    setCritCat('Tiêu chí phụ');
    setCritMax('2');
    setCritRangeLabel('');
    setModalOpen(true);
  };

  const openEditModal = (criterion: CriterionItem) => {
    if (!isAdmin) {
      showToast('Chỉ Admin (Quản lý hệ thống) mới có quyền sửa tiêu chí.', 'error');
      return;
    }
    setEditingCriterionId(criterion.id);
    setCritCode(criterion.code);
    setCritParent(criterion.parentCode ?? '');
    setCritName(criterion.name);
    setCritDesc(criterion.desc ?? '');
    setCritCat(criterion.cat);
    setCritMax(String(criterion.max));
    setCritRangeLabel(criterion.rangeLabel ?? '');
    setModalOpen(true);
  };

  const handleSaveCriterion = () => {
    if (!isAdmin) {
      showToast('Chỉ Admin (Quản lý hệ thống) mới có quyền chỉnh sửa tiêu chí.', 'error');
      return;
    }
    const cleanName = critName.trim();
    const cleanCode = critCode.trim() || `M${criteria.length + 1}`;
    if (!cleanName) {
      showToast('Vui lòng nhập tên tiêu chí.', 'error');
      return;
    }

    const parsedMax = parseFloat(critMax);
    const maxVal = Number.isFinite(parsedMax) && parsedMax >= 0 ? parsedMax : 2;
    const cleanRangeLabel =
      critCat === 'Điểm trừ' && critRangeLabel.trim() ? critRangeLabel.trim() : undefined;

    if (editingCriterionId) {
      const existing = criteria.find((c) => c.id === editingCriterionId);
      const nextDef =
        critCat === 'Điểm trừ' && existing
          ? Math.min(existing.def, maxVal)
          : maxVal;

      updateCriterion(editingCriterionId, {
        code: cleanCode,
        parentCode: critCat === 'Tiêu chí phụ' ? critParent || undefined : undefined,
        name: cleanName,
        desc: critDesc.trim() || cleanName,
        cat: critCat,
        max: maxVal,
        def: nextDef,
        rangeLabel: cleanRangeLabel,
      });
      closeModal();
      showToast('Đã cập nhật tiêu chí thành công.');
      return;
    }

    addCriterion({
      code: cleanCode,
      parentCode: critCat === 'Tiêu chí phụ' ? critParent || undefined : undefined,
      name: cleanName,
      desc: critDesc.trim() || cleanName,
      cat: critCat,
      max: maxVal,
      def: maxVal,
      rangeLabel: cleanRangeLabel,
      levels: 'Tất cả cấp',
      active: true,
    });
    setCritCode('');
    setCritParent('');
    setCritName('');
    setCritDesc('');
    setCritMax('2');
    setCritRangeLabel('');
    closeModal();
    showToast('Đã thêm tiêu chí mới thành công.');
  };

  return (
    <Layout
      title="Quản lý tiêu chí & quy tắc tính điểm"
      subtitle={`${summaryStats.activeCount}/${summaryStats.totalCount} tiêu chí đang hiện`}
    >
      {!isAdmin && (
        <section
          role="status"
          className="bg-surface-container-low/70 border border-outline-variant rounded-xl px-4 py-3 flex items-center gap-2.5 text-on-surface-variant"
        >
          <Lock className="w-4 h-4 shrink-0 text-primary" />
          <p className="font-body text-[13px]">
            Chế độ chỉ xem: Chỉ tài khoản <span className="font-semibold text-on-surface">Admin (Quản lý hệ thống)</span> mới có quyền thêm, sửa hoặc thay đổi trạng thái tiêu chí.
          </p>
        </section>
      )}

      {/* Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <article className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between gap-2">
          <span className="font-label text-[12px] font-medium text-on-surface-variant">
            01. Thang điểm chung
          </span>
          <p className="font-display text-[28px] leading-9 font-bold text-primary tabular-nums">
            {summaryStats.activeMainSum} điểm
          </p>
          <span className="font-body text-[12.5px] text-on-surface-variant">
            {summaryStats.mainCount} nhóm nội dung đánh giá (Mục 1–11)
          </span>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between gap-2">
          <span className="font-label text-[12px] font-medium text-on-surface-variant">
            02. Điểm cộng tối đa
          </span>
          <p className="font-display text-[28px] leading-9 font-bold text-success tabular-nums">
            0{summaryStats.bonusSum} điểm
          </p>
          <span className="font-body text-[12.5px] text-on-surface-variant">
            Khen thưởng cấp BQP &amp; sáng kiến toàn quân
          </span>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between gap-2">
          <span className="font-label text-[12px] font-medium text-on-surface-variant">
            03. Điểm trừ vi phạm
          </span>
          <p className="font-display text-[28px] leading-9 font-bold text-warning tabular-nums">
            {summaryStats.penaltyCount} mức
          </p>
          <span className="font-body text-[12.5px] text-on-surface-variant">
            1–2đ, 3–5đ, 5–10đ/lần &amp; vi phạm Điều 14
          </span>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between gap-2">
          <span className="font-label text-[12px] font-medium text-on-surface-variant">
            Tiêu chí đang hiện
          </span>
          <p className="font-display text-[28px] leading-9 font-bold text-on-surface tabular-nums">
            {summaryStats.activeCount}/{summaryStats.totalCount}
          </p>
          <span className="font-body text-[12.5px] text-on-surface-variant">
            Đồng bộ trực tiếp với biểu mẫu chấm điểm
          </span>
        </article>
      </section>

      {/* Category Tabs + Search + Add Button */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-3.5">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <div
            className="inline-flex flex-wrap max-w-full rounded-lg bg-surface-container p-1 gap-1"
            role="tablist"
          >
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setActiveCat(cat);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-md font-label text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                  activeCat === cat
                    ? 'bg-surface-container-lowest text-on-surface shadow-xs font-semibold'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {cat === 'all' ? 'Tất cả' : cat}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm mã hoặc nội dung tiêu chí..."
              className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </div>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {isCriteriaModified && (
              <button
                type="button"
                onClick={() => {
                  resetDefaultCriteria();
                  showToast('Đã khôi phục bộ tiêu chí gốc (95 điểm + 5 điểm cộng).');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-medium hover:bg-surface-container-low transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4 text-on-surface-variant" />
                <span>Khôi phục gốc</span>
              </button>
            )}
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13.5px] font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm tiêu chí mới</span>
            </button>
          </div>
        )}
      </section>

      {/* Criteria Table */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left border-collapse">
            <thead className="bg-surface-container-low/50 border-b border-outline-variant">
              <tr>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant whitespace-nowrap">
                  TT
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant min-w-[240px]">
                  Nội dung đánh giá / Tiêu chí
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant whitespace-nowrap">
                  Nhóm
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant text-right whitespace-nowrap">
                  Điểm tối đa
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant whitespace-nowrap">
                  Trạng thái
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant text-right whitespace-nowrap">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-12 text-center font-body text-[14px] text-on-surface-variant"
                  >
                    Không tìm thấy tiêu chí phù hợp.
                  </td>
                </tr>
              ) : (
                pageSlice.map((c) => {
                  const isMain = c.cat === 'Tiêu chí chính';
                  const catTextCls =
                    c.cat === 'Tiêu chí chính'
                      ? 'text-primary font-semibold'
                      : c.cat === 'Điểm cộng'
                        ? 'text-success font-medium'
                        : c.cat === 'Điểm trừ'
                          ? 'text-error font-medium'
                          : 'text-on-surface-variant';
                  return (
                    <tr
                      key={c.id}
                      className={
                        isMain
                          ? 'bg-surface-container-low/40 hover:bg-surface-container-low/70 transition-colors'
                          : 'hover:bg-surface-container-low/40 transition-colors'
                      }
                    >
                      <td className="px-4 py-3.5 font-mono text-[13px] font-semibold text-on-surface tabular-nums whitespace-nowrap align-top">
                        {c.code}
                      </td>
                      <td className="px-4 py-3.5">
                        <p
                          className={`font-body text-[13.5px] ${
                            isMain ? 'font-semibold text-on-surface' : 'font-medium text-on-surface'
                          }`}
                        >
                          {c.name}
                        </p>
                        {c.desc && c.desc !== c.name && (
                          <p className="font-body text-[12.5px] text-on-surface-variant mt-0.5 leading-relaxed">
                            {c.desc}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap align-top">
                        <span className={`font-label text-[12.5px] ${catTextCls}`}>
                          {c.cat}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[13px] font-semibold text-on-surface text-right tabular-nums whitespace-nowrap align-top">
                        {c.rangeLabel ? c.rangeLabel : c.max}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap align-top">
                        <span
                          className={`inline-flex items-center gap-1.5 font-label text-[12.5px] font-medium ${
                            c.active ? 'text-success' : 'text-on-surface-variant'
                          }`}
                        >
                          {c.active ? (
                            <Eye className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{c.active ? 'Đang hiện' : 'Đang ẩn'}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap align-top">
                        {isAdmin ? (
                          <div className="inline-flex items-center justify-end gap-3">
                            <button
                              type="button"
                              onClick={() => openEditModal(c)}
                              className="inline-flex items-center gap-1 font-label text-[12.5px] font-medium text-primary hover:underline whitespace-nowrap"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Sửa</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                toggleCriterion(c.id);
                                showToast(
                                  c.active
                                    ? `Đã ẩn tiêu chí "${c.code}. ${c.name}" khỏi chấm điểm.`
                                    : `Đã hiện lại tiêu chí "${c.code}. ${c.name}" trong chấm điểm.`,
                                );
                              }}
                              title={
                                c.active
                                  ? 'Ẩn tiêu chí này khỏi biểu mẫu chấm điểm'
                                  : 'Hiện lại tiêu chí này trong biểu mẫu chấm điểm'
                              }
                              className={`inline-flex items-center gap-1 font-label text-[12.5px] font-medium hover:underline whitespace-nowrap ${
                                c.active ? 'text-on-surface-variant hover:text-error' : 'text-primary'
                              }`}
                            >
                              {c.active ? (
                                <>
                                  <EyeOff className="w-3.5 h-3.5" />
                                  <span>Ẩn</span>
                                </>
                              ) : (
                                <>
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Hiện</span>
                                </>
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="font-label text-[12.5px] text-on-surface-variant">
                            Chỉ xem
                          </span>
                        )}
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
          itemLabel="tiêu chí"
        />
      </section>

      {/* Evaluation & Classification Reference Table */}
      <ClassificationReferenceSection />

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editingCriterionId ? 'Chỉnh sửa tiêu chí chấm điểm' : 'Thêm tiêu chí chấm điểm mới'}
        subtitle={
          editingCriterionId
            ? 'Cập nhật mã TT, nhóm, nội dung đánh giá và điểm tối đa'
            : 'Thiết lập mã TT, nội dung đánh giá và điểm tối đa'
        }
        footer={
          <>
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13.5px] font-medium hover:bg-surface-container-low transition-colors"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleSaveCriterion}
              className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13.5px] font-semibold hover:opacity-90 transition-opacity"
            >
              {editingCriterionId ? 'Cập nhật tiêu chí' : 'Lưu tiêu chí'}
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="crit-code"
                className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
              >
                Mã TT
              </label>
              <input
                type="text"
                id="crit-code"
                value={critCode}
                onChange={(e) => setCritCode(e.target.value)}
                placeholder="VD: 1.3"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-mono text-[13px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="crit-cat"
                className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
              >
                Nhóm tiêu chí
              </label>
              <select
                id="crit-cat"
                value={critCat}
                onChange={(e) => setCritCat(e.target.value as CriterionCategory)}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              >
                <option value="Tiêu chí chính">Tiêu chí chính</option>
                <option value="Tiêu chí phụ">Tiêu chí phụ</option>
                <option value="Điểm cộng">Điểm cộng</option>
                <option value="Điểm trừ">Điểm trừ</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="crit-max"
                className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
              >
                Điểm tối đa
              </label>
              <input
                type="number"
                id="crit-max"
                step={1}
                value={critMax}
                onChange={(e) => setCritMax(e.target.value)}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-mono text-[13.5px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none tabular-nums"
              />
            </div>
          </div>

          {critCat === 'Tiêu chí phụ' && (
            <div>
              <label
                htmlFor="crit-parent"
                className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
              >
                Thuộc nhóm tiêu chí chính
              </label>
              <select
                id="crit-parent"
                value={critParent}
                onChange={(e) => setCritParent(e.target.value)}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              >
                <option value="">-- Không gắn nhóm cha --</option>
                {mainGroups.map((g) => (
                  <option key={g.id} value={g.code}>
                    {g.code}. {g.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {critCat === 'Điểm trừ' && (
            <div>
              <label
                htmlFor="crit-range-label"
                className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
              >
                Nhãn mức trừ hiển thị (tùy chọn)
              </label>
              <input
                type="text"
                id="crit-range-label"
                value={critRangeLabel}
                onChange={(e) => setCritRangeLabel(e.target.value)}
                placeholder="VD: Từ 1 - 2 điểm/lần"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="crit-name"
              className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
            >
              Tên tiêu chí <span className="text-error">*</span>
            </label>
            <input
              type="text"
              id="crit-name"
              value={critName}
              onChange={(e) => setCritName(e.target.value)}
              placeholder="Ví dụ: Thực hiện nhiệm vụ đột xuất"
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="crit-desc"
              className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
            >
              Nội dung đánh giá chi tiết
            </label>
            <textarea
              id="crit-desc"
              rows={2}
              value={critDesc}
              onChange={(e) => setCritDesc(e.target.value)}
              placeholder="Mô tả chi tiết nội dung đánh giá..."
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] p-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </div>
        </div>
      </Modal>
    </Layout>
  );
}
