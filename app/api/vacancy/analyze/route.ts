import { respond } from '@/server/api/common';
import { analyzeVacancy } from '@/server/api/analyze';

export const POST = (request: Request) => respond(request, analyzeVacancy);
