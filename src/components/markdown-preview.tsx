import type { MarkdownBlock, MarkdownInlineToken } from "@/lib/developer";

export function MarkdownPreview({
  blocks,
}: {
  blocks: MarkdownBlock[] | null;
}) {
  return (
    <article
      aria-label="Rendered Markdown"
      className="min-h-72 space-y-4 overflow-auto rounded-xl border border-slate-300 bg-white p-5 dark:border-slate-700 dark:bg-slate-950"
    >
      {blocks?.map((block, index) => {
        if (block.type === "code") {
          return (
            <pre
              key={index}
              className="overflow-auto rounded-lg bg-slate-100 p-4 text-sm dark:bg-slate-900"
            >
              <code>{block.content}</code>
            </pre>
          );
        }
        if (block.type === "list") {
          const List = block.ordered ? "ol" : "ul";
          return (
            <List
              key={index}
              className={
                block.ordered
                  ? "list-inside list-decimal space-y-1"
                  : "list-inside list-disc space-y-1"
              }
            >
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>
                  <MarkdownInline tokens={item} />
                </li>
              ))}
            </List>
          );
        }
        const content = <MarkdownInline tokens={block.content} />;
        if (block.type === "heading") {
          const headingClasses = [
            "text-3xl font-bold",
            "text-2xl font-bold",
            "text-xl font-semibold",
            "text-lg font-semibold",
            "text-base font-semibold",
            "text-sm font-semibold",
          ];
          const Heading = `h${block.level}` as
            | "h1"
            | "h2"
            | "h3"
            | "h4"
            | "h5"
            | "h6";
          return (
            <Heading key={index} className={headingClasses[(block.level ?? 1) - 1]}>
              {content}
            </Heading>
          );
        }
        if (block.type === "quote") {
          return (
            <blockquote
              key={index}
              className="border-l-4 border-violet-400 pl-4 text-slate-600 dark:text-slate-300"
            >
              {content}
            </blockquote>
          );
        }
        return <p key={index}>{content}</p>;
      })}
      {blocks === null && (
        <p className="text-sm text-slate-500">
          Enter Markdown to see a live preview.
        </p>
      )}
    </article>
  );
}

function MarkdownInline({ tokens }: { tokens: MarkdownInlineToken[] }) {
  return tokens.map((token, index) => {
    if (token.type === "text") return <span key={index}>{token.value}</span>;
    if (token.type === "code") {
      return (
        <code
          key={index}
          className="rounded bg-slate-100 px-1 py-0.5 dark:bg-slate-800"
        >
          {token.value}
        </code>
      );
    }
    if (token.type === "strong") {
      return (
        <strong key={index}>
          <MarkdownInline tokens={token.children} />
        </strong>
      );
    }
    if (token.type === "emphasis") {
      return (
        <em key={index}>
          <MarkdownInline tokens={token.children} />
        </em>
      );
    }
    return (
      <a
        key={index}
        href={token.href}
        rel={/^https?:\/\//i.test(token.href) ? "noreferrer" : undefined}
        target={/^https?:\/\//i.test(token.href) ? "_blank" : undefined}
        className="text-violet-700 underline dark:text-violet-300"
      >
        <MarkdownInline tokens={token.children} />
      </a>
    );
  });
}
