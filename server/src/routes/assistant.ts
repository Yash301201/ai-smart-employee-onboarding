import { Router } from 'express';
import { env } from '../config/env.js';
import { authenticate, type AuthRequest } from '../middleware/auth.js';
import { Assignment } from '../models/Assignment.js';
import { OnboardingDocument } from '../models/OnboardingDocument.js';
import { generateGroundedAnswer } from '../services/assistantService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { assistantQuestionSchema } from '../validators/requestSchemas.js';
import { buildOnboardingPrompt } from '../prompts/onboardingAssistant.js';

export const assistantRouter = Router();
assistantRouter.use(authenticate);
assistantRouter.post('/ask', asyncHandler(async (request, response) => {
  const parsed = assistantQuestionSchema.safeParse(request.body);
  if (!parsed.success) { response.status(400).json({ message: 'Ask a question between 3 and 1500 characters.' }); return; }
  const user = (request as AuthRequest).user!;
  const docs = await OnboardingDocument.find({ documentType: 'resource' }).select('title textContent').sort({ createdAt: -1 }).limit(12).lean();
  const assignments = await Assignment.find(user.role === 'admin' ? {} : { employee: user.id }).populate('plan', 'title description').limit(10).lean();
  const context = [
    ...docs.map((doc) => 'DOCUMENT: ' + doc.title + '\n' + doc.textContent),
    ...assignments.flatMap((item: any) => [
      'ONBOARDING PLAN: ' + (item.plan?.title ?? 'Plan') + '\n' + (item.plan?.description ?? ''),
      ...item.tasks.map((task: any) => 'TASK: ' + task.title + ' (' + task.status + ')\n' + task.description),
    ]),
  ].join('\n\n').slice(0, 24000);
  if (!env.GEMINI_API_KEY) {
    response.json({
      answer: context
        ? 'The AI assistant is not configured yet. Your onboarding resources are available in Documents and Tasks; an administrator can add a Gemini API key to enable grounded answers.'
        : 'The AI assistant is not configured yet, and there are no onboarding resources to reference. Please ask your administrator for help.',
      sources: docs.map((doc) => doc.title),
      configured: false,
    });
    return;
  }
  const answer = await generateGroundedAnswer(buildOnboardingPrompt(parsed.data.question, context));
  if (!answer) { response.status(502).json({ message: 'The onboarding assistant is temporarily unavailable. Try again later.' }); return; }
  response.json({ answer, sources: docs.map((doc) => doc.title), configured: true });
}));
