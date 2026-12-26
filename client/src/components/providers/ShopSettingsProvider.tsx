"use client";

import * as React from "react";
import { DEFAULT_SHOP_SETTINGS } from "@/lib/api/settings";
import { ShopSettings } from "@/types/settings";

const ShopSettingsContext = React.createContext<ShopSettings>(DEFAULT_SHOP_SETTINGS);

export interface ShopSettingsProviderProps {
  settings: ShopSettings;
  children: React.ReactNode;
}

export const ShopSettingsProvider: React.FC<ShopSettingsProviderProps> = ({
  settings,
  children,
}) => (
  <ShopSettingsContext.Provider value={settings}>
    {children}
  </ShopSettingsContext.Provider>
);

/** Thông tin cửa hàng do quản trị viên cấu hình trên CRM (SET-001). */
export const useShopSettings = (): ShopSettings =>
  React.useContext(ShopSettingsContext);
