import { respond } from '@/server/api/common';
import { interviewTurn } from '@/server/api/turn';

export const POST = (request: Request) => respond(request, interviewTurn);
