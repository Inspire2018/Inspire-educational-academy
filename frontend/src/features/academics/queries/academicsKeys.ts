export const academicsKeys = {
  all: ['academics'] as const,
  subjects: () => [...academicsKeys.all, 'subjects'] as const,
  subjectDetail: (id: string) => [...academicsKeys.subjects(), id] as const,
  timetable: (classId: string) => [...academicsKeys.all, 'timetable', classId] as const,
};
