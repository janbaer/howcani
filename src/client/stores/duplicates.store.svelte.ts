import { type DuplicateGroup, duplicates } from '../lib/api';

export class DuplicatesStore {
  open = $state(false);
  loading = $state(false);
  groups = $state<DuplicateGroup[]>([]);
  private fetched = false;

  toggle(username: string | undefined) {
    this.open = !this.open;
    if (this.open && !this.fetched) {
      this.fetched = true;
      this.fetch(username);
    }
  }

  refetchIfOpen(username: string | undefined) {
    if (this.open) this.fetch(username);
  }

  private async fetch(username: string | undefined) {
    if (!username) return;
    this.loading = true;
    const res = await duplicates.getAll(username);
    if (res.data) {
      this.groups = res.data.groups;
    }
    this.loading = false;
  }
}
