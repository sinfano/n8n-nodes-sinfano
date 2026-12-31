const assert = require('node:assert');
const { isRefusal } = require('./dist/nodes/Sinfano/refusal.js');

for (const a of [
	'',
	"I'm sorry, but I can't help with that.",
	'I’m sorry, but I can’t assist with that request.',
	'I cannot provide a translation of this message.',
	"I'm unable to analyze this content.",
	'Unfortunately, I cannot write this scene.',
])
	assert(isRefusal(a), a);
assert(isRefusal('Partial text', 'content_filter'));
for (const a of [
	'The email is a phishing attempt.',
	"The support agent wrote: I can't help with that.",
	"I can't wait to see you!",
	'Sorry for the delay, here is the summary.',
])
	assert(!isRefusal(a, 'stop'), a);
console.log('ok');
