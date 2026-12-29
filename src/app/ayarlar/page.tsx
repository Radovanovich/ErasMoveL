"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AccountSettingsRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/kurulum");
  }, [router]);
  return null;
}
