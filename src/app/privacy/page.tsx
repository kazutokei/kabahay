import type { Metadata } from 'next'
import { LegalPage } from '@/components/LegalPage'

export const metadata: Metadata = { title: 'Privacy Policy' }

export default function Page() {
  return (
    <LegalPage>
      <p>
        <strong>In short:</strong> Silong has no accounts, ads or tracking. What you type stays on your phone unless you share it. Last updated
        December 31, 2026.
      </p>
      <h2>Saved on your phone</h2>
      <ul>
        <li>Your settings: barangay, language, display choices, and your agreement to these policies</li>
        <li>Your go-bag list, reports, votes, and the name you use in I&apos;m Safe</li>
        <li>The last weather forecast, so it works offline</li>
      </ul>
      <p>In this version, report sync is a simulation on your own phone. Your reports are not sent to us or to anyone else.</p>
      <h2>Your location</h2>
      <p>
        Your location is used only if you tap &ldquo;Use my location&rdquo;, only to sort evacuation centers. It is not saved, and Silong does not
        send it anywhere.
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
          <strong>The company hosting Silong</strong> may keep standard visit logs, if you use the website.
        </li>
      </ul>
      <p>Links to other sites, such as PAGASA and MapaKalamidad, follow those sites&apos; own policies.</p>
      <h2>I&apos;m Safe messages and links</h2>
      <p>
        You choose who receives them. A status link contains your name, place, status, battery level, note and the time. Anyone who has the link can
        read it, and Silong cannot take it back. Those details sit after the # in the link, a part browsers do not send to web servers. The app you
        use to send it, such as Messenger, handles it under its own policy.
      </p>
      <h2>Deleting your data</h2>
      <p>
        Open Settings and choose &ldquo;Delete my data&rdquo;, clear this site&apos;s data in your browser, or uninstall the app. We cannot see, recover or delete it
        for you, because we never receive it.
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
        If this policy changes in a way that matters, Silong will ask you to agree again. Ask questions on the{' '}
        <a href="https://github.com/kazutokei/silong/issues" target="_blank" rel="noreferrer">
          project page
        </a>
        . It is public, so do not post personal details there.
      </p>
    </LegalPage>
  )
}
