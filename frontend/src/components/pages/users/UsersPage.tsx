"use client";

import React, { useMemo, useState } from "react";
import { useApp } from "@/context/AppContext";
import { formatShortDate } from "@/lib/analytics";
import {
  isValidEmail,
  validateMinLength,
  validateRequired,
} from "@/lib/validation";
import { Role, SafeUser } from "@/types";
import {
  AlertBanner,
  Button,
  Card,
  EmptyState,
  FormField,
  inputClassName,
  Modal,
  Pagination,
  RoleBadge,
} from "@/components/ui/Primitives";
import {
  EditIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from "@/components/ui/Icons";

const PAGE_SIZE = 6;

export default function UsersPage() {
  const { currentUser, users, createUser, updateUser, deleteUser } = useApp();

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | Role>("all");
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<SafeUser | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SafeUser | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [title, setTitle] = useState("");
  const [role, setRole] = useState<Role>("developer");
  const [password, setPassword] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [banner, setBanner] = useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchesRole = roleFilter === "all" || u.role === roleFilter;
      const matchesQuery =
        !query ||
        u.name.toLowerCase().includes(query) ||
        u.email.toLowerCase().includes(query) ||
        u.title.toLowerCase().includes(query);
      return matchesRole && matchesQuery;
    });
  }, [users, search, roleFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedUsers = filteredUsers.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const openCreateModal = () => {
    setEditingUser(null);
    setName("");
    setEmail("");
    setTitle("");
    setRole("developer");
    setPassword("");
    setIsActive(true);
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (user: SafeUser) => {
    setEditingUser(user);
    setName(user.name);
    setEmail(user.email);
    setTitle(user.title);
    setRole(user.role);
    setPassword("");
    setIsActive(user.isActive);
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string | null> = {
      name: validateRequired(name, "Full name"),
      email:
        validateRequired(email, "Email") ??
        (!isValidEmail(email) ? "Enter a valid email." : null),
      title: validateRequired(title, "Job title"),
      password: editingUser
        ? password
          ? validateMinLength(password, 8, "Password")
          : null
        : validateRequired(password, "Password") ??
          validateMinLength(password, 8, "Password"),
    };

    if (Object.values(nextErrors).some(Boolean)) {
      setErrors(nextErrors);
      return;
    }

    const res = editingUser
      ? await updateUser(editingUser.id, {
          name,
          email,
          title,
          role,
          isActive,
          ...(password ? { password } : {}),
        })
      : await createUser({
          name,
          email,
          title,
          role,
          password,
          isActive,
        });

    if (!res.ok) {
      setErrors({ form: res.error ?? "Failed to save user." });
      return;
    }

    setModalOpen(false);
    setBanner({
      variant: "success",
      message: editingUser
        ? `Updated ${name}'s account.`
        : `Registered new user ${name}.`,
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const res = await deleteUser(deleteTarget.id);
    if (!res.ok) {
      setBanner({
        variant: "error",
        message: res.error ?? "Unable to delete user.",
      });
    } else {
      setBanner({
        variant: "success",
        message: `Removed user ${deleteTarget.name}.`,
      });
    }
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            User Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Register team members, assign roles, and manage account status.
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <PlusIcon className="w-4 h-4" />
          Register User
        </Button>
      </div>

      {banner && (
        <AlertBanner
          variant={banner.variant}
          message={banner.message}
          onDismiss={() => setBanner(null)}
        />
      )}

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 w-4 h-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by name, email, or title..."
              className={`${inputClassName} pl-9`}
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as "all" | Role);
              setPage(1);
            }}
            className={`${inputClassName} sm:w-48`}
            aria-label="Filter by role"
          >
            <option value="all">All Roles</option>
            <option value="admin">Administrator</option>
            <option value="project_manager">Project Manager</option>
            <option value="developer">Developer</option>
          </select>
        </div>

        {paginatedUsers.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No matching users"
              description="Try clearing your search or role filter, or register a new user."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">User</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Joined</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">{user.name}</p>
                      <p className="text-xs text-slate-500">
                        {user.email} • {user.title}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <RoleBadge role={user.role} />
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          user.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {user.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      {formatShortDate(user.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditModal(user)}
                          aria-label={`Edit ${user.name}`}
                        >
                          <EditIcon className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={user.id === currentUser?.id}
                          onClick={() => setDeleteTarget(user)}
                          aria-label={`Delete ${user.name}`}
                        >
                          <TrashIcon className="w-4 h-4 text-rose-600" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={filteredUsers.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </Card>

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingUser ? "Edit User" : "Register New User"}
        description={
          editingUser
            ? "Update role permissions, profile details, or active status."
            : "Create a new team member account with role access."
        }
      >
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          {errors.form && (
            <AlertBanner variant="error" message={errors.form} />
          )}

          <FormField label="Full name" error={errors.name} required>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClassName}
              placeholder="Alex Rivera"
            />
          </FormField>

          <FormField label="Email address" error={errors.email} required>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClassName}
              placeholder="alex@appzeon.dev"
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Role" required>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as Role)}
                className={inputClassName}
              >
                <option value="developer">Developer</option>
                <option value="project_manager">Project Manager</option>
                <option value="admin">Administrator</option>
              </select>
            </FormField>

            <FormField label="Job title" error={errors.title} required>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={inputClassName}
                placeholder="Backend Engineer"
              />
            </FormField>
          </div>

          <FormField
            label={editingUser ? "New password (optional)" : "Initial password"}
            error={errors.password}
            required={!editingUser}
          >
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClassName}
              placeholder="Minimum 8 characters"
            />
          </FormField>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            Account is active and allowed to sign in
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">
              {editingUser ? "Save Changes" : "Create User"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete User Account"
        description="This action permanently removes the user from the workspace."
        maxWidth="max-w-md"
      >
        <p className="text-sm text-slate-600">
          Are you sure you want to remove{" "}
          <span className="font-semibold text-slate-900">
            {deleteTarget?.name}
          </span>
          ?
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleConfirmDelete}>
            Delete User
          </Button>
        </div>
      </Modal>
    </div>
  );
}
