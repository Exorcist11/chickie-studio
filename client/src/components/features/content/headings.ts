export interface ArticleHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

const HEADING_LINE = /^(#{2,3})\s+(.+?)\s*#*$/;
const CODE_FENCE = /^\s*(```|~~~)/;
const COMBINING_MARKS = /[\u0300-\u036f]/g;

export const slugifyHeading = (text: string): string =>
  text
    .normalize("NFD")
    .replace(COMBINING_MARKS, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Mục lục tự động từ các tiêu đề cấp 2 và 3 của bài viết markdown (CNT-004). */
export function extractHeadings(markdown: string): ArticleHeading[] {
  let isInCode = false;
  return markdown.split(/\r?\n/).flatMap((line): ArticleHeading[] => {
    if (CODE_FENCE.test(line)) isInCode = !isInCode;
    const match = isInCode ? null : HEADING_LINE.exec(line);
    if (!match) return [];
    const text = match[2].replace(/[*_`]|\[([^\]]*)\]\([^)]*\)/g, "$1");
    return [{ id: slugifyHeading(text), text, level: match[1].length as 2 | 3 }];
  });
}
