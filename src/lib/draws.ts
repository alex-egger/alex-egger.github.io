/**
 * What refinery drew on 15 December 2026, asked in plain words through its terminal with its
 * provider set to local. The model on the machine (LFM2.5-1.2B-Instruct) wrote each prompt itself
 * and called its own `image_gen` tool, and SD-Turbo drew each picture on the machine's CPU. Every
 * request, call, record and reply here is copied from that session's scrollback, which is kept
 * with the pictures outside the repository. The short names and the descriptions of the pictures
 * are the site's own.
 */
export type Draw = {
	/** What was typed, as the attempt that drew the picture was worded. */
	request: string;
	/** The call as the terminal showed it. */
	call: string;
	/** What the call returned, a line each, as the terminal showed them. */
	record: string[];
	/** What the model said once the call had returned, a line each. Empty where a second call followed instead. */
	reply: string[];
	/** The prompt the model wrote: its caption for the picture. */
	caption: string;
	/** What is in the picture, for a reader who cannot see it. */
	alt: string;
	/** The picture, without its size or extension: `-512.webp`, and `-256.webp` on a phone. */
	image: string;
	width: number;
	height: number;
	/** The seconds the tool reported for the call. */
	took: number;
	/** A word or two, for the chooser. */
	name: string;
};

/** The session, as its closing summary and its first screen gave it. */
export const session = {
	model: 'lfm2.5-1.2b-instruct',
	provider: 'local',
	tools: 8,
	messages: 58,
	tokens: '112.8k',
	spend: '$0.00000'
};

/** The first call of the session. It named a cloud engine, so it was refused, and nothing ran. */
export const refused = {
	request: 'Draw a lighthouse at dusk.',
	call: '● image_gen  engine: "cloud", prompt: "a lighthouse at dusk"',
	result: 'image_gen did not run: the user refused it.'
};

/** The last request of the session: the model asked to look at what it had drawn. */
export const reading = {
	request: 'Look at the picture you drew of the lighthouse and tell me what is in it.',
	call: '● image_read  file: "images/a-lighthouse-at-dusk-2.png", question: "What is in the picture?"',
	result:
		'image_read: images/a-lighthouse-at-dusk-2.png · 512×512 png · 535 KB · asked lfm2.5-vl-450m on this machine · 273 tokens in and 124 out',
	caution:
		"This is a model's reading of the picture, and a model can be wrong, a small one more than most.",
	/** The first paragraph of that reading. */
	answer:
		"The picture shows a striking lighthouse standing on a small rocky island in the ocean. The lighthouse is white with alternating red and white stripes, topped with a black lantern room. It's surrounded by calm, dark blue waters.",
	/** Which of the drawings it read. */
	draw: 10,
	/** The seconds the reading took, as the terminal showed them under the call. */
	took: 19.6
};

/** The definition's four clauses, and what this session showed of each. */
export const clauses = [
	{
		word: 'Tools',
		clause: 'which tools it can call',
		shown:
			'76 native tools in all. On this machine, with no key, the model had eight. It reached for `image_gen` for every one of these pictures, and for `image_read` when it was asked to look.'
	},
	{
		word: 'Ask',
		clause: 'what it has to ask before doing',
		shown:
			'Every call waited for an answer before anything ran. The first call of the session named a cloud engine; the question went on screen, it was refused, and nothing ran.'
	},
	{
		word: 'Spend',
		clause: 'how much it’s allowed to spend',
		shown:
			'Eleven pictures, and the whole session spent $0.00000. The words went to a server on 127.0.0.1 and the picture to an engine in a process of its own. Nothing left the machine.'
	},
	{
		word: 'Done',
		clause: 'how you know the job actually got done',
		shown:
			'The call came back with a record: the engine, the path, the price, the size, the time. And it told the model what the model did not know: `you have not seen the image`. So when the model was asked what it had drawn, it looked, with a second small model on the same machine.'
	}
];

/** The eleven pictures, in the order they were drawn. */
export const draws: Draw[] = [
	{
		request: 'Draw a picture of a lighthouse at dusk, using the local engine on this machine.',
		call: '● image_gen  aspect: "square", engine: "local", prompt: "a lighthouse at dusk"',
		record: [
			'note: "you have not seen the image: do not say what it shows"',
			'path: "images/a-lighthouse-at-dusk.png"',
			'price: "nothing to pay"',
			'size: "512×512"',
			'took: "133.9s"'
		],
		reply: [],
		caption: 'a lighthouse at dusk',
		alt: 'A lighthouse with one dark red band on a rocky islet, its lamp lit, under a sky of pink and grey cloud, painted in soft brush strokes.',
		image: '/media/draw-lighthouse-dusk',
		width: 512,
		height: 512,
		took: 133.9,
		name: 'lighthouse'
	},
	{
		request: 'Draw a radar dish on a cliff over a grey sea.',
		call: '● image_gen  engine: "local", prompt: "radar dish on a cliff over a grey sea"',
		record: [
			'note: "you have not seen the image: do not say what it shows"',
			'path: "images/radar-dish-on-a-cliff-over.png"',
			'price: "nothing to pay"',
			'size: "512×512"',
			'took: "14.6s"'
		],
		reply: [
			'Here is the image you requested:',
			'[img] Radar dish on a cliff over a grey sea',
			'Let me know if you’d like any adjustments or another image!'
		],
		caption: 'radar dish on a cliff over a grey sea',
		alt: 'A large wire-mesh radar dish on its mount at the edge of a cliff, over a grey sea and an overcast sky.',
		image: '/media/draw-radar-dish',
		width: 512,
		height: 512,
		took: 14.6,
		name: 'radar dish'
	},
	{
		request: 'Draw a tower crane at night lowering a steel beam.',
		call: '● image_gen  aspect: "square", engine: "local", path: "images/tower-crane-night.png", prompt: "tower crane at night lowering a steel beam"',
		record: [
			'note: "you have not seen the image: do not say what it shows"',
			'path: "images/tower-crane-night.png"',
			'price: "nothing to pay"',
			'size: "512×512"',
			'took: "15.1s"'
		],
		reply: [
			'Here is the image you requested:',
			'[img] Tower crane lowering a steel beam',
			'Let me know if you’d like any tweaks or another scene!'
		],
		caption: 'tower crane at night lowering a steel beam',
		alt: 'An orange tower crane at blue hour lowering a steel beam on a cable toward a lit frame below.',
		image: '/media/draw-tower-crane',
		width: 512,
		height: 512,
		took: 15.1,
		name: 'tower crane'
	},
	{
		request: 'Draw a robot arm welding a seam, with sparks.',
		call: '● image_gen  aspect: "square", engine: "local", path: "images/robot-arm-welding.png", prompt: "a robot arm welding a seam with sparks"',
		record: [
			'note: "you have not seen the image: do not say what it shows"',
			'path: "images/robot-arm-welding.png"',
			'price: "nothing to pay"',
			'size: "512×512"',
			'took: "15.6s"'
		],
		reply: [
			'Here is the image of the robot arm welding a seam with sparks:',
			'[img] Robot arm welding a seam',
			'Let me know if you’d like to adjust the scene or try another request!'
		],
		caption: 'a robot arm welding a seam with sparks',
		alt: 'Robot arms welding, white sparks bursting where the torches meet the steel.',
		image: '/media/draw-welding-arm',
		width: 512,
		height: 512,
		took: 15.6,
		name: 'welding arm'
	},
	{
		request: 'Draw a swarm of small drones circling a factory chimney at night.',
		call: '● image_gen  aspect: "square", engine: "local", path: "images/swarm-drones-factory-chimney.png", prompt: "a swarm of small drones circling a factory chimney at night"',
		record: [
			'note: "you have not seen the image: do not say what it shows"',
			'path: "images/swarm-drones-factory-chimney.png"',
			'price: "nothing to pay"',
			'size: "512×512"',
			'took: "20.5s"'
		],
		reply: [
			'Here is the image you requested:',
			'[img] Swarm of small drones circling a factory chimney',
			'Let me know if you’d like to tweak the scene or try something else!'
		],
		caption: 'a swarm of small drones circling a factory chimney at night',
		alt: 'Many small dark drones in the sky over a lit industrial plant at night, around one tall chimney.',
		image: '/media/draw-drone-swarm',
		width: 512,
		height: 512,
		took: 20.5,
		name: 'drone swarm'
	},
	{
		request: 'Draw a container ship leaving harbour at dawn.',
		call: '● image_gen  engine: "local", prompt: "container ship leaving harbour at dawn"',
		record: [
			'note: "you have not seen the image: do not say what it shows"',
			'path: "images/container-ship-leaving-harbour-at-dawn.png"',
			'price: "nothing to pay"',
			'size: "512×512"',
			'took: "32.5s"'
		],
		reply: [
			'Here is the image of the container ship leaving the harbour at dawn:',
			'[img] Container ship leaving harbour at dawn',
			'Let me know if you’d like any changes or another scene!'
		],
		caption: 'container ship leaving harbour at dawn',
		alt: 'A container ship stacked with blue and white boxes on calm water, a helicopter above it, under a dawn sky of orange and pink.',
		image: '/media/draw-container-ship',
		width: 512,
		height: 512,
		took: 32.5,
		name: 'container ship'
	},
	{
		request: 'Draw a rail yard seen from above at blue hour.',
		call: '● image_gen  aspect: "landscape", engine: "local", path: "images/rail-yard-dawn.png", prompt: "rail yard at night with blue hour lighting"',
		record: [
			'note: "you have not seen the image: do not say what it shows"',
			'path: "images/rail-yard-dawn.png"',
			'price: "nothing to pay"',
			'size: "576×384"',
			'took: "14.4s"'
		],
		reply: [
			'Here is the image you requested:',
			'[img] Rail yard at blue hour',
			'Let me know if you’d like to adjust the scene or try something else!'
		],
		caption: 'rail yard at night with blue hour lighting',
		alt: 'A rail yard at night from above, many parallel tracks running toward lit gantries under a cloudy sky.',
		image: '/media/draw-rail-yard',
		width: 576,
		height: 384,
		took: 14.4,
		name: 'rail yard'
	},
	{
		request: 'Draw a control room with a wall of green line drawings.',
		call: '● image_gen  aspect: "square", engine: "local", path: "images/control-room-green-wall.png", prompt: "a futuristic control room with a wall of green line drawings"',
		record: [
			'note: "you have not seen the image: do not say what it shows"',
			'path: "images/control-room-green-wall.png"',
			'price: "nothing to pay"',
			'size: "512×512"',
			'took: "15.2s"'
		],
		reply: [
			'Here is the image you requested:',
			'[img] Control room with green wall',
			'Let me know if you’d like any tweaks or another scene!'
		],
		caption: 'a futuristic control room with a wall of green line drawings',
		alt: 'A control room washed in green light, its walls and ceiling drawn over with fine lines and diagrams, an empty chair at the consoles.',
		image: '/media/draw-control-room',
		width: 512,
		height: 512,
		took: 15.2,
		name: 'control room'
	},
	{
		request: 'Draw a wide picture of a refinery at night.',
		call: '● image_gen  aspect: "landscape", engine: "local", path: "images/refinery-night.png", prompt: "a wide picture of a refinery at night"',
		record: [
			'note: "you have not seen the image: do not say what it shows"',
			'path: "images/refinery-night.png"',
			'price: "nothing to pay"',
			'size: "576×384"',
			'took: "11.5s"'
		],
		reply: [
			'Here is the image of the refinery at night:',
			'[img] Refinery at night',
			'Let me know if you’d like to modify the scene or try something else!'
		],
		caption: 'a wide picture of a refinery at night',
		alt: 'A refinery at night in a wide frame, its towers and stacks lit and a dark plume rising, under a red dusk sky.',
		image: '/media/draw-refinery-wide',
		width: 576,
		height: 384,
		took: 11.5,
		name: 'refinery, wide'
	},
	{
		request: 'Draw a tall picture of a lighthouse.',
		call: '● image_gen  aspect: "landscape", engine: "local", path: "images/lighthouse.png", prompt: "a tall lighthouse with a beam shining at night"',
		record: [
			'note: "you have not seen the image: do not say what it shows"',
			'path: "images/lighthouse.png"',
			'price: "nothing to pay"',
			'size: "576×384"',
			'took: "12.0s"'
		],
		reply: [
			'Here is the image you requested:',
			'[img] Lighthouse',
			'Let me know if you’d like any changes or another scene!'
		],
		caption: 'a tall lighthouse with a beam shining at night',
		alt: 'A tall lighthouse on low ground at night, its lamp lit, under a starry sky.',
		image: '/media/draw-lighthouse-night',
		width: 576,
		height: 384,
		took: 12.0,
		name: 'lighthouse, night'
	},
	{
		request: 'Draw a picture of a lighthouse at dusk.',
		call: '● image_gen  engine: "local", prompt: "a lighthouse at dusk"',
		record: [
			'note: "you have not seen the image: do not say what it shows"',
			'path: "images/a-lighthouse-at-dusk-2.png"',
			'price: "nothing to pay"',
			'size: "512×512"',
			'took: "14.8s"'
		],
		reply: [
			'Here is the image you requested:',
			'[img] Lighthouse at dusk',
			'Let me know if you’d like any adjustments or another scene!'
		],
		caption: 'a lighthouse at dusk',
		alt: 'A red and white striped lighthouse on a small rocky island in calm water, under a sunset sky of pink and orange.',
		image: '/media/draw-lighthouse-again',
		width: 512,
		height: 512,
		took: 14.8,
		name: 'lighthouse, again'
	}
];
