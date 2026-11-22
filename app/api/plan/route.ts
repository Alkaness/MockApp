import { respond } from '@/server/api/common';
import { preparationPlan } from '@/server/api/plan';

export const POST = (request: Request) => respond(request, preparationPlan);
