import { Fragment, useState, type ReactNode } from 'react';
import { sanitizeExternalUrl } from '../components/SocialIcons';

function sanitizeImageSrc(raw: string): string | null {
  const external = sanitizeExternalUrl(raw);
  if (external) return external;
  const trimmed = raw.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  return null;
}

function MarkdownImage({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  const safeSrc = sanitizeImageSrc(src);

  if (!safeSrc || failed) {
    return null;
  }

  return (
    <figure className="my-6 overflow-hidden rounded-[16px] border border-white/[0.06] bg-[#12181F]">
      <div className="aspect-[16/9] w-full bg-[#0D1218]">
        <img
          src={safeSrc}
          alt={alt || 'Article image'}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="block h-full w-full object-cover"
        />
      </div>
      {alt && (
        <figcaption className="border-t border-white/[0.06] px-4 py-2.5 text-[13px] text-[#9AA7B0]">
          {alt}
        </figcaption>
      )}
    </figure>
  );
}

/**
 * Renders inline markdown tokens (`**bold**`, `*italic*`, `` `code` ``, `[text](url)`)
 * strictly as React nodes — zero dangerouslySetInnerHTML.
 */
function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRegex =
    /(\*\*[^*\n]+\*\*|\*[^*\n]+\*|`[^`\n]+`|\[[^\]]+\]\([^)\s]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;

    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key} className="font-semibold text-[#F4F1EA]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={key} className="italic text-[#F4F1EA]/95">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key}
          className="rounded-[6px] border border-white/[0.08] bg-[#12181F] px-1.5 py-0.5 font-mono text-[0.9em] text-[#2DD4BF]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(token);
      if (linkMatch) {
        const [, label, rawHref] = linkMatch;
        const safeHref = sanitizeExternalUrl(rawHref);
        if (safeHref) {
          nodes.push(
            <a
              key={key}
              href={safeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#2DD4BF] underline decoration-[#2DD4BF]/45 underline-offset-4 transition-colors hover:decoration-[#2DD4BF]"
            >
              {label}
            </a>
          );
        } else if (rawHref.startsWith('/') && !rawHref.startsWith('//')) {
          nodes.push(
            <a
              key={key}
              href={rawHref}
              className="font-medium text-[#2DD4BF] underline decoration-[#2DD4BF]/45 underline-offset-4 transition-colors hover:decoration-[#2DD4BF]"
            >
              {label}
            </a>
          );
        } else {
          nodes.push(label);
        }
      } else {
        nodes.push(token);
      }
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

interface SafeMarkdownProps {
  content: string;
  className?: string;
}

/**
 * Safe React Markdown renderer supporting headings, bold, italic, inline code,
 * unordered/ordered lists, links, and images without raw HTML injection.
 */
export function SafeMarkdown({ content, className = '' }: SafeMarkdownProps) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Standalone image: ![alt](url)
    const imgMatch = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(trimmed);
    if (imgMatch) {
      blocks.push(<MarkdownImage key={`img-${i}`} alt={imgMatch[1]} src={imgMatch[2]} />);
      i += 1;
      continue;
    }

    // Headings (#, ##, ###)
    const h3 = /^###\s+(.+)$/.exec(trimmed);
    if (h3) {
      blocks.push(
        <h3
          key={`h3-${i}`}
          className="font-display mt-7 mb-2.5 text-[19px] font-bold leading-snug text-[#F4F1EA] sm:text-[21px]"
        >
          {renderInline(h3[1], `h3-${i}`)}
        </h3>
      );
      i += 1;
      continue;
    }

    const h2 = /^##\s+(.+)$/.exec(trimmed);
    if (h2) {
      blocks.push(
        <h2
          key={`h2-${i}`}
          className="font-display mt-9 mb-3 text-[22px] font-extrabold leading-snug text-[#F4F1EA] sm:text-[25px]"
        >
          {renderInline(h2[1], `h2-${i}`)}
        </h2>
      );
      i += 1;
      continue;
    }

    const h1 = /^#\s+(.+)$/.exec(trimmed);
    if (h1) {
      blocks.push(
        <h2
          key={`h1-${i}`}
          className="font-display mt-9 mb-3 text-[24px] font-extrabold leading-tight text-[#F4F1EA] sm:text-[28px]"
        >
          {renderInline(h1[1], `h1-${i}`)}
        </h2>
      );
      i += 1;
      continue;
    }

    // Unordered list (- or *)
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      const startIdx = i;
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ul
          key={`ul-${startIdx}`}
          className="my-4 space-y-2 pl-5 text-[15.5px] leading-[1.8] text-[#9AA7B0] marker:text-[#2DD4BF] list-disc sm:text-[16.5px]"
        >
          {items.map((item, idx) => (
            <li key={`uli-${startIdx}-${idx}`}>{renderInline(item, `uli-${startIdx}-${idx}`)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list (1. 2. ...)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      const startIdx = i;
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ol
          key={`ol-${startIdx}`}
          className="my-4 space-y-2 pl-5 text-[15.5px] leading-[1.8] text-[#9AA7B0] marker:font-semibold marker:text-[#2DD4BF] list-decimal sm:text-[16.5px]"
        >
          {items.map((item, idx) => (
            <li key={`oli-${startIdx}-${idx}`}>{renderInline(item, `oli-${startIdx}-${idx}`)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (merge consecutive plain lines)
    const paraLines: string[] = [];
    const startIdx = i;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,3}\s+|[-*]\s+|\d+\.\s+|!\[)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }

    blocks.push(
      <p
        key={`p-${startIdx}`}
        className="my-4 text-[15.5px] leading-[1.85] text-[#9AA7B0] sm:text-[16.5px]"
      >
        {paraLines.map((line, idx) => (
          <Fragment key={`pl-${startIdx}-${idx}`}>
            {idx > 0 && <br />}
            {renderInline(line, `pl-${startIdx}-${idx}`)}
          </Fragment>
        ))}
      </p>
    );
  }

  return <div className={className}>{blocks}</div>;
}
