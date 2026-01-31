import { FuzzyMatchResult } from '../types';

export function fuzzyMatch(query: string, target: string): FuzzyMatchResult | null {
    if (!query) {
        return { score: 0, matchIndices: [] };
    }

    const queryLower = query.toLowerCase();
    const targetLower = target.toLowerCase();

    let queryIndex = 0;
    let targetIndex = 0;
    const matchIndices: number[] = [];
    let score = 0;
    let consecutiveBonus = 0;

    while (queryIndex < queryLower.length && targetIndex < targetLower.length) {
        if (queryLower[queryIndex] === targetLower[targetIndex]) {
            matchIndices.push(targetIndex);

            // Consecutive match bonus
            if (matchIndices.length > 1 && targetIndex === matchIndices[matchIndices.length - 2] + 1) {
                consecutiveBonus += 5;
            }

            // Start of word bonus (after separator or at beginning)
            if (targetIndex === 0 || /[^a-zA-Z0-9]/.test(target[targetIndex - 1])) {
                score += 10;
            }

            // CamelCase match bonus
            if (targetIndex > 0 && target[targetIndex] === target[targetIndex].toUpperCase() &&
                target[targetIndex] !== target[targetIndex].toLowerCase()) {
                score += 8;
            }

            score += 1;
            queryIndex++;
        }
        targetIndex++;
    }

    // All query characters must match
    if (queryIndex !== queryLower.length) {
        return null;
    }

    // Apply bonuses and penalties
    score += consecutiveBonus;
    score -= (targetIndex - matchIndices.length) * 0.1; // Gap penalty
    score *= 100 / Math.max(target.length, 1); // Normalize by length

    return { score, matchIndices };
}

export function sortByScore<T extends { score: number }>(results: T[]): T[] {
    return results.sort((a, b) => b.score - a.score);
}
