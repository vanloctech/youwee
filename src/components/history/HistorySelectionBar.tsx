import { Check, ListChecks, Minus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/components/ui/toast';
import { useHistory } from '@/contexts/HistoryContext';
import { loadLibraryDeleteFileBehavior } from '@/lib/library-delete-behavior';
import type { HistoryEntry } from '@/lib/types';
import { cn } from '@/lib/utils';

interface HistorySelectionBarProps {
  entries: HistoryEntry[];
  selectionMode: boolean;
  selectedIds: Set<string>;
  onSelectionModeChange: (enabled: boolean) => void;
  onSelectedIdsChange: (ids: Set<string>) => void;
}

/** Square checkbox shared by the select-all control and each Library row. */
export function SelectionCheckbox({
  checked,
  indeterminate,
}: {
  checked: boolean;
  indeterminate?: boolean;
}) {
  return (
    <span
      className={cn(
        'flex h-4 w-4 flex-shrink-0 items-center justify-center rounded border transition-colors',
        checked || indeterminate
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-muted-foreground/40 bg-background',
      )}
    >
      {checked ? (
        <Check className="h-3 w-3" />
      ) : indeterminate ? (
        <Minus className="h-3 w-3" />
      ) : null}
    </span>
  );
}

export function HistorySelectionBar({
  entries,
  selectionMode,
  selectedIds,
  onSelectionModeChange,
  onSelectedIdsChange,
}: HistorySelectionBarProps) {
  const { t } = useTranslation('pages');
  const { deleteEntries } = useHistory();
  const toast = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteBehavior, setDeleteBehavior] = useState(loadLibraryDeleteFileBehavior);

  if (!selectionMode) {
    return (
      <button
        type="button"
        onClick={() => onSelectionModeChange(true)}
        disabled={entries.length === 0}
        className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-muted-foreground/30 px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-muted-foreground/50 hover:bg-muted/50 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
      >
        <ListChecks className="h-3.5 w-3.5" />
        {t('library.selection.select')}
      </button>
    );
  }

  const selectedCount = selectedIds.size;
  const allSelected = entries.length > 0 && selectedCount === entries.length;
  const selectedEntries = entries.filter((entry) => selectedIds.has(entry.id));
  const withFileCount = selectedEntries.filter(
    (entry) => entry.file_exists && entry.filepath.trim(),
  ).length;
  const deleteFilesByDefault = deleteBehavior === 'delete-file' && withFileCount > 0;

  const exitSelection = () => {
    onSelectedIdsChange(new Set());
    onSelectionModeChange(false);
  };

  const confirmDelete = async (deleteFiles: boolean) => {
    setIsDeleting(true);
    try {
      const { deleted, fileErrors } = await deleteEntries([...selectedIds], deleteFiles);
      setIsDialogOpen(false);
      if (fileErrors > 0) {
        toast.error({
          title: t('library.selection.deletedCount', { count: deleted }),
          message: t('library.selection.fileErrors', { count: fileErrors }),
        });
      } else {
        toast.success({ title: t('library.selection.deletedCount', { count: deleted }) });
      }
      exitSelection();
    } catch (error) {
      toast.error({ title: t('library.selection.deleteFailed'), message: String(error) });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() =>
          onSelectedIdsChange(allSelected ? new Set() : new Set(entries.map((entry) => entry.id)))
        }
        className="inline-flex items-center gap-2 rounded-md px-2 py-1 text-xs font-medium hover:bg-muted/50"
      >
        <SelectionCheckbox checked={allSelected} indeterminate={selectedCount > 0} />
        {t('library.selection.selectAll', { count: entries.length })}
      </button>
      <span className="rounded bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
        {t('library.selection.selected', { count: selectedCount })}
      </span>
      <div className="ml-auto flex items-center gap-2">
        <button
          type="button"
          disabled={selectedCount === 0}
          onClick={() => {
            setDeleteBehavior(loadLibraryDeleteFileBehavior());
            setIsDialogOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-red-500/40 px-2.5 py-1 text-xs font-medium text-red-600 transition-colors hover:border-red-500/60 hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50 dark:text-red-400"
        >
          <Trash2 className="h-3.5 w-3.5" />
          {t('library.selection.delete', { count: selectedCount })}
        </button>
        <button
          type="button"
          onClick={exitSelection}
          className="inline-flex items-center gap-1 rounded-md border border-dashed border-muted-foreground/30 px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-muted-foreground/50 hover:bg-muted/50 hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
          {t('library.selection.done')}
        </button>
      </div>

      <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('library.selection.deleteTitle', { count: selectedCount })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deleteFilesByDefault
                ? t('library.selection.deleteWithFilesConfirm', { count: withFileCount })
                : t('library.selection.deleteConfirm', { count: selectedCount })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:space-x-0">
            <AlertDialogCancel disabled={isDeleting}>
              {t('library.item.deleteCancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              onClick={(event) => {
                event.preventDefault();
                void confirmDelete(deleteFilesByDefault);
              }}
              className={
                deleteFilesByDefault
                  ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90'
                  : undefined
              }
            >
              {deleteFilesByDefault
                ? t('library.selection.deleteWithFiles', { count: withFileCount })
                : t('library.item.deleteLibraryOnly')}
            </AlertDialogAction>
            {deleteBehavior === 'ask' && withFileCount > 0 && (
              <AlertDialogAction
                disabled={isDeleting}
                onClick={(event) => {
                  event.preventDefault();
                  void confirmDelete(true);
                }}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {t('library.selection.deleteWithFiles', { count: withFileCount })}
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
