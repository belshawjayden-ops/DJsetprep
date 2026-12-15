import type { Metadata } from "next";
import { LegalList, LegalPage, LegalSection } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Privacy policy (draft)",
  description: "How DJ SetPrep handles your data.",
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="11 December 2026">
      <LegalSection title="Who we are">
        <p>
          DJ SetPrep is run by Jayden Belshaw, based in the UK, who is the controller of the personal
          data described here. Contact: belshawjayden@gmail.com.
        </p>
      </LegalSection>

      <LegalSection title="The short version">
        <LegalList>
          <li>If you join the waitlist, we store your email address so we can tell you about launch.</li>
          <li>
            Your music library and sets stay in your own browser. Rekordbox XML files are read in your
            browser and are not uploaded to us.
          </li>
          <li>We do not sell your data, run advertising trackers or use analytics today.</li>
        </LegalList>
      </LegalSection>

      <LegalSection title="Waitlist">
        <p>When you join the waitlist we collect:</p>
        <LegalList>
          <li>your email address</li>
          <li>the DJ software you use, if you choose to tell us</li>
          <li>the wording you agreed to and the time you signed up</li>
        </LegalList>
        <p>
          We use this only to email you about the launch and early access. Our lawful basis is your
          consent. You can withdraw it at any time by emailing belshawjayden@gmail.com or using the
          unsubscribe link in any email, and we will delete your details.
        </p>
        <p>
          We keep waitlist details until you unsubscribe, or for 12 months after public launch,
          whichever comes first.
        </p>
      </LegalSection>

      <LegalSection title="Local workspace">
        <p>
          The workspace currently runs in local mode. Your tracks, sets and settings are saved in your
          browser&apos;s storage on your device. They are not sent to us and we cannot see them.
          Clearing your browser&apos;s site data deletes them. This storage is needed for the feature you
          asked to use, so we do not ask for separate consent.
        </p>
        <p>
          When you import a Rekordbox XML file, it is read inside your browser. Only the track details
          you choose to import are saved, and only on your device. The file may contain file paths from
          your computer: these stay on your device too.
        </p>
      </LegalSection>

      <LegalSection title="Accounts (coming later)">
        <p>
          When accounts launch, your library and sets will be stored on our servers so you can use them
          on more than one device. We will update this policy before that happens and explain what
          changes.
        </p>
      </LegalSection>

      <LegalSection title="Who processes data for us">
        <LegalList>
          <li>Supabase, which stores the waitlist database. Data region: Zurich, Switzerland.</li>
          <li>Vercel, which hosts the website and may keep short-lived server logs.</li>
          <li>An email service for launch emails. None is chosen yet; we will name it here before we send any.</li>
        </LegalList>
        <p>
          Switzerland is covered by UK adequacy regulations, so waitlist data can be stored there.
          Vercel is a US company and may process server logs in the US. For transfers like this we rely
          on [the UK Extension to the EU-US Data Privacy Framework or the provider&apos;s International Data
          Transfer Addendum: confirm in legal review].
        </p>
      </LegalSection>

      <LegalSection title="Cookies">
        <p>
          We do not set advertising or analytics cookies. The workspace uses browser storage as
          described above. If we add cookies later, for example for sign-in, we will list them here.
        </p>
      </LegalSection>

      <LegalSection title="Your rights">
        <p>
          Under UK data protection law you can ask for a copy of your data, ask us to correct or delete
          it, object to how we use it, or withdraw consent. Email belshawjayden@gmail.com. We will reply
          within one month.
        </p>
        <p>
          If you are unhappy with how we handle your data, you can complain to the Information
          Commissioner&apos;s Office at ico.org.uk.
        </p>
      </LegalSection>

      <LegalSection title="Changes">
        <p>If we change this policy we will update the date at the top of this page.</p>
      </LegalSection>
    </LegalPage>
  );
}
