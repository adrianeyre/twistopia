import { z } from 'zod';

// The page's security policy blocks code made from text, so zod must not even try to make any.
z.config({ jitless: true });

export { z };
