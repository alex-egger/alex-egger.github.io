/*
 * The four takes on the site, each in the files a browser may draw it from. A browser takes the
 * first file that is meant for its screen and whose coding it can play, so each list is an order
 * of preference: the smaller coding before the larger, and a phone's own file before the one for
 * a wider screen. Every file opens with its index, so the first frame does not wait for the last.
 *
 * The half-size files are for a phone, where a take is shown a few hundred pixels wide. AV1 is
 * about half the size of H.264 at the same measured quality. A browser that cannot play it, which
 * is most iPhones, passes on to the H.264 file. Those are kept close to the original, at a cost in
 * size: the opening second of the hero is fine lines, and they are the first thing a harder
 * setting gives up. How the files are made is in the README.
 */
export type Take = { src: string; type: string; media?: string }[];

/** The phone breakpoint, as the stylesheets under src/styles write it. */
const phone = '(max-width: 39.99rem)';

/** refinery in a terminal, at the top of the home page: 2158 by 972 at 25 frames a second, half that on a phone. */
export const demo: Take = [
	{
		src: '/media/refinery-demo.av1-small.mp4',
		type: 'video/mp4; codecs="av01.0.04M.08"',
		media: phone
	},
	{ src: '/media/refinery-demo.av1.mp4', type: 'video/mp4; codecs="av01.0.08M.08"' },
	{ src: '/media/refinery-demo-small.mp4', type: 'video/mp4; codecs="avc1.64001F"', media: phone },
	{ src: '/media/refinery-demo.mp4', type: 'video/mp4; codecs="avc1.640032"' }
];

/** The desk at dusk, behind refinery's figures: 1344 by 768 at 24 frames a second, half that on a phone. */
export const dusk: Take = [
	{
		src: '/media/refinery-at-dusk.av1-small.mp4',
		type: 'video/mp4; codecs="av01.0.01M.08"',
		media: phone
	},
	{ src: '/media/refinery-at-dusk.av1.mp4', type: 'video/mp4; codecs="av01.0.05M.08"' },
	{
		src: '/media/refinery-at-dusk-small.mp4',
		type: 'video/mp4; codecs="avc1.64001E"',
		media: phone
	},
	{ src: '/media/refinery-at-dusk.mp4', type: 'video/mp4; codecs="avc1.640020"' }
];

/** A plan set read line by line, at the top of the PlanSmart write-up: 1344 by 768 at 24 a second, half that on a phone. */
export const planRead: Take = [
	{
		src: '/media/plans-read-by-a-lime-light.av1-small.mp4',
		type: 'video/mp4; codecs="av01.0.01M.08"',
		media: phone
	},
	{ src: '/media/plans-read-by-a-lime-light.av1.mp4', type: 'video/mp4; codecs="av01.0.05M.08"' },
	{
		src: '/media/plans-read-by-a-lime-light-small.mp4',
		type: 'video/mp4; codecs="avc1.64001E"',
		media: phone
	},
	{ src: '/media/plans-read-by-a-lime-light.mp4', type: 'video/mp4; codecs="avc1.640020"' }
];

/**
 * The plant at night with its lamps coming on in turn, at the top of the refinery write-up: 1344
 * by 768 at 24 a second for 7.7 seconds, half that on a phone. Generated from a frame of the dusk
 * take, given as first frame and last frame alike, so that it loops.
 */
export const signal: Take = [
	{
		src: '/media/refinery-signal.av1-small.mp4',
		type: 'video/mp4; codecs="av01.0.01M.08"',
		media: phone
	},
	{ src: '/media/refinery-signal.av1.mp4', type: 'video/mp4; codecs="av01.0.05M.08"' },
	{
		src: '/media/refinery-signal-small.mp4',
		type: 'video/mp4; codecs="avc1.64001E"',
		media: phone
	},
	{ src: '/media/refinery-signal.mp4', type: 'video/mp4; codecs="avc1.640020"' }
];
