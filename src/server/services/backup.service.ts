import { db, isSqliteVecAvailable, runTransaction } from '../db/database';
import { tagRepository } from '../repositories/tag.repository';
import { userRepository } from '../repositories/user.repository';
import type { ItemWithTags } from './item.service';

interface BackupItem {
  id: string;
  question: string;
  answer: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

interface BackupFile {
  version: number;
  username: string;
  exportedAt: string;
  items: BackupItem[];
}

export function buildExport(username: string, items: ItemWithTags[]): BackupFile {
  return {
    version: 1,
    username,
    exportedAt: new Date().toISOString(),
    items: items.map((item) => ({
      id: item.id,
      question: item.question,
      answer: item.answer,
      tags: item.tags.map((tag) => tag.name),
      createdAt: item.created_at,
      updatedAt: item.updated_at,
    })),
  };
}

export class BackupRestoreError extends Error {}

function isValidBackupFile(data: unknown): data is BackupFile {
  if (typeof data !== 'object' || data === null) return false;
  const d = data as Record<string, unknown>;
  if (typeof d.version !== 'number') return false;
  if (!Array.isArray(d.items)) return false;
  for (const item of d.items) {
    if (typeof item !== 'object' || item === null) return false;
    const i = item as Record<string, unknown>;
    if (typeof i.id !== 'string' || typeof i.question !== 'string' || typeof i.answer !== 'string') return false;
    if (!Array.isArray(i.tags) || !i.tags.every((t) => typeof t === 'string')) return false;
    if (typeof i.createdAt !== 'string' || typeof i.updatedAt !== 'string') return false;
  }
  return true;
}

export function restoreBackup(userId: string, data: unknown, clearBeforeRestore: boolean): number {
  if (!isValidBackupFile(data)) {
    throw new BackupRestoreError('Invalid file: missing required fields (version, items)');
  }

  const backup = data as BackupFile;
  const authenticatedUser = userRepository.findById(userId);
  if (!authenticatedUser) {
    throw new BackupRestoreError(`Import aborted: user ${userId} does not exist`);
  }
  // An upsert on the original IDs would overwrite the backup owner's
  // items when importing into a different account, silently reassigning
  // ownership. Fresh UUIDs make the cross-user restore a pure import; a
  // same-user restore keeps the original IDs so re-import stays idempotent.
  const crossUser = backup.username !== authenticatedUser.username;
  const idFor = (originalId: string): string => (crossUser ? crypto.randomUUID() : originalId);

  return runTransaction(() => {
    if (clearBeforeRestore) {
      if (isSqliteVecAvailable()) {
        db.run(`DELETE FROM vec_items WHERE item_id IN (SELECT id FROM items WHERE user_id = ?)`, [userId]);
      }
      db.run(`DELETE FROM items WHERE user_id = ?`, [userId]);
      db.run(`DELETE FROM tags WHERE user_id = ?`, [userId]);
    }

    const tagMap = new Map(tagRepository.findAllByUserId(userId).map((t) => [t.name.toLowerCase(), t]));

    for (const item of backup.items) {
      const itemId = idFor(item.id);
      db.run(
        `INSERT INTO items (id, user_id, question, answer, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           user_id = excluded.user_id,
           question = excluded.question,
           answer = excluded.answer,
           created_at = excluded.created_at,
           updated_at = excluded.updated_at`,
        [itemId, userId, item.question, item.answer, item.createdAt, item.updatedAt],
      );
      db.run(`DELETE FROM item_embeddings WHERE item_id = ?`, [itemId]);

      const tagIds: string[] = [];
      for (const tagName of item.tags) {
        let tag = tagMap.get(tagName.toLowerCase());
        if (!tag) {
          tag = tagRepository.create({ userId, name: tagName });
          tagMap.set(tagName.toLowerCase(), tag);
        }
        tagIds.push(tag.id);
      }

      tagRepository.setItemTags(itemId, tagIds);
    }

    return backup.items.length;
  });
}
