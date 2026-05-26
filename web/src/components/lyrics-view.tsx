type Props = {
  lyrics: string;
};

// Lyrics are stored as semi-structured text:
//   **1.** Verse one line one - line two - line three
//   Estrib.: Refrain part one - part two
// Each ` - ` is a soft line break within a paragraph.
// Each `\n` ends a paragraph (typically a stanza or refrain).
export function LyricsView({ lyrics }: Props) {
  const paragraphs = lyrics.split(/\n+/).filter((p) => p.trim());

  return (
    <div className="space-y-4 leading-relaxed">
      {paragraphs.map((paragraph, i) => {
        const labelMatch = paragraph.match(/^\*\*(.+?)\*\*\s*(.*)$/s);
        const label = labelMatch?.[1];
        const body = labelMatch ? labelMatch[2] : paragraph;
        const lines = body.split(/\s+-\s+/).filter((l) => l.trim());

        const isRefrain = label?.startsWith("Estrib") || /^estrib\.:/i.test(paragraph);

        return (
          <p
            key={i}
            className={
              isRefrain
                ? "pl-4 border-l-2 border-blue-400 dark:border-blue-600 italic text-zinc-700 dark:text-zinc-300"
                : ""
            }
          >
            {label && (
              <span className="font-semibold text-zinc-900 dark:text-zinc-100 mr-2">
                {label}
              </span>
            )}
            {lines.map((line, j) => (
              <span key={j}>
                {line.trim()}
                {j < lines.length - 1 && <br />}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}
