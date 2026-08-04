export const studentKeys = {
  all: ['students'] as const,
  lists: () => [...studentKeys.all, 'list'] as const,
  list: (filters: Record<string, any>) => [...studentKeys.lists(), filters] as const,
  details: () => [...studentKeys.all, 'detail'] as const,
  detail: (id: string) => [...studentKeys.details(), id] as const,
  timeline: (id: string) => [...studentKeys.detail(id), 'timeline'] as const,
  documents: (id: string) => [...studentKeys.detail(id), 'documents'] as const,
  audit: (id: string) => [...studentKeys.detail(id), 'audit'] as const,
};
