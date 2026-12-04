import React, { useMemo, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Lock, Pencil, UserPlus, XCircle } from 'lucide-react';
import { Layout } from '../components/Layout';
import { Modal } from '../components/Modal';
import { Pagination } from '../components/Pagination';
import { useAppData } from '../context/AppDataContext';
import type { SystemUser } from '../types/emulation';

export function UsersPage() {
  const { isAdmin, users, orgUnits, addUser, updateUser, toggleUserActive, showToast } =
    useAppData();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 5;
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);

  const [username, setUsername] = useState('');
  const [fullname, setFullname] = useState('');
  const [role, setRole] = useState<'Người chấm' | 'Quản lý hệ thống'>('Người chấm');
  const [scope, setScope] = useState(() => orgUnits[0] ?? 'Ban Tham mưu');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const scopeOptions = useMemo(() => {
    const base = [...orgUnits, 'Toàn hệ thống'];
    if (scope && !base.includes(scope)) {
      return [scope, ...base];
    }
    return base;
  }, [orgUnits, scope]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return users.filter(
      (u) =>
        (!q || u.username.toLowerCase().includes(q) || u.name.toLowerCase().includes(q)) &&
        (roleFilter === 'all' || u.role === roleFilter),
    );
  }, [users, search, roleFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageSlice = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const closeModal = () => {
    setModalOpen(false);
    setEditingUserId(null);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
  };

  const openAddModal = () => {
    if (!isAdmin) {
      showToast('Chỉ Admin (Quản lý hệ thống) mới có quyền tạo tài khoản.', 'error');
      return;
    }
    setEditingUserId(null);
    setUsername('');
    setFullname('');
    setRole('Người chấm');
    setScope(orgUnits[0] ?? 'Ban Tham mưu');
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setModalOpen(true);
  };

  const openEditModal = (user: SystemUser) => {
    if (!isAdmin) {
      showToast('Chỉ Admin (Quản lý hệ thống) mới có quyền chỉnh sửa tài khoản.', 'error');
      return;
    }
    setEditingUserId(user.id);
    setUsername(user.username);
    setFullname(user.name);
    setRole(user.role);
    setScope(user.scope);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setModalOpen(true);
  };

  const handleSaveUser = () => {
    if (!isAdmin) {
      showToast('Chỉ Admin (Quản lý hệ thống) mới có quyền thực hiện thao tác này.', 'error');
      return;
    }
    if (!username.trim() || !fullname.trim()) {
      showToast('Vui lòng nhập tên đăng nhập và họ tên.', 'error');
      return;
    }

    if (editingUserId) {
      if (password || confirmPassword) {
        if (password.length < 6) {
          showToast('Mật khẩu mới phải có ít nhất 6 ký tự.', 'error');
          return;
        }
        if (password !== confirmPassword) {
          showToast('Mật khẩu xác nhận không khớp.', 'error');
          return;
        }
      }

      const res = updateUser(editingUserId, {
        username: username.trim(),
        name: fullname.trim(),
        role,
        scope: scope.trim() || 'Ban Tham mưu',
        ...(password ? { password } : {}),
      });
      if (!res.ok) {
        showToast(res.error || 'Không thể cập nhật tài khoản.', 'error');
        return;
      }
      showToast(`Đã cập nhật tài khoản ${username.trim()}.`);
      closeModal();
      return;
    }

    if (!password) {
      showToast('Vui lòng nhập mật khẩu cho tài khoản mới.', 'error');
      return;
    }
    if (password.length < 6) {
      showToast('Mật khẩu phải có ít nhất 6 ký tự.', 'error');
      return;
    }
    if (password !== confirmPassword) {
      showToast('Mật khẩu xác nhận không khớp.', 'error');
      return;
    }

    const res = addUser({
      username: username.trim(),
      name: fullname.trim(),
      role,
      scope: scope.trim() || 'Ban Tham mưu',
      active: true,
      password,
    });
    if (!res.ok) {
      showToast(res.error || 'Không thể tạo tài khoản.', 'error');
      return;
    }
    showToast(`Đã tạo tài khoản ${username.trim()}.`);
    setUsername('');
    setFullname('');
    setPassword('');
    setConfirmPassword('');
    closeModal();
  };

  return (
    <Layout title="Quản lý tài khoản & phân quyền" subtitle={`${users.length} tài khoản`}>
      {!isAdmin && (
        <section
          role="status"
          className="bg-surface-container-low/70 border border-outline-variant rounded-xl px-4 py-3 flex items-center gap-2.5 text-on-surface-variant"
        >
          <Lock className="w-4 h-4 shrink-0 text-primary" />
          <p className="font-body text-[13px]">
            Chế độ chỉ xem: Chỉ tài khoản <span className="font-semibold text-on-surface">Admin (Quản lý hệ thống)</span> mới có quyền thêm, sửa hoặc khóa tài khoản.
          </p>
        </section>
      )}

      {/* Toolbar */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3.5">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 flex-1 min-w-0">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm tên đăng nhập hoặc họ tên..."
            className="w-full sm:w-64 rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
          <select
            aria-label="Lọc vai trò"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="w-full sm:w-auto rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          >
            <option value="all">Tất cả vai trò</option>
            <option value="Người chấm">Người chấm</option>
            <option value="Quản lý hệ thống">Quản lý hệ thống</option>
          </select>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openAddModal}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13.5px] font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>Tạo tài khoản mới</span>
          </button>
        )}
      </section>

      {/* Users Table */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left border-collapse">
            <thead className="bg-surface-container-low/50 border-b border-outline-variant">
              <tr>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Tên đăng nhập
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Họ và tên
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Vai trò
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Đơn vị / Phạm vi phụ trách
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Trạng thái
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant text-right">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {pageSlice.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-12 text-center font-body text-[14px] text-on-surface-variant"
                  >
                    Không tìm thấy tài khoản phù hợp.
                  </td>
                </tr>
              ) : (
                pageSlice.map((u) => (
                <tr key={u.id} className="hover:bg-surface-container-low/50 transition-colors">
                  <td className="px-4 py-3.5 font-mono text-[13px] text-on-surface whitespace-nowrap">
                    {u.username}
                  </td>
                  <td className="px-4 py-3.5 font-body text-[13.5px] text-on-surface font-medium whitespace-nowrap">
                    {u.name}
                  </td>
                  <td className="px-4 py-3.5 font-body text-[13px] text-on-surface-variant whitespace-nowrap">
                    {u.role}
                  </td>
                  <td className="px-4 py-3.5 font-body text-[13px] text-on-surface-variant">
                    {u.scope}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 font-label text-[12.5px] font-medium ${
                        u.active ? 'text-success' : 'text-on-surface-variant'
                      }`}
                    >
                      {u.active ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{u.active ? 'Hoạt động' : 'Đã khóa'}</span>
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    {isAdmin ? (
                      <div className="inline-flex items-center justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          className="inline-flex items-center gap-1 font-label text-[12.5px] font-medium text-primary hover:underline whitespace-nowrap"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Sửa</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            toggleUserActive(u.id);
                            showToast(
                              `Đã ${!u.active ? 'kích hoạt' : 'vô hiệu hóa'} tài khoản ${u.username}.`,
                            );
                          }}
                          className={`font-label text-[12.5px] font-medium hover:underline ${
                            u.active ? 'text-error' : 'text-primary'
                          }`}
                        >
                          {u.active ? 'Vô hiệu hóa' : 'Kích hoạt'}
                        </button>
                      </div>
                    ) : (
                      <span className="font-label text-[12.5px] text-on-surface-variant">
                        Chỉ xem
                      </span>
                    )}
                  </td>
                </tr>
                ))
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
          itemLabel="tài khoản"
        />
      </section>

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editingUserId ? 'Chỉnh sửa thông tin tài khoản' : 'Tạo tài khoản mới'}
        subtitle={
          editingUserId
            ? 'Cập nhật tên đăng nhập, họ tên, vai trò và phạm vi đơn vị quản lý'
            : 'Phân quyền vai trò và phạm vi đơn vị quản lý'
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
              onClick={handleSaveUser}
              className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13.5px] font-semibold hover:opacity-90 transition-opacity"
            >
              {editingUserId ? 'Cập nhật tài khoản' : 'Lưu tài khoản'}
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="u-username"
                className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
              >
                Tên đăng nhập
              </label>
              <input
                type="text"
                id="u-username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="vd: hoang.huy"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-mono text-[13px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="u-fullname"
                className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
              >
                Họ và tên
              </label>
              <input
                type="text"
                id="u-fullname"
                value={fullname}
                onChange={(e) => setFullname(e.target.value)}
                placeholder="vd: Hoàng Gia Huy"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="u-role"
                className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
              >
                Vai trò
              </label>
              <select
                id="u-role"
                value={role}
                onChange={(e) =>
                  setRole(e.target.value as 'Người chấm' | 'Quản lý hệ thống')
                }
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              >
                <option value="Người chấm">Người chấm</option>
                <option value="Quản lý hệ thống">Quản lý hệ thống</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="u-scope"
                className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
              >
                Đơn vị / Phạm vi phụ trách
              </label>
              <select
                id="u-scope"
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              >
                {scopeOptions.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="u-password"
                className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
              >
                {editingUserId ? 'Mật khẩu mới (tùy chọn)' : 'Mật khẩu'}
                {!editingUserId && <span className="text-error"> *</span>}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="u-password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={editingUserId ? 'Để trống nếu giữ nguyên...' : 'Tối thiểu 6 ký tự...'}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2 pl-3 pr-9 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-on-surface-variant hover:text-on-surface"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="u-confirm-password"
                className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
              >
                {editingUserId ? 'Xác nhận mật khẩu mới' : 'Xác nhận mật khẩu'}
                {!editingUserId && <span className="text-error"> *</span>}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="u-confirm-password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={editingUserId ? 'Nhập lại mật khẩu mới...' : 'Nhập lại mật khẩu...'}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2 pl-3 pr-9 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-on-surface-variant hover:text-on-surface"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </Layout>
  );
}
