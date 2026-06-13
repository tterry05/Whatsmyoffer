"use client";

import HCaptcha from "@hcaptcha/react-hcaptcha";
import { useRef } from "react";

export function HcaptchaWidget({
  onVerify,
}: {
  onVerify: (token: string) => void;
}) {
  const ref = useRef<HCaptcha>(null);
  const siteKey = process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY;
  if (!siteKey) return null;

  return (
    <HCaptcha
      ref={ref}
      sitekey={siteKey}
      onVerify={onVerify}
      onExpire={() => ref.current?.resetCaptcha()}
    />
  );
}
