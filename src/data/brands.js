import facebook from '../assets/brands/facebook.png';
import instagram from '../assets/brands/instagram.png';
import whatsapp from '../assets/brands/whatsapp.png';
import linkedin from '../assets/brands/linkedin.png';
import googleAds from '../assets/brands/google-ads.png';
import gmail from '../assets/brands/gmail.png';
import googleSheets from '../assets/brands/google-sheets.png';
import olx from '../assets/brands/olx.png';
import housing from '../assets/brands/housing.png';
import magicbricks from '../assets/brands/magicbricks.png';
import justdial from '../assets/brands/justdial.png';
import indiamart from '../assets/brands/indiamart.png';
import squareYards from '../assets/brands/square-yards.png';
import acres99 from '../assets/brands/99acres.png';

/** Decorative-only / non-trademark marks, kept as inline SVG like the source app. */
export const WEBSITE_SVG =
  '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#1E8E3E" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/></svg>';

export const GOOGLE_DRIVE_SVG =
  '<svg viewBox="0 0 87.3 78" xmlns="http://www.w3.org/2000/svg"><path fill="#0066da" d="M6.6 66.85l3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8h-27.5c0 1.55.4 3.1 1.2 4.5z"/><path fill="#00ac47" d="M43.65 25l-13.75-23.8c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44a9.06 9.06 0 0 0-1.2 4.5h27.5z"/><path fill="#ea4335" d="M73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5h-27.502l5.852 11.5z"/><path fill="#00832d" d="M43.65 25l13.75-23.8c-1.35-.8-2.9-1.2-4.5-1.2h-18.5c-1.6 0-3.15.45-4.5 1.2z"/><path fill="#2684fc" d="M59.8 53h-32.3l-13.75 23.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z"/><path fill="#ffba00" d="M73.4 26.5l-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3l-13.75 23.8 16.15 28h27.45c0-1.55-.4-3.1-1.2-4.5z"/></svg>';

/** brand key -> { type: 'png', src } | { type: 'svg', xml } */
export const BRAND_ASSETS = {
  facebook: { type: 'png', src: facebook },
  instagram: { type: 'png', src: instagram },
  whatsapp: { type: 'png', src: whatsapp },
  linkedin: { type: 'png', src: linkedin },
  googleAds: { type: 'png', src: googleAds },

  gmail: { type: 'png', src: gmail },
  googleSheets: { type: 'png', src: googleSheets },
  olx: { type: 'png', src: olx },
  housing: { type: 'png', src: housing },
  magicbricks: { type: 'png', src: magicbricks },
  justdial: { type: 'png', src: justdial },
  indiamart: { type: 'png', src: indiamart },
  squareYards: { type: 'png', src: squareYards },
  acres99: { type: 'png', src: acres99 },

  website: { type: 'svg', xml: WEBSITE_SVG },
  googleDrive: { type: 'svg', xml: GOOGLE_DRIVE_SVG },
};
