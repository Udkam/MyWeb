import { useId } from 'react';

/** Hand-drawn lettering, with one loose tile completing the bowl of the o. */
export function HomeLettering() {
  const face = useId();
  return (
    <svg viewBox="-10 -12 734 132" aria-hidden="true" focusable="false"
      stroke="#192335" strokeLinejoin="round" fillRule="evenodd">
      <defs>
        <g id={face}>
          <path transform="translate(0)" d="M0 5H68V27H46V89H22V27H0Z" />
          <path transform="translate(73)" d="M24 24H39Q62 24 62 46V63H21V66Q21 74 30 74H58V87Q50 90 37 90H24Q0 90 0 66V49Q0 24 24 24ZM21 50H42V46Q42 38 35 38H28Q21 38 21 46Z" />
          <path transform="translate(144)" d="M9 9H31V25H49V43H31V62Q31 70 39 70H49V88Q43 90 35 90H32Q9 90 9 67V43H0V25H9Z" />
          <path transform="translate(206)" d="M0 25H19L21 33Q27 24 40 24H45V45H37Q22 45 22 59V89H0Z" />
          <path transform="translate(260)" d="M23 24H29Q39 24 44 31L46 25H65V89H46L44 83Q39 90 28 90H23Q0 90 0 66V48Q0 24 23 24ZM22 51V63Q22 72 30 72H35Q43 72 43 63V51Q43 42 35 42H30Q22 42 22 51Z" />
          <path transform="translate(338)" d="M0 5H25L44 36L63 5H88V89H65V46L52 68H36L23 46V89H0Z" />
          <path transform="translate(438)" d="M25 24H40V43H30Q22 43 22 51V63Q22 72 30 72H36Q44 72 44 63V46H66V65Q66 90 41 90H25Q0 90 0 65V49Q0 24 25 24Z" />
          <path transform="translate(517)" d="M0 25H19L21 33Q27 24 40 24H45V45H37Q22 45 22 59V89H0Z" />
          <path transform="translate(573)" d="M0 25H19L21 32Q27 24 38 24H43Q66 24 66 48V66Q66 90 43 90H37Q28 90 22 84V108H0ZM22 51V63Q22 72 30 72H36Q44 72 44 63V51Q44 42 36 42H30Q22 42 22 51Z" />
          <path transform="translate(651)" d="M0 5H22V31Q28 24 39 24H42Q64 24 64 48V89H42V52Q42 43 34 43H30Q22 43 22 52V89H0Z" />
        </g>
      </defs>
      <g transform="translate(9 0) skewX(-6)">
        <use href={`#${face}`} y="6" strokeWidth="5" fill="#192335" />
        <use href={`#${face}`} strokeWidth="5" fill="#fffaf2" />
        <g transform="translate(483 16) rotate(7 11 11)">
          <rect width="22" height="22" rx="2" strokeWidth="4" fill="#75dfff" />
          <path d="M3 19H19V3L15 7V15H7Z" fill="#4099ee" stroke="none" />
          <path d="M3 19V3H19L15 7H7V15Z" fill="#fff" opacity=".6" stroke="none" />
        </g>
        <path strokeWidth="3.2" stroke="#53afe9" strokeLinecap="round" d="M487 8V-4m9 11V1" />
      </g>
    </svg>
  );
}
