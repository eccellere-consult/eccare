import Link from 'next/link';

export const metadata = {
  title: 'Privacy Policy — EC',
  description: 'How EC collects, uses, and protects your information.',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-5">
          <Link href="/" className="text-xl font-bold text-primary-600">
            EC <span className="font-normal text-text-secondary">— Just Easy.</span>
          </Link>
          <Link href="/login" className="text-sm font-semibold text-text-secondary hover:text-primary-600">
            Sign in
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-12 text-text">
        <h1 className="text-3xl font-bold text-text">Privacy Policy</h1>
        <p className="mt-2 text-sm text-text-secondary">Last updated: December 5, 2026</p>

        <p className="mt-8 leading-relaxed text-text-secondary">
          EC ("Just Easy.", "EC", "we", "us", or "our") is a care companion app for elders and the
          families who look after them, available at{' '}
          <a href="https://eccare.in" className="text-primary-600 underline">eccare.in</a> and as an
          Android app. This policy explains what information we collect through the EC website and
          mobile app, why we collect it, who we share it with, and the choices you have. It applies
          to elders, family members/caregivers, residents' association committees, service providers,
          and administrators using EC.
        </p>
        <p className="mt-4 leading-relaxed text-text-secondary">
          EC is built for real, sometimes urgent, situations — an emergency alert, a missed dose of
          medicine, a family member checking in. We've tried to write this policy as plainly as the
          app itself is designed to be used.
        </p>

        <Section title="1. Information We Collect">
          <SubHeading>Account &amp; profile information</SubHeading>
          <P>
            When you register, we collect your name and either a phone number or email address
            (used to sign in), along with a password or PIN, which we store only as a one-way
            cryptographic hash — we never store your password or PIN in plain text and cannot
            recover it for you. Elders and family members also give a date of birth, which decides
            which kind of account they get. Depending on what you choose to add, your profile may
            also include a photo, blood group, home address, city, state, pincode, preferred
            languages, and accessibility preferences (text size, high-contrast mode, voice output).
          </P>

          <SubHeading>Precise location</SubHeading>
          <P>
            EC reads your location only when you use something that needs it. It does not follow
            your location in the background. This happens when:
          </P>
          <Ul items={[
            'You ask for help — the SOS (“Need Help Now”), Ambulance or Police button, a community panic alert, or asking Arya to send an SOS. The location is saved with the alert and shown to the people who are alerted (see section 8). The Police button also prepares a WhatsApp message with a map link for you to send to your primary emergency contact.',
            'You save a place — registering a community, pinning your house, sharing your location while signing up, adding a local doctor’s place, or (for service providers) setting a shop location.',
            'You tag a pickup or drop point while booking a ride.',
          ]} />
          <P>
            A house location you save belongs to that house. It can be seen by members of your
            community in the neighbour directory, and by a shop or delivery partner bringing you an
            order.
          </P>

          <SubHeading>Camera, photos &amp; files</SubHeading>
          <P>
            EC asks for camera, photo or file access so you (or a family member managing your
            account) can photograph a prescription, add a profile photo, share family photos in
            Memories, attach a photo to a marketplace or rental listing, add health or insurance
            documents, or attach documents to a request for advice. Service providers use it for
            shop items, offers, certificates and identity documents. We only receive the photos and
            files you choose.
          </P>

          <SubHeading>Microphone &amp; voice</SubHeading>
          <P>
            The “Speak to Arya” voice assistant and voice-based Health Notes use your device’s
            microphone. Your speech is turned into text either by your browser’s own speech
            recognition (which the browser’s maker may process on its servers) or by sending a short
            recording to an AI provider (see section 3). EC does not keep the audio recording. What
            you ask Arya, the reply and any action taken are saved as voice history on your account,
            and a voice Health Note is saved as text.
          </P>

          <SubHeading>Contacts</SubHeading>
          <P>
            EC asks for access to your device’s contacts so you can quickly bring in a phone number
            when adding a family member, caregiver, emergency contact or other contact. We receive
            only the contacts you pick; we do not upload your address book in the background.
          </P>

          <SubHeading>Health information</SubHeading>
          <P>
            If you (or a linked family member with permission) use EC’s health features, we store
            what you enter: medicines and reminder schedules, appointments, health notes,
            prescription images and the details read from them, mood check-ins, family doctor and
            hospital details, insurance or coverage documents, and your emergency card (blood group,
            allergies, medical conditions, implants or devices, and notes). You and the family
            members you have linked and allowed to view your health information can see it. The one
            addition is the emergency card: for 15 minutes after an SOS alert, the family members
            and linked emergency contacts set to receive your alerts can read it, so they can tell
            an ambulance crew. It is not put in notifications and is not shown to your community
            committee.
          </P>

          <SubHeading>Family, caregiver &amp; community connections</SubHeading>
          <P>
            When you invite or accept a family member, we store that relationship and its
            permissions (for example, whether that person can view your health information or
            receives your SOS alerts). If you join a residents’ community, we store your membership,
            house or flat number, and the directory entries, notices, listings, chat messages,
            questions and reviews you post. Other members can see your name, phone number, house
            number and photo in the neighbour directory; you can switch your directory entry off in
            your community settings.
          </P>
          <P>
            If you apply to register a community, we collect your name, phone number, optional email
            and role, details and location of the place, and the supporting documents you attach, so
            that we can check and approve the application.
          </P>

          <SubHeading>Service providers, delivery partners &amp; home-care staff</SubHeading>
          <Ul items={[
            'Service providers — business name, category, description, service area, phone number, address, shop location, certificates or licences, and a backup contact.',
            'Delivery partners — vehicle type, the weight and distance you can cover, your free times, the UPI ID you give so you can be paid, and a payout account reference where one is set up.',
            'Home-care staff, entered by the provider who lists them — name, role, qualification, experience, languages, a short description, expected salary if given, and documents such as identity proof, certificates, police verification and a photo. We record only the last 4 digits of an Aadhaar number; please upload only a masked Aadhaar, which hides the first 8 digits.',
          ]} />
          <P>
            EC administrators use these details and documents to check and approve people. Elders
            and families see an approved home-care person’s name, role, qualification, experience,
            languages, description, approved rates, verification date and the provider’s business
            name, phone number and service area — not their documents, Aadhaar digits or expected
            salary.
          </P>

          <SubHeading>Payments &amp; bills</SubHeading>
          <P>
            Payments made through EC are processed by Razorpay, a third-party payment processor. EC
            does not receive or store your full card number, bank account details or UPI PIN. We keep
            the record of each transaction (what it was for, amount, status and date) for order
            history and receipts. We do store the UPI ID a delivery partner gives us for paying them,
            and, if you add a household bill, the biller’s name and your consumer number.
          </P>

          <SubHeading>Partner enquiries</SubHeading>
          <P>
            If you write to us from the Partner page (for example about CSR funding or sponsorship),
            we store your name, organisation, phone number, optional email and your message, and use
            them only to reply to you.
          </P>

          <SubHeading>Device &amp; usage information</SubHeading>
          <P>
            We collect a push-notification token so we can deliver reminders and alerts, and
            standard technical information (such as app version and device type) needed to keep EC
            working and to fix problems.
          </P>
        </Section>

        <Section title="2. How We Use Your Information">
          <P>We use the information above to:</P>
          <Ul items={[
            'Provide EC’s features — reminders, appointments, emergency alerts, family connection, community services, orders and deliveries.',
            'Alert the right people when you ask for help, and share your location with them for that purpose.',
            'Understand photos and speech using AI, so you do not have to type everything.',
            'Let your family or caregiver manage things on your behalf, where you have given them permission.',
            'Check and approve service providers, delivery partners, home-care staff and community applications.',
            'Process payments, and pay delivery partners what they have earned.',
            'Send you sign-in codes, reminders, alerts and messages about your account.',
            'Keep accounts secure and look into misuse, fraud or safety issues.',
            'Improve EC and fix problems.',
          ]} />
        </Section>

        <Section title="3. AI-Assisted Features">
          <P>EC uses AI to:</P>
          <Ul items={[
            'Read a prescription photo to help set up medicine reminders.',
            'Understand what you say or type to Arya, reply, and read the reply aloud.',
            'Greet an elder on the home screen.',
            'Draft a shop item or listing from a photo.',
            'Read a home-care worker’s certificate to help our administrator check it.',
            'Translate messages our team writes, and write health bulletins and daily quotes.',
          ]} />
          <P>
            For this, the photo, recording or words concerned are sent to an AI provider. When you
            use Arya, EC also sends today’s date, your language and name, the names and
            relationships of your family and emergency contacts, the names of your current
            medicines, and your upcoming appointments (doctor and date), so that Arya can understand
            a request such as calling your daughter. A home-screen greeting uses your name and any
            appointment due soon.
          </P>
          <P>
            Depending on the feature and which service is available, the provider may be Anthropic,
            OpenAI, Groq, xAI or Microsoft (Azure speech). They process the content to return a
            result to EC, under their own data-handling terms. EC does not use your health
            information or voice recordings to train AI models. AI can make mistakes: please check
            what it reads from a prescription before relying on it.
          </P>
        </Section>

        <Section title="4. How We Share Your Information">
          <P>We share information only in these situations:</P>
          <Ul items={[
            'With linked family members, caregivers and emergency contacts — according to the permissions you have given (for example, viewing health information or receiving SOS alerts).',
            'With your community — what you post in a shared space, and your directory entry, are visible to other members. A community panic alert also goes to your community’s committee and administrators.',
            'With shops, service providers and delivery partners — what they need for a request you make. For an order this includes your name, phone number, address and house location. A delivery partner who is offered a job sees the pickup and drop addresses, and gets phone numbers after accepting it.',
            'With an advertiser, when you ask about an offer — your name and message, and your phone number only if you tick the box to share it.',
            'With companies that run parts of EC for us — payments (Razorpay), AI (Anthropic, OpenAI, Groq, xAI, Microsoft), WhatsApp messages such as sign-in codes and payment links (Meta), email (Resend), file storage (Cloudflare), push notifications (Expo and Google Firebase) and website hosting (Hostinger). They receive what they need to provide that service.',
            'When required by law, or to protect the safety of a user or the public — for example, responding to a lawful request from a government authority.',
            'With your consent, or at your direction, for any other purpose.',
          ]} />
          <P>We do not sell your personal information.</P>
        </Section>

        <Section title="5. Data Security">
          <P>
            We use common industry measures to protect your information, including encrypted
            connections (HTTPS) for data in transit, one-way cryptographic hashing for passwords and
            PINs (bcrypt), and sign-in and permission checks on the screens that show health,
            location and family information. No method of transmission or storage is 100% secure,
            and we cannot guarantee absolute security.
          </P>
        </Section>

        <Section title="6. Data Retention">
          <P>
            We retain your information for as long as your account is active, or as needed to
            provide the service, comply with our legal obligations, resolve disputes, and enforce our
            agreements. You may request deletion of your account and associated data at any time (see
            "Your Rights" below); some information may be retained for a limited period where we have
            a legal or safety obligation to do so (for example, records of a completed payment).
          </P>
        </Section>

        <Section title="7. Your Rights and Choices">
          <Ul items={[
            'Access & correction — you can view and update most of your profile and health information directly in the app, or ask a linked family member with the right permission to do so.',
            'Deletion — elders and family members can delete their account themselves at any time: sign in, open Profile and choose “Delete my account”. Service providers, community administrators who are the only one in charge, and anyone who cannot sign in can email us at the address below. What is removed and what is kept is set out at eccare.in/delete-account.',
            'Permission controls — you can grant or revoke a linked family member’s access to your health information or SOS notifications at any time from within the app.',
            'Device permissions — you can allow or deny EC’s access to location, camera, microphone, contacts, and notifications at any time from your device’s settings. Denying a permission may limit the related feature (for example, the SOS button will still dial for help, but won’t be able to share your location).',
            'Marketing — EC does not currently send marketing communications; the notifications we send relate directly to reminders, alerts, and account activity.',
          ]} />
        </Section>

        <Section title="8. Emergency (SOS) Data — A Special Note">
          <P>
            EC’s emergency features exist to get real help to a real person quickly. Pressing SOS,
            Ambulance or Police alerts the family members and emergency contacts you have set to
            receive alerts, with your location if your device gives it, even if you have not given
            them wider access to your account. A community panic alert also reaches your community’s
            committee and administrators, who can see your name, phone number and the location of
            the alert, but not your medical details. EC administrators can see alerts too. EC is not
            a substitute for calling your local emergency services directly if you are able to.
          </P>
        </Section>

        <Section title="9. Children's Privacy">
          <P>
            EC is designed for use by elders and their adult family members/caregivers, and is not
            directed at children. We do not knowingly collect personal information from anyone under
            18. If you believe a child has provided us with personal information, please contact us
            and we will remove it.
          </P>
        </Section>

        <Section title="10. International Users & Governing Law">
          <P>
            EC is built primarily for use in India, and your information is processed in accordance
            with applicable Indian law, including the Digital Personal Data Protection Act, 2023,
            where it applies. If you use EC from outside India, your information may be transferred
            to and processed in India. Some of the companies listed in section 4 may process
            information on servers outside India.
          </P>
        </Section>

        <Section title="11. Changes to This Policy">
          <P>
            We may update this policy from time to time as EC's features change. We'll update the
            "Last updated" date above when we do, and, for material changes, we'll let you know
            through the app.
          </P>
        </Section>

        <Section title="12. Contact Us">
          <P>
            If you have questions about this policy, or want to exercise any of the rights described
            above, contact us at{' '}
            <a href="mailto:contact@eccare.in" className="text-primary-600 underline">
              contact@eccare.in
            </a>.
          </P>
        </Section>

        <div className="mt-16 border-t border-border pt-8 text-center text-sm text-text-secondary">
          <Link href="/terms" className="text-primary-600 hover:underline">
            Terms &amp; Conditions
          </Link>
          {' · '}
          <Link href="/" className="text-primary-600 hover:underline">Back to EC</Link>
        </div>
      </main>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold text-text">{title}</h2>
      <div className="mt-3 flex flex-col gap-3">{children}</div>
    </section>
  );
}

function SubHeading({ children }: { children: React.ReactNode }) {
  return <h3 className="mt-2 text-base font-bold text-text">{children}</h3>;
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="leading-relaxed text-text-secondary">{children}</p>;
}

function Ul({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-2 pl-5 leading-relaxed text-text-secondary">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}
