import DOMPurify from "isomorphic-dompurify";

const GUIDE_HTML_ALLOWED_TAGS = [
  "p", "br", "strong", "em", "ul", "ol", "li", "a", "h3", "h4", "code",
];

export function sanitizeGuideHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: GUIDE_HTML_ALLOWED_TAGS,
    ALLOWED_ATTR: ["href", "title", "target", "rel"],
  });
}
