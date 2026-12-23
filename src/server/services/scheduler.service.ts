import { getConfig } from '../config/config.service';
import { backfillEmbeddings } from './embedding-backfill';
import { embeddingService } from './embedding.service';

export interface CronHandle {
  stop(): void;
}

export type CronFactory = (expression: string, handler: () => void | Promise<void>) => CronHandle;

const defaultCronFactory: CronFactory = (expression, handler) => Bun.cron(expression, handler) as unknown as CronHandle;

interface SchedulerJobs {
  backfillEmbeddings: () => Promise<void>;
  embeddingService: Pick<typeof embeddingService, 'provider' | 'selfCheck'>;
}

const defaultJobs: SchedulerJobs = { backfillEmbeddings, embeddingService };

export class SchedulerService {
  private embeddingHandle: CronHandle | null = null;
  private embeddingRunning = false;

  constructor(
    private readonly cronFactory: CronFactory = defaultCronFactory,
    private readonly jobs: SchedulerJobs = defaultJobs,
  ) {}

  init(): void {
    const config = getConfig();
    this.applyEmbeddingSettings({ enabled: config.embedding.enabled });
  }

  applyEmbeddingSettings({ enabled }: { enabled: boolean }): void {
    this.embeddingHandle?.stop();
    this.embeddingHandle = null;

    if (!enabled) {
      console.info('[scheduler] Embedding backfill cron disabled');
      return;
    }
    if (!this.jobs.embeddingService.provider) {
      console.warn('[scheduler] No embedding provider configured — embedding backfill not registered');
      return;
    }

    // Self-check runs in background; do not block scheduler init on it.
    // A wrong-dimension result throws and crashes the process (intended).
    // A network failure logs a warning and lets backfill retry on the next tick.
    this.jobs.embeddingService.selfCheck().catch((err) => {
      console.error('[scheduler] Embedding self-check failed fatally:', err);
      process.exit(1);
    });

    console.info('[scheduler] Registering embedding backfill cron "*/5 * * * *"');
    this.embeddingHandle = this.cronFactory('*/5 * * * *', async () => {
      if (this.embeddingRunning) {
        console.warn('[scheduler] Embedding backfill still running — skipping this tick');
        return;
      }
      this.embeddingRunning = true;
      try {
        await this.jobs.backfillEmbeddings();
      } catch (err) {
        console.error('[scheduler] Embedding backfill failed:', err);
      } finally {
        this.embeddingRunning = false;
      }
    });
  }
}

export const schedulerService = new SchedulerService();
