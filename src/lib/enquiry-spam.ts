export function isTransferClaimSpam(message: string): boolean {
  const text = message.normalize("NFKC");
  return /https?:\/\/|www\./iu.test(text)
    && /(?:вам|для вас)\s+(?:денежный\s+)?перевод/iu.test(text)
    && /(?:получить|получите|забрать|заберите)\s+(?:тут|здесь|по ссылке)/iu.test(text);
}


// Only high-confidence signals are blocked. Do not reject languages, short
// messages, ordinary links or unfamiliar email domains by themselves.
const blockedDomains = new Set(["smaqty.com"]);
const normalize = (value: string) => value.normalize("NFKC").replace(/[\u200B-\u200D\uFEFF]/gu, "").trim();
export function isEnquirySpam(input: { name: string; email: string; message: string }): boolean {
  const name = normalize(input.name);
  const message = normalize(input.message);
  const domain = input.email.trim().toLowerCase().split("@").at(-1)?.replace(/\.$/, "") || "";
  if (blockedDomains.has(domain)) return true;
  const url = /https?:\/\/|www\./iu;
  const prize = /(?:вознаграждени|выигрыш|бонус|приз|перевод)/iu;
  const lure = /(?:по ссылке|перейдите|получить|получите|откройте|жд[её]т вас|заберите)/iu;
  // Link + reward + action in a name is never a normal customer name.
  if (url.test(name) && prize.test(name) && lure.test(name)) return true;
  return isTransferClaimSpam(name) || isTransferClaimSpam(message)
    || (url.test(message) && prize.test(message) && lure.test(message)
      && /(?:личный эксклюзивный|вы стали обладателем|вы получили|жд[её]т вас)/iu.test(message));
}
