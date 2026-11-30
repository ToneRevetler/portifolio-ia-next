import { Children, isValidElement, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

function plainText(children: ReactNode): string {
  return Children.toArray(children).map(child => {
    if (typeof child === 'string' || typeof child === 'number') return String(child);
    if (isValidElement<{ children?: ReactNode }>(child)) return plainText(child.props.children);
    return '';
  }).join('');
}

// Render the destination even if the model returns a named Markdown link.
// During typing, keep the same presentation without focusable, incomplete links.
export default function MessageMarkdown({ text, interactive = true }: { text: string; interactive?: boolean }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
      p: ({ children }) => <p className="mb-3 last:mb-0 whitespace-pre-line">{children}</p>,
      a: ({ href, children }) => {
        if (!href) return <span>{children}</span>;
        const address = href.replace(/^mailto:/i, '');
        const label = plainText(children).trim();
        const namedLink = label !== address && label !== href;
        const external = /^https?:\/\//i.test(href);
        return (
          <span className="[overflow-wrap:anywhere]">
            {namedLink && <span className="block font-medium">{children}</span>}
            {interactive ? (
              <a href={href} target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined}
                className="action-control action-link text-blue-700 underline underline-offset-4 [overflow-wrap:anywhere]">
                {address}
              </a>
            ) : <span className="text-blue-700 underline underline-offset-4">{address}</span>}
          </span>
        );
      },
    }}>{text}</ReactMarkdown>
  );
}
