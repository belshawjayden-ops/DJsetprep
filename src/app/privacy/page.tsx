import type { Metadata } from "next";
import { LegalList, LegalPage, LegalSection } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Privacy policy (draft)",
  description: "How DJ SetPrep handles your data.",
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="15 December 2026">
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
            If you create an account, we store your email, your track details (title, artist, BPM, key,
            energy and similar) and your sets, so you can use them on any device.
          </li>
          <li>
            Without an account, your library and sets stay in your own browser. Rekordbox XML files are
            always read in your browser. The file itself and your audio are never uploaded.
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

      <LegalSection title="Using the app without an account">
        <p>
          Your tracks, sets and settings are saved in your browser&apos;s storage on your device. They are
          not sent to us and we cannot see them. Clearing your browser&apos;s site data deletes them. This
          storage is needed for the feature you asked to use, so we do not ask for separate consent.
        </p>
      </LegalSection>

      <LegalSection title="Accounts">
        <p>When you create an account we store:</p>
        <LegalList>
          <li>your email address and a securely hashed password (we never see the password itself)</li>
          <li>
            the track details you import or enter: title, artist, BPM, key, energy, rating, genre,
            length and Rekordbox track ID
          </li>
          <li>
            a short fingerprint of each file&apos;s location, used only to spot tracks you have already
            imported. We do not store the file path itself, which can include folder names from your
            computer.
          </li>
          <li>your sets, running orders, notes and transition ratings</li>
          <li>basic sign-in records kept by our auth provider, such as when you last logged in and the IP address used</li>
        </LegalList>
        <p>
          We use this to provide the service you signed up for, which is our lawful basis (performance of
          a contract). We send account emails only: confirming your address and resetting your password.
        </p>
        <p>
          We keep your data while you have an account. You can download it or delete your account at
          any time from the Account page. Deleting your account removes your login, library and sets from
          our live database straight away. [Backup copies held by Supabase are removed within their backup
          retention period: confirm the period for our Supabase plan in legal review.]
        </p>
        <p>
          When you import a Rekordbox XML file, it is read inside your browser. Only the track details
          you choose to import are saved: in your account if you are logged in, otherwise only on your
          device.
        </p>
        <p>
          If you use &ldquo;Measure from audio&rdquo;, the music files you pick are read and analysed inside
          your browser and are never uploaded. Only the resulting 1 to 10 energy rating is saved to your
          library. A few numbers per track (such as loudness) are kept in your browser&apos;s storage so
          later measurements can be compared; they are not sent to us.
        </p>
      </LegalSection>

      <LegalSection title="Who processes data for us">
        <LegalList>
          <li>
            Supabase, which stores account, library, set and waitlist data and handles sign-in and account
            emails. Data region: Zurich, Switzerland.
          </li>
          <li>Vercel, which hosts the website and may keep short-lived server logs.</li>
          <li>An email service for launch emails. None is chosen yet; we will name it here before we send any.</li>
        </LegalList>
        <p>
          Switzerland is covered by UK adequacy regulations, so account and waitlist data can be stored there.
          Vercel is a US company and may process server logs in the US. For transfers like this we rely
          on [the UK Extension to the EU-US Data Privacy Framework or the provider&apos;s International Data
          Transfer Addendum: confirm in legal review].
        </p>
      </LegalSection>

      <LegalSection title="Cookies">
        <p>
          We do not set advertising or analytics cookies. If you log in, we set cookies whose names start
          with &quot;sb-&quot; to keep you signed in. They are strictly necessary for the account you asked
          for, so we do not ask for consent, and they are removed when you log out. Without an account, the
          workspace uses browser storage as described above.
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
