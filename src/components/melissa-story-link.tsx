import { LocaleLink as Link } from "@/components/locale-link";

type Props = { locale: "en" | "zh"; focus?: "driver" | "planning" | "brand" };

export function MelissaStoryLink({ locale, focus = "brand" }: Props) {
  const zh = locale === "zh";
  const description = focus === "driver"
    ? (zh ? "从大理到香格里拉：一家三口与私人司机同行六天的真实经历。" : "Six days on the road with a private driver, from Dali to Shangri-La.")
    : focus === "planning"
      ? (zh ? "一家三口如何将自由行与私人用车、门票预订和当地支持结合起来。" : "How a family of three combined independent sightseeing with private travel support.")
      : (zh ? "从出发前的沟通，到旅行途中的协助，读一段真实的云南旅行故事。" : "A real Yunnan journey, from pre-trip planning to personal support along the way.");
  return (
    <section className="shell" style={{ paddingBlock: "var(--space-6)" }} aria-label={zh ? "真实游客故事" : "Traveler story"}>
      <p className="kicker">{zh ? "真实游客故事 · 新加坡 · 2026年11月" : "TRAVELER STORY · SINGAPORE · NOVEMBER 2026"}</p>
      <p>{description}</p>
      <Link href="/traveler-stories/singapore-family-yunnan-private-tour" style={{ color: "var(--color-ink)", textDecoration: "underline", textUnderlineOffset: "3px" }}>
        {zh ? "阅读 Melissa 一家的12天云南旅行故事及原始评价 →" : "Read Melissa’s 12-day Yunnan story and original feedback →"}
      </Link>
    </section>
  );
}
