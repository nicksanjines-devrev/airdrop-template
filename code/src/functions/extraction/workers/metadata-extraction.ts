import { ExtractorEventType, processTask } from '@devrev/ts-adaas';

import staticExternalDomainMetadata from '../../external-system/external_domain_metadata.json';

const repos = [
  {
    itemType: 'external_domain_metadata',
  },
];

processTask({
  task: async ({ adapter }) => {
    adapter.initializeRepos(repos);

    try {
      console.log('Starting metadata extraction...');

      // Since tables are now selected in the external sync units phase,
      // metadata extraction just needs to return static metadata
      console.log('Metadata extraction: Tables already selected in external sync units phase');

      await adapter.getRepo('external_domain_metadata')?.push([staticExternalDomainMetadata]);

      console.log('✅ Metadata extraction completed');
      await adapter.emit(ExtractorEventType.ExtractionMetadataDone);
    } catch (error) {
      console.error('Failed to extract metadata:', error);
      await adapter.emit(ExtractorEventType.ExtractionMetadataError, {
        error: {
          message: error instanceof Error ? error.message : 'Failed to extract metadata',
        },
      });
    }
  },
  onTimeout: async ({ adapter }) => {
    await adapter.emit(ExtractorEventType.ExtractionMetadataError, {
      error: { message: 'Failed to extract metadata. Lambda timeout.' },
    });
  },
});
