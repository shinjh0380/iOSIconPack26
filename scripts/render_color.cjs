// Offline, color-only artwork. Run with Node.js and sharp 0.34.5 from the repository root.
const sharp = require('sharp');
const path = require('node:path');
const dir = path.resolve('app/src/main/res/drawable-xxxhdpi');
const art = {};
const paper = ['#fff', '#fff', '#f7f7f7', '#e9e9e9'];
const ink = ['#2b2b2b', '#0a0a0b'];
const green = ['#00f05a', '#00b71e'];
const blue = ['#00beff', '#0063f7'];
const frost = ['#fff', '#fbfbff', '#c2ceff', '#929ffb'];
const shape = 'M52 0H140Q192 0 192 52V140Q192 192 140 192H52Q0 192 0 140V52Q0 0 52 0Z';

function gradient(id, colors) {
    return '<linearGradient id="' + id + '" x2="0" y2="1">' +
        colors.map((c, i) => `<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('') +
        '</linearGradient>';
}
const line = (d, color, width) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const fill = (d, color) => `<path d="${d}" fill="${color}"/>`;
const disk = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const rotate = (n, element) => Array.from({length:n}, (_, i) =>
    `<g transform="rotate(${i*360/n} 96 96)">${element}</g>`).join('');
const fg = 'url(#fg)';
const edge = 'stroke="white" stroke-opacity=".58" stroke-width="1.3"';
function icon(name, colors, body, symbol = frost) {
    art[name] = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
      width="768" height="768" viewBox="0 0 192 192">
      <defs>${gradient('bg',colors)}${gradient('fg',symbol)}
        <clipPath id="tile"><path d="${shape}"/></clipPath>
        <linearGradient id="rim" x2="0" y2="1">
          <stop stop-color="white" stop-opacity=".56"/>
          <stop offset=".16" stop-color="white" stop-opacity=".08"/>
          <stop offset=".8" stop-color="white" stop-opacity=".07"/>
          <stop offset="1" stop-color="white" stop-opacity=".44"/>
        </linearGradient>
      </defs>
      <g clip-path="url(#tile)">
        <path d="${shape}" fill="url(#bg)"/>
        ${body}
        <path d="${shape}" fill="none" stroke="url(#rim)" stroke-width="5"/>
      </g>
    </svg>`;
}

// Use only bundled, full-color artwork. A white tile should not tint its colorful mark.
async function stock(name, colors, size, mode = 'full') {
    const source = sharp(path.join(dir, 'ios18_' + name + '.webp')).ensureAlpha();
    const data = await source.raw().toBuffer();
    for (let i = 0; i < data.length; i += 4) {
        const [r,g,b] = data.subarray(i,i+3);
        if (mode === 'white') {
            const base = Math.min(r,g,b);
            const alpha = 255 - base;
            for (let k = 0; k < 3; ++k) data[i+k] = (data[i+k]-base)*255/(alpha || 1);
            data[i+3] = name === 'photos' && Math.max(r,g,b)-base < 8 ? 0 : alpha;
        } else if (mode === 'green') {
            const t = Math.max(0, Math.min(1, (r-65)/100));
            data[i+3] = t * 255;
            data[i] = 255;
            data[i+1] = 255;
            data[i+2] = 255;
        } else if (mode === 'lens') {
            const distance = Math.hypot(i/4%192-95.5, Math.floor(i/768)-95.5);
            data[i+3] = Math.min(255, Math.max(0, (77-distance)*255));
            if (distance > 50 && distance < 69) data.fill(32, i, i+3);
        }
    }
    let layer = sharp(data, {raw:{width:192,height:192,channels:4}});
    if (mode === 'lens') layer = layer.modulate({saturation:0.8}).blur(0.65);
    const png = await layer.png().toBuffer();
    const img = `<image x="${96-size/2}" y="${96-size/2}" width="${size}" height="${size}" xlink:href="data:image/png;base64,${png.toString('base64')}"/>`;
    if (mode === 'green') {
        icon(name, colors, `<mask id="mark">${img}</mask><rect y="33" width="192" height="126" mask="url(#mark)" fill="${fg}"/>`,
             ['#fff', '#edfff5', '#b4f8d2', '#59da96']);
    } else {
        icon(name, colors, img);
    }
}

// System symbols
icon('notes', paper, fill('M0 0H192V48H0Z','#ffbe00') +
    Array.from({length:15}, (_,i) => disk(12+i*12,54,2.1,'#b8ab8d')).join('') +
    line('M25 94H167M25 143H167','#939395',3.4));
icon('reminders',paper,[['#0084ff',46],['#ff4032',96],['#ff9300',146]].map(([c,y]) =>
    `<g opacity=".36">${disk(41,y,17,c)}</g>`+disk(41,y,11.5,c)+line('M72 '+y+'h96','#b6b6b8',3.8)).join(''));
icon('files',paper, fill('M24 135V52Q24 40 36 40H64C73 40 72 51 84 51H155Q168 51 168 65V135Z','#00bafb')+
    '<rect x="24" y="56" width="144" height="84" rx="12" fill="white"/>'+
    `<rect x="24" y="61" width="144" height="92" rx="12" fill="${fg}" ${edge}/>`,['#00beff','#00a5ed','#0099f9']);
icon('settings',['#afadb4','#606062'],
    rotate(36,line('M96 37V24','#f2f2f3',5.4)) +
    '<circle cx="96" cy="96" r="59" stroke="url(#fg)" fill="none" stroke-width="9"/>'+
    rotate(27,line('M96 59V52','#dfdee0',3.1)) +
    '<circle cx="96" cy="96" r="38" stroke="#e1e0e3" fill="none" stroke-width="4"/>'+
    rotate(3,line('M96 96H145Q154 96 154 86','#efeff0',10)) +
    disk(96,96,13,'#efefef') + disk(96,96,6,'#858489'),['#fff','#c5c5ca']);
icon('appstore',blue,
    line('M85 42L153 155M107 42L39 155M36 119H156','#ffffff',17.4)+
    line('M85 42L153 155M107 42L39 155M36 119H156','url(#fg)',15.4),
    ['#fcffff','#b6edff','#86cbff']);
icon('game_hub',['#ff6c4c','#ff1302'],
    `<path ${edge} d="M39 72Q44 49 96 50T153 72L168 117C176 149 151 154 135 132L126 120H66L57 132C41 154 16 149 24 117Z" fill="${fg}"/>`+
    line('M57 87H82M69.5 74.5V100','#ff381f',9)+disk(128,80,7.5,'#ff381f')+disk(113,96,7.5,'#ff381f'),
    ['white','#fffafa','#ffaca1']);
icon('samsung_news',paper,fill('M40 47Q40 39 48 39H65L152 126V145Q152 153 144 153H127L40 66ZM103 39H144Q152 39 152 47V88ZM40 103L90 153H48Q40 153 40 145Z',fg),['#ff5b6c','#ff2856']);
icon('members',['#09b5ff','#0259db'],
    fill('M36 149V45H65L96 80L127 45H156V149H122V94L96 123L70 94V149Z',fg),['#fff','#baddff']);
icon('bixby',['#008eee','#4b22e7'],
    fill('M41 39H85Q96 39 96 51V77H117C176 77 171 157 107 157H91Q41 157 41 110ZM96 106V130H111C136 130 140 106 113 106Z',fg),['#fff','#80d2ff']);
icon('smart_switch',['#3960fd','#4813ce'],
    line('M131 66C131 19 57 26 57 65C57 101 132 93 132 128C132 169 57 171 57 125',fg,24)+
    disk(131,66,12,'#f0f6ff')+disk(57,125,12,'#a4baff'));

// Media and Google apps
const pearl = ['#fff','#fff','#f9f9f9','#f4f4f4','#eee'];
const playLight = gradient('play',['#fff','#f8f8f8','#f2f2f2']);
icon('youtube', pearl, playLight +
    fill('M96 43C119 43 142 43 152 44.5Q162 46 165 58C170.5 78 170.5 111 165 131Q162 143 152 144.5C132 146.5 60 146.5 40 144.5Q30 143 27 131C21.5 111 21.5 78 27 58Q30 46 40 44.5Q52 43 96 43Z','#f00') +
    line('M35 48Q38 44 96 44T157 48','#ff4848',1.3) +
    fill('M81 67L123 94.5L81 122Z','url(#play)'));
icon('youtube_music', pearl, playLight + disk(96,96,78.5,'#f00') +
    '<circle cx="96" cy="96" r="45" stroke="url(#play)" stroke-width="7.6" fill="none"/>' +
    fill('M80 71L122 96L80 121Z','url(#play)'));
const bevel = 'stroke="#fff" stroke-width="1.55" stroke-linejoin="round"';
icon('discord', ['#5e6eff','#5666fa','#4e5ef4'],
    `<path ${bevel} fill="${fg}" fill-rule="evenodd" d="M47 50Q61 43 76 41.6L79 48Q96 45.5 113 48L116 41.6Q131 43 145 50C160 73 168 102 165 130Q150 142 130 148L123 136L133 130L131 127Q96 144 61 127L59 130L69 136L62 148Q42 142 27 130C24 102 32 73 47 50ZM59 100a13.6 15.2 0 1 0 27.2 0a13.6 15.2 0 1 0 -27.2 0ZM105.8 100a13.6 15.2 0 1 0 27.2 0a13.6 15.2 0 1 0 -27.2 0Z"/>`,
    ['#fff','#f1f3ff','#daddff','#c0c5fc','#a4aef9']);
icon('github', ink,
    `<path ${bevel} fill="${fg}" d="M96 26C56 26 25 58 25 98C25 129 45 155 72 166Q78 168 78 161V147C58 152 56 138 51 134Q47 129 44 128C42 126 50 124 56 131Q64 144 78 138Q79 132 83 129C63 127 50 119 50 96Q50 83 58 74Q55 64 59 55Q65 54 78 62Q96 58 114 62Q127 54 133 55Q137 64 134 74Q142 83 142 96C142 119 129 127 109 129Q114 134 114 144V161Q114 168 120 166C147 155 167 129 167 98C167 58 136 26 96 26Z"/>`,
    ['#fff','#f8f8f8','#e3e3e3','#c7c7c7','#ababab']);

const G = '#00ac49', B = '#0086ff', R = '#ff4336', Y = '#ffbe00', D = '#0064d8';
icon('chrome',pearl,
    '<clipPath id="wheel"><circle cx="96" cy="96" r="79.5"/></clipPath>' +
    '<g clip-path="url(#wheel)">' + gradient('leaf',['#00b44e','#009b40']) +
    gradient('gold',['#ffbd00','#ffca00']) + fill('M0 0H192V192H0Z','#ff3628') +
    fill('M0 10L62 116L131 116L96 182H0Z','url(#leaf)') +
    fill('M96 56H192V186H90L131 115Z','url(#gold)') + '</g>' +
    disk(96,96,40,'#fff') + disk(96,96,32,'#0078f1'));
icon('google_search',pearl,
    '<linearGradient id="warm" gradientUnits="userSpaceOnUse" x1="74" y1="42" x2="45" y2="76"><stop stop-color="#ff4748"/><stop offset="1" stop-color="#ffd100"/></linearGradient>' +
    gradient('cool',['#0085ff','#008cff','#00c463']) +
    '<linearGradient id="lime" gradientUnits="userSpaceOnUse" x1="42" y1="119" x2="87" y2="150"><stop stop-color="#ffd100"/><stop offset=".58" stop-color="#00c518"/><stop offset="1" stop-color="#00bf63"/></linearGradient>' +
    '<path d="M133 54A55 55 0 0 0 47.5 119" fill="none" stroke="url(#warm)" stroke-width="29"/>' +
    '<path d="M47.2 118.5A55 55 0 0 0 132 139" fill="none" stroke="url(#lime)" stroke-width="29"/>' +
    fill('M98 84H163C168 114 156 144 130 157L112 134Q130 128 135 110H98Z','url(#cool)'));
icon('gmail',pearl,
    fill('M28 68H59V146H37Q28 146 28 137Z','#0062ff')+fill('M133 68H164V137Q164 146 155 146H133Z',G)+
    fill('M28 70V60Q31 38 52 49L96 82L140 49Q161 38 164 60V70L96 121Z',R)+
    fill('M28 70V60Q31 38 52 49L59 54V93Z','#e31b12')+fill('M164 70V60Q161 38 140 49L133 54V93Z',Y));
icon('google_drive', pearl, '<clipPath id="triangle"><path d="M81 30H111Q119 30 123 37L164 109Q168 116 164 123L148 151Q144 157 137 157H55Q48 157 44 151L28 123Q24 116 28 109L69 37Q73 30 81 30Z"/></clipPath>'+
    '<g clip-path="url(#triangle)">'+fill('M16 26H176V164H16Z M96 71L71 114H121Z','#00b33e')+
    fill('M71 29H119L170 114H121Z',Y)+fill('M22 114H170L144 164H48Z',B)+
    fill('M21 114H71L46 157Z',D)+fill('M121 114H171L146 157Z',R)+fill('M71 29H121L96 71Z','#008822')+'</g>');
icon('google_sheets',pearl,fill('M45 37Q45 27 55 27H118L147 56V155Q147 165 137 165H55Q45 165 45 155Z','#00b440')+
    fill('M118 27V56H147Z','#008822')+
    '<path d="M68 84H124V121H68ZM68 102H124M96 84V121" fill="none" stroke="white" stroke-width="8"/>');
icon('instagram',['#ed00e6','#ff0095','#ff1755'],
    '<radialGradient id="sun" cx=".34" cy="1.00" r=".79">' +
    '<stop stop-color="#ffdc00"/><stop offset=".22" stop-color="#ffb300"/>' +
    '<stop offset=".61" stop-color="#ff3947" stop-opacity=".93"/><stop offset="1" stop-color="#ff1e94" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="violet" cx=".07" cy=".02" r=".70" gradientTransform="scale(1 .66)"><stop offset=".23" stop-color="#721bff"/><stop offset="1" stop-color="#b31bff" stop-opacity="0"/></radialGradient>' +
    fill(shape,'url(#sun)') + fill(shape,'url(#violet)') +
    '<g fill="none" stroke="url(#fg)" stroke-width="11.5"><rect x="32.5" y="32" width="128" height="128" rx="36"/>' +
    '<circle cx="96" cy="96" r="29"/></g>' + disk(133,58,8,'#fff'),
    ['#fff','#fff3ff','#ffceee','#ffafd9','#ffedce']);
icon('google_meet', paper,
    fill('M26 64L51 39H113L130 56V136L113 153H43L26 136Z','#0089fb')+
    fill('M26 64L51 39V64Z',R)+fill('M51 39H113L130 56V79L105 98V64H51Z',Y)+
    fill('M26 128H105V94L130 114V136L113 153H43L26 136Z',G)+
    fill('M105 95L158 55Q167 49 167 61V132Q167 143 158 137Z',G)+
    fill('M105 95L130 76V115Z','#008237')+fill('M51 64H105V128H51Z','#fff'));
icon('google_maps',paper,
    '<clipPath id="pin"><path d="M96 22C61 22 39 49 39 78C39 120 79 137 89 165Q96 180 103 165C113 137 153 120 153 78C153 48 130 22 96 22Z"/></clipPath>'+
    '<g clip-path="url(#pin)">'+fill('M25 15H165V180H25Z',G)+fill('M22 82L86 10H144L35 142Z',Y)+
    fill('M26 16H95L39 82Z','#ec4234')+fill('M85 14H144L96 79L63 50Z',B)+
    fill('M47 137L145 20L163 50L69 161Z','#00b79a')+disk(96,77,22,'white')+'</g>');
icon('play_store',paper,fill('M43 36Q43 22 57 30L156 87Q170 96 156 105L57 162Q43 170 43 156Z',B)+
    fill('M45 30Q50 26 57 30L131 73L106 97Z',G)+fill('M45 162Q50 166 57 162L131 119L106 95Z',R)+
    fill('M106 96L129 71L156 87Q170 96 156 105L129 121Z',Y));
icon('gemini',paper,
    '<linearGradient id="spark" x1="0" y1="0" x2=".85" y2=".52"><stop stop-color="#ff4045"/><stop offset=".36" stop-color="#ffba00"/><stop offset=".56" stop-color="#00bb77"/><stop offset=".84" stop-color="#008bff"/><stop offset="1" stop-color="#566aff"/></linearGradient>'+
    fill('M96 13C110 66 131 83 179 96C131 108 110 129 96 179C82 129 61 108 13 96C61 83 82 66 96 13Z','url(#spark)'));
icon('antigravity',paper,fill('M29 151C62 108 55 36 96 36S130 108 163 151C136 151 129 97 96 97S56 151 29 151Z',fg),['#36c881','#ee6654','#366efa','#0598ff']);

// Other launcher apps
icon('naver',['#00dc68','#00ae51'],fill('M49 142V50H78L114 100V50H143V142H114L78 92V142Z',fg),['white','#dcffec','#99ffcc']);
icon('inflearn',['#00d78a','#00aa69'],
    line('M147 147H95A52 52 0 1 1 147 95V147L75 75M95 95L105 65M116 116H80',fg,11),['white','#bbffe1']);
icon('kakao',['#ffeb00','#ffd600'],
    fill('M96 33C57 33 26 57 26 87Q26 116 59 132L51 161L84 140C135 145 166 114 166 87C166 57 135 33 96 33Z','#351a1a')+
    line('M49 76H69M59 76V101M69 101L80 76L91 101M74 92H86M100 76V101H115M123 76V101M123 90L138 76M128 86L140 101','#ffe100',5.8));
icon('parsec',ink,
    line('M72 37L128 71V154L72 120Z','#23b0ff',21)+
    line('M62 44L117 78V161L62 127Z','#ff0046',21));
icon('focusflight',paper,fill('M45 163L89 32Q91 26 97 28L143 42Q148 43 148 50V160Q148 166 142 166H48Q44 166 45 163Z',fg),['#050505','#353535','#868686']);
icon('yes24',['#fffef7','#eae7d9'],
    '<g transform="skewX(-11) translate(17 0)">'+
    line('M33 53V73C33 96 66 96 66 75M66 53V94Q66 113 39 113M91 77C131 73 109 42 88 55C63 73 87 104 113 82M157 59C144 43 111 61 141 72C168 83 141 104 120 84','#0e1013',12)+
    line('M46 37V41M61 37V41','#0086fa',9)+'</g>'+
    '<text x="96" y="154" text-anchor="middle" font-family="Arial" font-weight="bold" font-size="29">eBook</text>');
icon('notion',paper,
    line('M40 46L122 40L151 60V146L58 152L40 128ZM40 46L59 64L151 60M59 64V152','#0c0c0d',7)+
    fill('M40 46L59 64V152L40 128ZM76 82H95L123 117V85L117 83V78L137 77V82L132 84V134L122 135L89 94V129L96 130V135L75 136V131L81 129V88L76 87Z','#111'));
icon('chatgpt',paper,
    rotate(6,line('M74 108.7V63A32 32 0 0 1 137.5 57', '#141416',7.1)));

async function main() {
    for (const name of ['clock','books','contacts','wallet','netflix'])
        await stock(name, paper, 198);
    await stock('camera', ['#d1d1d1','#999'], 199, 'lens');
    await stock('phone', green, 194, 'green');
    await stock('messages', green, 194, 'green');
    for (const [name,size] of Object.entries({photos:198, pinterest:192}))
        await stock(name, paper, size, 'white');
    for (const [name, svg] of Object.entries(art)) {
        const output = path.join(dir,'ios26_lg_' + name + '.webp');
        await sharp(Buffer.from(svg)).resize(192).webp({lossless:true}).toFile(output);
    }
    console.log('Rendered', Object.keys(art).length, 'color icons');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
