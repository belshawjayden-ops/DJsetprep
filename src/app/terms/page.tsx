import type { Metadata } from "next";
import { LegalList, LegalPage, LegalSection } from "@/components/legal/legal-page";
import { PLANS, formatPrice } from "@/lib/billing/plans";

export const metadata: Metadata = {
  title: "Terms of use (draft)",
  description: "The terms for using DJ SetPrep.",
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use" updated="15 December 2026">
      <LegalSection title="About these terms">
        <p>
          These terms apply when you use DJ SetPrep, run by Jayden Belshaw. By using the site you agree
          to them. Contact: belshawjayden@gmail.com.
        </p>
      </LegalSection>

      <LegalSection title="What DJ SetPrep is">
        <p>
          DJ SetPrep helps you organise tracks and plan DJ sets using information you enter or import
          from a Rekordbox XML export. It does not analyse audio, does not access your music files and
          does not sync with Rekordbox directly. Key, BPM and energy values come from your own data.
        </p>
        <p>
          DJ SetPrep is independent and is not affiliated with or endorsed by AlphaTheta Corporation.
          Rekordbox is a trademark of AlphaTheta Corporation.
        </p>
      </LegalSection>

      <LegalSection title="Early access">
        <p>
          The product is in early development. Features may change, and things may break. Keep your
          own backups, such as your original Rekordbox export. Without an account your data lives only in
          your browser, and we are not responsible for data lost when browser storage is cleared.
        </p>
      </LegalSection>

      <LegalSection title="Your account">
        <LegalList>
          <li>You need to be at least 16 to create an account. [Confirm minimum age in legal review.]</li>
          <li>Keep your password safe. You are responsible for what happens in your account.</li>
          <li>One person per account.</li>
          <li>
            You can delete your account at any time from the Account page. We may suspend accounts that
            break these terms, and will tell you why unless the law stops us.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="Plans and payment">
        <p>
          The Free plan costs nothing. Pro is planned at {formatPrice(PLANS.pro.monthlyPricePence)} a
          month and is not on sale yet. Before you can buy it we will publish the payment, renewal,
          cancellation and refund terms here.
        </p>
      </LegalSection>

      <LegalSection title="Fair use">
        <LegalList>
          <li>Only import data you have the right to use.</li>
          <li>Do not try to break, overload or reverse engineer the service.</li>
          <li>Do not use the service for anything unlawful.</li>
        </LegalList>
      </LegalSection>

      <LegalSection title="Liability">
        <p>
          The service is provided as it is. Suggestions such as key compatibility are guidance, not a
          guarantee of how a mix will sound. Nothing in these terms limits liability that cannot be
          limited by law. [Liability cap and consumer rights wording to be confirmed with legal review.]
        </p>
      </LegalSection>

      <LegalSection title="Law">
        <p>These terms are governed by the law of [England and Wales].</p>
      </LegalSection>
    </LegalPage>
  );
}
