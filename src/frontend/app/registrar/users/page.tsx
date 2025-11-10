"use client";

import { useEffect, useState, Fragment } from "react";
import { useRouter } from "next/navigation";
import { Dialog, Transition } from "@headlessui/react";
import RoleGuard from "@/app/components/RoleGuard";
import { apiFetch } from "@/app/lib/api";
import {
  ArrowLeftIcon,
  ShieldExclamationIcon,
  UserCircleIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

type User = {
  id: string;
  username: string;
  email: string;
  role: string;
  blocked: boolean;
};

export default function ManageUsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");

  // State for block modal
  const [userToBlock, setUserToBlock] = useState<User | null>(null);
  const [blockReason, setBlockReason] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch(`${API}/registrar/users`);
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setUsers(data.data || []);
    } catch (err: any) {
      setError(err.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleBlockUser = async () => {
    if (!userToBlock) return;
    if (!blockReason) {
      alert("A reason is required to block a user (for the audit log).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch(
        `${API}/registrar/users/${userToBlock.id}/block`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason: blockReason }),
        },
      );
      if (!res.ok) throw new Error(await res.text());
      // Success
      closeModal();
      await loadUsers(); // Refresh the list
    } catch (err: any) {
      alert(`Failed to block user: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const closeModal = () => {
    setUserToBlock(null);
    setBlockReason("");
  };

  return (
    <RoleGuard allowedRoles={["REGISTRAR", "STAFF"]}>
      <main className="p-6 max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Manage Users
            </h1>
            <p className="text-gray-600">Inspect and block user accounts.</p>
          </div>
          <button
            onClick={() => router.push("/registrar/dashboard")}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
          >
            <ArrowLeftIcon className="w-4 h-4" />
          </button>
        </div>

        {error && <div className="mb-4 text-red-600">Error: {error}</div>}

        {/* Users Table */}
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          {loading && (
            <div className="p-12 text-center text-gray-500">
              Loading users...
            </div>
          )}
          {!loading && (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      User
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Role
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-gray-900">
                          {user.username}
                        </div>
                        <div className="text-sm text-gray-500">
                          {user.email}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-gray-700">
                          {user.role}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-2 py-1 inline-flex text-xs font-semibold rounded-full ${
                            user.blocked
                              ? "bg-red-100 text-red-800"
                              : "bg-green-100 text-green-800"
                          }`}
                        >
                          {user.blocked ? "Blocked" : "Active"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm font-medium">
                        {!user.blocked && (
                          <button
                            onClick={() => setUserToBlock(user)}
                            className="text-red-600 hover:text-red-900 flex items-center gap-1"
                          >
                            <ShieldExclamationIcon className="w-4 h-4" />
                            Block
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {users.length === 0 && (
                <p className="p-6 text-center text-gray-500">No users found.</p>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Block User Modal */}
      <Transition appear show={!!userToBlock} as={Fragment}>
        <Dialog as="div" className="relative z-10" onClose={closeModal}>
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-200"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black bg-opacity-25" />
          </Transition.Child>
          <div className="fixed inset-0 overflow-y-auto">
            <div className="flex min-h-full items-center justify-center p-4 text-center">
              <Transition.Child
                as={Fragment}
                enter="ease-out duration-300"
                enterFrom="opacity-0 scale-95"
                enterTo="opacity-100 scale-100"
                leave="ease-in duration-200"
                leaveFrom="opacity-100 scale-100"
                leaveTo="opacity-0 scale-95"
              >
                <Dialog.Panel className="w-full max-w-md transform overflow-hidden rounded-2xl bg-white p-6 text-left align-middle shadow-xl transition-all">
                  <Dialog.Title
                    as="h3"
                    className="text-lg font-medium leading-6 text-gray-900"
                  >
                    Block User
                  </Dialog.Title>
                  <button
                    onClick={closeModal}
                    className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
                  >
                    <XMarkIcon className="w-6 h-6" />
                  </button>
                  <div className="mt-4">
                    <p className="text-sm text-gray-600">
                      Are you sure you want to block this user? This action is
                      permanent and will be audited.
                    </p>
                    <div className="mt-3 font-medium">
                      {userToBlock?.username} ({userToBlock?.email})
                    </div>
                    <div className="mt-4">
                      <label
                        htmlFor="reason"
                        className="block text-sm font-medium text-gray-700"
                      >
                        Reason (Required for Audit Log)
                      </label>
                      <input
                        type="text"
                        id="reason"
                        value={blockReason}
                        onChange={(e) => setBlockReason(e.target.value)}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                      />
                    </div>
                  </div>
                  <div className="mt-6 flex justify-end gap-3">
                    <button
                      type="button"
                      className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                      onClick={closeModal}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:bg-gray-400"
                      onClick={handleBlockUser}
                      disabled={submitting || !blockReason}
                    >
                      {submitting ? "Blocking..." : "Block User"}
                    </button>
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </Dialog>
      </Transition>
    </RoleGuard>
  );
}
