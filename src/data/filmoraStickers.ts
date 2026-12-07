export type StickerCategoryId =
  | 'Trending'
  | 'Love'
  | 'Funny'
  | 'Emoji'
  | 'Festival'
  | 'Birthday'
  | 'Travel'
  | 'Food'
  | 'Music'
  | 'Sports'
  | 'Animals'
  | 'Text Stickers'
  | 'New';

export const FILMORA_STICKER_CATEGORIES: StickerCategoryId[] = [
  'Trending',
  'Love',
  'Funny',
  'Emoji',
  'Festival',
  'Birthday',
  'Travel',
  'Food',
  'Music',
  'Sports',
  'Animals',
  'Text Stickers',
  'New',
];

export interface FilmoraStickerItem {
  id: string;
  category: StickerCategoryId;
  name: string;
  symbol: string;
  keywords: string;
  bgStart: string;
  bgEnd: string;
  isTextBadge?: boolean;
  badgeText?: string;
  imageUrl: string;
}

interface RawStickerSeed {
  name: string;
  symbol: string;
  keywords: string;
  badgeText?: string;
}

const PALETTES: [string, string][] = [
  ['#FF416C', '#FF4B2B'],
  ['#00E5B0', '#0099FF'],
  ['#F7971E', '#FFD200'],
  ['#8E2DE2', '#4A00E0'],
  ['#FF6CAB', '#7366FF'],
  ['#11998E', '#38EF7D'],
  ['#FC466B', '#3F5EFB'],
  ['#F953C6', '#B91D73'],
  ['#00C9FF', '#92FE9D'],
  ['#F857A6', '#FF5858'],
];

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const stickerImageCache = new Map<string, string>();

function buildStickerDataUrl(
  id: string,
  symbol: string,
  bgStart: string,
  bgEnd: string,
  isTextBadge?: boolean,
  badgeText?: string
): string {
  const cached = stickerImageCache.get(id);
  if (cached) return cached;

  const gradId = `g_${id.replace(/[^a-zA-Z0-9_]/g, '_')}`;
  let innerSvg = '';

  if (isTextBadge && badgeText) {
    const label = escapeXml(badgeText);
    const fontSize = label.length >= 8 ? 22 : label.length >= 6 ? 26 : 32;
    innerSvg = `
      <defs>
        <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${bgStart}"/>
          <stop offset="100%" stop-color="${bgEnd}"/>
        </linearGradient>
        <filter id="sh_${gradId}" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="5" stdDeviation="4" flood-color="#000000" flood-opacity="0.45"/>
        </filter>
      </defs>
      <g filter="url(#sh_${gradId})" transform="rotate(-6 80 80)">
        <rect x="10" y="38" width="140" height="84" rx="22" fill="#FFFFFF"/>
        <rect x="16" y="44" width="128" height="72" rx="17" fill="url(#${gradId})"/>
        <path d="M22 52 Q80 38 138 52" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="5" stroke-linecap="round"/>
        <text x="80" y="88" text-anchor="middle" dominant-baseline="middle"
              font-family="Arial Black, Impact, system-ui, sans-serif" font-weight="900"
              font-size="${fontSize}" fill="#FFFFFF" stroke="#111111" stroke-width="4" paint-order="stroke">
          ${label}
        </text>
      </g>
      <circle cx="136" cy="34" r="6" fill="#FFD200" stroke="#FFFFFF" stroke-width="2"/>
      <circle cx="26" cy="124" r="5" fill="#00E5B0" stroke="#FFFFFF" stroke-width="2"/>
    `;
  } else {
    const safeSym = escapeXml(symbol);
    innerSvg = `
      <defs>
        <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${bgStart}"/>
          <stop offset="100%" stop-color="${bgEnd}"/>
        </linearGradient>
        <filter id="sh_${gradId}" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="5" stdDeviation="4" flood-color="#000000" flood-opacity="0.42"/>
        </filter>
      </defs>
      <g filter="url(#sh_${gradId})">
        <circle cx="80" cy="80" r="64" fill="#FFFFFF"/>
        <circle cx="80" cy="80" r="57" fill="url(#${gradId})"/>
        <ellipse cx="64" cy="48" rx="34" ry="15" fill="rgba(255,255,255,0.28)" transform="rotate(-18 64 48)"/>
        <text x="80" y="86" text-anchor="middle" dominant-baseline="middle" font-size="68">
          ${safeSym}
        </text>
      </g>
      <path d="M128 24 L131 32 L139 35 L131 38 L128 46 L125 38 L117 35 L125 32 Z" fill="#FFF3B0"/>
      <circle cx="30" cy="128" r="5" fill="#FFFFFF" opacity="0.85"/>
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="160" height="160">${innerSvg}</svg>`;
  const url = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  stickerImageCache.set(id, url);
  return url;
}

const RAW_BY_CATEGORY: Record<StickerCategoryId, RawStickerSeed[]> = {
  Trending: [
    { name: 'Fire Flame', symbol: '🔥', keywords: 'fire hot trending lit flame burn' },
    { name: 'Red Heart', symbol: '❤️', keywords: 'love heart red trending romance' },
    { name: 'Laughing Tears', symbol: '😂', keywords: 'funny happy laugh joy lol trending' },
    { name: 'Gold Star', symbol: '⭐', keywords: 'star gold trending best top' },
    { name: 'Pro Gamer', symbol: '🎮', keywords: 'game gaming controller play trending' },
    { name: 'Skull Vibe', symbol: '💀', keywords: 'skull dark savage trending meme' },
    { name: 'Lightning Bolt', symbol: '⚡', keywords: 'flash energy electric spark trending' },
    { name: 'Rocket Boost', symbol: '🚀', keywords: 'rocket viral boost launch trending' },
    { name: 'Diamond Shine', symbol: '💎', keywords: 'diamond gem luxury rich trending' },
    { name: 'Crown King', symbol: '👑', keywords: 'crown king queen royal boss trending' },
    { name: 'Hundred Score', symbol: '💯', keywords: '100 fire perfect score trending' },
    { name: 'Magic Sparkles', symbol: '✨', keywords: 'sparkle glow magic shine trending' },
    { name: 'Party Popper', symbol: '🎉', keywords: 'party happy celebrate confetti trending' },
    { name: 'Clapping Hands', symbol: '👏', keywords: 'clap bravo happy congrats trending' },
    { name: 'Heart Eyes', symbol: '😍', keywords: 'love happy heart crush trending' },
    { name: 'Explosion Boom', symbol: '💥', keywords: 'boom fire blast impact trending' },
    { name: 'Thumbs Up', symbol: '👍', keywords: 'like good happy approve trending' },
    { name: 'Sunglasses Cool', symbol: '😎', keywords: 'cool happy swag sunglasses trending' },
    { name: 'Rainbow Glow', symbol: '🌈', keywords: 'rainbow happy color pride trending' },
    { name: 'Glowing Star', symbol: '🌟', keywords: 'star bright happy shine trending' },
    { name: 'Check Verified', symbol: '✅', keywords: 'verified tick done check trending' },
    { name: 'Warning Alert', symbol: '🚨', keywords: 'alert siren trending live' },
  ],
  Love: [
    { name: 'Pure Love Heart', symbol: '❤️', keywords: 'love heart romance couple' },
    { name: 'Sparkling Heart', symbol: '💖', keywords: 'love sparkle pink heart cute' },
    { name: 'Two Hearts', symbol: '💕', keywords: 'love couple hearts sweet' },
    { name: 'Beating Heart', symbol: '💓', keywords: 'love heartbeat pulse romantic' },
    { name: 'Growing Heart', symbol: '💗', keywords: 'love pink heart big' },
    { name: 'Cupid Arrow', symbol: '💘', keywords: 'love cupid arrow valentine' },
    { name: 'Gift Heart', symbol: '💝', keywords: 'love ribbon gift present' },
    { name: 'Heart Flame', symbol: '❤️‍🔥', keywords: 'love fire passion flame heart' },
    { name: 'Kiss Mark', symbol: '💋', keywords: 'love kiss lips romance' },
    { name: 'Love Letter', symbol: '💌', keywords: 'love letter mail card valentine' },
    { name: 'Love Eyes', symbol: '😍', keywords: 'love happy adore crush' },
    { name: 'Blowing Kiss', symbol: '😘', keywords: 'love kiss happy cute wink' },
    { name: 'Smiling Hearts', symbol: '🥰', keywords: 'love happy hug warm heart' },
    { name: 'Couple Love', symbol: '💑', keywords: 'love couple together romance' },
    { name: 'Red Rose', symbol: '🌹', keywords: 'love rose flower romantic' },
    { name: 'Cherry Blossom', symbol: '🌸', keywords: 'love flower pink spring' },
    { name: 'Heart Hands', symbol: '🫶', keywords: 'love hands heart care' },
    { name: 'Ring Promise', symbol: '💍', keywords: 'love ring wedding marry' },
    { name: 'Bouquet Flowers', symbol: '💐', keywords: 'love flowers date bouquet' },
    { name: 'Purple Heart', symbol: '💜', keywords: 'love purple bts cute heart' },
    { name: 'Gold Heart', symbol: '💛', keywords: 'love yellow happy gold heart' },
    { name: 'Revolving Hearts', symbol: '💞', keywords: 'love orbit hearts sweet' },
  ],
  Funny: [
    { name: 'ROFL Laugh', symbol: '🤣', keywords: 'funny lol rofl happy laugh' },
    { name: 'Tears of Joy', symbol: '😂', keywords: 'funny haha lol happy comedy' },
    { name: 'Clown Meme', symbol: '🤡', keywords: 'funny clown meme joke prank' },
    { name: 'Wink Tongue', symbol: '😜', keywords: 'funny crazy silly happy wink' },
    { name: 'Zany Goofy', symbol: '🤪', keywords: 'funny goofy silly wild meme' },
    { name: 'Exploding Head', symbol: '🤯', keywords: 'funny mind blown shock omg' },
    { name: 'Poop Joke', symbol: '💩', keywords: 'funny poop meme prank' },
    { name: 'Ghost Boo', symbol: '👻', keywords: 'funny ghost boo prank cute' },
    { name: 'Alien UFO', symbol: '👽', keywords: 'funny alien meme space' },
    { name: 'Robot Funny', symbol: '🤖', keywords: 'funny robot tech meme' },
    { name: 'Nerd Glasses', symbol: '🤓', keywords: 'funny nerd geek smart meme' },
    { name: 'See No Evil', symbol: '🙈', keywords: 'funny monkey shy meme' },
    { name: 'Hear No Evil', symbol: '🙉', keywords: 'funny monkey shock meme' },
    { name: 'Speak No Evil', symbol: '🙊', keywords: 'funny monkey oops secret' },
    { name: 'Upside Down', symbol: '🙃', keywords: 'funny sarcasm smile meme' },
    { name: 'Sneaky Smirk', symbol: '😏', keywords: 'funny smirk attitude meme' },
    { name: 'Money Mouth', symbol: '🤑', keywords: 'funny rich money happy meme' },
    { name: 'Dizzy Knockout', symbol: '😵', keywords: 'funny dizzy fail meme' },
    { name: 'Shocked Scream', symbol: '😱', keywords: 'funny omg shock horror meme' },
    { name: 'Sweating Grin', symbol: '😅', keywords: 'funny awkward relief happy' },
    { name: 'Shushing Secret', symbol: '🤫', keywords: 'funny quiet secret prank' },
    { name: 'Banana Slip', symbol: '🍌', keywords: 'funny banana fail comedy' },
  ],
  Emoji: [
    { name: 'Happy Grin', symbol: '😁', keywords: 'emoji happy smile grin teeth' },
    { name: 'Big Smile', symbol: '😄', keywords: 'emoji happy joy cheerful' },
    { name: 'Blush Happy', symbol: '😊', keywords: 'emoji happy blush sweet' },
    { name: 'Star Struck', symbol: '🤩', keywords: 'emoji wow star happy excited' },
    { name: 'Party Face', symbol: '🥳', keywords: 'emoji happy party celebrate' },
    { name: 'Cool Shades', symbol: '😎', keywords: 'emoji cool happy boss' },
    { name: 'Wink Smile', symbol: '😉', keywords: 'emoji wink flirt happy' },
    { name: 'Thinking Hmm', symbol: '🤔', keywords: 'emoji think wonder question' },
    { name: 'Angel Halo', symbol: '😇', keywords: 'emoji angel innocent happy' },
    { name: 'Cry Sad', symbol: '😭', keywords: 'emoji cry tears dramatic' },
    { name: 'Angry Fire', symbol: '🤬', keywords: 'emoji angry mad rage fire' },
    { name: 'Steam Nose', symbol: '😤', keywords: 'emoji proud steam fire' },
    { name: 'Melting Face', symbol: '🫠', keywords: 'emoji melt heat fire hot' },
    { name: 'Salute Respect', symbol: '🫡', keywords: 'emoji salute respect boss' },
    { name: 'Sleepy Zzz', symbol: '😴', keywords: 'emoji sleep tired night' },
    { name: 'Yum Delicious', symbol: '😋', keywords: 'emoji yum happy food taste' },
    { name: 'Cowboy Hat', symbol: '🤠', keywords: 'emoji cowboy happy yeehaw' },
    { name: 'Peace Fingers', symbol: '✌️', keywords: 'emoji peace victory happy' },
    { name: 'Rock On', symbol: '🤘', keywords: 'emoji rock music cool' },
    { name: 'Raised Fist', symbol: '✊', keywords: 'emoji power punch win' },
    { name: 'Flex Muscle', symbol: '💪', keywords: 'emoji strong gym power' },
    { name: 'Pray Thanks', symbol: '🙏', keywords: 'emoji please namaste thanks' },
  ],
  Festival: [
    { name: 'Diwali Diya', symbol: '🪔', keywords: 'festival diwali lamp light india' },
    { name: 'Fireworks Burst', symbol: '🎆', keywords: 'festival fireworks diwali fire night' },
    { name: 'Sparkler Joy', symbol: '🎇', keywords: 'festival sparkler diwali fire glow' },
    { name: 'Christmas Tree', symbol: '🎄', keywords: 'festival christmas xmas tree holiday' },
    { name: 'Santa Claus', symbol: '🎅', keywords: 'festival christmas santa holiday happy' },
    { name: 'Festive Gift', symbol: '🎁', keywords: 'festival gift box christmas holiday' },
    { name: 'Lantern Festival', symbol: '🏮', keywords: 'festival lantern glow night' },
    { name: 'Pumpkin Halloween', symbol: '🎃', keywords: 'festival halloween pumpkin spooky' },
    { name: 'Crescent Eid', symbol: '🌙', keywords: 'festival eid moon ramadan night' },
    { name: 'Rangoli Lotus', symbol: '🪷', keywords: 'festival lotus puja flower india' },
    { name: 'Dragon Dance', symbol: '🐉', keywords: 'festival dragon new year luck' },
    { name: 'Confetti Ball', symbol: '🎊', keywords: 'festival confetti party happy' },
    { name: 'Carnival Mask', symbol: '🎭', keywords: 'festival drama show mask' },
    { name: 'Snowflake Winter', symbol: '❄️', keywords: 'festival snow christmas winter' },
    { name: 'Candy Cane', symbol: '🍬', keywords: 'festival sweet candy happy' },
    { name: 'Dhol Drum', symbol: '🥁', keywords: 'festival drum dance music' },
    { name: 'Trophy Award', symbol: '🏆', keywords: 'festival award win champion' },
    { name: 'Ribbon Decor', symbol: '🎀', keywords: 'festival ribbon pink cute' },
    { name: 'Kite Makar', symbol: '🪁', keywords: 'festival kite sky makar sankranti' },
    { name: 'Firecracker Pop', symbol: '🧨', keywords: 'festival firecracker boom fire diwali' },
    { name: 'Balloon Party', symbol: '🎈', keywords: 'festival balloon happy air' },
    { name: 'Holi Colors', symbol: '🎨', keywords: 'festival holi color art paint' },
  ],
  Birthday: [
    { name: 'Birthday Cake', symbol: '🎂', keywords: 'birthday cake candle happy wish' },
    { name: 'Party Blower', symbol: '🥳', keywords: 'birthday party happy celebrate' },
    { name: 'Cupcake Sweet', symbol: '🧁', keywords: 'birthday cupcake frosting sweet' },
    { name: 'Red Balloon', symbol: '🎈', keywords: 'birthday balloon happy float' },
    { name: 'Wrapped Gift', symbol: '🎁', keywords: 'birthday gift present box' },
    { name: 'Party Popper', symbol: '🎉', keywords: 'birthday popper confetti happy' },
    { name: 'Confetti Stream', symbol: '🎊', keywords: 'birthday confetti celebrate' },
    { name: 'Champagne Toast', symbol: '🥂', keywords: 'birthday cheers drink party' },
    { name: 'Bottle Pop', symbol: '🍾', keywords: 'birthday champagne celebrate' },
    { name: 'Candle Flame', symbol: '🕯️', keywords: 'birthday candle fire wish' },
    { name: 'Birthday Crown', symbol: '👑', keywords: 'birthday queen king crown' },
    { name: 'Star Wish', symbol: '🌟', keywords: 'birthday wish star shine' },
    { name: 'Pink Bouquet', symbol: '💐', keywords: 'birthday flowers bouquet love' },
    { name: 'Sweet Donut', symbol: '🍩', keywords: 'birthday donut treat sweet' },
    { name: 'Chocolate Bar', symbol: '🍫', keywords: 'birthday chocolate sweet gift' },
    { name: 'Smile Toast', symbol: '😄', keywords: 'birthday happy smile joy' },
    { name: 'Sparkle Glow', symbol: '✨', keywords: 'birthday sparkle magic shine' },
    { name: 'Music Note', symbol: '🎵', keywords: 'birthday song happy music' },
    { name: 'Camera Snap', symbol: '📸', keywords: 'birthday photo flash memory' },
    { name: 'Teddy Gift', symbol: '🧸', keywords: 'birthday bear teddy cute gift' },
    { name: 'Lollipop Pop', symbol: '🍭', keywords: 'birthday candy sweet colorful' },
    { name: 'Heart Hug', symbol: '🤗', keywords: 'birthday hug happy love' },
  ],
  Travel: [
    { name: 'Airplane Trip', symbol: '✈️', keywords: 'travel plane flight trip vacation' },
    { name: 'World Globe', symbol: '🌍', keywords: 'travel earth world map explore' },
    { name: 'Palm Beach', symbol: '🏝️', keywords: 'travel beach island sea summer' },
    { name: 'Mountain Peak', symbol: '🏔️', keywords: 'travel mountain hike snow vlog' },
    { name: 'Camp Tent', symbol: '⛺', keywords: 'travel camping tent nature fire' },
    { name: 'Luggage Bag', symbol: '🧳', keywords: 'travel suitcase airport trip' },
    { name: 'Road Car', symbol: '🚗', keywords: 'travel car roadtrip drive' },
    { name: 'Bullet Train', symbol: '🚄', keywords: 'travel train rail fast' },
    { name: 'Cruise Ship', symbol: '🚢', keywords: 'travel boat ocean cruise' },
    { name: 'Compass Guide', symbol: '🧭', keywords: 'travel compass direction explore' },
    { name: 'Map Pin', symbol: '📍', keywords: 'travel location pin gps map' },
    { name: 'Sunset City', symbol: '🌆', keywords: 'travel city skyline sunset' },
    { name: 'Camera Vlog', symbol: '📷', keywords: 'travel camera photo vlog' },
    { name: 'Sun Shine', symbol: '☀️', keywords: 'travel sun summer happy warm' },
    { name: 'Motorbike Ride', symbol: '🏍️', keywords: 'travel bike motovlog ride' },
    { name: 'Statue Landmark', symbol: '🗽', keywords: 'travel landmark city tourist' },
    { name: 'Ferris Wheel', symbol: '🎡', keywords: 'travel fair park happy ride' },
    { name: 'Tropical Drink', symbol: '🥥', keywords: 'travel coconut beach island' },
    { name: 'Sunrise Sea', symbol: '🌅', keywords: 'travel sunrise beach view' },
    { name: 'Rocket Mars', symbol: '🛸', keywords: 'travel ufo space fun' },
    { name: 'Passport Ticket', symbol: '🎫', keywords: 'travel ticket boarding pass' },
    { name: 'Forest Pine', symbol: '🌲', keywords: 'travel forest nature trip' },
  ],
  Food: [
    { name: 'Cheese Pizza', symbol: '🍕', keywords: 'food pizza slice cheese hot' },
    { name: 'Tasty Burger', symbol: '🍔', keywords: 'food burger fastfood yum' },
    { name: 'Crispy Fries', symbol: '🍟', keywords: 'food fries snack potato' },
    { name: 'Ice Cream', symbol: '🍦', keywords: 'food icecream dessert sweet' },
    { name: 'Hot Coffee', symbol: '☕', keywords: 'food coffee cafe morning hot' },
    { name: 'Boba Tea', symbol: '🧋', keywords: 'food boba bubble tea drink' },
    { name: 'Spicy Taco', symbol: '🌮', keywords: 'food taco mexican spicy' },
    { name: 'Ramen Bowl', symbol: '🍜', keywords: 'food noodles ramen hot bowl' },
    { name: 'Sushi Roll', symbol: '🍣', keywords: 'food sushi japan fish' },
    { name: 'Chocolate Donut', symbol: '🍩', keywords: 'food donut sweet dessert' },
    { name: 'Red Strawberry', symbol: '🍓', keywords: 'food berry fruit red sweet' },
    { name: 'Hot Chili', symbol: '🌶️', keywords: 'food chili fire spicy hot' },
    { name: 'Popcorn Movie', symbol: '🍿', keywords: 'food popcorn movie snack' },
    { name: 'Biryani Curry', symbol: '🍛', keywords: 'food curry rice india lunch' },
    { name: 'Pancake Stack', symbol: '🥞', keywords: 'food pancake breakfast sweet' },
    { name: 'Watermelon Slice', symbol: '🍉', keywords: 'food watermelon fruit summer' },
    { name: 'Fried Chicken', symbol: '🍗', keywords: 'food chicken meat dinner' },
    { name: 'Sweet Mango', symbol: '🥭', keywords: 'food mango fruit india sweet' },
    { name: 'Cupcake Berry', symbol: '🧁', keywords: 'food cake sweet dessert' },
    { name: 'Fresh Salad', symbol: '🥗', keywords: 'food salad healthy green' },
    { name: 'Cookie Crunch', symbol: '🍪', keywords: 'food cookie snack sweet' },
    { name: 'Chef Cook', symbol: '👨‍🍳', keywords: 'food chef kitchen recipe' },
  ],
  Music: [
    { name: 'Musical Notes', symbol: '🎵', keywords: 'music song note beat audio' },
    { name: 'Double Notes', symbol: '🎶', keywords: 'music melody tune song' },
    { name: 'Studio Headphones', symbol: '🎧', keywords: 'music headphones dj listen' },
    { name: 'Singer Mic', symbol: '🎤', keywords: 'music microphone sing karaoke' },
    { name: 'Electric Guitar', symbol: '🎸', keywords: 'music guitar rock band' },
    { name: 'Grand Piano', symbol: '🎹', keywords: 'music piano keys synth' },
    { name: 'DJ Vinyl', symbol: '💿', keywords: 'music cd vinyl dj remix' },
    { name: 'Loud Speaker', symbol: '🔊', keywords: 'music speaker bass sound loud' },
    { name: 'Saxophone Jazz', symbol: '🎷', keywords: 'music sax jazz vibe' },
    { name: 'Drums Beat', symbol: '🥁', keywords: 'music drum beat rhythm' },
    { name: 'Trumpet Brass', symbol: '🎺', keywords: 'music trumpet fanfare' },
    { name: 'Violin Classic', symbol: '🎻', keywords: 'music violin sad classic' },
    { name: 'Radio Boombox', symbol: '📻', keywords: 'music radio retro beat' },
    { name: 'Cassette Tape', symbol: '📼', keywords: 'music retro tape vhs' },
    { name: 'Concert Dancer', symbol: '💃', keywords: 'music dance party happy' },
    { name: 'Disco Ball', symbol: '🪩', keywords: 'music disco dance club neon' },
    { name: 'Bell Chime', symbol: '🔔', keywords: 'music bell ding subscribe' },
    { name: 'Accordion Folk', symbol: '🪗', keywords: 'music folk tune' },
    { name: 'Studio Level', symbol: '🎚️', keywords: 'music mixer slider audio' },
    { name: 'Fire Beat', symbol: '🔥', keywords: 'music fire beat lit drop' },
    { name: 'Star Idol', symbol: '🌟', keywords: 'music star pop idol' },
    { name: 'Heart Song', symbol: '💖', keywords: 'music love romantic song' },
  ],
  Sports: [
    { name: 'Football Goal', symbol: '⚽', keywords: 'sports football soccer goal' },
    { name: 'Cricket Six', symbol: '🏏', keywords: 'sports cricket bat ball ipl' },
    { name: 'Basketball Dunk', symbol: '🏀', keywords: 'sports basketball nba hoop' },
    { name: 'Champion Trophy', symbol: '🏆', keywords: 'sports trophy win champion' },
    { name: 'Gold Medal', symbol: '🥇', keywords: 'sports gold first win medal' },
    { name: 'Gym Weights', symbol: '🏋️', keywords: 'sports gym fitness workout' },
    { name: 'Sprint Runner', symbol: '🏃', keywords: 'sports run race fast' },
    { name: 'Boxing Glove', symbol: '🥊', keywords: 'sports boxing fight punch' },
    { name: 'Cycling Race', symbol: '🚴', keywords: 'sports cycle bike race' },
    { name: 'Tennis Ace', symbol: '🎾', keywords: 'sports tennis ball match' },
    { name: 'Baseball Hit', symbol: '⚾', keywords: 'sports baseball hit' },
    { name: 'Volleyball Spike', symbol: '🏐', keywords: 'sports volleyball beach' },
    { name: 'Badminton Smash', symbol: '🏸', keywords: 'sports badminton shuttle' },
    { name: 'Skateboard Trick', symbol: '🛹', keywords: 'sports skate street trick' },
    { name: 'Target Bullseye', symbol: '🎯', keywords: 'sports target aim goal' },
    { name: 'Racing Flag', symbol: '🏁', keywords: 'sports race finish f1' },
    { name: 'Bowling Strike', symbol: '🎳', keywords: 'sports bowling strike' },
    { name: 'Swimming Pool', symbol: '🏊', keywords: 'sports swim water' },
    { name: 'Karate Kick', symbol: '🥋', keywords: 'sports martial arts karate' },
    { name: 'Flex Power', symbol: '💪', keywords: 'sports power muscle fitness' },
    { name: 'Fire Streak', symbol: '🔥', keywords: 'sports fire streak win' },
    { name: 'Stopwatch Time', symbol: '⏱️', keywords: 'sports timer speed fast' },
  ],
  Animals: [
    { name: 'Happy Puppy', symbol: '🐶', keywords: 'animals dog puppy cute happy' },
    { name: 'Cute Kitty', symbol: '🐱', keywords: 'animals cat kitty cute meow' },
    { name: 'Roaring Lion', symbol: '🦁', keywords: 'animals lion king wild' },
    { name: 'Fierce Tiger', symbol: '🐯', keywords: 'animals tiger wild roar' },
    { name: 'Sweet Panda', symbol: '🐼', keywords: 'animals panda bear cute' },
    { name: 'Clever Fox', symbol: '🦊', keywords: 'animals fox orange cute' },
    { name: 'White Bunny', symbol: '🐰', keywords: 'animals rabbit bunny cute' },
    { name: 'Teddy Bear', symbol: '🐻', keywords: 'animals bear cute' },
    { name: 'Magic Unicorn', symbol: '🦄', keywords: 'animals unicorn rainbow magic' },
    { name: 'Cool Frog', symbol: '🐸', keywords: 'animals frog meme cute' },
    { name: 'Playful Monkey', symbol: '🐵', keywords: 'animals monkey funny' },
    { name: 'Little Chick', symbol: '🐥', keywords: 'animals bird chick yellow cute' },
    { name: 'Butterfly Glow', symbol: '🦋', keywords: 'animals butterfly blue pretty' },
    { name: 'Honey Bee', symbol: '🐝', keywords: 'animals bee honey buzz' },
    { name: 'Ocean Dolphin', symbol: '🐬', keywords: 'animals dolphin ocean sea' },
    { name: 'Baby Elephant', symbol: '🐘', keywords: 'animals elephant big cute' },
    { name: 'Snow Penguin', symbol: '🐧', keywords: 'animals penguin ice cute' },
    { name: 'Koala Hug', symbol: '🐨', keywords: 'animals koala cute sleep' },
    { name: 'Paw Print', symbol: '🐾', keywords: 'animals paw pet dog cat' },
    { name: 'Red Dragon', symbol: '🐲', keywords: 'animals dragon fire fantasy' },
    { name: 'Eagle Wing', symbol: '🦅', keywords: 'animals eagle fly freedom' },
    { name: 'Shark Bite', symbol: '🦈', keywords: 'animals shark sea ocean' },
  ],
  'Text Stickers': [
    { name: 'LOVE YOU Badge', symbol: '❤️', badgeText: 'LOVE YOU', keywords: 'text sticker love heart romantic' },
    { name: 'FIRE Badge', symbol: '🔥', badgeText: 'FIRE!', keywords: 'text sticker fire hot lit' },
    { name: 'HAPPY Badge', symbol: '😊', badgeText: 'HAPPY', keywords: 'text sticker happy joy smile' },
    { name: 'OMG Badge', symbol: '😱', badgeText: 'OMG!', keywords: 'text sticker omg shock wow' },
    { name: 'WOW Badge', symbol: '🤩', badgeText: 'WOW!', keywords: 'text sticker wow amazing' },
    { name: 'SUBSCRIBE Badge', symbol: '🔔', badgeText: 'SUBSCRIBE', keywords: 'text sticker youtube bell subscribe' },
    { name: 'LIKE Badge', symbol: '👍', badgeText: 'LIKE!', keywords: 'text sticker like thumb good' },
    { name: 'NEW Badge', symbol: '✨', badgeText: 'NEW!', keywords: 'text sticker new fresh' },
    { name: 'BOOM Badge', symbol: '💥', badgeText: 'BOOM!', keywords: 'text sticker boom fire blast' },
    { name: 'LOL Badge', symbol: '😂', badgeText: 'LOL', keywords: 'text sticker lol funny haha' },
    { name: 'VIP Badge', symbol: '👑', badgeText: 'VIP', keywords: 'text sticker vip pro king' },
    { name: 'VLOG Badge', symbol: '📷', badgeText: 'VLOG', keywords: 'text sticker vlog video travel' },
    { name: '100% Badge', symbol: '💯', badgeText: '100%', keywords: 'text sticker 100 real fire' },
    { name: 'SALE Badge', symbol: '🏷️', badgeText: 'SALE', keywords: 'text sticker sale offer shop' },
    { name: 'COOL Badge', symbol: '😎', badgeText: 'COOL', keywords: 'text sticker cool swag' },
    { name: 'PARTY Badge', symbol: '🎉', badgeText: 'PARTY', keywords: 'text sticker party happy celebrate' },
    { name: 'WINNER Badge', symbol: '🏆', badgeText: 'WINNER', keywords: 'text sticker win trophy best' },
    { name: 'FOLLOW Badge', symbol: '➕', badgeText: 'FOLLOW', keywords: 'text sticker follow social reel' },
    { name: 'SHARE Badge', symbol: '🚀', badgeText: 'SHARE', keywords: 'text sticker share viral' },
    { name: 'LIVE Badge', symbol: '🔴', badgeText: 'LIVE', keywords: 'text sticker live stream' },
    { name: 'CUTE Badge', symbol: '💖', badgeText: 'CUTE', keywords: 'text sticker cute love pink' },
    { name: 'OKAY Badge', symbol: '👌', badgeText: 'OKAY', keywords: 'text sticker ok fine' },
  ],
  New: [
    { name: 'Neon Heart Beat', symbol: '💗', keywords: 'new love heart neon pulse' },
    { name: 'Blue Flame', symbol: '🫧', keywords: 'new bubble blue water fresh' },
    { name: 'Cyber Spark', symbol: '⚡', keywords: 'new cyber spark flash electric' },
    { name: 'Cherry Pop', symbol: '🍒', keywords: 'new cherry red fruit sweet' },
    { name: 'Crystal Ball', symbol: '🔮', keywords: 'new magic crystal purple' },
    { name: 'Disco Flash', symbol: '🪩', keywords: 'new disco dance party' },
    { name: 'Star Galaxy', symbol: '🪐', keywords: 'new planet space galaxy' },
    { name: 'Lotus Bloom', symbol: '🪷', keywords: 'new lotus pink flower peace' },
    { name: 'Wings Angel', symbol: '🪽', keywords: 'new wings fly angel' },
    { name: 'Coral Heart', symbol: '🩷', keywords: 'new pink heart love cute' },
    { name: 'Light Blue Heart', symbol: '🩵', keywords: 'new blue heart love sky' },
    { name: 'Melting Smile', symbol: '🫠', keywords: 'new happy melt funny' },
    { name: 'Hand Heart', symbol: '🫶', keywords: 'new love hand heart cute' },
    { name: 'Peeking Eye', symbol: '🫣', keywords: 'new peek shy funny' },
    { name: 'Salute Vibe', symbol: '🫡', keywords: 'new salute respect cool' },
    { name: 'Shaking Shock', symbol: '🫨', keywords: 'new shake shock wow' },
    { name: 'Crown Glow', symbol: '👑', keywords: 'new crown gold vip' },
    { name: 'Fireworks 2026', symbol: '🎆', keywords: 'new fireworks fire party' },
    { name: 'Clapper Reel', symbol: '🎬', keywords: 'new video film edit reel' },
    { name: 'Magic Wand', symbol: '🪄', keywords: 'new magic wand ai glow' },
    { name: 'Rainbow Star', symbol: '🌈', keywords: 'new rainbow happy bright' },
    { name: 'Hot Rocket', symbol: '🚀', keywords: 'new rocket fire fast' },
  ],
};

export const FILMORA_STICKERS_BY_CATEGORY: Record<StickerCategoryId, FilmoraStickerItem[]> =
  FILMORA_STICKER_CATEGORIES.reduce((acc, category, catIdx) => {
    const seeds = RAW_BY_CATEGORY[category];
    acc[category] = seeds.map((seed, idx) => {
      const id = `stk_${category.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${idx + 1}`;
      const [bgStart, bgEnd] = PALETTES[(catIdx * 3 + idx) % PALETTES.length];
      const isTextBadge = category === 'Text Stickers';
      const imageUrl = buildStickerDataUrl(
        id,
        seed.symbol,
        bgStart,
        bgEnd,
        isTextBadge,
        seed.badgeText
      );
      return {
        id,
        category,
        name: seed.name,
        symbol: seed.symbol,
        keywords: `${seed.name} ${category} ${seed.keywords}`.toLowerCase(),
        bgStart,
        bgEnd,
        isTextBadge,
        badgeText: seed.badgeText,
        imageUrl,
      };
    });
    return acc;
  }, {} as Record<StickerCategoryId, FilmoraStickerItem[]>);

export const ALL_FILMORA_STICKERS_FLAT: FilmoraStickerItem[] = FILMORA_STICKER_CATEGORIES.flatMap(
  (cat) => FILMORA_STICKERS_BY_CATEGORY[cat]
);
