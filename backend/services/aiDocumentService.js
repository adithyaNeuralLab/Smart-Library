const STOP_WORDS = new Set([
    "the", "and", "for", "that", "this", "with", "from", "are", "was", "were", "have",
    "has", "had", "into", "about", "which", "their", "there", "these", "those", "will",
    "would", "could", "should", "been", "being", "also", "more", "most", "such", "than",
    "then", "when", "where", "while", "what", "used", "using", "between", "through"
]);

const splitSentences = (text) =>
    String(text || "")
        .replace(/\s+/g, " ")
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 25);

const extractKeywords = (text, topN = 10) => {
    const freq = new Map();
    const words = String(text || "")
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));

    for (const w of words) {
        freq.set(w, (freq.get(w) || 0) + 1);
    }

    return [...freq.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, topN)
        .map(([word, count]) => ({ concept: word, frequency: count }));
};

/**
 * Generates extractive chapter/section summary, key concepts, question bank, and practice quiz.
 */
const analyzeDocumentContent = (title, rawText) => {
    const text = String(rawText || "").trim();
    if (!text) {
        return {
            summary: `No extractable text was found in "${title}". Upload a text-searchable PDF or notes file to generate detailed AI summaries and quizzes.`,
            concepts: [],
            questionBank: [],
            quiz: []
        };
    }

    const sentences = splitSentences(text);
    const concepts = extractKeywords(text, 10);
    const topTerms = new Set(concepts.map((c) => c.concept));

    // Score sentences by keyword density & position
    const scored = sentences.map((sentence, idx) => {
        const tokens = sentence.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/);
        let score = idx < 2 ? 2 : 0;
        for (const t of tokens) {
            if (topTerms.has(t)) score += 1;
        }
        return { sentence, idx, score };
    });

    const summarySentences = scored
        .sort((a, b) => b.score - a.score)
        .slice(0, Math.min(5, sentences.length))
        .sort((a, b) => a.idx - b.idx)
        .map((s) => s.sentence);

    const summary =
        summarySentences.length > 0
            ? summarySentences.join(" ")
            : text.slice(0, 400);

    // Build conceptual question bank
    const questionBank = concepts.slice(0, 6).map((c, i) => ({
        id: i + 1,
        question: `Explain the role and significance of "${c.concept}" as discussed in ${title}.`,
        concept: c.concept
    }));

    // Build interactive fill-in-the-blank / MCQ practice quiz from key sentences
    const quiz = [];
    const candidateSentences = scored.slice(0, 8);
    const distractorPool = concepts.map((c) => c.concept);

    for (const item of candidateSentences) {
        if (quiz.length >= 5) break;
        const matchedConcept = concepts.find((c) =>
            new RegExp(`\\b${c.concept}\\b`, "i").test(item.sentence)
        );
        if (!matchedConcept) continue;

        const blanked = item.sentence.replace(
            new RegExp(`\\b${matchedConcept.concept}\\b`, "i"),
            "________"
        );
        const distractors = distractorPool
            .filter((d) => d !== matchedConcept.concept)
            .slice(0, 3);

        if (distractors.length < 2) continue;

        const options = [matchedConcept.concept, ...distractors].sort();
        quiz.push({
            id: quiz.length + 1,
            prompt: `Complete the statement: "${blanked}"`,
            options,
            correctAnswer: matchedConcept.concept
        });
    }

    return {
        summary,
        concepts: concepts.map((c) => c.concept),
        questionBank,
        quiz
    };
};

module.exports = {
    analyzeDocumentContent,
    extractKeywords
};
