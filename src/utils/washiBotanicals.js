/**
 * Hand-painted Japanese Sumi-e Botanical Corner Ornaments
 * Gives every 3D Washi/Khadi page its own organic variety (blossom twigs, bamboo,
 * maple sprig, pine needles, weeping sakura) inspired by handmade Japanese paper art.
 */

const BOTANICAL_SVGS = [
  // 0: Cherry blossom twig from top-right (matching user's uploaded reference!)
  `<svg class="washi-botanical is-tr" viewBox="0 0 260 220" fill="none" aria-hidden="true">
    <path d="M258 4 C220 44, 182 88, 126 122 C92 142, 62 154, 28 164" stroke="#3c3026" stroke-width="2.1" stroke-linecap="round"/>
    <path d="M214 48 C184 56, 152 72, 122 86" stroke="#3c3026" stroke-width="1.35" stroke-linecap="round"/>
    <path d="M244 26 C228 54, 212 74, 194 94" stroke="#3c3026" stroke-width="1.2" stroke-linecap="round"/>
    <g fill="#f4eee0" stroke="#7d6c58" stroke-width="0.7" opacity="0.92">
      <circle cx="192" cy="54" r="7"/><circle cx="202" cy="48" r="6.5"/><circle cx="204" cy="60" r="6.5"/><circle cx="193" cy="65" r="6"/><circle cx="185" cy="57" r="6"/>
      <circle cx="152" cy="96" r="6.2"/><circle cx="161" cy="91" r="5.8"/><circle cx="162" cy="102" r="5.8"/><circle cx="151" cy="106" r="5.5"/><circle cx="144" cy="98" r="5.5"/>
      <circle cx="232" cy="40" r="6.8"/><circle cx="242" cy="36" r="6"/><circle cx="242" cy="47" r="6"/><circle cx="231" cy="50" r="5.8"/><circle cx="225" cy="42" r="5.8"/>
    </g>
    <circle cx="196" cy="56" r="2.1" fill="#b48436"/>
    <circle cx="154" cy="98" r="1.8" fill="#b48436"/>
    <circle cx="234" cy="43" r="2" fill="#b48436"/>
    <ellipse cx="96" cy="136" rx="4.5" ry="2.2" transform="rotate(-24 96 136)" fill="#5c493a"/>
    <ellipse cx="48" cy="158" rx="4" ry="1.8" transform="rotate(-18 48 158)" fill="#5c493a"/>
  </svg>`,

  // 1: Sumi-e bamboo stem & leaves in top-right
  `<svg class="washi-botanical is-tr" viewBox="0 0 240 220" fill="none" aria-hidden="true">
    <path d="M214 -4 L198 78 L184 166" stroke="#3f5243" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M193 78 L204 79 M179 164 L190 166" stroke="#2d3b30" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M198 78 C166 64, 134 62, 102 74 C132 76, 162 82, 198 78 Z" fill="#4f6b56" opacity="0.58"/>
    <path d="M198 78 C174 96, 148 112, 118 122 C148 110, 174 98, 198 78 Z" fill="#3f5a46" opacity="0.52"/>
    <path d="M204 42 C222 30, 234 26, 244 26 C228 36, 216 42, 204 42 Z" fill="#4f6b56" opacity="0.5"/>
    <path d="M188 134 C156 126, 128 130, 102 146 C132 142, 158 140, 188 134 Z" fill="#4f6b56" opacity="0.48"/>
  </svg>`,

  // 2: Vermilion-kissed autumn maple (Momiji) sprig in bottom-right
  `<svg class="washi-botanical is-br" viewBox="0 0 240 200" fill="none" aria-hidden="true">
    <path d="M244 196 C198 168, 154 148, 98 138" stroke="#4a3329" stroke-width="1.9" stroke-linecap="round"/>
    <path d="M184 164 C166 138, 154 118, 142 96" stroke="#4a3329" stroke-width="1.2" stroke-linecap="round"/>
    <g fill="#b83428" opacity="0.34">
      <path d="M142 96 L128 74 L138 82 L144 64 L149 82 L162 76 L151 94 L164 102 L147 100 Z"/>
      <path d="M104 138 L86 124 L98 130 L96 112 L106 127 L118 118 L112 135 L124 142 L106 142 Z"/>
      <path d="M196 154 L186 136 L195 142 L202 126 L205 142 L218 138 L208 152 L218 162 L202 158 Z"/>
    </g>
  </svg>`,

  // 3: Classic Japanese pine needles & bough in top-right
  `<svg class="washi-botanical is-tr" viewBox="0 0 250 200" fill="none" aria-hidden="true">
    <path d="M254 18 C210 38, 174 62, 134 78" stroke="#46382c" stroke-width="2.4" stroke-linecap="round"/>
    <g stroke="#3d5c49" stroke-width="1.25" stroke-linecap="round" opacity="0.62">
      <path d="M188 48 L158 24 M188 48 L166 18 M188 48 L178 14 M188 48 L192 16 M188 48 L204 22"/>
      <path d="M144 74 L112 58 M144 74 L118 48 M144 74 L130 42 M144 74 L144 42 M144 74 L156 50"/>
      <path d="M222 34 L198 12 M222 34 L210 6 M222 34 L224 4 M222 34 L236 10"/>
    </g>
  </svg>`,

  // 4: Weeping Sakura branch curving from bottom-left
  `<svg class="washi-botanical is-bl" viewBox="0 0 250 210" fill="none" aria-hidden="true">
    <path d="M-4 204 C38 166, 78 132, 134 106 C164 92, 190 86, 214 82" stroke="#3f3128" stroke-width="2" stroke-linecap="round"/>
    <path d="M56 154 C84 148, 112 146, 144 148" stroke="#3f3128" stroke-width="1.2" stroke-linecap="round"/>
    <g fill="#f6e6ea" stroke="#9e6d7a" stroke-width="0.65" opacity="0.88">
      <circle cx="94" cy="128" r="6"/><circle cx="103" cy="123" r="5.5"/><circle cx="104" cy="133" r="5.5"/><circle cx="94" cy="137" r="5.2"/><circle cx="87" cy="130" r="5.2"/>
      <circle cx="152" cy="98" r="5.6"/><circle cx="160" cy="93" r="5.2"/><circle cx="161" cy="103" r="5.2"/><circle cx="151" cy="106" r="5"/><circle cx="145" cy="99" r="5"/>
    </g>
    <circle cx="96" cy="130" r="1.8" fill="#b83428"/>
    <circle cx="154" cy="99" r="1.6" fill="#b83428"/>
  </svg>`,
];

export const PAPER_VARIETY_COUNT = 5;

export function decorateWashiPaper(hostEl, stationIdx) {
  if (!hostEl) return;
  const vIdx = stationIdx % PAPER_VARIETY_COUNT;
  hostEl.classList.add(`washi-var-${vIdx}`);

  if (!hostEl.querySelector('.washi-botanical')) {
    const holder = document.createElement('div');
    holder.innerHTML = BOTANICAL_SVGS[vIdx];
    const svg = holder.firstElementChild;
    if (svg) {
      hostEl.insertBefore(svg, hostEl.firstChild);
    }
  }
}
