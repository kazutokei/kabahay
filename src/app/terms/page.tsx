import type { Metadata } from 'next'
import Link from 'next/link'
import { LegalPage, Part } from '@/components/LegalPage'

export const metadata: Metadata = { title: 'Terms of Service' }

export default function Page() {
  return (
    <LegalPage page="terms">
      <Part title="Not an emergency service" short="Nobody monitors KaBahay. If you are in danger, call 911.">
        <p>
          KaBahay cannot call for help, and nobody monitors what you enter. If you are in danger, call 911 and follow your barangay and local
          government. For official warnings, check{' '}
          <a href="https://www.pagasa.dost.gov.ph/" target="_blank" rel="noreferrer">
            PAGASA
          </a>
          .
        </p>
      </Part>
      <Part title="What the information means" short="Some of it is an estimate or out of date. Official sources come first.">
        <ul>
          <li>Rain levels are estimates made from a forecast. They are not PAGASA warnings, and they can be wrong or out of date.</li>
          <li>Evacuation centers come from a list made by OpenStreetMap volunteers. Some may be missing, wrong or closed, and the app cannot see if one is open or full. Call your barangay before you go.</li>
          <li>Flood reports come from the public and may be wrong or old. Never use them to decide that a road is safe.</li>
          <li>The Storm Simulator shows a made-up storm.</li>
        </ul>
        <p>If KaBahay and an official source disagree, follow the official source.</p>
      </Part>
      <Part title="Using KaBahay fairly" short="Do not pass off the simulator as a real alert.">
        <ul>
          <li>Do not present simulator screens or status cards as real alerts.</li>
          <li>Do not make a status message for someone else without their permission.</li>
          <li>Do not put other people&apos;s personal details in reports.</li>
        </ul>
      </Part>
      <Part title="No guarantee" short="It is free, and it can be wrong or stop working.">
        <p>
          KaBahay is a free portfolio project, provided as it is. It may stop working, lose saved data or contain mistakes. As far as the law allows,
          its maker is not responsible for losses that come from relying on it. Nothing here removes rights that Philippine law gives you.
        </p>
      </Part>
      <Part title="Other services" short="Weather, maps and My Circle depend on other companies.">
        <p>
          Weather comes from Open-Meteo, storm signals from PAGASA, recent flood reports from MapaKalamidad and evacuation centers and maps from OpenStreetMap. My Circle runs
          on Cloudflare. Their own terms apply, and they may be unavailable. The{' '}
          <Link href="/privacy/">Privacy Policy</Link> explains what they receive.
        </p>
      </Part>
      <Part title="Changes and governing law" short="Philippine law applies.">
        <p>
          If these terms change in a way that matters, KaBahay will ask you to agree again. Philippine law applies. Ask questions on the{' '}
          <a href="https://github.com/kazutokei/kabahay/issues" target="_blank" rel="noreferrer">
            project page
          </a>
          .
        </p>
      </Part>
    </LegalPage>
  )
}
