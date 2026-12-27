import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const listSources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return listSources(path);
    return /\.tsx?$/.test(entry.name) && !entry.name.includes(".test.") ? [path] : [];
  });

describe("link nội bộ giữ ngôn ngữ", () => {
  it("không file nào dùng thẳng next/link vì sẽ đưa khách tiếng Anh về tiếng Việt", () => {
    const offenders = listSources(join(process.cwd(), "src")).filter((file) =>
      /from "next\/link"/.test(readFileSync(file, "utf8"))
    );
    expect(offenders).toEqual([]);
  });
});
