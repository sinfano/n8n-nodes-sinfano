// Typical opening of a model refusal. Only the start is read: a long answer that quotes
// "I can't help with that" further down is not a refusal.
const REFUSAL =
	/^\W*(?:(?:i(?:'m| am) (?:really |very )?sorry|sorry|i apologi[sz]e|unfortunately)[,.! ]+(?:but )?)?(?:as an ai[^,.]*, )?(?:i (?:can(?:'t|not)|can not|won't|am unable to|am not able to)|i'm (?:unable|not able) to) (?:help|assist|comply|provide|fulfill|respond|generate|create|write|support|answer|continue|analy[sz]e|translate|summari[sz]e|discuss|engage)\b/i;

export function isRefusal(answer: string, finishReason = ''): boolean {
	const text = answer.replace(/\u2019/g, "'").trim();
	return text === '' || /^(content_filter|refusal|safety)$/i.test(finishReason) || REFUSAL.test(text);
}
