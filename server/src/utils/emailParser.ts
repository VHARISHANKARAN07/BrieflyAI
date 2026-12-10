/**
 * Detects and cleans email content (headers, quoted reply chains, MIME/HTML noise, signatures)
 * so summarization focuses on the actual message content and key metadata.
 */
export function isEmailContent(text: string): boolean {
  const sample = text.slice(0, 1500);
  const headerMatches = sample.match(/^(From|To|Subject|Date|Sent|Cc|Reply-To):/gim);
  return (headerMatches?.length ?? 0) >= 2;
}

function stripHtmlTags(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"');
}

function extractPlainFromMime(raw: string): string {
  // If raw .eml contains multipart MIME boundaries, prefer text/plain part, or strip HTML part
  const boundaryMatch = raw.match(/boundary=["']?([^"'\r\n;]+)["']?/i);
  if (!boundaryMatch) {
    return raw;
  }

  const boundary = boundaryMatch[1];
  const parts = raw.split(`--${boundary}`);
  let plainPart = '';
  let htmlPart = '';

  for (const part of parts) {
    if (/Content-Type:\s*text\/plain/i.test(part)) {
      const idx = part.search(/\r?\n\r?\n/);
      if (idx !== -1) {
        plainPart = part.slice(idx).trim();
        break;
      }
    } else if (/Content-Type:\s*text\/html/i.test(part) && !htmlPart) {
      const idx = part.search(/\r?\n\r?\n/);
      if (idx !== -1) {
        htmlPart = stripHtmlTags(part.slice(idx).trim());
      }
    }
  }

  const headerEnd = raw.search(/\r?\n\r?\n/);
  const headers = headerEnd !== -1 ? raw.slice(0, headerEnd) : '';
  const body = plainPart || htmlPart || raw;
  return headers ? `${headers}\n\n${body}` : body;
}

export function preprocessEmailText(rawText: string): string {
  if (!isEmailContent(rawText)) {
    return rawText;
  }

  const normalized = extractPlainFromMime(rawText.replace(/\r\n/g, '\n'));
  const lines = normalized.split('\n');

  let subject = '';
  let from = '';
  let date = '';
  let inHeaders = true;
  const bodyLines: string[] = [];

  for (const line of lines) {
    if (inHeaders) {
      if (line.trim() === '') {
        inHeaders = false;
        continue;
      }
      if (/^Subject:/i.test(line)) {
        subject = line.replace(/^Subject:\s*/i, '').trim();
      } else if (/^From:/i.test(line)) {
        from = line.replace(/^From:\s*/i, '').trim();
      } else if (/^Date:|^Sent:/i.test(line)) {
        date = line.replace(/^(Date|Sent):\s*/i, '').trim();
      }
      continue;
    }

    const trimmed = line.trim();

    // Stop at common signature / forward / confidentiality footers
    if (
      trimmed === '--' ||
      /^On .+ wrote:$/i.test(trimmed) ||
      /^-{2,}\s*Original Message\s*-{2,}$/i.test(trimmed) ||
      /^Sent from my (iPhone|iPad|Android|Galaxy)/i.test(trimmed)
    ) {
      break;
    }

    // Skip quoted reply lines
    if (trimmed.startsWith('>')) {
      continue;
    }

    bodyLines.push(line);
  }

  const cleanBody = bodyLines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  const metaParts: string[] = [];
  if (subject) metaParts.push(`Email Subject: ${subject}.`);
  if (from) metaParts.push(`From: ${from}.`);
  if (date) metaParts.push(`Date: ${date}.`);

  if (!cleanBody) {
    return metaParts.join(' ') || rawText;
  }

  return metaParts.length > 0 ? `${metaParts.join(' ')}\n\n${cleanBody}` : cleanBody;
}
