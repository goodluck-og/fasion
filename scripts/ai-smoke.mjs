// Smoke test: runs the real research + outreach prompts through OpenRouter.
// Usage: node scripts/ai-smoke.mjs   (reads OPENROUTER_* from the environment)
import { buildResearchMessages, buildMessageMessages } from '../lib/acquisition.js';
import { chat } from '../lib/openrouter.js';

const lead = {
  businessName: 'Demo Menswear Lagos',
  category: 'tailor',
  location: 'Yaba, Lagos',
  instagram: '@demomenswearlagos',
  notes: 'Busy bespoke menswear tailor, strong Instagram, no website.',
};

const research = await chat(buildResearchMessages(lead), { maxTokens: 400 });
console.log('MODEL:', research.model);
console.log('\n=== RESEARCH ===\n' + research.text);

const email = await chat(buildMessageMessages(lead, 'email', research.text), { maxTokens: 400 });
console.log('\n=== EMAIL ===\n' + email.text);

const call = await chat(buildMessageMessages(lead, 'call', research.text), { maxTokens: 500 });
console.log('\n=== CALL SCRIPT ===\n' + call.text);
