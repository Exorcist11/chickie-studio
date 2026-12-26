import { apiClient } from "./apiClient";
import { SystemSettings } from "../types/settings";

const SETTINGS_URL = "/api/admin/system-settings";

export const settingsService = {
  async getSettings(): Promise<SystemSettings> {
    const res = await apiClient.get<SystemSettings>(SETTINGS_URL);
    return res.data;
  },

  async updateSettings(data: SystemSettings): Promise<SystemSettings> {
    const res = await apiClient.put<SystemSettings>(SETTINGS_URL, data);
    return res.data;
  },
};
