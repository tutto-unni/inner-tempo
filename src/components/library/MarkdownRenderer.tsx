/**
 * 경량 마크다운 렌더러 (외부 의존성 없음)
 * 지원: H2(##), H3(###), 볼드(**), 이탤릭(*), 리스트(-), 테이블(|), 단락
 */

const C = {
  deep:  "#2D4A40",
  moss:  "#7BA396",
  lake:  "#4A7A6B",
  mist:  "#E0EBE7",
  pond:  "#B5CFC5",
};

// ── 인라인 파서 (bold, italic) ──────────────────────────

function parseInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  // **bold** 와 *italic* 처리
  const regex = /(\*\*(.+?)\*\*|\*(.+?)\*)/g;
  let last = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) {
      parts.push(text.slice(last, match.index));
    }
    if (match[0].startsWith("**")) {
      parts.push(<strong key={match.index} style={{ fontWeight: 700, color: C.deep }}>{match[2]}</strong>);
    } else {
      parts.push(<em key={match.index}>{match[3]}</em>);
    }
    last = match.index + match[0].length;
  }
  if (last < text.length) {
    parts.push(text.slice(last));
  }
  return parts;
}

// ── 테이블 파서 ─────────────────────────────────────────

function parseTable(lines: string[]): React.ReactNode {
  const rows = lines.map((line) =>
    line.split("|").map((cell) => cell.trim()).filter(Boolean)
  );
  const [header, , ...body] = rows;

  return (
    <div style={{ overflowX: "auto", marginBlock: 20 }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
        <thead>
          <tr>
            {header?.map((cell, i) => (
              <th
                key={i}
                style={{
                  textAlign: "left",
                  padding: "8px 12px",
                  background: C.mist,
                  color: C.deep,
                  fontWeight: 600,
                  borderBottom: `2px solid ${C.pond}`,
                }}
              >
                {parseInline(cell)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((row, ri) => (
            <tr key={ri} style={{ borderBottom: `1px solid ${C.mist}` }}>
              {row.map((cell, ci) => (
                <td
                  key={ci}
                  style={{
                    padding: "8px 12px",
                    color: "#4A4A4A",
                    verticalAlign: "top",
                  }}
                >
                  {parseInline(cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── 블록 파서 ────────────────────────────────────────────

function parseBlocks(markdown: string): React.ReactNode[] {
  const blocks: React.ReactNode[] = [];
  const rawLines = markdown.split("\n");
  let i = 0;

  while (i < rawLines.length) {
    const line = rawLines[i];

    // 빈 줄 스킵
    if (line.trim() === "") {
      i++;
      continue;
    }

    // H3 (###)
    if (line.startsWith("### ")) {
      blocks.push(
        <h3
          key={i}
          style={{
            fontSize: 15,
            fontWeight: 700,
            color: C.lake,
            marginTop: 20,
            marginBottom: 8,
          }}
        >
          {parseInline(line.slice(4))}
        </h3>
      );
      i++;
      continue;
    }

    // H2 (##)
    if (line.startsWith("## ")) {
      blocks.push(
        <h2
          key={i}
          style={{
            fontFamily: "var(--font-display, serif)",
            fontSize: 18,
            fontWeight: 700,
            color: C.deep,
            marginTop: 28,
            marginBottom: 10,
            paddingBottom: 8,
            borderBottom: `1px solid ${C.mist}`,
          }}
        >
          {parseInline(line.slice(3))}
        </h2>
      );
      i++;
      continue;
    }

    // 테이블 (|로 시작)
    if (line.startsWith("|")) {
      const tableLines: string[] = [];
      while (i < rawLines.length && rawLines[i].startsWith("|")) {
        tableLines.push(rawLines[i]);
        i++;
      }
      blocks.push(<div key={`table-${i}`}>{parseTable(tableLines)}</div>);
      continue;
    }

    // 순서 없는 목록 (- 또는 *)
    if (line.match(/^[-*]\s/)) {
      const listItems: string[] = [];
      while (i < rawLines.length && rawLines[i].match(/^[-*]\s/)) {
        listItems.push(rawLines[i].replace(/^[-*]\s/, ""));
        i++;
      }
      blocks.push(
        <ul
          key={`list-${i}`}
          style={{
            paddingLeft: 20,
            margin: "12px 0",
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          {listItems.map((item, li) => (
            <li
              key={li}
              style={{
                fontSize: 14,
                color: "#4A5E56",
                lineHeight: 1.65,
                listStyleType: "disc",
              }}
            >
              {parseInline(item)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // 일반 단락
    const paraLines: string[] = [];
    while (i < rawLines.length && rawLines[i].trim() !== "" && !rawLines[i].startsWith("#") && !rawLines[i].startsWith("|") && !rawLines[i].match(/^[-*]\s/)) {
      paraLines.push(rawLines[i]);
      i++;
    }
    blocks.push(
      <p
        key={`p-${i}`}
        style={{
          fontSize: 15,
          color: "#3A5048",
          lineHeight: 1.8,
          margin: "10px 0",
        }}
      >
        {parseInline(paraLines.join(" "))}
      </p>
    );
  }

  return blocks;
}

// ── 컴포넌트 ─────────────────────────────────────────────

export default function MarkdownRenderer({ content }: { content: string }) {
  return (
    <div style={{ wordBreak: "break-word" }}>
      {parseBlocks(content)}
    </div>
  );
}
