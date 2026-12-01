/** The ending slides and the test scenario stay off the title menu unless the address has ?test. */
export const showTestMenu = (search: string): boolean => new URLSearchParams(search).has('test');
