import { LoaderEventType, processTask } from '@devrev/ts-adaas';
import { LoaderState } from '../index';

// Airtable connector is unidirectional (Airtable → DevRev only)
// Loading functionality is not implemented as per requirements
processTask<LoaderState>({
  task: async ({ adapter }) => {
    console.log('Airtable connector: Loading not supported (unidirectional sync only)');

    // Return empty results since we don't support loading back to Airtable
    const reports: never[] = [];
    const processed_files: string[] = [];

    await adapter.emit(LoaderEventType.DataLoadingDone, {
      reports,
      processed_files,
    });
  },
  onTimeout: async ({ adapter }) => {
    await adapter.emit(LoaderEventType.DataLoadingProgress, {
      reports: [],
      processed_files: [],
    });
  },
});
