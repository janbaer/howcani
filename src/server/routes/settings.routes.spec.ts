import { beforeAll, beforeEach, describe, expect, mock, test } from 'bun:test';
import { Elysia } from 'elysia';
import { StatusCodes } from 'http-status-codes';
import { createToken } from '../auth';
import { db } from '../db/database';
import { clearTestDatabase, setupTestDatabase } from '../db/test-helpers';
import { createSession } from '../services/session';
import { settingsService } from '../services/settings.service';
import { stubMethods } from '../test-stubs';

const TEST_USER_ID = 'user-123';
const testToken = await createToken({ userId: TEST_USER_ID, username: 'testuser', email: 'testuser@example.com' });

const mockSettingsService = {
  getSettings: mock(() => ({
    semanticSearchEnabled: false,
    duplicateThreshold: 80,
  })),
};

stubMethods(settingsService, mockSettingsService);

import { authPlugin } from '../middleware';
import { settingsRoutes } from './settings.routes';

const app = new Elysia().use(authPlugin).use(settingsRoutes);

beforeAll(() => {
  setupTestDatabase();
});

describe('GET /settings', () => {
  beforeEach(() => {
    mockSettingsService.getSettings.mockClear();
  });

  test('returns current settings for authenticated user', async () => {
    const res = await app.handle(
      new Request('http://localhost/settings', {
        headers: { Authorization: `Bearer ${testToken}` },
      }),
    );
    expect(res.status).toBe(StatusCodes.OK);
    const body = await res.json();
    expect(body).toHaveProperty('semanticSearchEnabled');
  });

  test('returns 401 for unauthenticated request', async () => {
    const res = await app.handle(new Request('http://localhost/settings'));
    expect(res.status).toBe(StatusCodes.UNAUTHORIZED);
  });

  test('calls settingsService.getSettings', async () => {
    await app.handle(
      new Request('http://localhost/settings', {
        headers: { Authorization: `Bearer ${testToken}` },
      }),
    );
    expect(mockSettingsService.getSettings).toHaveBeenCalled();
  });
});

describe('PATCH /settings', () => {
  test('is no longer a registered route (returns 404)', async () => {
    const res = await app.handle(
      new Request('http://localhost/settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${testToken}`,
        },
        body: JSON.stringify({ semanticSearchEnabled: true }),
      }),
    );
    expect(res.status).toBe(StatusCodes.NOT_FOUND);
  });
});

describe('GET /settings/export', () => {
  beforeEach(() => {
    clearTestDatabase();
  });

  function createUser(id: string, username: string) {
    const now = new Date().toISOString();
    db.run(`INSERT INTO users (id, username, email, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`, [
      id,
      username,
      `${username}@example.com`,
      'hash',
      now,
      now,
    ]);
  }

  test('returns 401 for unauthenticated request', async () => {
    const res = await app.handle(new Request('http://localhost/settings/export'));
    expect(res.status).toBe(StatusCodes.UNAUTHORIZED);
  });

  test('returns only the items of the logged-in user in the backup format', async () => {
    createUser(TEST_USER_ID, 'testuser');
    createUser('other-user', 'otheruser');
    const session = createSession(TEST_USER_ID, 'testuser');
    const otherSession = createSession('other-user', 'otheruser');
    expect(session.itemService.createItem({ question: 'Mine?', answer: 'Yes', tags: ['bun'] }).success).toBe(true);
    expect(otherSession.itemService.createItem({ question: 'Theirs?' }).success).toBe(true);

    const res = await app.handle(
      new Request('http://localhost/settings/export', { headers: { Authorization: `Bearer ${testToken}` } }),
    );

    expect(res.status).toBe(StatusCodes.OK);
    expect(res.headers.get('Content-Disposition')).toBeNull();
    const body = await res.json();
    expect(body).toMatchObject({ version: 1, username: 'testuser' });
    expect(new Date(body.exportedAt).toISOString()).toBe(body.exportedAt);
    expect(body.items).toHaveLength(1);
    expect(body.items[0]).toMatchObject({ question: 'Mine?', answer: 'Yes', tags: ['bun'] });
  });
});
