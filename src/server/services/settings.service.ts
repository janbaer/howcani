import { getConfig } from '../config/config.service';

interface Settings {
  semanticSearchEnabled: boolean;
  duplicateThreshold: number;
}

class SettingsService {
  getSettings(): Settings {
    const config = getConfig();
    return {
      semanticSearchEnabled: config.embedding.enabled,
      duplicateThreshold: config.duplicate.threshold,
    };
  }
}

export const settingsService = new SettingsService();
