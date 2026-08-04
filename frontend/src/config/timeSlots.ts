export interface TimeSlot {
  id: string;
  label: string;
  startTime: string;
  endTime: string;
}

export const DEFAULT_TIME_SLOTS: TimeSlot[] = [
  { id: 'SLOT_1', label: 'Slot 1 (09:00 AM - 10:00 AM)', startTime: '09:00', endTime: '10:00' },
  { id: 'SLOT_2', label: 'Slot 2 (10:00 AM - 11:00 AM)', startTime: '10:00', endTime: '11:00' },
  { id: 'SLOT_3', label: 'Slot 3 (11:15 AM - 12:15 PM)', startTime: '11:15', endTime: '12:15' },
  { id: 'SLOT_4', label: 'Slot 4 (01:15 PM - 02:15 PM)', startTime: '13:15', endTime: '14:15' },
  { id: 'SLOT_5', label: 'Slot 5 (02:15 PM - 03:15 PM)', startTime: '14:15', endTime: '15:15' },
  { id: 'SLOT_6', label: 'Slot 6 (03:30 PM - 04:30 PM)', startTime: '15:30', endTime: '16:30' },
];

const STORAGE_KEY = 'INSPIRE_CUSTOM_TIME_SLOTS';

export const getTimeSlots = (): TimeSlot[] => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.error('Failed to load custom time slots', e);
  }
  return DEFAULT_TIME_SLOTS;
};

export const saveTimeSlots = (slots: TimeSlot[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(slots));
  } catch (e) {
    console.error('Failed to save time slots', e);
  }
};

export const TIME_SLOTS = getTimeSlots();

export const getSlotByTime = (startTime?: string, endTime?: string): TimeSlot | null => {
  if (!startTime || !endTime) return null;
  const currentSlots = getTimeSlots();
  return currentSlots.find(s => s.startTime === startTime && s.endTime === endTime) || null;
};
