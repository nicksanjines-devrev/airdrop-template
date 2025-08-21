import { LoaderEventType, processTask } from '@devrev/ts-adaas';
import { LoaderState } from '../index';

// Airtable connector is unidirectional (Airtable → DevRev only)
// Attachment loading is not supported
processTask<LoaderState>({
  task: async ({ adapter }) => {
    console.log('Airtable connector: Attachment loading not supported (unidirectional sync only)');

    // Return empty results since we don't support loading attachments back to Airtable
    const reports: never[] = [];
    const processed_files: string[] = [];

    await adapter.emit(LoaderEventType.AttachmentLoadingDone, {
      reports,
      processed_files,
    });
  },
  onTimeout: async ({ adapter }) => {
    await adapter.emit(LoaderEventType.AttachmentLoadingProgress, {
      reports: [],
      processed_files: [],
    });
  },
});
