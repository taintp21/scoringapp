import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  ArrowUpDown,
  CheckCircle2,
  ChevronDown,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { Modal } from '../components/Modal';
import { Pagination } from '../components/Pagination';
import { useAppData } from '../context/AppDataContext';
import { INDIVIDUAL_SUBJECT_CODES, MILITARY_RANKS } from '../data/initialData';
import type { SubjectRecord, SubjectStatus, SubjectType } from '../types/emulation';

function getMainSubjectCode(p: SubjectRecord): string {
  if (p.subjectCode) return p.subjectCode;
  if (p.type === 'Tập thể' || p.id.startsWith('TT-')) return 'TT';
  if (p.id.startsWith('HSQ-BS')) return 'HSQ-BS';
  if (p.id.startsWith('QNCN')) return 'QNCN';
  return 'SQ';
}

function getDisplayMilitaryCode(p: SubjectRecord): string {
  return p.militaryCode !== undefined ? p.militaryCode : p.id;
}

function formatDateVN(iso: string): string {
  if (!iso || !iso.includes('-')) return iso || '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function toIsoDate(vn: string): string {
  if (!vn || !vn.includes('/')) return '2026-11-20';
  const [d, m, y] = vn.split('/');
  return `${y}-${m}-${d}`;
}

export function PersonnelPage() {
  const {
    subjects,
    orgUnits,
    addSubject,
    updateSubject,
    transferSubject,
    archiveSubject,
    navigate,
    showToast,
  } = useAppData();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [codeFilter, setCodeFilter] = useState('all');
  const [groupFilter, setGroupFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortField, setSortField] = useState<'id' | 'name'>('id');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const pageSize = 8;

  // Add/Edit Modal state
  const [personModalOpen, setPersonModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [editDiffPreview, setEditDiffPreview] = useState('');

  const [fType, setFType] = useState<SubjectType>('Cá nhân');
  const [fSubjectCode, setFSubjectCode] = useState<string>('SQ');
  const [fCode, setFCode] = useState('');
  const [fStatus, setFStatus] = useState<SubjectStatus>('Đang hoạt động');
  const [fName, setFName] = useState('');
  const [fRank, setFRank] = useState('');
  const [rankDropdownOpen, setRankDropdownOpen] = useState(false);
  const [fPosition, setFPosition] = useState('');
  const [fOrgLevel, setFOrgLevel] = useState('Cấp 1');
  const [fCollectiveLead, setFCollectiveLead] = useState('');
  const [fGroup, setFGroup] = useState<string>(() => orgUnits[0] ?? 'Ban Tham mưu');
  const [fJoined, setFJoined] = useState('2026-11-20');
  const [fNote, setFNote] = useState('');

  // Transfer Modal state
  const [transferTarget, setTransferTarget] = useState<SubjectRecord | null>(null);
  const [trDate, setTrDate] = useState('2026-11-30');
  const [trDest, setTrDest] = useState('');
  const [trReason, setTrReason] = useState('');

  // Archive Modal state
  const [archiveTarget, setArchiveTarget] = useState<SubjectRecord | null>(null);

  const kpis = useMemo(() => {
    const indivCount = subjects.filter((s) => s.type === 'Cá nhân').length;
    const collCount = subjects.filter((s) => s.type === 'Tập thể').length;
    const activeCount = subjects.filter(
      (s) => s.status === 'Đang hoạt động' || s.status === 'Mới tiếp nhận',
    ).length;
    const newCount = subjects.filter((s) => s.status === 'Mới tiếp nhận').length;
    const archivedCount = subjects.filter(
      (s) => s.status === 'Đã chuyển công tác' || s.status === 'Ngừng quản lý',
    ).length;

    return {
      total: subjects.length,
      indivCount,
      collCount,
      activeCount,
      newCount,
      archivedCount,
    };
  }, [subjects]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return subjects
      .filter((p) => {
        const mainCode = getMainSubjectCode(p);
        const displayCode = getDisplayMilitaryCode(p);
        const matchQ =
          !q ||
          displayCode.toLowerCase().includes(q) ||
          mainCode.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q) ||
          (p.position || '').toLowerCase().includes(q);
        const matchT = typeFilter === 'all' || p.type === typeFilter;
        const matchC = codeFilter === 'all' || mainCode === codeFilter;
        const matchG = groupFilter === 'all' || p.group === groupFilter;
        const matchS = statusFilter === 'all' || p.status === statusFilter;
        return matchQ && matchT && matchC && matchG && matchS;
      })
      .sort((a, b) => {
        const valA =
          sortField === 'id'
            ? getDisplayMilitaryCode(a) || getMainSubjectCode(a)
            : a[sortField] || '';
        const valB =
          sortField === 'id'
            ? getDisplayMilitaryCode(b) || getMainSubjectCode(b)
            : b[sortField] || '';
        return sortAsc ? valA.localeCompare(valB, 'vi') : valB.localeCompare(valA, 'vi');
      });
  }, [subjects, search, typeFilter, codeFilter, groupFilter, statusFilter, sortField, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageSlice = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const generateInternalId = (prefix: string) => {
    let idx = subjects.length + 1;
    while (subjects.some((s) => s.id === `${prefix}-AUTO-${idx}`)) {
      idx += 1;
    }
    return `${prefix}-AUTO-${idx}`;
  };

  const openAdd = () => {
    setEditingId(null);
    setFormError('');
    setEditDiffPreview('');
    setFType('Cá nhân');
    setFSubjectCode('SQ');
    setFCode('');
    setFStatus('Đang hoạt động');
    setFName('');
    setFRank('');
    setRankDropdownOpen(false);
    setFPosition('');
    setFOrgLevel('Cấp 1');
    setFCollectiveLead('');
    setFGroup(orgUnits[0] ?? 'Ban Tham mưu');
    setFJoined('2026-11-20');
    setFNote('');
    setPersonModalOpen(true);
  };

  const openEdit = (p: SubjectRecord) => {
    setEditingId(p.id);
    setFormError('');
    setEditDiffPreview(
      `Thông tin hiện tại: ${p.type} · ${p.type === 'Tập thể' ? p.orgLevel : p.rank} · ${p.group}`,
    );
    setFType(p.type);
    setFSubjectCode(p.type === 'Cá nhân' ? getMainSubjectCode(p) : 'TT');
    setFCode(getDisplayMilitaryCode(p));
    setFStatus(p.status);
    setFName(p.name);
    setFRank(p.rank || '');
    setRankDropdownOpen(false);
    setFPosition(p.position === '—' ? '' : p.position);
    setFOrgLevel(p.orgLevel || 'Cấp 1');
    setFCollectiveLead(p.collectiveLead || '');
    setFGroup(p.group);
    setFJoined(toIsoDate(p.joined));
    setFNote(p.note || '');
    setPersonModalOpen(true);
  };

  const handleTypeSwitch = (nextType: SubjectType) => {
    setFType(nextType);
  };

  const handleSubjectCodeSwitch = (nextMainCode: string) => {
    setFSubjectCode(nextMainCode);
  };

  const handleSaveSubject = () => {
    const code = fCode.trim();
    const name = fName.trim();
    const rank = fRank.trim();
    const pos = fPosition.trim();

    if (!name || (fType === 'Cá nhân' && (!rank || !pos))) {
      setFormError(
        fType === 'Cá nhân'
          ? 'Vui lòng nhập đầy đủ Họ và tên, Cấp bậc và Chức vụ.'
          : 'Vui lòng nhập Họ và tên.',
      );
      return;
    }

    if (code) {
      const duplicate = subjects.some(
        (s) =>
          s.id !== editingId &&
          getDisplayMilitaryCode(s).toLowerCase() === code.toLowerCase(),
      );
      if (duplicate) {
        setFormError(`Mã số quân nhân ${code} đã tồn tại.`);
        return;
      }
    }

    const prefix = fType === 'Cá nhân' ? fSubjectCode : 'TT';
    const recordId =
      editingId ??
      (code && !subjects.some((s) => s.id === code) ? code : generateInternalId(prefix));

    const payload: Omit<SubjectRecord, 'changes'> = {
      id: recordId,
      subjectCode: prefix,
      militaryCode: code,
      type: fType,
      name,
      rank: fType === 'Cá nhân' ? rank : '',
      orgLevel: fType === 'Tập thể' ? fOrgLevel : '',
      position: fType === 'Cá nhân' ? pos : '—',
      collectiveLead: fType === 'Tập thể' ? fCollectiveLead.trim() : '',
      group: fGroup,
      joined: formatDateVN(fJoined),
      status: fStatus,
      note: fNote.trim(),
    };

    if (editingId) {
      updateSubject(editingId, payload);
      showToast(`Đã cập nhật đối tượng ${name}.`);
      setPersonModalOpen(false);
    } else {
      const res = addSubject(payload);
      if (!res.ok) {
        setFormError(res.error || 'Mã số quân nhân đã tồn tại.');
        return;
      }
      showToast(`Đã thêm ${name} vào danh sách đối tượng chấm điểm.`);
      setPersonModalOpen(false);
    }
  };

  const openTransfer = (p: SubjectRecord) => {
    setTransferTarget(p);
    const otherOrgs = orgUnits.filter((o) => o !== p.group);
    setTrDest(otherOrgs[0] || '__EXTERNAL__');
    setTrDate('2026-11-30');
    setTrReason('');
  };

  const handleConfirmTransfer = () => {
    if (!transferTarget) return;
    if (!trReason.trim()) {
      showToast('Vui lòng nhập lý do chuyển.', 'error');
      return;
    }
    transferSubject(transferTarget.id, formatDateVN(trDate), trDest, trReason.trim());
    if (trDest === '__EXTERNAL__') {
      showToast(
        `Đã chuyển công tác ${transferTarget.name}. Lịch sử điểm vẫn được giữ nguyên.`,
      );
    } else {
      showToast(
        `Đã điều chuyển ${transferTarget.name} sang ${trDest}. Lịch sử cũ được bảo toàn.`,
      );
    }
    setTransferTarget(null);
  };

  const handleConfirmArchive = () => {
    if (!archiveTarget) return;
    archiveSubject(archiveTarget.id);
    showToast(`Đã chuyển ${archiveTarget.name} sang trạng thái Ngừng quản lý.`);
    setArchiveTarget(null);
  };

  const statusTextCls = (st: SubjectStatus) => {
    if (st === 'Đang hoạt động') return 'text-success';
    if (st === 'Mới tiếp nhận') return 'text-primary';
    if (st === 'Đã chuyển công tác') return 'text-warning';
    return 'text-on-surface-variant';
  };

  const renderStatusIcon = (st: SubjectStatus) => {
    if (st === 'Đang hoạt động') return <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />;
    if (st === 'Mới tiếp nhận') return <UserPlus className="w-3.5 h-3.5 shrink-0" />;
    if (st === 'Đã chuyển công tác') return <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />;
    return <XCircle className="w-3.5 h-3.5 shrink-0" />;
  };

  return (
    <Layout title="Quản lý đối tượng thi đua">
      {/* KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
        <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between gap-3 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="font-label text-[12px] font-medium text-on-surface-variant">
              Tổng đối tượng
            </span>
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="font-display text-[32px] leading-[38px] font-bold text-on-surface tabular-nums tracking-tight">
            {kpis.total}
          </p>
          <p className="font-body text-[12px] text-on-surface-variant">
            {kpis.indivCount} cá nhân · {kpis.collCount} tập thể
          </p>
        </article>

        <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between gap-3 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="font-label text-[12px] font-medium text-on-surface-variant">
              Đang hoạt động
            </span>
            <div className="w-8 h-8 rounded-lg bg-success/10 text-success flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="font-display text-[32px] leading-[38px] font-bold text-success tabular-nums tracking-tight">
            {kpis.activeCount}
          </p>
          <p className="font-body text-[12px] text-on-surface-variant">
            Sẵn sàng cho kỳ chấm điểm tới
          </p>
        </article>

        <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between gap-3 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="font-label text-[12px] font-medium text-on-surface-variant">
              Mới tiếp nhận
            </span>
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <UserPlus className="w-4 h-4" />
            </div>
          </div>
          <p className="font-display text-[32px] leading-[38px] font-bold text-primary tabular-nums tracking-tight">
            {kpis.newCount}
          </p>
          <p className="font-body text-[12px] text-on-surface-variant">
            Tiếp nhận trong tháng 11/2026
          </p>
        </article>

        <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between gap-3 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="font-label text-[12px] font-medium text-on-surface-variant">
              Đã chuyển / Lưu trữ
            </span>
            <div className="w-8 h-8 rounded-lg bg-warning/10 text-warning flex items-center justify-center shrink-0">
              <ArrowRightLeft className="w-4 h-4" />
            </div>
          </div>
          <p className="font-display text-[32px] leading-[38px] font-bold text-warning tabular-nums tracking-tight">
            {kpis.archivedCount}
          </p>
          <p className="font-body text-[12px] text-on-surface-variant">
            Bảo toàn lịch sử thi đua cũ
          </p>
        </article>
      </section>

      {/* Search & Filter Toolbar */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 flex flex-col xl:flex-row xl:items-end justify-between gap-4 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:flex xl:flex-wrap xl:items-end gap-3 flex-1 w-full min-w-0">
          <div className="w-full xl:w-56">
            <label
              htmlFor="person-search"
              className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
            >
              Tìm kiếm đối tượng
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                id="person-search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Mã số, họ và tên, chức vụ..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13px] text-on-surface focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              />
            </div>
          </div>

          <div className="w-full xl:w-auto">
            <label
              htmlFor="person-type-filter"
              className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
            >
              Loại đối tượng
            </label>
            <select
              id="person-type-filter"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13px] text-on-surface py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
            >
              <option value="all">Tất cả loại</option>
              <option value="Cá nhân">Cá nhân</option>
              <option value="Tập thể">Tập thể</option>
            </select>
          </div>

          <div className="w-full xl:w-auto">
            <label
              htmlFor="person-code-filter"
              className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
            >
              Đối tượng
            </label>
            <select
              id="person-code-filter"
              value={codeFilter}
              onChange={(e) => {
                setCodeFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13px] text-on-surface py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
            >
              <option value="all">Tất cả đối tượng</option>
              {INDIVIDUAL_SUBJECT_CODES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
              <option value="TT">TT – Tập thể / Đơn vị</option>
            </select>
          </div>

          <div className="w-full xl:w-auto">
            <label
              htmlFor="person-group-filter"
              className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
            >
              Đơn vị / Tổ chức
            </label>
            <select
              id="person-group-filter"
              value={groupFilter}
              onChange={(e) => {
                setGroupFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13px] text-on-surface py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
            >
              <option value="all">Tất cả đơn vị</option>
              {orgUnits.map((unit) => (
                <option key={unit} value={unit}>
                  {unit}
                </option>
              ))}
            </select>
          </div>

          <div className="w-full sm:col-span-2 lg:col-span-2 xl:col-span-1 xl:w-auto">
            <label
              htmlFor="person-status-filter"
              className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
            >
              Trạng thái
            </label>
            <select
              id="person-status-filter"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13px] text-on-surface py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
            >
              <option value="all">Tất cả (bao gồm lưu trữ)</option>
              <option value="Đang hoạt động">Đang hoạt động</option>
              <option value="Mới tiếp nhận">Mới tiếp nhận</option>
              <option value="Đã chuyển công tác">Đã chuyển công tác</option>
              <option value="Ngừng quản lý">Ngừng quản lý</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between xl:justify-end gap-3 w-full xl:w-auto shrink-0 pt-2 border-t border-outline-variant/60 xl:pt-0 xl:border-t-0">
          <p className="font-body text-[13px] text-on-surface-variant">
            Hiển thị <span className="font-mono font-medium text-on-surface">{filtered.length}</span> đối tượng
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-medium hover:opacity-95 shadow-xs transition-all whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4" />
            <span>Thêm đối tượng</span>
          </button>
        </div>
      </section>

      {/* Personnel Table */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left border-collapse">
            <thead className="bg-surface-container-low/70 border-b border-outline-variant">
              <tr>
                <th className="px-4 py-3 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => {
                      if (sortField === 'id') setSortAsc((p) => !p);
                      else {
                        setSortField('id');
                        setSortAsc(true);
                      }
                    }}
                    className="inline-flex items-center gap-1 hover:text-on-surface"
                  >
                    <span>Đối tượng</span>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>
                </th>
                <th className="px-4 py-3 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => {
                      if (sortField === 'name') setSortAsc((p) => !p);
                      else {
                        setSortField('name');
                        setSortAsc(true);
                      }
                    }}
                    className="inline-flex items-center gap-1 hover:text-on-surface"
                  >
                    <span>Họ và tên</span>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>
                </th>
                <th className="px-4 py-3 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider whitespace-nowrap">
                  Loại đối tượng
                </th>
                <th className="px-4 py-3 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider whitespace-nowrap">
                  Cấp bậc / Cấp tổ chức
                </th>
                <th className="px-4 py-3 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider whitespace-nowrap">
                  Chức vụ
                </th>
                <th className="px-4 py-3 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider whitespace-nowrap">
                  Tổ / Nhóm
                </th>
                <th className="px-4 py-3 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider whitespace-nowrap">
                  Ngày tiếp nhận
                </th>
                <th className="px-4 py-3 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider whitespace-nowrap">
                  Trạng thái
                </th>
                <th className="px-4 py-3 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider text-right whitespace-nowrap">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/70">
              {pageSlice.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-4 py-12 text-center font-body text-[14px] text-on-surface-variant"
                  >
                    Không có đối tượng nào khớp với điều kiện tìm kiếm.
                  </td>
                </tr>
              ) : (
                pageSlice.map((p) => {
                  const isArchived =
                    p.status === 'Đã chuyển công tác' || p.status === 'Ngừng quản lý';
                  const levelDisplay = p.type === 'Tập thể' ? p.orgLevel : p.rank;
                  const detailRoute =
                    p.type === 'Tập thể' ? 'subject-detail' : 'personnel-detail';
                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-surface-container-low/60 transition-colors duration-100"
                    >
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="font-mono text-[11px] font-semibold text-primary">
                            {getMainSubjectCode(p)}
                          </span>
                          {getDisplayMilitaryCode(p) && (
                            <>
                              <span className="text-outline-variant">·</span>
                              <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                                {getDisplayMilitaryCode(p)}
                              </span>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-body text-[14px] text-on-surface font-medium whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => navigate(detailRoute, { subjectId: p.id })}
                          className="hover:text-primary text-left transition-colors"
                        >
                          {p.name}
                        </button>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`font-body text-[13px] ${
                            p.type === 'Tập thể'
                              ? 'font-medium text-on-surface'
                              : 'text-on-surface-variant'
                          }`}
                        >
                          {p.type}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-body text-[13px] text-on-surface-variant whitespace-nowrap">
                        {levelDisplay}
                      </td>
                      <td className="px-4 py-3.5 font-body text-[13px] text-on-surface-variant whitespace-nowrap">
                        {p.position || '—'}
                      </td>
                      <td className="px-4 py-3.5 font-body text-[13px] text-on-surface-variant whitespace-nowrap">
                        {p.group}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[12px] text-on-surface-variant tabular-nums whitespace-nowrap">
                        {p.joined}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 font-label text-[12px] font-medium ${statusTextCls(
                            p.status,
                          )}`}
                        >
                          {renderStatusIcon(p.status)}
                          <span>{p.status}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => navigate(detailRoute, { subjectId: p.id })}
                            className="font-label text-[12px] font-medium text-primary hover:underline"
                          >
                            Chi tiết
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            className="font-label text-[12px] font-medium text-on-surface hover:text-primary"
                          >
                            Sửa
                          </button>
                          {!isArchived && (
                            <>
                              <button
                                type="button"
                                onClick={() => openTransfer(p)}
                                className="font-label text-[12px] font-medium text-warning hover:underline"
                              >
                                Chuyển công tác
                              </button>
                              <button
                                type="button"
                                onClick={() => setArchiveTarget(p)}
                                className="font-label text-[12px] font-medium text-error hover:underline"
                              >
                                Ngừng quản lý
                              </button>
                            </>
                          )}
                        </div>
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

      {/* Add / Edit Subject Modal */}
      <Modal
        open={personModalOpen}
        onClose={() => setPersonModalOpen(false)}
        title={
          editingId ? `Cập nhật đối tượng: ${fName}` : 'Thêm đối tượng thi đua'
        }
        subtitle="Nhập thông tin đối tượng cá nhân hoặc tập thể để đưa vào danh sách quản lý và chấm điểm các kỳ tới."
        maxWidthClass="max-w-2xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setPersonModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-medium hover:bg-surface-container-low transition-colors"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleSaveSubject}
              className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-medium hover:opacity-95 shadow-xs transition-all"
            >
              Lưu
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          {formError && (
            <div className="rounded-lg bg-error-container p-3 font-body text-[13px] text-on-error-container">
              {formError}
            </div>
          )}
          {editDiffPreview && (
            <div className="rounded-lg bg-surface-container-low border border-outline-variant p-3 font-body text-[13px] text-on-surface-variant">
              {editDiffPreview}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="f-type"
                className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
              >
                Loại đối tượng <span className="text-error">*</span>
              </label>
              <select
                id="f-type"
                disabled={Boolean(editingId)}
                value={fType}
                onChange={(e) => handleTypeSwitch(e.target.value as SubjectType)}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none disabled:opacity-60 transition-all"
              >
                <option value="Cá nhân">Cá nhân</option>
                <option value="Tập thể">Tập thể</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="f-status"
                className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
              >
                Trạng thái
              </label>
              <select
                id="f-status"
                value={fStatus}
                onChange={(e) => setFStatus(e.target.value as SubjectStatus)}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              >
                <option value="Đang hoạt động">Đang hoạt động</option>
                <option value="Mới tiếp nhận">Mới tiếp nhận</option>
                <option value="Đã chuyển công tác">Đã chuyển công tác</option>
                <option value="Ngừng quản lý">Ngừng quản lý</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {fType === 'Cá nhân' ? (
              <div>
                <label
                  htmlFor="f-subject-code"
                  className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
                >
                  Đối tượng <span className="text-error">*</span>
                </label>
                <select
                  id="f-subject-code"
                  value={fSubjectCode}
                  onChange={(e) => handleSubjectCodeSwitch(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                >
                  {INDIVIDUAL_SUBJECT_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label
                  htmlFor="f-subject-code-tt"
                  className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
                >
                  Đối tượng
                </label>
                <input
                  type="text"
                  id="f-subject-code-tt"
                  disabled
                  value="TT – Tập thể / Đơn vị"
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2 px-3 opacity-70"
                />
              </div>
            )}
            <div>
              <label
                htmlFor="f-code"
                className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
              >
                Mã số quân nhân{' '}
                <span className="font-normal text-outline">(không bắt buộc)</span>
              </label>
              <input
                type="text"
                id="f-code"
                value={fCode}
                onChange={(e) => setFCode(e.target.value)}
                placeholder="Nhập mã số quân nhân"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-mono text-[13px] placeholder:font-body placeholder:text-[14px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="f-name"
              className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
            >
              Họ và tên <span className="text-error">*</span>
            </label>
            <input
              type="text"
              id="f-name"
              value={fName}
              onChange={(e) => setFName(e.target.value)}
              placeholder="VD: Đặng Quang Minh hoặc Tổ 03"
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
            />
          </div>

          {fType === 'Cá nhân' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="f-rank"
                  className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
                >
                  Cấp bậc <span className="text-error">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    id="f-rank"
                    value={fRank}
                    onFocus={() => setRankDropdownOpen(true)}
                    onBlur={() => window.setTimeout(() => setRankDropdownOpen(false), 120)}
                    onChange={(e) => {
                      setFRank(e.target.value);
                      setRankDropdownOpen(true);
                    }}
                    placeholder="Chọn hoặc nhập cấp bậc..."
                    autoComplete="off"
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2 pl-3 pr-9 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setRankDropdownOpen((prev) => !prev);
                    }}
                    aria-label="Chọn cấp bậc"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-on-surface-variant hover:text-on-surface"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  {rankDropdownOpen &&
                    (() => {
                      const rankQuery = fRank.trim().toLowerCase();
                      const isExact = MILITARY_RANKS.some(
                        (r) => r.toLowerCase() === rankQuery,
                      );
                      const options =
                        !rankQuery || isExact
                          ? MILITARY_RANKS
                          : MILITARY_RANKS.filter((r) =>
                              r.toLowerCase().includes(rankQuery),
                            );
                      if (options.length === 0) return null;
                      return (
                        <ul className="absolute z-20 mt-1 max-h-52 w-full overflow-y-auto rounded-xl border border-outline-variant bg-surface-container-lowest shadow-lg py-1">
                          {options.map((rank) => {
                            const selected =
                              rank.toLowerCase() === fRank.trim().toLowerCase();
                            return (
                              <li key={rank}>
                                <button
                                  type="button"
                                  onMouseDown={(e) => {
                                    e.preventDefault();
                                    setFRank(rank);
                                    setRankDropdownOpen(false);
                                  }}
                                  className={`w-full text-left px-3 py-1.5 font-body text-[14px] transition-colors ${
                                    selected
                                      ? 'bg-primary/10 text-primary font-medium'
                                      : 'text-on-surface hover:bg-surface-container-low'
                                  }`}
                                >
                                  {rank}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      );
                    })()}
                </div>
              </div>
              <div>
                <label
                  htmlFor="f-position"
                  className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
                >
                  Chức vụ <span className="text-error">*</span>
                </label>
                <input
                  type="text"
                  id="f-position"
                  value={fPosition}
                  onChange={(e) => setFPosition(e.target.value)}
                  placeholder="VD: Nhân viên nghiệp vụ"
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="f-org-level"
                  className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
                >
                  Cấp tổ chức <span className="text-error">*</span>
                </label>
                <select
                  id="f-org-level"
                  value={fOrgLevel}
                  onChange={(e) => setFOrgLevel(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                >
                  <option value="Cấp 1">Cấp 1 – Các Ban</option>
                  <option value="Cấp 2">Cấp 2 – Đơn vị trực thuộc</option>
                  <option value="Cấp 3">Cấp 3 – Đơn vị độc lập</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="f-collective-lead"
                  className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
                >
                  Người phụ trách tập thể
                </label>
                <input
                  type="text"
                  id="f-collective-lead"
                  value={fCollectiveLead}
                  onChange={(e) => setFCollectiveLead(e.target.value)}
                  placeholder="VD: Nguyễn Minh An"
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="f-group"
                className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
              >
                Đơn vị trực thuộc <span className="text-error">*</span>
              </label>
              <select
                id="f-group"
                value={fGroup}
                onChange={(e) => setFGroup(e.target.value)}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              >
                {orgUnits.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="f-joined"
                className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
              >
                Ngày tiếp nhận <span className="text-error">*</span>
              </label>
              <input
                type="date"
                id="f-joined"
                value={fJoined}
                onChange={(e) => setFJoined(e.target.value)}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="f-note"
              className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
            >
              Ghi chú
            </label>
            <input
              type="text"
              id="f-note"
              value={fNote}
              onChange={(e) => setFNote(e.target.value)}
              placeholder="Thông tin bổ sung về đối tượng thi đua..."
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
            />
          </div>
        </div>
      </Modal>

      {/* Transfer Modal */}
      <Modal
        open={transferTarget !== null}
        onClose={() => setTransferTarget(null)}
        title="Điều chuyển đơn vị / Chuyển công tác"
        subtitle="Chuyển cá nhân sang đơn vị đang hoạt động khác hoặc chuyển ra ngoài hệ thống. Toàn bộ lịch sử điểm thi đua vẫn được giữ nguyên."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setTransferTarget(null)}
              className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-medium hover:bg-surface-container-low transition-colors"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleConfirmTransfer}
              className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-medium hover:opacity-95 shadow-xs transition-all"
            >
              Xác nhận chuyển công tác
            </button>
          </>
        }
      >
        {transferTarget && (
          <div className="flex flex-col gap-4">
            <div className="bg-surface-container-low border border-outline-variant/60 rounded-lg p-3">
              <p className="font-label text-[12px] text-on-surface-variant">
                Cá nhân thực hiện
              </p>
              <p className="font-title text-[14px] font-semibold text-on-surface mt-0.5">
                {transferTarget.name} ({transferTarget.id}) — Hiện tại: {transferTarget.group}
              </p>
            </div>
            <div>
              <label
                htmlFor="tr-date"
                className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
              >
                Ngày chuyển <span className="text-error">*</span>
              </label>
              <input
                type="date"
                id="tr-date"
                value={trDate}
                onChange={(e) => setTrDate(e.target.value)}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              />
            </div>
            <div>
              <label
                htmlFor="tr-dest"
                className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
              >
                Đơn vị tiếp nhận <span className="text-error">*</span>
              </label>
              <select
                id="tr-dest"
                value={trDest}
                onChange={(e) => setTrDest(e.target.value)}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              >
                {orgUnits.filter((o) => o !== transferTarget.group).map((o) => (
                  <option key={o} value={o}>
                    Điều chuyển nội bộ sang: {o}
                  </option>
                ))}
                <option value="__EXTERNAL__">Chuyển công tác ra ngoài hệ thống</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="tr-reason"
                className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
              >
                Lý do chuyển công tác <span className="text-error">*</span>
              </label>
              <textarea
                id="tr-reason"
                rows={2}
                value={trReason}
                onChange={(e) => setTrReason(e.target.value)}
                placeholder="Nhập lý do điều chuyển..."
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] p-2.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              />
            </div>
          </div>
        )}
      </Modal>

      {/* Archive ("Ngừng quản lý") Modal */}
      <Modal
        open={archiveTarget !== null}
        onClose={() => setArchiveTarget(null)}
        title="Xác nhận ngừng quản lý?"
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setArchiveTarget(null)}
              className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-medium hover:bg-surface-container-low transition-colors"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleConfirmArchive}
              className="px-4 py-2 rounded-lg bg-error text-on-error font-label text-[13px] font-medium hover:opacity-95 shadow-xs transition-all"
            >
              Xác nhận ngừng quản lý
            </button>
          </>
        }
      >
        {archiveTarget && (
          <p className="font-body text-[14px] leading-relaxed text-on-surface-variant">
            Hồ sơ của {archiveTarget.name} ({archiveTarget.id}) sẽ chuyển sang trạng thái
            &quot;Ngừng quản lý&quot; và không hiển thị trong danh sách chấm điểm kỳ tới. Dữ
            liệu lịch sử vẫn được giữ nguyên.
          </p>
        )}
      </Modal>
    </Layout>
  );
}
