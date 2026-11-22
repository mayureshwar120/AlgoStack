import React from 'react';

interface MarkdownRendererProps {
  text: string;
}

// Regex to tokenize inline elements:
// - $$...$$ (block math)
// - \[...\] (block math)
// - $...$ (inline math)
// - \(...\) (inline math)
// - `...` (inline code)
// - **...** (bold)
const inlineRegex = /(\$\$.*?\$\$|\\\[[\s\S]*?\\\]|\$.*?\$|\\\(.*?\\\)|`.*?`|\*\*.*?\*\*)/g;

function parseInline(text: string): React.ReactNode {
  if (!text) return null;

  const parts = text.split(inlineRegex);

  return (
    <>
      {parts.map((part, index) => {
        if (!part) return null;

        // Block math delimiters
        if (part.startsWith('$$') && part.endsWith('$$')) {
          const math = part.slice(2, -2);
          return (
            <span key={index} className="math-block block my-2 font-serif italic text-center text-accent">
              {math}
            </span>
          );
        }
        if (part.startsWith('\\[') && part.endsWith('\\]')) {
          const math = part.slice(2, -2);
          return (
            <span key={index} className="math-block block my-2 font-serif italic text-center text-accent">
              {math}
            </span>
          );
        }

        // Inline math delimiters
        if (part.startsWith('$') && part.endsWith('$')) {
          const math = part.slice(1, -1);
          return (
            <span key={index} className="math-inline font-serif italic text-accent mx-0.5">
              {math}
            </span>
          );
        }
        if (part.startsWith('\\(') && part.endsWith('\\)')) {
          const math = part.slice(2, -2);
          return (
            <span key={index} className="math-inline font-serif italic text-accent mx-0.5">
              {math}
            </span>
          );
        }

        // Bold delimiters
        if (part.startsWith('**') && part.endsWith('**')) {
          const boldText = part.slice(2, -2);
          return <strong key={index} className="font-semibold text-text-primary">{boldText}</strong>;
        }

        // Inline code delimiters
        if (part.startsWith('`') && part.endsWith('`')) {
          const codeText = part.slice(1, -1);
          return (
            <code
              key={index}
              className="px-1.5 py-0.5 bg-bg-secondary rounded font-mono text-sm border border-border text-accent-dark"
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                backgroundColor: 'var(--color-bg)',
                color: 'var(--color-accent)',
                padding: '2px 6px',
                borderRadius: '4px',
                border: '1px solid var(--color-border)',
                fontSize: '0.85em',
              }}
            >
              {codeText}
            </code>
          );
        }

        return part;
      })}
    </>
  );
}

export function MarkdownRenderer({ text }: MarkdownRendererProps) {
  if (!text) return null;

  const lines = text.split(/\r?\n/);
  const elements: React.ReactNode[] = [];

  let currentBlock: { type: 'ul' | 'ol' | 'code'; lines: string[]; lang?: string } | null = null;

  const flushCurrentBlock = (key: number) => {
    if (!currentBlock) return;

    if (currentBlock.type === 'ul') {
      elements.push(
        <ul
          key={`ul-${key}`}
          className="vault-md-ul"
          style={{
            listStyleType: 'disc',
            paddingLeft: '24px',
            marginTop: '8px',
            marginBottom: '8px',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
          }}
        >
          {currentBlock.lines.map((line, idx) => (
            <li key={idx} style={{ color: 'var(--color-text-secondary)' }}>
              {parseInline(line)}
            </li>
          ))}
        </ul>
      );
    } else if (currentBlock.type === 'ol') {
      elements.push(
        <ol
          key={`ol-${key}`}
          className="vault-md-ol"
          style={{
            listStyleType: 'decimal',
            paddingLeft: '24px',
            marginTop: '8px',
            marginBottom: '8px',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
          }}
        >
          {currentBlock.lines.map((line, idx) => (
            <li key={idx} style={{ color: 'var(--color-text-secondary)' }}>
              {parseInline(line)}
            </li>
          ))}
        </ol>
      );
    } else if (currentBlock.type === 'code') {
      elements.push(
        <pre
          key={`code-${key}`}
          className="vault-md-code-block"
          style={{
            margin: '12px 0',
            padding: '16px',
            backgroundColor: '#1e1e1e',
            color: '#d4d4d4',
            borderRadius: '6px',
            overflowX: 'auto',
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: '0.9em',
            border: '1px solid var(--color-border)',
          }}
        >
          <code>{currentBlock.lines.join('\n')}</code>
        </pre>
      );
    }
    currentBlock = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // 1. Code Block starts or ends
    if (trimmed.startsWith('```')) {
      if (currentBlock && currentBlock.type === 'code') {
        flushCurrentBlock(i);
      } else {
        flushCurrentBlock(i);
        const lang = trimmed.slice(3).trim();
        currentBlock = { type: 'code', lines: [], lang };
      }
      continue;
    }

    if (currentBlock && currentBlock.type === 'code') {
      currentBlock.lines.push(line);
      continue;
    }

    // 2. Unordered list item
    const ulMatch = line.match(/^(\s*)[-*+]\s+(.*)/);
    if (ulMatch) {
      const content = ulMatch[2];
      if (currentBlock && currentBlock.type === 'ul') {
        currentBlock.lines.push(content);
      } else {
        flushCurrentBlock(i);
        currentBlock = { type: 'ul', lines: [content] };
      }
      continue;
    }

    // 3. Ordered list item
    const olMatch = line.match(/^(\s*)\d+\.\s+(.*)/);
    if (olMatch) {
      const content = olMatch[2];
      if (currentBlock && currentBlock.type === 'ol') {
        currentBlock.lines.push(content);
      } else {
        flushCurrentBlock(i);
        currentBlock = { type: 'ol', lines: [content] };
      }
      continue;
    }

    // If we reach here, it's not a list item or code block line. Flush existing block list.
    if (currentBlock && (currentBlock.type === 'ul' || currentBlock.type === 'ol')) {
      flushCurrentBlock(i);
    }

    // 4. Headings
    const headingMatch = line.match(/^(#{1,6})\s+(.*)/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = headingMatch[2];
      const Tag = `h${level}` as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';

      let style: React.CSSProperties = {
        fontWeight: 700,
        color: 'var(--color-text-primary)',
        marginTop: '16px',
        marginBottom: '8px',
      };

      if (level === 1) style.fontSize = '1.8rem';
      else if (level === 2) style.fontSize = '1.4rem';
      else if (level === 3) style.fontSize = '1.15rem';
      else style.fontSize = '1rem';

      elements.push(
        <Tag key={i} style={style}>
          {parseInline(content)}
        </Tag>
      );
      continue;
    }

    // 5. Horizontal separator
    if (trimmed === '---' || trimmed === '***' || trimmed === '___') {
      elements.push(
        <hr
          key={i}
          style={{
            margin: '24px 0',
            border: 'none',
            borderTop: '1px solid var(--color-border)',
          }}
        />
      );
      continue;
    }

    // 6. Empty line
    if (trimmed === '') {
      continue;
    }

    // 7. Regular paragraph
    elements.push(
      <p
        key={i}
        className="vault-md-p"
        style={{
          margin: '8px 0',
          lineHeight: '1.6',
          color: 'var(--color-text-secondary)',
        }}
      >
        {parseInline(line)}
      </p>
    );
  }

  // Flush any remaining blocks at the end
  flushCurrentBlock(lines.length);

  return <div className="vault-markdown-content">{elements}</div>;
}
