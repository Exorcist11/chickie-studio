import * as React from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { RemoteImage } from "@/components/common/RemoteImage";
import { slugifyHeading } from "./headings";

const toText = (node: React.ReactNode): string => {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(toText).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return toText(node.props.children);
  return "";
};

const COMPONENTS: Components = {
  // Trang đã có một thẻ h1 là tên bài viết
  h1: ({ children }) => <h2>{children}</h2>,
  h2: ({ children }) => <h2 id={slugifyHeading(toText(children))}>{children}</h2>,
  h3: ({ children }) => <h3 id={slugifyHeading(toText(children))}>{children}</h3>,
  a: ({ href = "", children }) =>
    href.startsWith("http") ? (
      <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
    ) : (
      <a href={href}>{children}</a>
    ),
  img: ({ src, alt }) => (
    <RemoteImage
      src={typeof src === "string" ? src : undefined}
      alt={alt ?? ""}
      width={960}
      height={640}
      sizes="(max-width: 1024px) 100vw, 720px"
    />
  ),
};

export interface MarkdownContentProps {
  content: string;
}

/** Bài viết markdown; HTML thô bị bỏ qua nên nội dung nhập từ CRM không chèn được mã độc. */
export const MarkdownContent: React.FC<MarkdownContentProps> = ({ content }) => (
  <div className="article-content">
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={COMPONENTS}>
      {content}
    </ReactMarkdown>
  </div>
);
