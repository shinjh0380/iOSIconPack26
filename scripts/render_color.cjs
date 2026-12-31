// Offline, color-only artwork. Run with Node.js and sharp 0.34.5 from the repository root.
const sharp = require('sharp');
const path = require('node:path');
const dir = path.resolve('app/src/main/res/drawable-xxxhdpi');
const art = {};
const paper = ['#fff', '#fff', '#f7f7f7', '#e9e9e9'];
const ink = ['#2b2b2b', '#0a0a0b'];
const green = ['#5af674', '#22bf3c'];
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
    if (mode === 'white') {
        for (let i = 0; i < data.length; i += 4) {
            const [r,g,b] = data.subarray(i,i+3);
            const base = Math.min(r,g,b);
            const alpha = 255 - base;
            for (let k = 0; k < 3; ++k) data[i+k] = (data[i+k]-base)*255/(alpha || 1);
            data[i+3] = alpha;
        }
    }
    const png = await sharp(data, {raw:{width:192,height:192,channels:4}}).png().toBuffer();
    const img = `<image x="${96-size/2}" y="${96-size/2}" width="${size}" height="${size}" xlink:href="data:image/png;base64,${png.toString('base64')}"/>`;
    icon(name, colors, img);
}

// System symbols. Shadows sit behind the individual layers, inside the tile.
const light = ['#fff','#fdfdfd','#f6f6f6','#f0f0f0','#ebebeb'];
const soft = '<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4.2"/></filter>';
const shade = (body, opacity = .24, offset = 4) =>
    `<g filter="url(#soft)" transform="translate(2 ${offset})" opacity="${opacity}">${body}</g>`;
const rect = (x,y,w,h,r,color) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`;
const band = (r,color,width) => `<circle cx="96" cy="96" r="${r}" fill="none" stroke="${color}" stroke-width="${width}"/>`;

icon('notes', light, fill('M0 0H192V50H0Z',fg) +
    Array.from({length:15}, (_,i) => disk(12+i*12,53.7,2.25,'#bcb79f')).join('') +
    line('M26 96H166M26 144H166','#bebebf',3.7), ['#ffdc3b','#ffd631','#ffda35','#ffe898']);
icon('reminders',paper, soft + ['#407dff','#ff453a','#ff9300'].map((color,i) => {
    const y = 48+i*48;
    return shade(disk(40,y,15,color),.22) +
        `<g opacity=".39">${disk(40,y,16.5,color)}</g>` + disk(40,y,10,color) +
        line(`M70 ${y}h93`,'#bfbfbf',3.9);
}).join(''));

icon('files',light, soft + gradient('back',['#00bcff','#008af7']) +
    gradient('face',['#04baff','#2aa8f6','#50a2e9','#6ab4f4']) +
    shade(rect(25,50,144,106,12,'#0254c8'),.39,4) +
    fill('M24 139V48Q24 38 34 38H64C73 38 72 49 83 49H158Q168 49 168 60V139Z','url(#back)') +
    rect(29,54,134,78,7,'#fff') + rect(24,58,144,96,12,fg) +
    rect(29,61,134,88,8,'url(#face)') + line('M31 61Q34 59 39 59H155Q160 59 162 62','#81deff',2),
    ['#60d9ff','#23afff','#0085f9']);

const petals = ['#ff8500','#ffcb00','#96d700','#18d68a','#2eb4f8','#a99eeb','#fb66b0','#ff5558'];
const overlaps = ['#ff8400','#aeb605','#1dc422','#00aca5','#307cee','#a258be','#ff2849','#ff3910'];
const flower = petals.map((color,i) =>
    `<g transform="rotate(${i*45} 96 96)">${rect(75,19,42,66,21,color)}</g>`).join('');
icon('photos',light,soft + shade(flower,.18,3) +
    '<g opacity=".85">' + flower + '</g>' +
    petals.map((_,i) => `<g transform="rotate(${i*45} 96 96)">` +
        `<clipPath id="petal${i}">${rect(75,19,42,66,21,'white')}</clipPath>` +
        `<g clip-path="url(#petal${i})" opacity=".91"><g transform="rotate(45 96 96)">` +
        rect(75,19,42,66,21,overlaps[i]) + '</g></g>' +
        '<rect x="76" y="20" width="40" height="64" rx="20" fill="none" stroke="white" stroke-width="2" stroke-opacity=".30"/></g>').join(''));

// The concentric lens has a metal housing, a dark gasket and two curved reflections.
icon('camera',['#dcdcdc','#c1c1c1','#a2a2a2'],soft +
    gradient('housing',['#858585','#525253','#474748']) +
    '<radialGradient id="glass"><stop stop-color="#39394f"/><stop offset=".54" stop-color="#29436a"/><stop offset=".88" stop-color="#393a54"/><stop offset="1" stop-color="#201e29"/></radialGradient>' +
    shade(disk(96,96,76,'#000'),.18,4) + disk(96,96,77,'url(#housing)') +
    disk(96,96,69,fg) + disk(96,96,51,'#171820') + disk(96,96,47,'url(#glass)') +
    band(45,'#373347',1.5) + band(40,'#343144',1.6) +
    '<filter id="glint"><feGaussianBlur stdDeviation="1.36"/></filter>' +
    '<g filter="url(#soft)">' + line('M91 69Q77 69 70 88','#078bff',17) +
    line('M120 99Q115 115 96 119','#0787ff',15) + line('M119 102Q114 113 103 118','#fff',10) + '</g>' +
    '<g filter="url(#glint)">' +
    fill('M88 66C79 66 60 88 68 93L85 94Q99 93 88 66Z','#dfeaff') +
    line('M126 102Q122 123 99 126','#ccdaff',4.5) +
    line('M131 105Q126 128 107 132','#b9d5ff',3) + '</g>' + disk(84,84,5,'white'),
    ['#27282c','#232429','#3c3d41','#6c6e73']);

// Combine the spokes and outer ring before shading to keep the joints smooth.
const teeth = rotate(36,fill('M91.8 33Q93 32 93.6 22Q93.7 19 96 19T98.4 22Q99 32 100.2 33Z','#f0f0f2'));
const gear = '<g transform="rotate(5 96 96)">' + teeth + '</g>' +
    band(59,'#ececef',8.4) + rotate(3,fill('M96 81Q102 91 116 91H137Q152 91 148 76L157 96L148 116Q152 101 137 101H116Q102 101 96 111Z','#eeeef1')) +
    disk(96,96,10,'#ececef');
icon('settings',['#b2b1b7','#8a898f','#605f64'],soft +
    '<filter id="silhouette"><feFlood flood-color="#14131b"/><feComposite in2="SourceAlpha" operator="in"/></filter>' +
    shade(`<g filter="url(#silhouette)">${gear}</g>`,.36,4) +
    rotate(24,fill('M90 61Q94 59 94 51Q96 46 98 51Q98 59 102 61Z','#c7c6ca')) +
    band(36.5,'#c7c6ca',3) + gear + band(55.6,'white',1.25) + disk(96,96,6.3,'#79787e'));

const ticks = Array.from({length:60},(_,i) => {
    const major = i%5===0;
    const angle = i*Math.PI/30;
    const radius = 86/Math.pow(Math.sin(angle)**4+Math.cos(angle)**4,.25);
    const len = major ? (i%15===0 ? 17 : 28) : 12;
    return `<g transform="rotate(${i*6} 96 96)">${line('M96 '+(96-radius)+'v'+len,major?'#404043':'#bcbcbf',major?2.8:1.9)}</g>`;
}).join('');
icon('clock',light,ticks +
    line('M85 41L89 38V54M97 42C98 35 109 37 106 44L97 54H107M145 91C146 85 157 87 154 93Q153 96 149 96C160 96 154 108 145 102', '#424244',3) +
    line('M37 102Q46 111 46 95C46 85 35 86 35 94C35 100 46 99 46 94M101 142Q91 134 91 150C91 160 102 159 102 151C102 145 91 146 91 151','#424244',3) +
    line('M96 96L62 82M96 96L30 123','#101013',8.5) + disk(96,96,7,'#151519') +
    line('M96 84V170','#ff9600',3.4) + disk(96,96,4,'#ff9600') + disk(96,96,1.9,'white'));

const leaf = 'M96 55Q77 42 48 45Q36 46 36 57V130Q36 139 44 137Q70 130 96 145Z';
icon('books',['#ff9e00','#fa641f'],soft + shade(rect(26,53,140,94,13,'#d94a00'),.25) +
    rect(26,53,140,94,13,'#ffb06c') +
    '<linearGradient id="page" x1=".8" y1=".05" x2=".2" y2="1"><stop stop-color="white"/><stop offset="1" stop-color="#ffd0a8"/></linearGradient>' +
    [1,-1].map(i=>`<g transform="translate(${96-96*i} 0) scale(${i} 1)"><path d="${leaf}" ${edge} fill="url(#page)"/></g>`).join(''));

const greenGlass = ['#fff','#fbfffc','#dff9e2','#bdedc5','#99e6a6'];
const bubble = 'M96 36C135 36 165 59 165 92.7S135 150 96 150Q75 149.5 57 141Q48 149 34 149.5Q45 140 38 127C30 116 27 106 27 92.7C27 59 57 36 96 36Z';
const receiver = 'M48 36Q54 32 59 39L71.5 59.5Q76 66 69 75Q63 82 71 92Q82 107 100 120Q107 127 115 120Q124 115 129 117L151 131Q159 136 153 144C122 185 33 90 35 57Q35 43 48 36Z';
for (const [name,d] of [['phone',receiver],['messages',bubble]]) {
    icon(name,green,soft + shade(fill(d,'#008d23'),.20) +
        `<path d="${d}" fill="${fg}" stroke="#fff" stroke-width="1.9" stroke-linejoin="round" stroke-opacity=".74"/>`,greenGlass);
}
const rods = ['M85 43L145 146','M36 119H156','M107 43L47 146'];
icon('appstore',['#23b8fb','#1f89f6','#1a63f0'],soft +
    gradient('rod',['#e5ffff','#b4e2ff','#7dbaff']) + rods.map((d,i) =>
        shade(line(d,'#003994',17),.36,4) + line(d,'#d2f4ff',16.6) + line(d,i===1?'#a1d5ff':'url(#rod)',14.4)).join(''));

icon('contacts',['#ddddcf','#d2d2c4'],soft +
    ['#00c5ff','#ff9600','#00d87f'].map((c,i) =>
        shade(rect(151,60*i,36,62,0,c),.15,0) + rect(168,60*i,24,75,0,c)).join('') +
    disk(82,95,64,'#a5a195') + disk(82,78,26,fg) +
    fill('M35 138Q82 94 129 138Q82 181 35 138Z','#f1f1ee'),['#fff','#f9f9f9']);
icon('wallet',['#343434','#121212'],soft + shade(rect(24,43,144,107,16,'black'),.45,5) +
    rect(24,43,144,107,16,'#e0dacf') +
    ['#12a1f2','#ffc309','#f6614c'].map((c,i) => rect(33,52+i*14,126,66,8,c) + line('M41 '+(53+i*14)+'h110','#fff7',1.7)).join('') +
    `<path d="M25 98H59C78 98 77 117 96 117S114 98 133 98H167V134Q167 149 152 149H40Q25 149 25 134Z" ${edge} fill="${fg}"/>`,
    ['#f4e1d7','#dfc2b5','#c7b4a8']);

icon('game_hub',['#ff6949','#ff0e00'],
    `<path ${edge} d="M40 67Q47 49 96 49T152 67L166 109C176 143 148 150 134 132L123 119H69L58 132C44 150 16 143 26 109Z" fill="${fg}"/>`+
    line('M59 85H85M72 72V98','#ff381f',9)+disk(128,77,7.5,'#ff381f')+disk(113,92,7.5,'#ff381f'),
    ['white','#ffe7e3','#ffaea4']);
const news = 'M36 53Q36 36 53 36H64Q70 36 74 40L152 118Q156 122 156 128V139Q156 156 139 156H128Q122 156 118 152L40 74Q36 70 36 64ZM107 39Q104 36 110 36H139Q156 36 156 53V83Q156 88 153 85Q138 56 107 39ZM36 109Q36 104 39 108Q58 140 85 153Q89 156 83 156H53Q36 156 36 139Z';
icon('samsung_news',light,soft + shade(fill(news,'#f43656'),.23) + fill(news,fg),['#ff5b70','#ff335c']);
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
const bevel = width => `stroke="#fff" stroke-width="${width}" stroke-linejoin="round"`;
icon('discord', ['#5e6eff','#5666fa','#4e5ef4'],
    `<path ${bevel(1.75)} fill="${fg}" fill-rule="evenodd" d="M47.5 50.4Q61 43.5 76 41.6L79.5 49Q96 46 112.5 49L116 41.6Q131 43.5 144.5 50.4C160.9 73 167.7 102 165 129.8Q150 141 131 147.5L124 136.5L135 131L133 126.5Q96 143.5 59 126.5L57 131L68 136.5L61 147.5Q42 141 27 129.8C24.3 102 31.1 73 47.5 50.4ZM58.6 99.8a13.9 15.4 0 1 0 27.8 0a13.9 15.4 0 1 0 -27.8 0ZM105.6 99.8a13.9 15.4 0 1 0 27.8 0a13.9 15.4 0 1 0 -27.8 0Z"/>`,
    ['#fff','#eff2ff','#d9dcfe','#bfc4fb','#a3adf9']);
icon('github', ink,
    `<path ${bevel(1.55)} fill="${fg}" d="M96 26C56 26 25 58 25 98C25 129 45 155 72 166Q78 168 78 161V147C58 152 56 138 51 134Q47 129 44 128C42 126 50 124 56 131Q64 144 78 138Q79 132 83 129C63 127 50 119 50 96Q50 83 58 74Q55 64 59 55Q65 54 78 62Q96 58 114 62Q127 54 133 55Q137 64 134 74Q142 83 142 96C142 119 129 127 109 129Q114 134 114 144V161Q114 168 120 166C147 155 167 129 167 98C167 58 136 26 96 26Z"/>`,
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
icon('instagram',['#f400df','#ff00bf','#ff009d','#ff0097','#ff00cf'],
    '<radialGradient id="sun" cx=".34" cy="1.09" r=".83">' +
    '<stop offset=".22" stop-color="#ffda00"/><stop offset=".43" stop-color="#ff9f00"/>' +
    '<stop offset=".59" stop-color="#ff641b" stop-opacity=".92"/><stop offset=".75" stop-color="#ff3280" stop-opacity=".59"/><stop offset="1" stop-color="#ff0c68" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="violet" cx=".08" cy=".02" r=".89" gradientTransform="matrix(1 -.26 0 .55 0 .01)"><stop offset=".21" stop-color="#701aff"/><stop offset=".48" stop-color="#8a18ff" stop-opacity=".8"/><stop offset="1" stop-color="#b32cff" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="haze" cx=".05" cy=".52" r=".56"><stop stop-color="#ff553f" stop-opacity=".38"/><stop offset="1" stop-color="#ff7099" stop-opacity="0"/></radialGradient>' +
    fill(shape,'url(#sun)') + fill(shape,'url(#haze)') + fill(shape,'url(#violet)') +
    '<linearGradient id="frame" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="27" y2="165">' +
    '<stop stop-color="#fff"/><stop offset=".54" stop-color="#ffcae9"/><stop offset=".8" stop-color="#ffb3d1"/><stop offset="1" stop-color="#ffe8a3"/></linearGradient>' +
    '<g fill="none" stroke="url(#frame)" stroke-width="11.5"><rect x="32.4" y="31.5" width="128" height="128" rx="40"/>' +
    '<circle cx="96" cy="96" r="29.5"/></g>' + disk(133,58,8,'#fff0fb'));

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

// Compensate for launcher downsampling only at high-contrast symbol edges.
// Each entry sets the contrast threshold, light and dark side gains and optional step limit.
const edgeTuning = {
    phone: [37, .08, .18, 8],
    messages: [16, .16, .14],
    discord: [32, .11, .14]
};

async function sharpenSymbol(image, [threshold, lightGain, darkGain, limit = 12]) {
    const {data, info} = await image.raw().toBuffer({resolveWithObject:true});
    const {width, height, channels} = info;
    const result = Buffer.from(data);
    const dx = 3*channels, dy = dx*width;
    // Leave the outer rim, alpha and the low-contrast gradients intact.
    for (let y=16; y<height-16; y++) {
        for (let x=16; x<width-16; x++) {
            for (let c=0; c<3; c++) {
                const i = (y*width+x)*channels+c;
                const diff = data[i] - (data[i-dx]+data[i+dx]+data[i-dy]+data[i+dy])/4;
                if (Math.abs(diff)<threshold) continue;
                const gain = diff>0 ? lightGain : darkGain;
                const step = Math.max(-limit, Math.min(limit, Math.round(diff*gain)));
                result[i] = Math.max(0, Math.min(255, data[i]+step));
            }
        }
    }
    return sharp(result, {raw:{width,height,channels}});
}

async function main() {
    await stock('netflix', paper, 198);
    await stock('pinterest', paper, 192, 'white');
    for (const [name, svg] of Object.entries(art)) {
        const output = path.join(dir,'ios26_lg_' + name + '.webp');
        let image = sharp(Buffer.from(svg)).resize(192);
        if (edgeTuning[name]) image = await sharpenSymbol(image, edgeTuning[name]);
        await image.webp({lossless:true}).toFile(output);
    }
    console.log('Rendered', Object.keys(art).length, 'color icons');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
