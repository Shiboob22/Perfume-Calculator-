// The two link shapes the app uses, so a row of actions never mixes faces or
// weights: the body face and a cobalt rule. The figures face (Courier) is for
// numbers and receipt lines only.
// `actionLink`: a row of actions under a card (44 px tall, the touch target).
// `inlineLink`: a quiet link inside a list row or a form's foot.
export const actionLink = "text-sm underline underline-offset-4 min-h-[44px] inline-flex items-center";
export const inlineLink = "text-xs underline underline-offset-4 min-h-[24px]";
