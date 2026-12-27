import "@testing-library/jest-dom";
import * as matchers from "vitest-axe/matchers";
import { expect, vi } from "vitest";
import React from "react";

expect.extend(matchers);

// Mock window.matchMedia if not available
if (typeof window !== "undefined") {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });

  if (typeof HTMLCanvasElement !== "undefined") {
    HTMLCanvasElement.prototype.getContext = () => null;
  }

  const localStorageMock = (() => {
    let store: Record<string, string> = {};
    return {
      getItem: (key: string) => store[key] || null,
      setItem: (key: string, value: string) => {
        store[key] = value.toString();
      },
      removeItem: (key: string) => {
        delete store[key];
      },
      clear: () => {
        store = {};
      },
    };
  })();

  Object.defineProperty(window, "localStorage", {
    value: localStorageMock,
    writable: true,
  });
  Object.defineProperty(globalThis, "localStorage", {
    value: localStorageMock,
    writable: true,
  });
}

// Global Next.js App Router navigation mock
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
  notFound: vi.fn(),
}));

// Global i18n navigation mock
vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => "/",
  Link: ({ children, href, prefetch: _prefetch, ...props }: any) =>
    React.createElement("a", { href: typeof href === "string" ? href : "/", ...props }, children),
  locales: ["vi", "en"],
  defaultLocale: "vi",
  localePrefix: "always",
}));

// vi.mock được đưa lên đầu file nên hàm dịch dùng chung phải nằm trong vi.hoisted
const { getTranslator } = await vi.hoisted(async () => {
  const { default: messages } = await import("./src/i18n/messages/vi.json");
  const getNested = (obj: any, path: string) =>
    path.split(".").reduce((acc, part) => acc && acc[part], obj);
  // Giữ nguyên hàm dịch giữa các lần render như next-intl thật, tránh effect phụ thuộc `t` chạy lặp vô hạn
  const translators = new Map<string, (key: string, params?: Record<string, any>) => string>();

  const getTranslator = (namespace = "") => {
    const cached = translators.get(namespace);
    if (cached) return cached;
    const translate = (key: string, params?: Record<string, any>) => {
      const text = getNested(messages, namespace ? `${namespace}.${key}` : key);
      if (typeof text !== "string") return key;
      return Object.entries(params ?? {}).reduce(
        (result, [name, value]) => result.replaceAll(`{${name}}`, String(value)),
        text
      );
    };
    translators.set(namespace, translate);
    return translate;
  };
  return { getTranslator };
});

// Fallback next-intl support when component is rendered without Provider in unit tests
vi.mock("next-intl", async (importOriginal) => {
  const actual: any = await importOriginal();
  return {
    ...actual,
    useTranslations: (namespace?: string) => {
      try {
        return actual.useTranslations(namespace);
      } catch {
        return getTranslator(namespace);
      }
    },
    useLocale: () => {
      try {
        return actual.useLocale();
      } catch {
        return "vi";
      }
    },
  };
});

// Server component gọi getTranslations; unit test không có request nên dịch thẳng từ vi.json
vi.mock("next-intl/server", () => ({
  getTranslations: async (options?: string | { namespace?: string }) =>
    getTranslator(typeof options === "string" ? options : options?.namespace),
  setRequestLocale: () => {},
  getRequestConfig: (createConfig: unknown) => createConfig,
}));
