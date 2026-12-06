const fs = require("fs");
const zlib = require("zlib");

/**
 * Extracts readable text from plain-text or PDF buffers without external vulnerable packages.
 * Supports uncompressed PDF text operators and FlateDecode streams.
 * @param {string} filePath
 * @param {string} mimeType
 * @returns {string}
 */
const extractDocumentText = (filePath, mimeType = "") => {
    try {
        if (!filePath || !fs.existsSync(filePath)) return "";
        const buffer = fs.readFileSync(filePath);

        if (mimeType.startsWith("text/") || filePath.endsWith(".txt") || filePath.endsWith(".md")) {
            return buffer.toString("utf8").slice(0, 100000);
        }

        const raw = buffer.toString("latin1");
        const chunks = [];

        // Extract text from FlateDecode streams when possible
        const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
        let match;
        while ((match = streamRegex.exec(raw)) !== null && chunks.length < 40) {
            const streamBytes = Buffer.from(match[1], "latin1");
            let textContent = "";
            try {
                textContent = zlib.inflateSync(streamBytes).toString("latin1");
            } catch {
                textContent = match[1];
            }

            const literalStrings = textContent.match(/\(([^()\\]{2,200})\)/g);
            if (literalStrings) {
                for (const s of literalStrings) {
                    const cleaned = s.slice(1, -1).replace(/[^\x20-\x7E\n]/g, " ").trim();
                    if (cleaned.length > 1) chunks.push(cleaned);
                }
            }
        }

        if (chunks.length === 0) {
            const fallback = raw.match(/\(([^()\\]{3,160})\)/g) || [];
            for (const s of fallback.slice(0, 200)) {
                const cleaned = s.slice(1, -1).replace(/[^\x20-\x7E]/g, " ").trim();
                if (cleaned) chunks.push(cleaned);
            }
        }

        return chunks.join(" ").replace(/\s+/g, " ").trim().slice(0, 100000);
    } catch {
        return "";
    }
};

module.exports = { extractDocumentText };
