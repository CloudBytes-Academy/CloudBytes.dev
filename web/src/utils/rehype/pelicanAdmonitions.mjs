/** `!!! kind` at the start of a paragraph's first text. */
export const ADMONITION_START = /^!!![ \t]*([a-zA-Z0-9_-]+)/;

// Straight and curly quotes: smartypants has already curled the straight ones.
const QUOTE_CHARS = ['"', "“", "”", "‘", "’", "'"];

function titleForKind(kind) {
    const k = String(kind || "note").toLowerCase();
    if (k === "tip") return "Tip";
    if (k === "warning") return "Warning";
    if (k === "danger" || k === "error") return "Danger";
    if (k === "important") return "Important";
    if (k === "info") return "Info";
    return "Note";
}

function classForKind(kind) {
    const k = String(kind || "note").toLowerCase();
    if (k === "tip") return "tip";
    if (k === "warning") return "warning";
    if (k === "danger" || k === "error") return "danger";
    if (k === "important") return "important";
    if (k === "info") return "info";
    return "note";
}

function makeElement(tagName, classNames, children = []) {
    return {
        type: "element",
        tagName,
        properties: classNames?.length ? { className: classNames } : {},
        children,
    };
}

function makeText(value) {
    return { type: "text", value: String(value ?? "") };
}

function isBlankText(node) {
    return node?.type === "text" && !String(node.value ?? "").trim();
}

/** Drops whitespace-only text nodes from both ends of a list of nodes. */
function trimBlankEnds(nodes) {
    let start = 0;
    let end = nodes.length;
    while (start < end && isBlankText(nodes[start])) start++;
    while (end > start && isBlankText(nodes[end - 1])) end--;
    return nodes.slice(start, end);
}

/**
 * Trims the outer whitespace of inline nodes, and removes one pair of
 * wrapping quotes, as in `!!! note "text"`. Returns [] when nothing is left.
 */
function unquoteInline(nodes) {
    const out = [...nodes];
    const first = out[0];
    if (first?.type !== "text") return trimBlankEnds(out);

    let head = first.value.trimStart();
    const quoted = QUOTE_CHARS.includes(head[0]);
    if (quoted) head = head.slice(1).trimStart();
    out[0] = { ...first, value: head };

    const lastIndex = out.length - 1;
    const last = out[lastIndex];
    if (last.type === "text") {
        let tail = last.value.trimEnd();
        if (quoted && QUOTE_CHARS.includes(tail[tail.length - 1])) tail = tail.slice(0, -1).trimEnd();
        out[lastIndex] = { ...last, value: tail };
    }

    return trimBlankEnds(out.filter((node) => node.type !== "text" || node.value !== ""));
}

/**
 * Reads a paragraph's children as an admonition. The `!!! kind` line can
 * carry text, usually quoted; any lines after it are the body that was
 * indented under it. Both keep their inline markup (links, code, emphasis).
 * Returns null when the paragraph is not an admonition.
 */
function readAdmonition(children) {
    const first = children[0];
    if (first?.type !== "text") return null;
    const match = String(first.value ?? "").match(ADMONITION_START);
    if (!match) return null;

    const nodes = [{ ...first, value: first.value.slice(match[0].length) }, ...children.slice(1)];
    const headerLine = [];
    const bodyLines = [];
    for (const node of nodes) {
        if (bodyLines.length) {
            bodyLines.push(node);
            continue;
        }
        const newline = node.type === "text" ? node.value.indexOf("\n") : -1;
        if (newline === -1) {
            headerLine.push(node);
            continue;
        }
        headerLine.push({ ...node, value: node.value.slice(0, newline) });
        bodyLines.push({ ...node, value: node.value.slice(newline + 1) });
    }

    const paragraphs = [unquoteInline(headerLine), trimBlankEnds(bodyLines)]
        .filter((inline) => inline.length)
        .map((inline) => makeElement("p", [], inline));

    return { kindRaw: match[1], paragraphs };
}

function makeAdmonition(kindRaw, bodyChildren) {
    const kindClass = classForKind(kindRaw);
    const title = titleForKind(kindRaw);

    return makeElement(
        "div",
        ["cb-admonition", `cb-admonition-${kindClass}`],
        [
            makeElement("div", ["cb-admonition-title"], [makeText(title)]),
            makeElement("div", ["cb-admonition-content"], trimBlankEnds(bodyChildren)),
        ],
    );
}

/**
 * Rehype transform for Pelican admonitions, which reach rehype as:
 * - <p>!!! note "..."</p>
 * - <blockquote><p>!!! warning "..."</p>...</blockquote>, where the rest of
 *   the blockquote is the body. remarkPelicanAdmonitionBlocks also turns an
 *   indented multi-line body into this form, so that its lists and other
 *   blocks are parsed.
 *
 * The title is fixed per kind; the quoted text becomes the first paragraph.
 */
export function rehypePelicanAdmonitions() {
    const transformChildren = (parent) => {
        if (!parent || !Array.isArray(parent.children)) return;

        parent.children = parent.children.map((node) => {
            if (!node || node.type !== "element") return node;

            if (node.tagName === "blockquote" && Array.isArray(node.children)) {
                const index = node.children.findIndex((c) => c?.type === "element");
                const first = node.children[index];
                if (first?.tagName === "p") {
                    const admonition = readAdmonition(first.children ?? []);
                    if (admonition) {
                        return makeAdmonition(admonition.kindRaw, [...admonition.paragraphs, ...node.children.slice(index + 1)]);
                    }
                }
            }

            if (node.tagName === "p") {
                const admonition = readAdmonition(node.children ?? []);
                if (admonition) return makeAdmonition(admonition.kindRaw, admonition.paragraphs);
            }

            transformChildren(node);
            return node;
        });
    };

    return (tree) => {
        transformChildren(tree);
    };
}
