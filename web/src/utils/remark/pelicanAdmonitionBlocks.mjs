import { ADMONITION_START } from "../rehype/pelicanAdmonitions.mjs";

const LINE_BREAK = /(\r\n|\r|\n)/;
const BODY_INDENT = /^(?: {1,4}|\t)/;

function isMultiLineAdmonition(node) {
    if (node?.type !== "paragraph" || !node.position) return false;
    if (node.position.end.line <= node.position.start.line) return false;
    const first = node.children?.[0];
    return first?.type === "text" && ADMONITION_START.test(first.value);
}

/**
 * Pelican (Python-Markdown) admonitions put their body on indented lines
 * under the `!!! kind` line:
 *
 *     !!! note
 *         1. First
 *         2. Second
 *
 * CommonMark reads those lines as more text of the `!!! note` paragraph, so
 * a list, a code block or any other block in the body is lost at parse time,
 * before plugins run. This plugin wraps the parser. When a top-level
 * paragraph starts with `!!!` and runs over several lines, it rewrites those
 * lines as a blockquote with the indent removed (`> !!! note`, `> 1. First`,
 * ...) and parses the document again, so the body is real Markdown that the
 * rest of the pipeline (smartypants, link rewriting, highlighting) sees.
 * rehypePelicanAdmonitions then renders the blockquote as the admonition.
 * Lines are rewritten in place, so line numbers do not change.
 *
 * Only an admonition followed by a blank line or the end of the document is
 * rewritten. A line straight after it could join the blockquote: a
 * `>` line as more of it, a table row as plain text, since a lazy line cannot
 * start a table. Such an admonition stays one paragraph.
 */
export function remarkPelicanAdmonitionBlocks() {
    const parse = this.parser;

    this.parser = (doc, file) => {
        const tree = parse(doc, file);
        const admonitions = tree.children.filter(isMultiLineAdmonition);
        if (!admonitions.length) return tree;

        // [line, ending, line, ending, ..., line]: line n is at index 2 * (n - 1).
        const parts = String(doc).split(LINE_BREAK);
        let changed = false;
        for (const { position } of admonitions) {
            const { start, end } = position;
            const next = parts[2 * end.line];
            if (next !== undefined && next.trim() !== "") continue;

            parts[2 * (start.line - 1)] = `> ${parts[2 * (start.line - 1)]}`;
            for (let line = start.line + 1; line <= end.line; line++) {
                const index = 2 * (line - 1);
                parts[index] = `> ${parts[index].replace(BODY_INDENT, "")}`;
            }
            changed = true;
        }

        return changed ? parse(parts.join(""), file) : tree;
    };
}
