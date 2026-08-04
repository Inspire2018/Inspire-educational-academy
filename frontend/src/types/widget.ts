export interface WidgetProps {
  isLoading?: boolean;
  error?: Error | null;
  isEmpty?: boolean;
  onRefresh?: () => void;
  lastUpdated?: Date | string;
}
