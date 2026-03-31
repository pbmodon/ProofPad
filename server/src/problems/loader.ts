import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import type { ProofProblem, ProblemSummary } from '../types.js';

const PROBLEMS_DIR = join(import.meta.dirname, '../../problems');

export function loadProblem(id: string): ProofProblem | null {
  try {
    const filePath = join(PROBLEMS_DIR, `${id}.json`);
    const data = readFileSync(filePath, 'utf-8');
    return JSON.parse(data) as ProofProblem;
  } catch {
    return null;
  }
}

export function listProblems(): string[] {
  try {
    return readdirSync(PROBLEMS_DIR)
      .filter(f => f.endsWith('.json'))
      .map(f => f.replace('.json', ''));
  } catch {
    return [];
  }
}

export function listProblemSummaries(): ProblemSummary[] {
  const ids = listProblems();
  const summaries: ProblemSummary[] = [];
  for (const id of ids) {
    const problem = loadProblem(id);
    if (problem) {
      summaries.push({
        id: problem.id,
        title: problem.title,
        description: problem.description,
        difficulty: problem.difficulty,
        source: problem.source,
        chapter: problem.chapter,
        topic: problem.topic,
        tags: problem.tags,
      });
    }
  }
  return summaries;
}
