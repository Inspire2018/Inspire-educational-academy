import React, { useState } from 'react';
import { getTimeSlots, saveTimeSlots, TimeSlot } from '../../../config/timeSlots';
import { Clock, Plus, Trash2, Edit, Save, RotateCcw, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

export const TimeSlotsPage = () => {
  const [slots, setSlots] = useState<TimeSlot[]>(getTimeSlots());
  const [newSlot, setNewSlot] = useState({ label: '', startTime: '', endTime: '' });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ label: '', startTime: '', endTime: '' });

  const formatTime12h = (time24: string) => {
    if (!time24) return '';
    const [h, m] = time24.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${h12 < 10 ? '0' + h12 : h12}:${m < 10 ? '0' + m : m} ${period}`;
  };

  const handleAddSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSlot.startTime || !newSlot.endTime) {
      toast.error('Start time and End time are required');
      return;
    }

    const start12 = formatTime12h(newSlot.startTime);
    const end12 = formatTime12h(newSlot.endTime);
    const label = newSlot.label.trim() || `Slot ${slots.length + 1} (${start12} - ${end12})`;

    const slotToAdd: TimeSlot = {
      id: `SLOT_${Date.now()}`,
      label,
      startTime: newSlot.startTime,
      endTime: newSlot.endTime,
    };

    const updated = [...slots, slotToAdd];
    setSlots(updated);
    saveTimeSlots(updated);
    toast.success('Time slot added successfully');
    setNewSlot({ label: '', startTime: '', endTime: '' });
  };

  const handleDeleteSlot = (id: string) => {
    const updated = slots.filter((s) => s.id !== id);
    setSlots(updated);
    saveTimeSlots(updated);
    toast.success('Time slot removed');
  };

  const startEdit = (slot: TimeSlot) => {
    setEditingId(slot.id);
    setEditForm({ label: slot.label, startTime: slot.startTime, endTime: slot.endTime });
  };

  const handleSaveEdit = (id: string) => {
    const updated = slots.map((s) => {
      if (s.id === id) {
        const start12 = formatTime12h(editForm.startTime);
        const end12 = formatTime12h(editForm.endTime);
        const label = editForm.label.trim() || `Slot (${start12} - ${end12})`;
        return { ...s, label, startTime: editForm.startTime, endTime: editForm.endTime };
      }
      return s;
    });

    setSlots(updated);
    saveTimeSlots(updated);
    setEditingId(null);
    toast.success('Time slot updated');
  };

  const handleResetDefaults = () => {
    localStorage.removeItem('INSPIRE_CUSTOM_TIME_SLOTS');
    const defaults = getTimeSlots();
    setSlots(defaults);
    toast.success('Reset to default institute time slots');
  };

  const calculateDuration = (start: string, end: string) => {
    if (!start || !end) return '';
    const [sH, sM] = start.split(':').map(Number);
    const [eH, eM] = end.split(':').map(Number);
    const diffM = (eH * 60 + eM) - (sH * 60 + sM);
    if (diffM <= 0) return 'Invalid';
    const hrs = Math.floor(diffM / 60);
    const mins = diffM % 60;
    return hrs > 0 ? `${hrs}h ${mins > 0 ? mins + 'm' : ''}` : `${mins} mins`;
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Time Slot <span className="gradient-text">Management</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Define custom timing slots for class scheduling, timetables, and teacher rosters.
          </p>
        </div>

        <button
          onClick={handleResetDefaults}
          className="flex items-center px-4 py-2 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors text-xs font-semibold shadow-sm shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5 mr-2 text-slate-400" /> Reset to Defaults
        </button>
      </div>

      {/* Add Time Slot Form */}
      <div className="card p-6 border border-slate-100 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-2 mb-6">
          <div className="p-2 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 rounded-lg">
            <Clock className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Add New Flexible Time Slot</h2>
        </div>

        <form onSubmit={handleAddSlot} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Slot Custom Name (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Morning Lecture 1"
              value={newSlot.label}
              onChange={(e) => setNewSlot({ ...newSlot, label: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Start Time *
            </label>
            <input
              type="time"
              required
              value={newSlot.startTime}
              onChange={(e) => setNewSlot({ ...newSlot, startTime: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              End Time *
            </label>
            <input
              type="time"
              required
              value={newSlot.endTime}
              onChange={(e) => setNewSlot({ ...newSlot, endTime: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <button
              type="submit"
              className="w-full py-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark font-semibold text-sm transition-colors shadow-soft flex items-center justify-center"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              <Plus className="w-4 h-4 mr-2" /> Add Time Slot
            </button>
          </div>
        </form>
      </div>

      {/* Active Time Slots Section */}
      <div className="card overflow-hidden border border-slate-100 dark:border-slate-800 shadow-sm">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Active Institute Schedule Slots</h2>
          <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full">
            {slots.length} Defined
          </span>
        </div>

        {slots.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <Clock className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-medium">No time slots defined. Click above to add your first slot.</p>
          </div>
        ) : (
          <div>
            {/* Mobile Card Box Layout (block md:hidden) */}
            <div className="block md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {slots.map((slot) => {
                const isEditing = editingId === slot.id;
                return (
                  <div key={slot.id} className="p-4 space-y-3 bg-white dark:bg-slate-800">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-indigo-600 shrink-0" />
                        {isEditing ? (
                          <input
                            type="text"
                            value={editForm.label}
                            onChange={(e) => setEditForm({ ...editForm, label: e.target.value })}
                            className="input-field py-1 text-xs"
                          />
                        ) : (
                          <p className="font-bold text-slate-900 dark:text-white">{slot.label}</p>
                        )}
                      </div>

                      {isEditing ? (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleSaveEdit(slot.id)}
                            className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-xs font-medium"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="px-2.5 py-1 bg-slate-200 text-slate-700 rounded-lg text-xs font-medium"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => startEdit(slot)}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 transition-colors"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteSlot(slot.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex justify-between items-center text-xs pt-1 border-t border-slate-100 dark:border-slate-700">
                      {isEditing ? (
                        <div className="flex gap-2 w-full">
                          <input
                            type="time"
                            value={editForm.startTime}
                            onChange={(e) => setEditForm({ ...editForm, startTime: e.target.value })}
                            className="input-field py-1 text-xs"
                          />
                          <input
                            type="time"
                            value={editForm.endTime}
                            onChange={(e) => setEditForm({ ...editForm, endTime: e.target.value })}
                            className="input-field py-1 text-xs"
                          />
                        </div>
                      ) : (
                        <>
                          <span className="font-mono text-slate-700 dark:text-slate-300 font-semibold">
                            ⏰ {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">
                            {calculateDuration(slot.startTime, slot.endTime)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View (hidden md:block) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                    <th className="px-6 py-3.5">Slot Label</th>
                    <th className="px-6 py-3.5">Start Time</th>
                    <th className="px-6 py-3.5">End Time</th>
                    <th className="px-6 py-3.5">Duration</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {slots.map((slot) => {
                    const isEditing = editingId === slot.id;

                    return (
                      <tr key={slot.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editForm.label}
                              onChange={(e) => setEditForm({ ...editForm, label: e.target.value })}
                              className="input-field py-1 text-xs"
                            />
                          ) : (
                            <div className="flex items-center gap-2">
                              <Clock className="w-4 h-4 text-indigo-600" />
                              {slot.label}
                            </div>
                          )}
                        </td>

                        <td className="px-6 py-4 font-mono text-slate-700 dark:text-slate-300">
                          {isEditing ? (
                            <input
                              type="time"
                              value={editForm.startTime}
                              onChange={(e) => setEditForm({ ...editForm, startTime: e.target.value })}
                              className="input-field py-1 text-xs"
                            />
                          ) : (
                            formatTime12h(slot.startTime)
                          )}
                        </td>

                        <td className="px-6 py-4 font-mono text-slate-700 dark:text-slate-300">
                          {isEditing ? (
                            <input
                              type="time"
                              value={editForm.endTime}
                              onChange={(e) => setEditForm({ ...editForm, endTime: e.target.value })}
                              className="input-field py-1 text-xs"
                            />
                          ) : (
                            formatTime12h(slot.endTime)
                          )}
                        </td>

                        <td className="px-6 py-4">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">
                            {calculateDuration(isEditing ? editForm.startTime : slot.startTime, isEditing ? editForm.endTime : slot.endTime)}
                          </span>
                        </td>

                        <td className="px-6 py-4 text-right">
                          {isEditing ? (
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleSaveEdit(slot.id)}
                                className="px-3 py-1 bg-emerald-600 text-white rounded-lg text-xs font-medium hover:bg-emerald-700 transition-colors flex items-center gap-1"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" /> Save
                              </button>
                              <button
                                onClick={() => setEditingId(null)}
                                className="px-3 py-1 bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300 rounded-lg text-xs font-medium hover:bg-slate-300 transition-colors"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => startEdit(slot)}
                                className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                title="Edit Slot"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteSlot(slot.id)}
                                className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                                title="Delete Slot"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TimeSlotsPage;
