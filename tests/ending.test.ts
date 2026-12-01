import { hasGlyph, textWidth } from '../src/art/font';
import { moodFor } from '../src/audio/score';
import { DEFEAT_SLIDES, VICTORY_SLIDES } from '../src/config/ending';
import { VIEW } from '../src/config/view';

test('both endings tell their story', () => {
  const text = (list: typeof VICTORY_SLIDES) => list.flatMap((s) => s.lines).join(' ');
  expect(text(VICTORY_SLIDES)).toContain('AVENGED YOUR UNCLE');
  expect(text(VICTORY_SLIDES)).toContain('NEW BARON');
  expect(text(DEFEAT_SLIDES)).toContain('GAME OVER');
});

test('every ending caption can be drawn and fits at double size', () => {
  for (const line of [...VICTORY_SLIDES, ...DEFEAT_SLIDES].flatMap((s) => s.lines)) {
    expect([...line].filter((ch) => !hasGlyph(ch))).toEqual([]);
    expect(textWidth(line) * 2).toBeLessThanOrEqual(VIEW.W - 20);
  }
});

test('the music turns grim for a defeat', () => {
  expect(moodFor(['intro'], 'overrun')).toBe('danger');
  expect(moodFor(['intro'], 'grave')).toBe('danger');
  expect(moodFor(['intro'], 'throne')).toBe('story');
});
