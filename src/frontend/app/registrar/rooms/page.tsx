"use client";

import { useEffect, useState, Fragment } from "react";
import { useRouter } from "next/navigation";
import { Dialog, Transition } from "@headlessui/react";
import RoleGuard from "@/app/components/RoleGuard";
import { apiFetch } from "@/app/lib/api";
import {
  ArrowLeftIcon,
  CheckIcon,
  PlusIcon,
  TrashIcon,
  XMarkIcon,
  WrenchScrewdriverIcon,
} from "@heroicons/react/24/outline";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

// Types for our data
type Room = {
  room_id: number;
  name: string;
  building: string;
  capacity: number;
  isMaintenance: boolean;
};

type MaintenanceWindow = {
  id: string;
  roomId: number;
  start: string;
  end: string;
  note: string | null;
};

// Helper to format ISO strings to a readable format
const formatDateTime = (iso: string) => new Date(iso).toLocaleString();
// Helper to format ISO strings for datetime-local input
const toDateTimeLocal = (iso: string) => {
  if (!iso) return "";
  const date = new Date(iso);
  // Adjust for local timezone
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};

export default function RoomMaintenancePage() {
  const router = useRouter();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");

  // State for inline capacity editing
  const [editingCapacity, setEditingCapacity] = useState<{
    [key: number]: string;
  }>({});

  // State for the maintenance modal
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [windows, setWindows] = useState<MaintenanceWindow[]>([]);
  const [modalLoading, setModalLoading] = useState(false);
  const [newWindow, setNewWindow] = useState({ start: "", end: "", note: "" });

  // --- Data Fetching ---
  const loadRooms = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch(`${API}/registrar/rooms`);
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setRooms(data.data || []);
      // Initialize capacity edit state
      const capState: { [key: number]: string } = {};
      (data.data || []).forEach((room: Room) => {
        capState[room.room_id] = String(room.capacity);
      });
      setEditingCapacity(capState);
    } catch (err: any) {
      setError(err.message || "Failed to load rooms");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRooms();
  }, []);

  // --- Room Update Handlers ---
  const handleToggleMaintenance = async (room: Room) => {
    try {
      const res = await apiFetch(`${API}/registrar/rooms/${room.room_id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isMaintenance: !room.isMaintenance }),
      });
      if (!res.ok) throw new Error(await res.text());
      // Refresh list
      await loadRooms();
    } catch (err: any) {
      alert(`Failed to update room: ${err.message}`);
    }
  };

  const handleSaveCapacity = async (room: Room) => {
    const newCapacity = parseInt(editingCapacity[room.room_id], 10);
    if (isNaN(newCapacity) || newCapacity <= 0) {
      alert("Please enter a valid, positive number for capacity.");
      return;
    }
    try {
      const res = await apiFetch(`${API}/registrar/rooms/${room.room_id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ capacity: newCapacity }),
      });
      if (!res.ok) throw new Error(await res.text());
      await loadRooms();
    } catch (err: any) {
      alert(`Failed to save capacity: ${err.message}`);
    }
  };

  // --- Modal and Maintenance Window Handlers ---
  const openModal = async (room: Room) => {
    setSelectedRoom(room);
    setModalLoading(true);
    try {
      const res = await apiFetch(
        `${API}/registrar/rooms/${room.room_id}/maintenance`,
      );
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setWindows(data.data || []);
    } catch (err: any) {
      setError(`Failed to load maintenance windows: ${err.message}`);
    } finally {
      setModalLoading(false);
    }
  };

  const closeModal = () => {
    setSelectedRoom(null);
    setWindows([]);
    setNewWindow({ start: "", end: "", note: "" });
  };

  const handleCreateWindow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoom || !newWindow.start || !newWindow.end) {
      alert("Start and End times are required.");
      return;
    }
    try {
      const payload = {
        start: new Date(newWindow.start).toISOString(),
        end: new Date(newWindow.end).toISOString(),
        note: newWindow.note || undefined,
      };
      const res = await apiFetch(
        `${API}/registrar/rooms/${selectedRoom.room_id}/maintenance`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      if (!res.ok) throw new Error(await res.text());
      // Refresh list and clear form
      openModal(selectedRoom); // Re-fetches windows
      setNewWindow({ start: "", end: "", note: "" });
    } catch (err: any) {
      alert(`Failed to create window: ${err.message}`);
    }
  };

  const handleDeleteWindow = async (windowId: string) => {
    if (!confirm("Are you sure you want to delete this maintenance window?"))
      return;
    try {
      const res = await apiFetch(`${API}/registrar/maintenance/${windowId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error(await res.text());
      // Refresh list
      if (selectedRoom) {
        openModal(selectedRoom); // Re-fetches windows
      }
    } catch (err: any) {
      alert(`Failed to delete window: ${err.message}`);
    }
  };

  return (
    <RoleGuard allowedRoles={["REGISTRAR", "STAFF"]}>
      <main className="p-6 max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Room Maintenance
            </h1>
            <p className="text-gray-600">
              Update capacity and manage maintenance schedules.
            </p>
          </div>
          <button
            onClick={() => router.push("/registrar/dashboard")}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-2"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            Back to Dashboard
          </button>
        </div>

        {error && <div className="mb-4 text-red-600">Error: {error}</div>}

        {/* Rooms Table */}
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          {loading && (
            <div className="p-12 text-center text-gray-500">
              Loading rooms...
            </div>
          )}
          {!loading && (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Room
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Capacity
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
                  {rooms.map((room) => (
                    <tr key={room.room_id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {room.name}
                        </div>
                        <div className="text-sm text-gray-500">
                          {room.building}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            value={editingCapacity[room.room_id] || ""}
                            onChange={(e) =>
                              setEditingCapacity((prev) => ({
                                ...prev,
                                [room.room_id]: e.target.value,
                              }))
                            }
                            className="w-20 rounded-md border-gray-300 shadow-sm text-sm"
                          />
                          <button
                            onClick={() => handleSaveCapacity(room)}
                            disabled={
                              String(room.capacity) ===
                              editingCapacity[room.room_id]
                            }
                            className="p-1 text-blue-600 rounded-full hover:bg-blue-100 disabled:text-gray-300"
                          >
                            <CheckIcon className="w-5 h-5" />
                          </button>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => handleToggleMaintenance(room)}
                          className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            room.isMaintenance
                              ? "bg-yellow-100 text-yellow-800"
                              : "bg-green-100 text-green-800"
                          }`}
                        >
                          {room.isMaintenance ? "Maintenance" : "Available"}
                        </button>
                      </td>
                      <td className="px-6 py-4 text-sm font-medium">
                        <button
                          onClick={() => openModal(room)}
                          className="text-blue-600 hover:text-blue-900 flex items-center gap-1"
                        >
                          <WrenchScrewdriverIcon className="w-4 h-4" />
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Maintenance Modal */}
      <Transition appear show={!!selectedRoom} as={Fragment}>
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
                <Dialog.Panel className="w-full max-w-2xl transform overflow-hidden rounded-2xl bg-white p-6 text-left align-middle shadow-xl transition-all">
                  <Dialog.Title
                    as="h3"
                    className="text-lg font-medium leading-6 text-gray-900"
                  >
                    Manage Maintenance for: {selectedRoom?.name}
                  </Dialog.Title>
                  <button
                    onClick={closeModal}
                    className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
                  >
                    <XMarkIcon className="w-6 h-6" />
                  </button>

                  {/* Add New Window Form */}
                  <form
                    onSubmit={handleCreateWindow}
                    className="mt-4 p-4 border rounded-lg bg-gray-50"
                  >
                    <h4 className="font-semibold mb-2">Add New Window</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input
                        type="datetime-local"
                        value={newWindow.start}
                        onChange={(e) =>
                          setNewWindow((p) => ({ ...p, start: e.target.value }))
                        }
                        className="w-full rounded-md border-gray-300 shadow-sm text-sm"
                        required
                      />
                      <input
                        type="datetime-local"
                        value={newWindow.end}
                        onChange={(e) =>
                          setNewWindow((p) => ({ ...p, end: e.target.value }))
                        }
                        className="w-full rounded-md border-gray-300 shadow-sm text-sm"
                        required
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Note (optional)"
                      value={newWindow.note}
                      onChange={(e) =>
                        setNewWindow((p) => ({ ...p, note: e.target.value }))
                      }
                      className="mt-2 w-full rounded-md border-gray-300 shadow-sm text-sm"
                    />
                    <button
                      type="submit"
                      className="mt-3 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 flex items-center gap-2"
                    >
                      <PlusIcon className="w-4 h-4" />
                      Add Window
                    </button>
                  </form>

                  {/* Existing Windows List */}
                  <div className="mt-4">
                    <h4 className="font-semibold mb-2">Scheduled Windows</h4>
                    {modalLoading && (
                      <div className="text-gray-500">Loading...</div>
                    )}
                    {!modalLoading && windows.length === 0 && (
                      <div className="text-gray-500 text-sm">
                        No maintenance windows scheduled.
                      </div>
                    )}
                    <ul className="space-y-2 max-h-60 overflow-y-auto">
                      {windows.map((win) => (
                        <li
                          key={win.id}
                          className="flex items-center justify-between p-3 bg-white border rounded-lg"
                        >
                          <div>
                            <p className="text-sm font-medium text-gray-900">
                              {formatDateTime(win.start)} to{" "}
                              {formatDateTime(win.end)}
                            </p>
                            <p className="text-sm text-gray-500">{win.note}</p>
                          </div>
                          <button
                            onClick={() => handleDeleteWindow(win.id)}
                            className="p-1 text-red-500 rounded-full hover:bg-red-100"
                          >
                            <TrashIcon className="w-5 h-5" />
                          </button>
                        </li>
                      ))}
                    </ul>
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
