export type MemberRole = 'Performer' | 'Housing' | 'Manager' | 'MC' | 'Streamer' | 'Representative' | 'SubRepresentative' | 'Staff' | 'PR' | 'Tech'

export interface Member {
  id: number
  name: string
  nameJa: string
  roles: MemberRole[]
  job: string
  twitterHandle?: string
  world: string
  bio: string
  bioJa: string
  color: string
  eventIds?: number[]
  image?: string
  imagePosition?: string
  /** Optional zoom factor for the member card image, scaled around imagePosition. */
  imageZoom?: number
}

export const members: Member[] = [
  // Leadership & top billing
  {
    id: 1,
    name: 'Shia Crawford',
    nameJa: 'シア・クロフォード',
    roles: ['Representative', 'Manager', 'MC'],
    job: 'Dancer',
    twitterHandle: 'kotori1100',
    world: 'Tonberry',
    bio: 'The heart and soul of KANADE. As founding Representative, Shia guides the group with vision, passion, and an unwavering dedication to every performance.',
    bioJa: 'KANADEの創設者であり団長。確かなビジョンと情熱で仲間を束ね、すべての舞台に全力を注ぐ。',
    color: 'from-kanade-rose/30 to-kanade-gold/20',
    image: 'media/members/Shia Crawford/Shia Crawford red flowers.webp',
    imagePosition: '59% 16%',
    imageZoom: 3,
  },
  {
    id: 8,
    name: 'Shia Connor',
    nameJa: 'シア・コナー',
    roles: ['SubRepresentative', 'Housing', 'Performer'],
    job: 'Dancer',
    twitterHandle: 'FF14_shia',
    world: 'Tonberry',
    bio: 'Passionate and precise, Shia Connor pours heart into every routine, moving with a conviction that resonates deeply with every crowd.',
    bioJa: '情熱と精密さを兼ね備え、心を込めたパフォーマンスで観客の共感を呼ぶ。',
    color: 'from-kanade-blush/25 to-kanade-gold/15',
    image: 'media/members/Shia Connor/Shia Connor.webp',
    imagePosition: '50% 30%',
  },
  {
    id: 2,
    name: 'Miya Shikhu',
    nameJa: 'ミヤ・シクフ',
    roles: ['SubRepresentative', 'Housing', 'Performer'],
    job: 'Bard',
    twitterHandle: 'MShikhu',
    world: 'Tonberry',
    bio: 'A talented performer who also shapes the spaces KANADE calls home. Miya crafts immersive venues and delivers captivating on-stage moments with equal skill.',
    bioJa: '演奏とハウジングの二刀流。ステージでの表現力と会場づくりの両方で才能を発揮する。',
    color: 'from-kanade-lavender/20 to-kanade-blush/20',
    image: 'media/members/Miya Shikhu/Miya Shikhu.webp',
    imagePosition: '50% 20%',
  },
  {
    id: 4,
    name: 'Mirka Flory',
    nameJa: 'ミルカ・フロリー',
    roles: ['MC', 'Performer', 'Housing'],
    job: 'White Mage',
    twitterHandle: 'FloryMirka',
    world: 'Tonberry',
    bio: 'Mirka is equally at home commanding the mic between acts or dazzling the crowd with a performance. Her wit and warmth tie every show together.',
    bioJa: 'MCとパフォーマーを兼任。軽妙なトークとステージでの輝きで、公演全体を華やかに彩る。',
    color: 'from-kanade-mist/20 to-kanade-lavender/20',
    image: 'media/members/Mirka Flory/Mirka Flory.webp',
    imagePosition: '48% 55%',
    imageZoom: 1.1,
  },
  // Staff
  {
    id: 14,
    name: 'Willens Loire',
    nameJa: 'ウィレンス・ロワール',
    roles: ['Staff'],
    job: 'Group Manager',
    twitterHandle: 'Willens_Loire',
    world: 'Tonberry',
    bio: 'The steady hand behind the scenes. Willens keeps KANADE running smoothly, coordinating events, schedules, and partnerships with calm efficiency.',
    bioJa: '舞台裏の要。イベント調整からスケジュール管理まで、KANADEの活動を支える冷静な司令塔。',
    color: 'from-kanade-deep/50 to-kanade-gold/20',
    image: 'media/members/Willens Loire/Willens Loire.webp',
    imagePosition: '40% 70%',
    imageZoom: 1.25,
  },
  {
    id: 23,
    name: "Milramel A'xis",
    nameJa: 'ミルラメル・アクシス',
    roles: ['Staff'],
    job: 'Performer',
    world: 'Tonberry',
    bio: 'A dependable presence supporting KANADE behind the scenes, helping every event come together smoothly.',
    bioJa: '舞台裏からKANADEを支える頼れる存在。すべての公演が円滑に進むよう力を尽くす。',
    color: 'from-kanade-sand/20 to-kanade-mist/20',
  },
  {
    id: 24,
    name: 'Kentaru Mupuru',
    nameJa: 'ケンタル・ムプル',
    roles: ['Staff', 'PR', 'Tech'],
    job: 'Developer',
    twitterHandle: 'KMupuru',
    world: 'Tonberry',
    bio: 'The builder behind KANADE\'s digital side. Kentaru designs and runs this website, writes the group\'s software and Discord bots, and handles the background work that keeps everything online, while also spreading the word about KANADE as PR.',
    bioJa: 'KANADEのデジタル面を支える裏方。公式サイトの制作・運営、ソフトウェアやDiscordボットの開発など、技術まわり全般を担当。PRとしてKANADEの魅力発信にも携わる。',
    color: 'from-kanade-mist/20 to-kanade-lilac/20',
  },
  // Housing
  {
    id: 9,
    name: 'Mary Roze',
    nameJa: 'メアリー・ローズ',
    roles: ['Housing', 'Performer'],
    job: 'Pictomancer',
    twitterHandle: 'LtoMary',
    world: 'Tonberry',
    bio: 'Mary paints the world of KANADE — both on stage with vivid magical performances and behind the scenes, crafting breathtaking venue designs.',
    bioJa: 'ステージでも舞台裏でも才能を発揮。鮮やかな魔法演技と会場デザインでKANADEを彩る。',
    color: 'from-kanade-rose/20 to-kanade-sand/20',
    image: 'media/members/Mary Roze/Mary Roze.webp',
    imagePosition: '50% 28%',
  },
  // Featured performers
  {
    id: 13,
    name: 'Ram Minakaze',
    nameJa: 'ラム・ミナカゼ',
    roles: ['Performer'],
    job: 'Dancer',
    twitterHandle: 'RMinakaze',
    world: 'Tonberry',
    bio: 'Swift and spirited, Ram channels the energy of a fresh wind across the stage — uplifting and impossible to look away from.',
    bioJa: '舞台に新鮮な風を吹き込む躍動感あふれるパフォーマー。その勢いから目が離せない。',
    color: 'from-kanade-blush/20 to-kanade-mist/20',
    image: 'media/members/Ram Minakaze/Ram Minakaze.webp',
    imagePosition: '50% 5%',
    imageZoom: 1.3,
  },
  {
    id: 6,
    name: 'The MaSin',
    nameJa: 'ザ・マシン',
    roles: ['Performer'],
    job: 'Ninja',
    twitterHandle: 'the_masin',
    world: 'Tonberry',
    bio: 'Sharp, dynamic, and always surprising — The MaSin brings an electrifying edge to the stage that keeps audiences on their feet.',
    bioJa: 'シャープでダイナミック、常に予想を超えるパフォーマンスで観客を興奮させる。',
    color: 'from-kanade-deep/40 to-kanade-rose/20',
    image: 'media/members/The MaSin/The MaSin.webp',
    imagePosition: '52% 30%',
    imageZoom: 1.2,
  },
  {
    id: 20,
    name: 'Fu-Jin',
    nameJa: '風神さん',
    roles: ['Performer'],
    job: 'Performer',
    world: 'Tonberry',
    bio: 'Swift as the wind, Fujin sweeps across the stage with dynamic, captivating movement.',
    bioJa: '風のように軽やかに舞台を駆け、ダイナミックな動きで観客を魅了する。',
    color: 'from-kanade-mist/20 to-kanade-cream/10',
    image: 'media/members/Fu-Jin/Fu-Jin.webp',
    imagePosition: '50% 24%',
  },
  {
    id: 3,
    name: 'Rate Pino',
    nameJa: 'レイト・ピノ',
    roles: ['Performer'],
    job: 'Dancer',
    twitterHandle: 'ratepino_FF14',
    world: 'Tonberry',
    bio: 'Rate brings an infectious joy to every stage. Their expressive performances light up the audience and keep the energy soaring.',
    bioJa: '舞台に喜びをもたらすパフォーマー。表情豊かな演技で観客を魅了する。',
    color: 'from-kanade-blush/20 to-kanade-mist/20',
    image: 'media/members/Rate Pino/Rate Pino.webp',
    imagePosition: '50% 30%',
  },
  // Performers
  {
    id: 10,
    name: 'Elna Elmeria',
    nameJa: 'エルナ・エルメリア',
    roles: ['Performer'],
    job: 'Bard',
    world: 'Tonberry',
    twitterHandle: 'ElnaElmeria',
    bio: 'Elna\'s melodies carry listeners to distant horizons. Her musicianship adds a lyrical, soul-stirring dimension to every KANADE show.',
    bioJa: '心に響く旋律で観客を遠い地平線へと誘う。その音楽性がKANADEの公演に深みを与える。',
    color: 'from-kanade-gold/20 to-kanade-mist/20',
  },
  {
    id: 11,
    name: "F'elis Rhul",
    nameJa: 'フェリス・ルル',
    roles: ['Performer'],
    job: 'Dancer',
    world: 'Tonberry',
    twitterHandle: 'ElisRhul',
    bio: 'Fluid and expressive, F\'elis moves with a natural grace that makes every performance feel effortless yet profound.',
    bioJa: 'しなやかで豊かな表現力。自然体でありながらも深みのあるパフォーマンスを届ける。',
    color: 'from-kanade-mist/20 to-kanade-cream/10',
  },
  {
    id: 5,
    name: 'Meiria Forester',
    nameJa: 'メイリア・フォレスター',
    roles: ['Performer'],
    job: 'Red Mage',
    world: 'Tonberry',
    twitterHandle: 'Meiria_Forester',
    bio: 'With theatrical flair and precise movement, Meiria transforms every performance into a vivid story told through dance and magic.',
    bioJa: '劇的な表現と精緻な動きで、舞台を鮮やかな物語へと昇華させる。',
    color: 'from-kanade-rose/20 to-kanade-lavender/20',
  },
  {
    id: 7,
    name: 'Riribell Kiregstanz',
    nameJa: 'リリベル・キレグスタンツ',
    roles: ['Performer'],
    job: 'Summoner',
    world: 'Tonberry',
    bio: 'Graceful and ethereal, Riribell weaves an otherworldly presence into every act, leaving audiences spellbound long after the curtain falls.',
    bioJa: '幽玄な存在感を舞台に漂わせ、幕が下りた後も観客の心に残り続ける。',
    color: 'from-kanade-lavender/25 to-kanade-mist/20',
  },
  {
    id: 16,
    name: 'Homucifer Re',
    nameJa: 'ホムシファー・レ',
    roles: ['Performer'],
    job: 'Performer',
    world: 'Tonberry',
    twitterHandle: 'Homucifer5',
    bio: 'A bright and lively performer whose energy lifts every stage she steps onto.',
    bioJa: '明るく快活なパフォーマー。その元気で舞台を一層華やかにする。',
    color: 'from-kanade-blush/20 to-kanade-gold/15',
    image: 'media/members/Homucifer Re/Homucifer Re.webp',
    imagePosition: '50% 23%',
  },
  {
    id: 17,
    name: 'Ayu Tsukimiya',
    nameJa: 'アユ・ツキミヤ',
    roles: ['Performer'],
    job: 'Performer',
    world: 'Tonberry',
    bio: 'Graceful and warm, Ako brings a gentle charm to KANADE\'s performances.',
    bioJa: '優雅で温かみのあるパフォーマンスで、KANADEの舞台にやさしい魅力を添える。',
    color: 'from-kanade-rose/20 to-kanade-mist/20',
  },
  {
    id: 18,
    name: 'Hana Fluffy',
    nameJa: 'ハナ・フラッフィ',
    roles: ['Performer'],
    job: 'Performer',
    world: 'Tonberry',
    bio: 'Like the flower she is named for, Hana blooms on stage with vivid, joyful presence.',
    bioJa: 'その名の通り、鮮やかで喜びに満ちた存在感で舞台に咲き誇る。',
    color: 'from-kanade-blush/25 to-kanade-lavender/20',
  },
  {
    id: 19,
    name: 'Saber Nana',
    nameJa: 'セイバー・ナナ',
    roles: ['Performer'],
    job: 'Performer',
    world: 'Tonberry',
    twitterHandle: 'sabernana2019',
    bio: 'Bold and spirited, Saber Nana commands the stage with confident, striking performances.',
    bioJa: '大胆で気迫あふれるパフォーマンスで、自信に満ちたステージを披露する。',
    color: 'from-kanade-deep/40 to-kanade-lavender/20',
  },
  {
    id: 21,
    name: 'Gauri Menon',
    nameJa: 'ガウリ・メノン',
    roles: ['Performer'],
    job: 'Performer',
    world: 'Tonberry',
    bio: 'Gauri brings a steady, soulful presence to every performance, grounding each show with quiet strength.',
    bioJa: '落ち着いた情感あるパフォーマンスで、静かな力強さを舞台にもたらす。',
    color: 'from-kanade-gold/20 to-kanade-lavender/20',
  },
  {
    id: 22,
    name: 'Kenco Piko',
    nameJa: 'ケンコー・ピコ',
    roles: ['Performer'],
    job: 'Performer',
    world: 'Tonberry',
    bio: 'Energetic and ever-reliable, Kenco adds drive and momentum to KANADE\'s stage.',
    bioJa: '活力にあふれ頼れる存在。KANADEの舞台に勢いと推進力を加える。',
    color: 'from-kanade-rose/20 to-kanade-sand/20',
  },
  // Streamer
  {
    id: 15,
    name: 'Usshi Ohalala',
    nameJa: 'ウッシ・オハラーラ',
    roles: ['Streamer'],
    job: 'Streamer',
    world: 'Tonberry',
    twitterHandle: 'su492649264926',
    bio: 'Usshi brings KANADE to a wider audience through live streams and recorded content, sharing the magic of every event beyond the venue walls.',
    bioJa: 'ライブ配信や録画コンテンツを通じてKANADEの魅力を世界へ届けるストリーマー。',
    color: 'from-kanade-lavender/20 to-kanade-gold/15',
  },
  // Housing
  {
    id: 12,
    name: 'Aska Shinonome',
    nameJa: 'アスカ・シノノメ',
    roles: ['Housing', 'Performer'],
    job: 'Interior Designer',
    world: 'Tonberry',
    twitterHandle: 'Aska_Shinonon',
    bio: 'Aska brings artistry to every space KANADE inhabits, sculpting stunning venues while also gracing the stage with a compelling presence.',
    bioJa: 'KANADEが立つ空間を芸術として捉え、美しい会場を生み出しつつステージでも輝く。',
    color: 'from-kanade-sand/20 to-kanade-lavender/20',
  },
]

export const roleColors = {
  Performer:      'text-kanade-blush border-kanade-blush/40 bg-kanade-blush/10',
  Housing:        'text-kanade-lavender border-kanade-lavender/40 bg-kanade-lavender/10',
  Manager:        'text-kanade-gold border-kanade-gold/40 bg-kanade-gold/10',
  MC:             'text-kanade-mist border-kanade-mist/40 bg-kanade-mist/10',
  Streamer:       'text-kanade-mist border-kanade-mist/60 bg-kanade-mist/15',
  Representative:    'text-kanade-gold border-kanade-gold/60 bg-kanade-gold/15',
  SubRepresentative: 'text-kanade-rose border-kanade-rose/50 bg-kanade-rose/10',
  Staff:             'text-kanade-sand border-kanade-sand/40 bg-kanade-sand/10',
  PR:                'text-kanade-lilac border-kanade-lilac/40 bg-kanade-lilac/10',
  Tech:              'text-kanade-cream border-kanade-cream/40 bg-kanade-cream/10',
} satisfies Record<MemberRole, string>

/** Japanese and English label for each role. */
export const ROLE_LABELS = {
  Performer:         { ja: '楽器演奏',     en: 'Performer' },
  Housing:           { ja: 'ハウジング',   en: 'Housing' },
  Manager:           { ja: 'マネージャー', en: 'Manager' },
  MC:                { ja: 'MC',           en: 'MC' },
  Streamer:          { ja: 'ストリーマー', en: 'Streamer' },
  Representative:    { ja: '団長',         en: 'Representative' },
  SubRepresentative: { ja: '副団長',       en: 'Sub-Rep' },
  Staff:             { ja: 'スタッフ',     en: 'Staff' },
  PR:                { ja: 'PR',           en: 'PR' },
  Tech:              { ja: '技術',         en: 'Tech' },
} satisfies Record<MemberRole, { ja: string; en: string }>

/**
 * The member's profile URL slug, from their name: "Fu-Jin" → "fu-jin".
 * Renaming a member changes their profile URL.
 */
export function memberSlug(member: Pick<Member, 'name'>): string {
  return member.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

export function memberPath(member: Pick<Member, 'name'>): string {
  return `/members/${memberSlug(member)}`
}

export function getMemberBySlug(slug: string): Member | undefined {
  return members.find(m => memberSlug(m) === slug)
}
