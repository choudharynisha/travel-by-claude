import { describe, expect, it } from 'vitest';
import { emptyProfile } from '../db/types';
import { buildPrompt, parseClaudeReply } from './prompt';

describe('buildPrompt', () => {
  it('includes profile details and the request', () => {
    const p = buildPrompt({ ...emptyProfile(), interests: ['diving'] }, [], 'A week in Asia', 3);
    expect(p).toContain('diving');
    expect(p).toContain('A week in Asia');
    expect(p).toContain('Recommend 3');
  });
});

describe('parseClaudeReply', () => {
  it('parses a fenced JSON array wrapped in prose', () => {
    const reply = 'Here you go!\n```json\n[{"title":"Komodo","kind":"activity","tags":["Diving"," Wildlife"],"budget":"comfort","link":"javascript:alert(1)"}]\n```\nEnjoy!';
    const [d] = parseClaudeReply(reply);
    expect(d.title).toBe('Komodo');
    expect(d.tags).toEqual(['diving', 'wildlife']);
    expect(d.budget).toBe('comfort');
    expect(d.link).toBe('');
    expect(d.source).toBe('claude');
  });

  it('accepts {"recommendations": [...]} and coerces unknown kinds', () => {
    const [d] = parseClaudeReply('{"recommendations":[{"name":"X","kind":"spaceship"}]}');
    expect(d.title).toBe('X');
    expect(d.kind).toBe('other');
  });

  it('throws a helpful error on garbage', () => {
    expect(() => parseClaudeReply('no json here')).toThrow(/JSON/);
  });
});
