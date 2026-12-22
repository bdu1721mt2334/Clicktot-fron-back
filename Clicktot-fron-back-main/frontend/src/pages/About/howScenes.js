// Purpose: The five animated scenes of the "How we work" stage (static SVG markup, one per step).
export const SCENES_HTML = `
<svg class="abx-sc" viewBox="0 0 400 300" data-i="0">
            <g transform="translate(200,150)">
              <circle class="abx-dim" r="40"/><circle class="abx-dim" r="80"/><circle class="abx-dim" r="120"/>
              <path class="abx-dim" d="M-130 0H130M0-130V130"/>
              <g><path d="M0 0 L120 0 A120 120 0 0 0 103.920 -60 Z" fill="url(#abx-sweepG)"/><path class="abx-st" d="M0 0H120"/>
                <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="3s" repeatCount="indefinite"/></g>
              <circle class="abx-ripple" cx="62" cy="-38" r="12" style="--d:.4s"/><circle class="abx-blip" cx="62" cy="-38" r="5" style="--d:.4s"/>
              <circle class="abx-ripple" cx="-70" cy="30" r="12" style="--d:1.2s"/><circle class="abx-blip" cx="-70" cy="30" r="5" style="--d:1.2s"/>
              <circle class="abx-ripple" cx="20" cy="82" r="12" style="--d:2s"/><circle class="abx-blip" cx="20" cy="82" r="5" style="--d:2s"/>
              <circle class="abx-ripple" cx="-30" cy="-70" r="12" style="--d:2.6s"/><circle class="abx-blip" cx="-30" cy="-70" r="5" style="--d:2.6s"/>
              <circle class="abx-fl" r="5"/>
            </g>
          </svg>
          <svg class="abx-sc" viewBox="0 0 400 300" data-i="1">
            <path class="abx-dim" d="M40 260H360M40 260V40"/>
            <path class="abx-st abx-draw" pathLength="1" d="M60,220 C120,40 220,260 340,80" style="stroke-width:3.5"/>
            <g class="abx-handle"><path class="abx-dim" d="M60 220 120 40M340 80 220 260" stroke-dasharray="4 4"/>
              <circle class="abx-fl2" cx="120" cy="40" r="5"/><circle class="abx-fl2" cx="220" cy="260" r="5"/>
              <rect class="abx-fl" x="54" y="214" width="12" height="12" rx="2"/><rect class="abx-fl" x="334" y="74" width="12" height="12" rx="2"/></g>
            <circle class="abx-pen abx-fl" cx="0" cy="0" r="7" style="filter:drop-shadow(0 0 8px #9edfff)"/>
            <g><rect class="abx-sw" style="--i:0" x="236" y="224" width="30" height="30" rx="9" fill="#9edfff"/><rect class="abx-sw" style="--i:1" x="276" y="224" width="30" height="30" rx="9" fill="#4f8bff"/><rect class="abx-sw" style="--i:2" x="316" y="224" width="30" height="30" rx="9" fill="#ffb84f"/></g>
          </svg>
          <svg class="abx-sc abx-ide" viewBox="0 0 400 300" data-i="2">
            <rect x="24" y="30" width="352" height="240" rx="12" fill="#0b1222" stroke="rgba(148,163,184,.22)"/>
            <path d="M24 42a12 12 0 0 1 12-12h328a12 12 0 0 1 12 12v18H24Z" fill="#0f1a2e"/>
            <circle cx="40" cy="45" r="4" fill="#ff5f57"/><circle cx="53" cy="45" r="4" fill="#febc2e"/><circle cx="66" cy="45" r="4" fill="#28c840"/>
            <path d="M84 60V38a4 4 0 0 1 4-4h66a4 4 0 0 1 4 4v22Z" fill="#0b1222"/>
            <text class="abx-ide-ui" x="96" y="50" fill="#e6edf5">Hero.jsx</text>
            <text class="abx-ide-ui" x="172" y="50" fill="#64748b">about.md</text>
            <text class="abx-ide-ui" x="238" y="50" fill="#64748b">styles.css</text>
            <path d="M24 60H376" stroke="rgba(148,163,184,.14)"/>
            <path d="M58 64V244" stroke="rgba(148,163,184,.08)"/>
            <g class="abx-ide-code">
              <text x="50" y="84" text-anchor="end" fill="#3e4c63">1</text>
              <text x="68" y="84" xml:space="preserve" fill="#cfd8e6"><tspan fill="#c4a7ff">import</tspan><tspan fill="#7f8ea3"> { </tspan><tspan fill="#cfd8e6">Button</tspan><tspan fill="#7f8ea3"> } </tspan><tspan fill="#c4a7ff">from</tspan><tspan fill="#a5e3a0"> "./ui";</tspan></text>
              <text x="50" y="99" text-anchor="end" fill="#3e4c63">2</text>
              <text x="50" y="114" text-anchor="end" fill="#3e4c63">3</text>
              <text x="68" y="114" xml:space="preserve" fill="#cfd8e6"><tspan fill="#c4a7ff">export function</tspan> <tspan fill="#7fb4ff">Hero</tspan><tspan fill="#7f8ea3">() {</tspan></text>
              <text x="50" y="129" text-anchor="end" fill="#3e4c63">4</text>
              <text x="68" y="129" xml:space="preserve" fill="#cfd8e6">  <tspan fill="#c4a7ff">return</tspan><tspan fill="#7f8ea3"> (</tspan></text>
              <text x="50" y="144" text-anchor="end" fill="#3e4c63">5</text>
              <text x="68" y="144" xml:space="preserve" fill="#cfd8e6">    <tspan fill="#7f8ea3">&lt;</tspan><tspan fill="#7fb4ff">section</tspan> <tspan fill="#f2c46d">className</tspan><tspan fill="#7f8ea3">=</tspan><tspan fill="#a5e3a0">"hero"</tspan><tspan fill="#7f8ea3">&gt;</tspan></text>
              <text x="50" y="159" text-anchor="end" fill="#3e4c63">6</text>
              <text x="68" y="159" xml:space="preserve" fill="#cfd8e6">      <tspan fill="#7f8ea3">&lt;</tspan><tspan fill="#7fb4ff">h1</tspan><tspan fill="#7f8ea3">&gt;</tspan><tspan fill="#e6edf5">Care that comes to you.</tspan><tspan fill="#7f8ea3">&lt;/</tspan><tspan fill="#7fb4ff">h1</tspan><tspan fill="#7f8ea3">&gt;</tspan></text>
              <text x="50" y="174" text-anchor="end" fill="#3e4c63">7</text>
              <text x="68" y="174" xml:space="preserve" fill="#cfd8e6">      <tspan fill="#7f8ea3">&lt;</tspan><tspan fill="#7fb4ff">p</tspan><tspan fill="#7f8ea3">&gt;</tspan><tspan fill="#e6edf5">Book a visit in 60 seconds.</tspan><tspan fill="#7f8ea3">&lt;/</tspan><tspan fill="#7fb4ff">p</tspan><tspan fill="#7f8ea3">&gt;</tspan></text>
              <text x="50" y="189" text-anchor="end" fill="#3e4c63">8</text>
              <text x="68" y="189" xml:space="preserve" fill="#cfd8e6">      <tspan fill="#7f8ea3">&lt;</tspan><tspan fill="#7fb4ff">Button</tspan><tspan fill="#7f8ea3">&gt;</tspan><tspan fill="#e6edf5">Book now</tspan><tspan fill="#7f8ea3">&lt;/</tspan><tspan fill="#7fb4ff">Button</tspan><tspan fill="#7f8ea3">&gt;</tspan></text>
              <text x="50" y="204" text-anchor="end" fill="#3e4c63">9</text>
              <text x="68" y="204" xml:space="preserve" fill="#cfd8e6">    <tspan fill="#7f8ea3">&lt;/</tspan><tspan fill="#7fb4ff">section</tspan><tspan fill="#7f8ea3">&gt;</tspan></text>
              <text x="50" y="219" text-anchor="end" fill="#3e4c63">10</text>
              <text x="68" y="219" xml:space="preserve" fill="#cfd8e6">  <tspan fill="#7f8ea3">);</tspan></text>
              <text x="50" y="234" text-anchor="end" fill="#3e4c63">11</text>
              <text x="68" y="234" xml:space="preserve" fill="#cfd8e6"><tspan fill="#7f8ea3">}</tspan></text>
              <rect class="abx-cv" style="--i:0" x="66" y="73" width="306" height="15" fill="#0b1222"/>
              <rect class="abx-cv" style="--i:1" x="66" y="103" width="306" height="15" fill="#0b1222"/>
              <rect class="abx-cv" style="--i:2" x="66" y="118" width="306" height="15" fill="#0b1222"/>
              <rect class="abx-cv" style="--i:3" x="66" y="133" width="306" height="15" fill="#0b1222"/>
              <rect class="abx-cv" style="--i:4" x="66" y="148" width="306" height="15" fill="#0b1222"/>
              <rect class="abx-cv" style="--i:5" x="66" y="163" width="306" height="15" fill="#0b1222"/>
              <rect class="abx-cv" style="--i:6" x="66" y="178" width="306" height="15" fill="#0b1222"/>
              <rect class="abx-cv" style="--i:7" x="66" y="193" width="306" height="15" fill="#0b1222"/>
              <rect class="abx-cv" style="--i:8" x="66" y="208" width="306" height="15" fill="#0b1222"/>
              <rect class="abx-cv" style="--i:9" x="66" y="223" width="306" height="15" fill="#0b1222"/>
              <rect class="abx-caret" x="76" y="224" width="1.6" height="12" fill="#9edfff"/>
            </g>
            <path d="M24 248h352v10a12 12 0 0 1-12 12H36a12 12 0 0 1-12-12Z" fill="#0f1a2e"/>
            <path d="M24 248H376" stroke="rgba(148,163,184,.14)"/>
            <text class="abx-ide-ui abx-ide-sm" x="38" y="262" fill="#64748b">main  ·  JSX  ·  UTF-8</text>
            <g class="abx-ide-ok"><circle cx="268" cy="259" r="3.5" fill="#28c840"/><text class="abx-ide-ui abx-ide-sm" x="276" y="262" fill="#a5e3a0">Build passed · 98 perf</text></g>
          </svg>
          <svg class="abx-sc" viewBox="0 0 400 300" data-i="3">
            <circle class="abx-twk abx-fl" style="--d:0s" cx="60" cy="50" r="2"/><circle class="abx-twk abx-fl" style="--d:.5s" cx="150" cy="30" r="1.600"/><circle class="abx-twk abx-fl" style="--d:.9s" cx="340" cy="150" r="2"/><circle class="abx-twk abx-fl" style="--d:.3s" cx="250" cy="90" r="1.600"/><circle class="abx-twk abx-fl" style="--d:1.2s" cx="90" cy="140" r="1.600"/>
            <path class="abx-st abx-trail" d="M70 270 330 22" style="opacity:.5"/>
            <ellipse cx="200" cy="286" rx="150" ry="10" fill="var(--line)"/>
            <g class="abx-rocket"><g transform="translate(-14 -30)">
              <path d="M14 0c9 8 12 22 10 40H4C2 22 5 8 14 0Z" fill="#f5f7fa"/><circle cx="14" cy="18" r="5" fill="#4f8bff"/>
              <path d="M4 30 -4 44 4 40ZM24 30l8 14-8-4Z" fill="#4f8bff"/>
              <path class="abx-flame" d="M8 40h12l-6 22Z" fill="#ffb84f"/></g></g>
          </svg>
          <svg class="abx-sc" viewBox="0 0 400 300" data-i="4">
            <path class="abx-dim" d="M40 260H360M40 210H360M40 160H360M40 110H360" stroke-dasharray="3 6"/>
            <g>
              <rect class="abx-bar abx-fl2" style="--i:0" x="62" y="200" width="32" height="60" rx="6"/><rect class="abx-bar abx-fl2" style="--i:1" x="110" y="180" width="32" height="80" rx="6"/>
              <rect class="abx-bar abx-fl2" style="--i:2" x="158" y="160" width="32" height="100" rx="6"/><rect class="abx-bar abx-fl2" style="--i:3" x="206" y="130" width="32" height="130" rx="6"/>
              <rect class="abx-bar abx-fl" style="--i:4" x="254" y="100" width="32" height="160" rx="6"/><rect class="abx-bar abx-fl" style="--i:5" x="302" y="64" width="32" height="196" rx="6"/>
            </g>
            <path class="abx-st abx-trend" pathLength="1" d="M60 190 C120 170 150 150 210 120 S300 70 340 40" style="stroke:#fff;stroke-width:3"/>
            <circle class="abx-endp" cx="340" cy="40" r="6" fill="#fff"/>
          </svg>
`;
