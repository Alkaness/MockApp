import { respond } from '@/server/api/common';
import { evaluateInterview } from '@/server/api/evaluate';

export const POST = (request: Request) => respond(request, evaluateInterview);
