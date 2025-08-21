import { ExtractorEventType, processTask } from '@devrev/ts-adaas';

// Airtable attachments are handled as text fields (URLs) in our field mapping
// No separate attachment streaming is needed
processTask({
  task: async ({ adapter }) => {
    try {
      // For Airtable, attachments are converted to text fields containing URLs
      // during the data extraction phase, so no additional processing is needed
      console.log('Airtable attachment processing: Attachments handled as text fields during data extraction');

      await adapter.emit(ExtractorEventType.ExtractionAttachmentsDone);
    } catch (error) {
      console.error('Error in Airtable attachment processing:', error);
      await adapter.emit(ExtractorEventType.ExtractionAttachmentsError, {
        error: {
          message: error instanceof Error ? error.message : 'Failed to process attachments',
        },
      });
    }
  },
  onTimeout: async ({ adapter }) => {
    await adapter.emit(ExtractorEventType.ExtractionAttachmentsProgress);
  },
});
