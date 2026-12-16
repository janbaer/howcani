import { Elysia } from 'elysia';
import { StatusCodes } from 'http-status-codes';
import { assertAuthenticated, authPlugin } from '../middleware';
import { BackupRestoreError, buildExport, restoreBackup } from '../services/backup.service';
import { settingsService } from '../services/settings.service';

export const settingsRoutes = new Elysia({ prefix: '/settings' })
  .use(authPlugin)
  .get(
    '/',
    ({ user }) => {
      assertAuthenticated(user);
      return settingsService.getSettings();
    },
    { auth: true },
  )
  .get('/export', ({ user, session, set }) => {
    if (!user || !session) {
      set.status = StatusCodes.UNAUTHORIZED;
      return { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } };
    }
    return buildExport(user.username, session.itemService.getAllItems());
  })
  .post(
    '/backups/restore',
    async ({ user, request, set }) => {
      assertAuthenticated(user);
      const formData = await request.formData();
      const file = formData.get('file');
      const clearBeforeRestore = formData.get('clearBeforeRestore') === 'true';

      if (!(file instanceof File)) {
        set.status = StatusCodes.BAD_REQUEST;
        return { error: { code: 'VALIDATION_ERROR', message: 'No file provided' } };
      }

      if (file.size > 10 * 1024 * 1024) {
        set.status = StatusCodes.BAD_REQUEST;
        return { error: { code: 'VALIDATION_ERROR', message: 'File too large (max 10 MB)' } };
      }

      let data: unknown;
      try {
        data = JSON.parse(await file.text());
      } catch {
        set.status = StatusCodes.BAD_REQUEST;
        return { error: { code: 'VALIDATION_ERROR', message: 'File is not valid JSON' } };
      }

      try {
        return { imported: restoreBackup(user.userId, data, clearBeforeRestore) };
      } catch (err) {
        if (err instanceof BackupRestoreError) {
          set.status = StatusCodes.BAD_REQUEST;
          return { error: { code: 'VALIDATION_ERROR', message: err.message } };
        }
        throw err;
      }
    },
    { auth: true },
  );
