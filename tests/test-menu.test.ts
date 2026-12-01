import { showTestMenu } from '../src/config/test-menu';

test('the test entries are hidden unless the address asks for them', () => {
  expect(showTestMenu('')).toBe(false);
  expect(showTestMenu('?gallery=1')).toBe(false);
  expect(showTestMenu('?test')).toBe(true);
});
