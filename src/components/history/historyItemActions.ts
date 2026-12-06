export type HistoryItemPrimaryAction = 'open-folder' | 'locate' | 'redownload';
export type HistoryItemSummaryAction = 'generate-summary';
export type HistoryItemOverflowAction =
  | 'rename'
  | 'open-url'
  | 'copy-url'
  | 'manage-tags'
  | 'delete';

export interface HistoryItemActionLayoutInput {
  fileExists: boolean;
  isDataExport: boolean;
  aiEnabled: boolean;
  /** The entry points at a single media file that can be found again after a move. */
  canLocate?: boolean;
}

export interface HistoryItemActionLayout {
  primary: HistoryItemPrimaryAction[];
  summary: HistoryItemSummaryAction | null;
  overflow: HistoryItemOverflowAction[];
}

export function getHistoryItemActionLayout({
  fileExists,
  isDataExport,
  aiEnabled,
  canLocate = false,
}: HistoryItemActionLayoutInput): HistoryItemActionLayout {
  const primary: HistoryItemPrimaryAction[] = [];
  const overflow: HistoryItemOverflowAction[] = [];

  if (fileExists) {
    primary.push('open-folder');
    overflow.push('rename');
  } else {
    if (canLocate) primary.push('locate');
    if (!isDataExport) primary.push('redownload');
  }

  const summary = !isDataExport && aiEnabled ? 'generate-summary' : null;

  if (!isDataExport) {
    overflow.push('open-url', 'copy-url');
  }

  overflow.push('manage-tags', 'delete');

  return { primary, summary, overflow };
}
