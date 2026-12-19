/**
 * Trees C, D, L: judge the theme fit, pick a gag, write the words, render, then a vision judge
 * looks at the frames. The writer sees every refusal and gets one rewrite; then the post drops.
 */
import { buildScene, GAGS, type GagId, type Scene } from '../mascot/scenes.js';
import { renderScene, type Rendered } from '../edge/render.js';
import type { Candidate } from '../source/instagram.js';
import { buildCaption, FORBIDDEN, proseOf } from './caption.js';
import { MODELS, parseJson, type Llm } from './llm.js';
import { VOICE_LIMIT, type VoiceScore } from './voice.js';

const QROOVE = `Qroove is a free, open-source shared music queue for dance socials. Guests scan a QR code and add songs from their own phones; the organiser sets which styles play and how many of one style may run in a row, and the queue takes turns between styles and between people, so nobody hogs the music and the DJ gets to dance. Android app on Google Play, and it runs in any browser.`;

const VOICE = `Voice: a friendly regular at the social, dry and warm, British English. Short sentences. No hype words (game-changer, revolutionise, elevate, seamless, unlock), no "Here's the thing", no rhetorical triplets, no em dashes, no emoji, no hashtags (code adds them), no calls to action, never "link in bio", never ask anyone to like, follow or upvote. Do not quote the source post; say what it made us think, in our own words.`;

export interface Judgement {
  fit: number; // 0..1: how directly the post touches Qroove's problem
  styles: string[];
  gag: GagId;
  angle: string;
  safe: boolean;
  reason: string;
}

export async function judge(llm: Llm, c: Candidate): Promise<Judgement> {
  const gags = Object.entries(GAGS)
    .map(([id, g]) => `- ${id}: ${g.premise} Fits: ${g.fits.join(', ')}.`)
    .join('\n');
  const text = await llm.claude({
    model: MODELS.cheap,
    maxTokens: 2000,
    system: `You choose Instagram posts from dance socials that a comic about Qroove could respond to.\n${QROOVE}\nThe problem Qroove addresses: fairness of the music at a social. One style or one person taking over the queue, the DJ swamped with requests, dancers waiting all night for their style.`,
    user: `Post by @${c.handle} (${c.likes} likes, ${c.comments} comments):\n"""${c.caption}"""\n\nGags available:\n${gags}\n\nAnswer JSON only: {"fit": 0..1 (1 = the post is about this exact problem; 0.5 = a dance social where the music is a talking point; 0 = unrelated), "styles": [from salsa, bachata, wcs, cha-cha, mambo, rumba, merengue, reggaeton, tango, lindy hop, ceroc, swing], "gag": one gag id, "angle": "one sentence: what our comic says back to this post", "safe": false if it is about a named private person's misfortune, minors, a tragedy, politics, or mocks anyone, "reason": "short"}`,
  });
  const j = parseJson<Judgement>(text);
  if (!(j.gag in GAGS)) j.gag = 'octo-dj';
  return j;
}

export interface Draft {
  gag: GagId;
  styles: string[];
  text: Record<string, string>;
  prose: string;
  caption: string;
  rendered: Rendered;
  scene: Scene;
  voice: number;
  judge: string;
}

async function writeWords(
  llm: Llm,
  scene: Scene,
  j: Judgement,
  c: Candidate | null,
  feedback: string[],
): Promise<{ text: Record<string, string>; prose: string }> {
  const slots = scene.slots
    .map((s) => `- ${s.id} (${s.kind}, at most ${s.maxChars} characters): ${s.brief}`)
    .join('\n');
  const src = c
    ? `It responds to a post by @${c.handle}:\n"""${c.caption.slice(0, 1200)}"""\nOur angle: ${j.angle}`
    : `It is an original post (no source). Angle: ${j.angle}`;
  const out = await llm.claude({
    model: MODELS.writer,
    maxTokens: 4000,
    system: `You write the words for a pixel-art comic carousel on @qroove_official, starring Qroovy, the Q from Qroove's logo (a toasted ring with headphones).\n${QROOVE}\n${VOICE}\nThe comic: ${GAGS[scene.gag].premise}\nFrame 1 must work with no context and leave something unresolved; the last frame resolves it and makes frame 1 mean more. Words on frames are few and funny; the drawing carries the joke.`,
    user: `${src}\n\nSlots:\n${slots}\n\nThen a caption (2 to 4 short sentences, our voice, may mention Qroove by name once, no hashtags, no handle, no link).${feedback.length ? `\n\nYour last draft was refused. Fix every point:\n- ${feedback.join('\n- ')}` : ''}\n\nAnswer JSON only: {"slots": {"<id>": "<words>"}, "caption": "<prose>"}`,
  });
  const j2 = parseJson<{ slots: Record<string, string>; caption: string }>(out);
  return { text: j2.slots ?? {}, prose: j2.caption ?? '' };
}

function lint(scene: Scene, text: Record<string, string>, prose: string): string[] {
  const out: string[] = [];
  for (const s of scene.slots) {
    const t = (text[s.id] ?? '').trim();
    if (!t) out.push(`${s.id} is empty`);
    if (t.length > s.maxChars) out.push(`${s.id} is ${t.length} characters; at most ${s.maxChars}`);
    if (FORBIDDEN.test(t)) out.push(`${s.id} uses a forbidden word or emoji`);
    if (/[—–]/.test(t)) out.push(`${s.id} has a dash; use a full stop or comma`);
  }
  if (FORBIDDEN.test(prose))
    out.push('the caption uses a forbidden word, a call to action or emoji');
  if (/#|@|https?:/.test(prose))
    out.push('the caption must not carry hashtags, handles or links (code adds them)');
  if (/[—–]/.test(prose)) out.push('the caption has a dash; rewrite without it');
  if (prose.split(/\s+/).length > 70) out.push('the caption is over 70 words');
  return out;
}

interface Verdict {
  pass: boolean;
  words: string[];
  drawing: string[];
}

async function visionJudge(llm: Llm, r: Rendered, scene: Scene): Promise<Verdict> {
  const out = await llm.claude({
    model: MODELS.judge,
    maxTokens: 3000,
    images: r.frames.map((f) => ({ mime: 'image/jpeg', data: f.jpeg.toString('base64') })),
    system: `You review a ${scene.frames}-frame Instagram carousel before it is posted for a dance-social app. Be strict and brief.`,
    user: `Check: (1) every word is legible on a phone and nothing overlaps a drawing badly; (2) frame 1 works alone and makes you want to swipe; (3) the joke lands on the last frame and nobody is mocked; (4) the words read like a person, not an advert; (5) nothing a dancer would find wrong about the dance styles. The frames are slices of one continuous canvas: an arm or object that runs off the right edge of one frame and continues on the next is deliberate, and so is a character cut by the frame edge on purpose (falling out of the picture). The credit line names the real account the comic responds to, and a QR code, where one appears, is real (it opens the Qroove site): do not flag either. Not every comic has a QR code; do not ask for one. Sort every problem: "words" are fixed by rewriting text (too long, unclear, not funny, wrong tone); "drawing" are layout faults the writer cannot fix (a drawing overlapping text or another drawing, something cut off, a pointer aimed at nothing). Answer JSON only: {"pass": true|false, "words": ["instruction to the writer"], "drawing": ["what is wrong and where"]}`,
  });
  return parseJson(out);
}

export async function compose(
  deps: { llm: Llm; voice: VoiceScore; render?: typeof renderScene },
  c: Candidate | null,
  j: Judgement,
): Promise<{ draft?: Draft; dropped?: string }> {
  const render = deps.render ?? renderScene;
  const styles = j.styles.length ? j.styles : ['salsa', 'bachata', 'wcs'];
  const scene = buildScene(j.gag, styles);
  let feedback: string[] = [];
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const w = await writeWords(deps.llm, scene, j, c, feedback);
    feedback = lint(scene, w.text, w.prose);
    if (feedback.length) continue;
    const credit = c ? { handle: c.handle } : null;
    const rendered = await render(scene, w.text, credit ?? { handle: '' });
    if (rendered.problems.length) {
      feedback = rendered.problems;
      continue;
    }
    let v = await visionJudge(deps.llm, rendered, scene);
    if (v.drawing?.length) {
      // The reviewer varies run to run on the same picture. A real drawing fault is flagged by a
      // second, independent review too; only then is the day dropped.
      const second = await visionJudge(deps.llm, rendered, scene);
      if (second.drawing?.length)
        return {
          dropped: `drawing (fix the gag in scenes.ts): ${[...v.drawing, ...second.drawing].join('; ')}`,
        };
      v = second;
    }
    if (!v.pass) {
      feedback = v.words?.length
        ? v.words
        : ['the reviewer refused it without a reason; make it funnier and clearer'];
      continue;
    }
    const caption = buildCaption({
      prose: w.prose,
      styles,
      credit: c ? { handle: c.handle, permalink: c.permalink } : undefined,
    });
    const score = await deps.voice(proseOf(caption));
    if (score >= VOICE_LIMIT) {
      feedback = [
        `the caption reads as machine-written (UnTXT score ${score.toFixed(2)}, limit ${VOICE_LIMIT}); write it plainer, as a person at the social would say it`,
      ];
      continue;
    }
    return {
      draft: {
        gag: j.gag,
        styles,
        text: w.text,
        prose: w.prose,
        caption,
        rendered,
        scene,
        voice: score,
        judge: 'pass',
      },
    };
  }
  return { dropped: feedback.join('; ') };
}
