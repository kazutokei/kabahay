import type { Metadata } from 'next'
import { LegalPage } from '@/components/LegalPage'

export const metadata: Metadata = { title: 'Privacy Policy' }

export default function Page() {
  return (
    <LegalPage>
      <p>
        <strong>In short:</strong> KaBahay has no accounts, ads or tracking. What you type and where you are stay on your phone unless you share them. Last updated
        December 31, 2026.
      </p>
      <h2>Saved on your phone</h2>
      <ul>
        <li>Your settings: barangay, language, display choices, and your agreement to these policies</li>
        <li>Your go-bag list, reports, votes, and the name you use in I&apos;m Safe</li>
        <li>If you use My Circle: its invite, your sharing choices, and the last updates from the people in it</li>
        <li>The last weather forecast and warnings, so they work offline</li>
      </ul>
      <p>In this version, report sync is a simulation on your own phone. Your reports are not sent to us or to anyone else.</p>
      <h2>Your location</h2>
      <p>
        KaBahay asks for your location only when you tap one of these, and your phone asks you first:
      </p>
      <ul>
        <li>
          <strong>Use my location</strong>, in Shelters, sorts evacuation centers. It is not saved or sent.
        </li>
        <li>
          <strong>Include my GPS location</strong>, in I&apos;m Safe, puts your position in the message and link you make. You choose who gets them.
        </li>
        <li>
          <strong>Share my location</strong>, in My Circle, sends your position to your circle, then again at the interval you choose while that
          screen is open, until you stop or the time you chose runs out.
        </li>
      </ul>
      <h2>My Circle</h2>
      <p>
        When you share, your name, status and when you chose it, barangay, position, battery level and the time are locked (encrypted) on your phone, then sent to a small
        server that KaBahay runs on Cloudflare. The key is in the invite. The server never receives it, so it cannot read your update. Anyone who has
        the invite can, so send it only to people you trust.
      </p>
      <ul>
        <li>Only your latest update is kept. It stops being shown when your sharing time ends or within 72 hours, and is then erased.</li>
        <li>If KaBahay is closed or has no signal when your sharing time ends, your last update can stay up to an hour longer.</li>
        <li>&ldquo;Stop sharing&rdquo; and &ldquo;Leave circle&rdquo; erase it right away. If there is no signal, KaBahay tells you it is still there.</li>
        <li>To stop abuse, the server counts requests using a scrambled form of your IP address, kept for a few hours.</li>
        <li>People who already saw your update may still have it saved on their phones.</li>
      </ul>
      <h2>Your camera</h2>
      <p>
        KaBahay uses the camera only while you scan a circle QR code. Your phone asks you first. Pictures are read on your phone and are not
        saved or sent.
      </p>
      <h2>What other services receive</h2>
      <p>Like any website, each service you connect to can see your IP address and basic browser details.</p>
      <ul>
        <li>
          <strong>Open-Meteo</strong> receives your chosen barangay&apos;s position to return the forecast. The Android app also asks it
          for Manila weather to check whether your internet works.
        </li>
        <li>
          <strong>OpenStreetMap</strong> receives the map area around your barangay, only if you tap &ldquo;Show map&rdquo;.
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
      <h2>I&apos;m Safe messages and links</h2>
      <p>
        You choose who receives them. A status link contains your name, place, status, battery level, note, the time, and your position if you added it. Anyone who has the link can
        read it, and KaBahay cannot take it back. Those details sit after the # in the link, a part browsers do not send to web servers. The app you
        use to send it, such as Messenger, handles it under its own policy.
      </p>
      <h2>Deleting your data</h2>
      <p>
        Open Settings and choose &ldquo;Delete my data&rdquo;, clear this site&apos;s data in your browser, or uninstall the app. &ldquo;Delete my data&rdquo; also erases your circle update from the server; with the
        other ways, stop sharing first. We cannot read or recover your data for you.
      </p>
      <h2>Your rights</h2>
      <p>
        The Philippine Data Privacy Act of 2012 gives you rights over your personal information, and you can complain to the{' '}
        <a href="https://privacy.gov.ph/" target="_blank" rel="noreferrer">
          National Privacy Commission
        </a>
        .
      </p>
      <h2>Changes and questions</h2>
      <p>
        If this policy changes in a way that matters, KaBahay will ask you to agree again. Ask questions on the{' '}
        <a href="https://github.com/kazutokei/silong/issues" target="_blank" rel="noreferrer">
          project page
        </a>
        . It is public, so do not post personal details there.
      </p>
    </LegalPage>
  )
}
