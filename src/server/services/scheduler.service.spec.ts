import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

const mockBackfillEmbeddings = mock(async () => {});

const mockProvider = {
  model: 'test-model',
  dimension: 1536,
  maxBatchSize: 100,
  embed: async () => new Float32Array(1536),
  embedBatch: async (texts: string[]) => texts.map(() => new Float32Array(1536)),
};
const mockEmbeddingService = {
  provider: mockProvider as typeof mockProvider | null,
  selfCheck: mock(async (): Promise<'ok' | 'unreachable'> => 'ok'),
};

import { __setConfigForTests } from '../config/config.service';
import { type CronFactory, type CronHandle, SchedulerService } from './scheduler.service';

const jobs = {
  backfillEmbeddings: mockBackfillEmbeddings,
  embeddingService: mockEmbeddingService,
};

interface Registered {
  expression: string;
  handler: () => void | Promise<void>;
  handle: CronHandle & { stopped: boolean };
}

function makeCronFactory(): { factory: CronFactory; registered: Registered[] } {
  const registered: Registered[] = [];
  const factory: CronFactory = (expression, handler) => {
    const entry: Registered = {
      expression,
      handler,
      handle: {
        stop() {
          entry.handle.stopped = true;
        },
        stopped: false,
      },
    };
    registered.push(entry);
    return entry.handle;
  };
  return { factory, registered };
}

describe('SchedulerService.applyEmbeddingSettings', () => {
  let registered: Registered[];
  let service: SchedulerService;

  beforeEach(() => {
    const { factory, registered: r } = makeCronFactory();
    registered = r;
    service = new SchedulerService(factory, jobs);
    mockBackfillEmbeddings.mockClear();
    mockEmbeddingService.selfCheck.mockClear();
    mockEmbeddingService.provider = mockProvider;
  });

  test('registers a */5 cron when enabled and provider is configured', () => {
    service.applyEmbeddingSettings({ enabled: true });
    expect(registered).toHaveLength(1);
    expect(registered[0].expression).toBe('*/5 * * * *');
  });

  test('does not register when enabled is false', () => {
    service.applyEmbeddingSettings({ enabled: false });
    expect(registered).toHaveLength(0);
  });

  test('does not register when no provider is configured', () => {
    mockEmbeddingService.provider = null;
    service.applyEmbeddingSettings({ enabled: true });
    expect(registered).toHaveLength(0);
  });

  test('stops the previous handle when re-applied', () => {
    service.applyEmbeddingSettings({ enabled: true });
    const firstHandle = registered[0].handle;
    service.applyEmbeddingSettings({ enabled: true });
    expect(firstHandle.stopped).toBe(true);
    expect(registered).toHaveLength(2);
  });

  test('handler invokes backfillEmbeddings', async () => {
    service.applyEmbeddingSettings({ enabled: true });
    await registered[0].handler();
    expect(mockBackfillEmbeddings).toHaveBeenCalled();
  });

  test('skips a second tick while a run is still in flight', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    mockBackfillEmbeddings.mockImplementation(() => gate);

    service.applyEmbeddingSettings({ enabled: true });
    const first = registered[0].handler();
    await registered[0].handler();
    expect(mockBackfillEmbeddings).toHaveBeenCalledTimes(1);

    release();
    await first;
    await registered[0].handler();
    expect(mockBackfillEmbeddings).toHaveBeenCalledTimes(2);
  });

  test('flag clears after a failed run so the next tick runs again', async () => {
    mockBackfillEmbeddings.mockImplementation(async () => {
      throw new Error('boom');
    });

    service.applyEmbeddingSettings({ enabled: true });
    await registered[0].handler();
    expect(mockBackfillEmbeddings).toHaveBeenCalledTimes(1);

    mockBackfillEmbeddings.mockImplementation(async () => {});
    await registered[0].handler();
    expect(mockBackfillEmbeddings).toHaveBeenCalledTimes(2);
  });

  test('triggers self-check when registering', () => {
    service.applyEmbeddingSettings({ enabled: true });
    expect(mockEmbeddingService.selfCheck).toHaveBeenCalled();
  });
});

describe('SchedulerService.init', () => {
  afterEach(() => {
    __setConfigForTests({});
  });

  test('reads config and registers the embedding cron', () => {
    __setConfigForTests({
      embedding: { enabled: true, provider: 'openrouter', model: 'openai/text-embedding-3-small' },
    });
    const { factory, registered } = makeCronFactory();
    const service = new SchedulerService(factory, jobs);
    mockEmbeddingService.provider = mockProvider;
    service.init();
    expect(registered.map((r) => r.expression)).toEqual(['*/5 * * * *']);
  });
});
