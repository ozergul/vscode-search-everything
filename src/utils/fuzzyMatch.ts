import { FuzzyMatchResult } from '../types';

export function fuzzyMatch(query: string, target: string): FuzzyMatchResult | null {
    if (!query) {
        return { score: 0, matchIndices: [] };
    }

    const queryLower = query.toLowerCase();
    const targetLower = target.toLowerCase();

    // Exact match - highest priority
    if (targetLower === queryLower) {
        const matchIndices = Array.from({ length: target.length }, (_, i) => i);
        return { score: 100000, matchIndices };
    }

    // Prefix match - very high priority
    if (targetLower.startsWith(queryLower)) {
        const matchIndices = Array.from({ length: query.length }, (_, i) => i);
        const score = 50000 + (query.length / target.length) * 1000;
        return { score, matchIndices };
    }

    // Contiguous substring match - high priority
    const substringIndex = targetLower.indexOf(queryLower);
    if (substringIndex !== -1) {
        const matchIndices = Array.from({ length: query.length }, (_, i) => substringIndex + i);
        // Prefer matches earlier in the string
        const positionBonus = (1 - substringIndex / target.length) * 500;
        const score = 10000 + positionBonus + (query.length / target.length) * 500;
        return { score, matchIndices };
    }

    // Fuzzy match with word boundary detection
    let queryIndex = 0;
    let targetIndex = 0;
    const matchIndices: number[] = [];
    let score = 0;
    let consecutiveCount = 0;
    let lastMatchIndex = -1;

    while (queryIndex < queryLower.length && targetIndex < targetLower.length) {
        if (queryLower[queryIndex] === targetLower[targetIndex]) {
            matchIndices.push(targetIndex);

            // Consecutive match bonus (VS Code heavily rewards this)
            if (lastMatchIndex === targetIndex - 1) {
                consecutiveCount++;
                score += consecutiveCount * 15; // Increasing bonus for longer sequences
            } else {
                consecutiveCount = 1;
            }

            // Word boundary bonus (start of word)
            if (targetIndex === 0) {
                score += 25; // Start of string
            } else {
                const prevChar = target[targetIndex - 1];
                const currChar = target[targetIndex];
                // After separator (_, -, ., /, space)
                if (/[_\-./\s]/.test(prevChar)) {
                    score += 20;
                }
                // CamelCase boundary
                else if (prevChar === prevChar.toLowerCase() && currChar === currChar.toUpperCase() && currChar !== currChar.toLowerCase()) {
                    score += 18;
                }
            }

            // Base score for match
            score += 5;
            lastMatchIndex = targetIndex;
            queryIndex++;
        }
        targetIndex++;
    }

    // All query characters must match
    if (queryIndex !== queryLower.length) {
        return null;
    }

    // Length bonus - prefer shorter filenames (VS Code behavior)
    const lengthBonus = Math.max(0, 50 - target.length);
    score += lengthBonus;

    // Compactness bonus - matches closer together are better
    if (matchIndices.length > 1) {
        const spread = matchIndices[matchIndices.length - 1] - matchIndices[0];
        const compactness = query.length / (spread + 1);
        score += compactness * 100;
    }

    return { score, matchIndices };
}

export function sortByScore<T extends { score: number }>(results: T[]): T[] {
    return results.sort((a, b) => b.score - a.score);
}
