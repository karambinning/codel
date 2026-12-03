// Cloudflare Pages Function: every /api/* request goes to the shared handler.
import { handle } from '../../api/handler.js';

export const onRequest = ({ request, env }) => handle(request, env);
