import type { Metadata } from 'next'
import { LegalPage, Part } from '@/components/LegalPage'

export const metadata: Metadata = { title: 'Privacy Policy' }

export default function Page() {
  return (
    <LegalPage page="privacy">
      <Part title="Saved on your phone" short="Your settings, lists and reports are kept here, not on a server.">
        <ul>
          <li>Your settings: town, barangay if you typed one, language, display choices, and your agreement to these policies</li>
          <li>Your go-bag list, reports, votes, and the name you use in I&apos;m Safe</li>
          <li>The names and mobile numbers of people you add to text. KaBahay never sends this list anywhere. If you choose from your contacts, it sees only the people you pick</li>
          <li>If you use My Circle: its invite, your sharing choices, and the last updates from the people in it</li>
          <li>The last weather forecast and warnings, so they work offline</li>
        </ul>
        <p>Your reports are not sent to us or to anyone else.</p>
      </Part>
      <Part title="Your location" short="Used only when you tap a button for it.">
        <p>
          KaBahay asks for your location only when you tap one of these, and your phone asks you first:
        </p>
        <ul>
          <li>
            <strong>Use my location</strong>, in Shelters, sorts evacuation centers. When you choose your town, it finds the nearest ones on your phone. It is not saved or sent.
          </li>
          <li>
            <strong>Include my GPS location</strong>, in I&apos;m Safe, puts your position in the message and link you make. You choose who gets them.
          </li>
          <li>
            <strong>Share my location</strong>, in My Circle, sends your position to your circle, then again at the interval you choose while that
            screen is open, until you stop or the time you chose runs out.
          </li>
        </ul>
      </Part>
      <Part title="My Circle" short="Locked on your phone first. Only people with the invite can read it.">
        <p>
          When you share, your name, status and when you chose it, barangay, position, battery level and the time are locked (encrypted) on your phone, then sent to a small
          server that KaBahay runs on Cloudflare. The key is in the invite. The server never receives it, so it cannot read your update. Anyone who has
          the invite can, so send it only to people you trust.
        </p>
        <ul>
          <li>Only your latest update is kept. It stops being shown when your sharing time ends or within 72 hours, and is then erased.</li>
          <li>If KaBahay is closed or has no signal when your sharing time ends, your last update can stay up to an hour longer.</li>
          <li>&ldquo;Stop sharing&rdquo; and &ldquo;Leave circle&rdquo; erase it right away. If there is no signal, KaBahay tells you it is still there.</li>
          <li>To stop abuse, Cloudflare counts requests from each IP address for about a minute. KaBahay does not save your IP address.</li>
          <li>People who already saw your update may still have it saved on their phones.</li>
        </ul>
      </Part>
      <Part title="Your camera" short="Used only to scan a QR code. No pictures are kept.">
        <p>
          KaBahay uses the camera only while you scan a circle QR code. Your phone asks you first. Pictures are read on your phone and are not
          saved or sent.
        </p>
      </Part>
      <Part title="What other services receive" short="Weather, map and storm signal services see a little, listed here.">
        <p>Like any website, each service you connect to can see your IP address and basic browser details.</p>
        <ul>
          <li>
            <strong>Open-Meteo</strong> receives your chosen town&apos;s position to return the forecast. The Android app also asks it
            for Manila weather to check whether your internet works.
          </li>
          <li>
            <strong>OpenStreetMap</strong> receives the map area around your town, only if you tap &ldquo;Show map&rdquo;.
          </li>
          <li>
            <strong>GitHub</strong> hosts the file of PAGASA storm signals that KaBahay checks.
          </li>
          <li>
            <strong>MapaKalamidad</strong> is asked for recent flood reports. It does not receive your reports.
          </li>
          <li>
            <strong>Cloudflare</strong> runs the My Circle server, only if you use My Circle.
          </li>
          <li>
            <strong>The company hosting KaBahay</strong> may keep standard visit logs, if you use the website.
          </li>
        </ul>
        <p>Links to other sites, such as PAGASA and MapaKalamidad, follow those sites&apos; own policies.</p>
      </Part>
      <Part title="I'm Safe messages and links" short="You choose who gets them, and they cannot be taken back.">
        <p>
          You choose who receives them. A status link contains your name, place, status, battery level, note, the time, and your position if you added it. Anyone who has the link can
          read it, and KaBahay cannot take it back. Those details sit after the # in the link, a part browsers do not send to web servers. The app you
          use to send it, such as Messenger, handles it under its own policy. &ldquo;Text&rdquo; buttons open your phone&apos;s own messaging app, and nothing is sent until you tap send there.
        </p>
      </Part>
      <Part title="Feedback" short="Only what you type is sent.">
        <p>
          &ldquo;Send feedback&rdquo; in Settings opens a Google Form in your browser. KaBahay adds nothing to it. What you write goes to the maker of KaBahay, and Google handles it
          under its own policy. &ldquo;Delete my data&rdquo; does not erase feedback you already sent, so leave out personal details.
        </p>
      </Part>
      <Part title="Deleting your data" short="One button in Settings erases it.">
        <p>
          Open Settings and choose &ldquo;Delete my data&rdquo;, clear this site&apos;s data in your browser, or uninstall the app. &ldquo;Delete my data&rdquo; also erases your circle update from the server; with the
          other ways, stop sharing first. We cannot read or recover your data for you.
        </p>
      </Part>
      <Part title="Your rights" short="Philippine law protects your personal information.">
        <p>
          The Philippine Data Privacy Act of 2012 gives you rights over your personal information, and you can complain to the{' '}
          <a href="https://privacy.gov.ph/" target="_blank" rel="noreferrer">
            National Privacy Commission
          </a>
          .
        </p>
      </Part>
      <Part title="Changes and questions" short="You will be asked again if something important changes.">
        <p>
          If this policy changes in a way that matters, KaBahay will ask you to agree again. Ask questions on the{' '}
          <a href="https://github.com/kazutokei/kabahay/issues" target="_blank" rel="noreferrer">
            project page
          </a>
          . It is public, so do not post personal details there.
        </p>
      </Part>
    </LegalPage>
  )
}
