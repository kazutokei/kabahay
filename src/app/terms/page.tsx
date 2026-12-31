import type { Metadata } from 'next'
import { LegalPage } from '@/components/LegalPage'

export const metadata: Metadata = { title: 'Terms of Service' }

export default function Page() {
  return (
    <LegalPage>
      <p>
        <strong>In short:</strong> KaBahay helps you prepare. It does not replace official warnings or emergency services. Last updated December 31,
        2026.
      </p>
      <h2>Not an emergency service</h2>
      <p>
        KaBahay cannot call for help, and nobody monitors what you enter. If you are in danger, call 911 and follow your barangay and local
        government. For official warnings, check{' '}
        <a href="https://www.pagasa.dost.gov.ph/" target="_blank" rel="noreferrer">
          PAGASA
        </a>
        .
      </p>
      <h2>What the information means</h2>
      <ul>
        <li>Rain levels are estimates made from a forecast. They are not PAGASA warnings, and they can be wrong or out of date.</li>
        <li>Evacuation centers and their capacity are samples. Confirm a real center with your barangay before you go.</li>
        <li>Flood reports may be samples or old. Never use them to decide that a road is safe.</li>
        <li>The Storm Simulator shows a made-up storm.</li>
      </ul>
      <p>If KaBahay and an official source disagree, follow the official source.</p>
      <h2>Using KaBahay fairly</h2>
      <ul>
        <li>Do not present simulator screens, samples or status cards as real alerts.</li>
        <li>Do not make a status message for someone else without their permission.</li>
        <li>Do not put other people&apos;s personal details in reports.</li>
      </ul>
      <h2>No guarantee</h2>
      <p>
        KaBahay is a free portfolio project, provided as it is. It may stop working, lose saved data or contain mistakes. As far as the law allows,
        its maker is not responsible for losses that come from relying on it. Nothing here removes rights that Philippine law gives you.
      </p>
      <h2>Other services</h2>
      <p>
        Weather comes from Open-Meteo, storm signals from PAGASA, recent flood reports from MapaKalamidad and maps from OpenStreetMap. Family Circle runs
        on Cloudflare. Their own terms apply, and they may be unavailable. The{' '}
        <a href="/privacy/">Privacy Policy</a> explains what they receive.
      </p>
      <h2>Changes and governing law</h2>
      <p>
        If these terms change in a way that matters, KaBahay will ask you to agree again. Philippine law applies. Ask questions on the{' '}
        <a href="https://github.com/kazutokei/silong/issues" target="_blank" rel="noreferrer">
          project page
        </a>
        .
      </p>
    </LegalPage>
  )
}
