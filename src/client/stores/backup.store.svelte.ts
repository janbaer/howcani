import { settings } from '../lib/api';

export class BackupStore {
  exporting = $state(false);
  exportError = $state<string | null>(null);
  restoring = $state(false);
  restoreResult = $state<string | null>(null);
  restoreError = $state<string | null>(null);

  async exportItems(username: string) {
    this.exporting = true;
    this.exportError = null;
    try {
      const res = await settings.exportItems();
      if (res.data) {
        const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
        saveFile(blob, `${username}-export-${new Date().toLocaleDateString('sv-SE')}.json`);
      } else {
        this.exportError = res.error?.message ?? 'Export failed';
      }
    } catch {
      this.exportError = 'Export failed';
    } finally {
      this.exporting = false;
    }
  }

  async restore(file: File, clearBeforeRestore: boolean): Promise<boolean> {
    this.restoring = true;
    this.restoreResult = null;
    this.restoreError = null;
    const res = await settings.restoreBackup(file, clearBeforeRestore);
    this.restoring = false;
    if (res.data) {
      this.restoreResult = `${res.data.imported} item${res.data.imported === 1 ? '' : 's'} imported successfully.`;
      return true;
    }
    this.restoreError = res.error?.message ?? 'Import failed';
    return false;
  }
}

function saveFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
