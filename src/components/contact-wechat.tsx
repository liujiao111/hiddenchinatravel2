"use client";

import Image from "next/image";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { WECHAT_ID, WECHAT_QR_IMAGE } from "@/lib/wechat-contact";

export function ContactWeChat() {
  const t = useTranslations("businessEnquiry.wechat");
  const [copyStatus, setCopyStatus] = useState("");

  async function copyId() {
    try {
      await navigator.clipboard.writeText(WECHAT_ID);
      setCopyStatus(t("copied"));
    } catch {
      setCopyStatus(t("copyFailed"));
    }
  }

  return (
    <article>
      <h3>{t("title")}</h3>
      <p>{t("description")}</p>
      <p><strong>{WECHAT_ID}</strong></p>
      <button className="button button-text" type="button" onClick={copyId}>{t("copy")}</button>
      {copyStatus ? <p role="status">{copyStatus}</p> : null}
      <details>
        <summary>{t("showQr")}</summary>
        <Image src={WECHAT_QR_IMAGE} alt={t("qrAlt")} width={888} height={1137} unoptimized />
      </details>
    </article>
  );
}
